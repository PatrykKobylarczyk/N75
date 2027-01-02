#!/usr/bin/env python3
"""Strony mieszkań dla wyszukiwarek i podglądu linków: m/<ID>.html + assets/img/og/<ID>.jpg + sitemap.xml.

Każda strona m/<ID>.html to kopia mieszkanie.html z własnym tytułem, opisem, adresem kanonicznym,
podglądem do udostępniania (Facebook, WhatsApp, LinkedIn – te nie uruchamiają JavaScriptu)
i danymi strukturalnymi (schema.org) zapisanymi wprost w HTML. Treść karty dalej buduje unit.js.

Uruchom po każdej zmianie units.js albo mieszkanie.html:  python3 tools/seo-lokale.py
"""
import datetime, html, json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://n75.vercel.app'
CANON = BASE + '/nowa'           # wersja indeksowana przez Google (/stara przekierowuje na /nowa od 2.01.2027)
os.chdir(ROOT)

units = json.loads(subprocess.run(['node', '-e', 'global.window={};require("./assets/js/units.js");console.log(JSON.stringify(window.N75_UNITS))'],
                                  capture_output=True, text=True, check=True).stdout)
src = open('mieszkanie.html', encoding='utf-8').read()
today = datetime.date.today().isoformat()
fmt = lambda v: f'{round(v):,}'.replace(',', '\u00a0')
fa = lambda v: f'{v:.2f}'.replace('.', ',')
pok = lambda n: 'pokój' if n == 1 else ('pokoje' if n < 5 else 'pokoi')
ST = {'wolne': 'wolne', 'rezerwacja': 'rezerwacja', 'sprzedane': 'sprzedane'}


def og_image(u):
    """1200×630: kadr wnętrza, gdy jest; inaczej rzut lokalu na jasnym tle. Z podpisem."""
    from PIL import Image, ImageDraw, ImageFont
    out = f'assets/img/og/{u["id"]}.jpg'
    W, H = 1200, 630
    kadr = f'assets/img/kadry/{u["id"]}/kadr-0.webp'
    plan = f'assets/img/plany/lokale/{u["id"]}-{u["levels"][0]}.webp'
    c = Image.new('RGB', (W, H), (247, 243, 236))
    if os.path.exists(kadr):
        im = Image.open(kadr).convert('RGB')
        s = max(W / im.width, (H - 110) / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        c.paste(im.crop(((im.width - W) // 2, (im.height - (H - 110)) // 2, (im.width - W) // 2 + W, (im.height - (H - 110)) // 2 + H - 110)), (0, 0))
    elif os.path.exists(plan):
        im = Image.open(plan).convert('RGBA')
        s = min((W - 120) / im.width, (H - 150) / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        c.paste(im, ((W - im.width) // 2, 20 + (H - 130 - im.height) // 2), im)
    d = ImageDraw.Draw(c)
    d.rectangle([0, H - 110, W, H], fill=(34, 32, 29))
    f1 = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Regular.otf', 38)
    f2 = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Regular.otf', 22)
    d.text((48, H - 96), f'Apartament {u["id"]} · {fa(u["area"])} m² · {u["rooms"]} {pok(u["rooms"])}', font=f1, fill=(247, 243, 236))
    d.text((48, H - 44), 'N75 · ul. Narutowicza 75, Łódź · naprzeciw parku Staszica', font=f2, fill=(190, 170, 140))
    os.makedirs('assets/img/og', exist_ok=True)
    c.save(out, 'JPEG', quality=84, optimize=True)
    return out


os.makedirs('m', exist_ok=True)
for u in units:
    i = u['id']; url = f'{CANON}/m/{i}.html'
    floor = ' i '.join(map(str, u['levels'])) + ' (dwupoziomowy)' if len(u['levels']) > 1 else str(u['floor'])
    sold = u['status'] == 'sprzedane'
    out_txt = ', '.join(f'{o[0].lower()} {fa(o[1])} m²' for o in u.get('outdoor', []))
    title = f'Apartament {u["id"]} – {u["rooms"]} {pok(u["rooms"])}, {fa(u["area"])} m², piętro {u["floor"]} · N75 Łódź'
    desc = (f'Apartament {i} w N75, ul. Narutowicza 75 w Łodzi, naprzeciw parku Staszica: {u["rooms"]} {pok(u["rooms"])}, {fa(u["area"])} m², piętro {floor}'
            + (f', {out_txt}' if out_txt else '') + ('' if sold else f'. Cena {fmt(u["price"])} zł brutto') + '. Rzut, pomieszczenia, widok z okna i historia cen.')
    og = og_image(u)
    ld = {'@context': 'https://schema.org', '@type': 'Apartment', 'name': f'Apartament {i} – N75', 'url': url, 'image': f'{CANON}/{og}',
          'numberOfRooms': u['rooms'], 'floorLevel': str(u['floor']), 'floorSize': {'@type': 'QuantitativeValue', 'value': u['area'], 'unitCode': 'MTK'},
          'address': {'@type': 'PostalAddress', 'streetAddress': 'ul. Narutowicza 75', 'postalCode': '90-132', 'addressLocality': 'Łódź', 'addressCountry': 'PL'},
          'containedInPlace': {'@type': 'ApartmentComplex', 'name': 'N75', 'url': CANON + '/'}}
    if not sold:
        ld['offers'] = {'@type': 'Offer', 'price': u['price'], 'priceCurrency': 'PLN',
                        'availability': 'https://schema.org/InStock' if u['status'] == 'wolne' else 'https://schema.org/LimitedAvailability'}
    e = lambda t: html.escape(t, quote=True)
    p = src
    p = p.replace('<head>\n', '<head>\n  <base href="../">\n  <meta name="n75-unit" content="' + e(i) + '">\n', 1)
    p = re.sub(r'<title>[^<]*</title>', '<title>' + e(title) + '</title>', p, count=1)
    p = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + e(desc) + '">\n  <link rel="canonical" href="' + url + '">', p, count=1)
    p = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="' + e(title) + '">\n  <meta property="og:url" content="' + url + '">', p, count=1)
    p = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="' + e(desc) + '">', p, count=1)
    p = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="' + CANON + '/' + og + '">', p, count=1)
    p = re.sub(r'<meta property="og:image:alt" content="[^"]*">', '<meta property="og:image:alt" content="' + e(f'Apartament {i} w N75 przy ul. Narutowicza 75 w Łodzi') + '">', p, count=1)
    p = p.replace('</head>', '  <script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>\n</head>', 1)
    static = (f'<section class="u-hero"><div class="wrap"><h1 class="display u-title">Apartament {e(i)}</h1>'
              f'<p class="lead">{e(desc)}</p><p class="muted">Wczytywanie karty mieszkania…</p></div></section>')
    p = p.replace('<section class="u-hero"><div class="wrap"><p class="muted">Wczytywanie karty mieszkania…</p></div></section>', static, 1)
    open(f'm/{i}.html', 'w', encoding='utf-8').write('<!-- plik generowany: tools/seo-lokale.py (nie edytuj ręcznie) -->\n' + p)

# sitemap: strony główne + karty lokali (pl /nowa i en /en, z parami hreflang)
pages = ['', 'budynek.html', 'makieta.html', 'manifest.html', 'porownaj.html'] + [f'm/{u["id"]}.html' for u in units]
rows = []
for pg in pages:
    pl, en = f'{CANON}/{pg}', f'{BASE}/en/{pg}'
    alt = (f'<xhtml:link rel="alternate" hreflang="pl" href="{pl}"/><xhtml:link rel="alternate" hreflang="en" href="{en}"/>'
           f'<xhtml:link rel="alternate" hreflang="x-default" href="{pl}"/>')
    for loc in (pl, en):
        rows.append(f'  <url><loc>{loc}</loc><lastmod>{today}</lastmod>{alt}</url>')
open('sitemap.xml', 'w', encoding='utf-8').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
                                                 + '\n'.join(rows) + '\n</urlset>\n')
print(len(units), 'stron lokali,', len(rows), 'adresów w mapie strony')
