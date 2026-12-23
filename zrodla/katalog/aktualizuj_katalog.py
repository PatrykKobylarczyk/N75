"""Odświeża w assets/N75_katalog.pdf strony z danymi mieszkań (2, 28, 30, 31–35) na podstawie assets/js/units.js
i rzutów assets/img/plany/lokale/. Pozostałe strony katalogu zostają bez zmian.

Użycie (z katalogu głównego repo): python3 zrodla/katalog/aktualizuj_katalog.py
Wymaga: pikepdf, numpy, pillow, node + playwright (chromium)."""
import base64, io, json, os, re, shutil, subprocess, tempfile
import numpy as np
import pikepdf
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
PDF = 'assets/N75_katalog.pdf'
U = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require("./assets/js/units.js");console.log(JSON.stringify(window.N75_UNITS))'], text=True))
BY = {u['id']: u for u in U}
fa = lambda v: ('%.2f' % v).replace('.', ',')
tmp = tempfile.mkdtemp()

# --- strony 31–35: karty typów
TYPES = [
  ('A', 'studio', 'Kompaktowe studio', 'Otwarty salon z aneksem kuchennym i łazienką – mądrze rozplanowane 33 m² w sercu miasta.', 'M1.02', 'M2.02, M3.02, M4.02'),
  ('B', '2 pokoje', 'Dwa pokoje', 'Salon z aneksem i osobna sypialnia. Układ, który sprawdza się na co dzień i jako inwestycja.', 'M1.05', 'M2.05, M3.05, M4.05'),
  ('C', '3 pokoje', 'Rodzinne trzy pokoje', 'Czterdziestometrowy salon z aneksem, dwie sypialnie i przestronna komunikacja.', 'M2.03', 'M1.03, M3.03, M4.03'),
  ('D', '4 pokoje', 'Apartament z oddechem', 'Trzy sypialnie, dwie łazienki, pralnia i salon o powierzchni ponad 40 m².', 'M5.02', None),
  ('E', 'penthouse', 'Dwupoziomowy penthouse', 'Dwie kondygnacje: salon o powierzchni blisko 68 m², trzy pokoje, garderoba i prywatna sauna.', 'M6.01', None)]
def tint(m):   # tło rzutu → kolor panelu, żeby nie było widać krawędzi obrazu
    c = np.asarray(m, float); v, n = np.unique(c.reshape(-1, 3)[::7], axis=0, return_counts=True); bg = v[n.argmax()]
    return Image.fromarray(np.clip(c * (np.array([240, 233, 223]) / bg), 0, 255).astype('uint8'))
def img(uid, l):
    m = Image.open('assets/img/plany/lokale/%s-%d.webp' % (uid, l)).convert('RGB'); m.thumbnail((1700, 1700)); m = tint(m)
    b = io.BytesIO(); m.save(b, 'JPEG', quality=90); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
pages = ''
for n, (lt, kind, title, text, uid, sim) in enumerate(TYPES):
    u = BY[uid]; two = len(u['levels']) > 1; x = 561.3 if two else 538.6
    figs = ''.join('<figure><img src="%s">%s</figure>' % (img(uid, l), '<figcaption>%s</figcaption>' % ('poziom dolny' if i == 0 else 'poziom górny') if two else '') for i, l in enumerate(u['levels']))
    rows = ''.join('<tr><td>%s<td>%s m²' % (r[1], fa(r[2])) for r in u['roomsList'])
    pages += f'''<section><div class="left" style="width:{x-34:.1f}pt"><div class="lt">{lt}</div><div class="figs{' two' if two else ''}">{figs}</div></div>
<div class="right" style="left:{x}pt"><p class="kick"><i></i>Typ {lt} · {kind}</p><h2>{title}</h2><p class="tx">{text}</p><div class="hr"></div>
<div class="big">{fa(u['area'])}<small> m²</small></div><div class="kv"><div><span>Lokal</span>{uid}</div><div><span>Piętro</span>{'–'.join(str(l) for l in u['levels'])}</div><div><span>Pokoje</span>{u['rooms']}</div></div>
<table class="{'many' if two else ''}">{rows}</table>{'<p class="sim">Podobny układ: %s.</p>' % sim if sim else ''}</div>
<div class="ft" style="left:{x}pt"><span>N75 — Narutowicza 75A, Łódź</span><span>06 · Mieszkania<b>{31+n}</b></span></div></section>'''
html = '''<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="file://%s/assets/fonts/fonts.css"><style>
@page{size:841.92pt 594.96pt;margin:0}*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Nunito Sans';color:#44423f;-webkit-print-color-adjust:exact}
section{position:relative;width:841.92pt;height:594.96pt;background:#f7f3ec;overflow:hidden;break-after:page}section:last-child{break-after:auto}
.left{position:absolute;inset:0 auto 0 0;background:#f0e9df}.lt{position:absolute;left:45.4pt;top:28pt;font:200 110pt/1 Jost;color:#d9bf9f}
.figs{position:absolute;left:45pt;right:34pt;top:122pt;bottom:52pt;display:flex;gap:16pt;align-items:center;justify-content:center}
figure{flex:1 1 0;min-width:0;height:100%%;display:flex;flex-direction:column;align-items:center;justify-content:center}figure img{max-width:100%%;max-height:100%%;min-height:0;display:block}.two{left:30pt;right:18pt;gap:8pt}
figcaption{font:400 5.8pt Jost;letter-spacing:.22em;text-transform:uppercase;color:#857b6f;margin-top:12pt}
.right{position:absolute;right:45.4pt;top:51pt}.kick{font:500 6.6pt/8pt Jost;letter-spacing:.3em;text-transform:uppercase;color:#9c7149;display:flex;align-items:center;gap:9.5pt}.kick i{width:26pt;height:.75pt;background:#9c7149}
h2{font:300 19pt/19.5pt Jost;text-transform:uppercase;color:#242321;margin-top:18pt}.tx{font-size:8.6pt;line-height:13pt;margin-top:17pt}.hr{height:1pt;background:#242321;margin:14pt 0 8pt}
.big{font:200 34pt/38pt Jost;color:#9c7149}.big small{font-weight:400;font-size:11pt}.kv{display:grid;grid-template-columns:repeat(3,1fr);font:400 11pt Jost;color:#242321;margin-top:6pt;padding-bottom:12pt;border-bottom:.6pt solid #d9cfc1}.kv span{display:block;font-size:5.6pt;letter-spacing:.2em;text-transform:uppercase;color:#857b6f;margin-bottom:3pt}
table{width:100%%;border-collapse:collapse;margin-top:10pt;font-size:7.2pt}td{padding:4.4pt 0;border-bottom:.6pt solid #d9cfc1}td+td{text-align:right;font-family:Jost;color:#242321;white-space:nowrap}.many td{padding:3.1pt 0}
.sim{font-size:7pt;color:#857b6f;margin-top:12pt}.ft{position:absolute;right:45.4pt;top:562pt;display:flex;justify-content:space-between;align-items:baseline;font:400 5.6pt Jost;letter-spacing:.24em;text-transform:uppercase;color:#857b6f}.ft b{font-weight:400;font-size:7.5pt;letter-spacing:.05em;color:#9c7149;margin-left:14pt}
</style>%s''' % (ROOT, pages)
h = os.path.join(tmp, 's.html'); out = os.path.join(tmp, 's.pdf'); open(h, 'w', encoding='utf-8').write(html)
js = "const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage();await p.goto('file://%s');await p.evaluate(()=>document.fonts.ready);await p.pdf({path:'%s',printBackground:true,preferCSSPageSize:true});await b.close()})()" % (h, out)
env = dict(os.environ); env.setdefault('NODE_PATH', subprocess.check_output(['npm', 'root', '-g'], text=True).strip())
subprocess.run(['node', '-e', js], check=True, env=env)

# --- strony 2, 28, 30: podmiana cyfr w treści strony (bez ruszania tła, zdjęć i reszty tekstu).
# W krojach katalogu znak cyfry c ma kod 0x6a + c; grupy cyfr czytamy w kolejności rysowania.
def fix(raw):   # pierwotny katalog ma w krojach strumienie zapisane wprost w słowniku (niezgodnie z PDF) → osobne obiekty
    n = max(int(m) for m in re.findall(rb'\n(\d+) 0 obj', raw)); extra = []
    def sub(m):
        nonlocal n; n += 1; L = int(m[3]); extra.append(b'%d 0 obj\n<<\n%s\n>>\nstream\n%s\nendstream\nendobj\n' % (n, m[2], m[4])); assert len(m[4]) == L, (len(m[4]), L)
        return m[1] + b' %d 0 R' % n
    raw = re.sub(rb'(\n/g\w+) <<\n((?:/Filter /FlateDecode\n)?/Length (\d+))\n>>\nstream\n(.*?)\nendstream', sub, raw, flags=re.S)
    if extra: k = raw.rindex(b'\nxref'); raw = raw[:k + 1] + b''.join(extra) + raw[k + 1:]; print('naprawione znaki krojów:', len(extra))
    return raw
pdf = pikepdf.open(io.BytesIO(fix(open(PDF, 'rb').read())))
def digits(page, pick):   # pick(y, x) -> czy operator Tj należy do edytowanego obszaru; zwraca listę napisów z pozycjami operatorów
    xo = pdf.pages[page - 1].obj.Resources.XObject; form = xo[list(xo.keys())[0]]
    ops = list(pikepdf.parse_content_stream(form)); st, C, T, runs, last, font = [], np.eye(3), np.eye(3), [], None, None
    M = lambda a: np.array([[a[0], a[1], 0], [a[2], a[3], 0], [a[4], a[5], 1]], float)
    for i, (a, o) in enumerate(ops):
        o = str(o)
        if o == 'q': st.append(C)
        elif o == 'Q': C = st.pop()
        elif o == 'cm': C = M(a) @ C
        elif o == 'Tm': T = M(a)
        elif o == 'Tf': font = str(a[0])
        elif o == 'Tj':
            q = T @ C; key = (round(q[2, 0] * .24, 1), round(q[2, 1] * .24, 1)); c = bytes(a[0])
            if pick(*key) and len(c) == 1 and 0x6a <= c[0] <= 0x73: 
                if last != key: runs.append([key, font, []]); last = key
                runs[-1][2].append((i, str(c[0] - 0x6a)))
    return form, ops, runs
def put(form, ops, run, text):
    old = ''.join(d for _, d in run[2]); procs = form.Resources.Font[run[1]]
    assert len(old) == len(text), (old, text)
    def have(font):   # kody znaków, które krój naprawdę zawiera (/g0 = pusty znak)
        r, k = set(), 0
        for e in font.Encoding.Differences:
            if isinstance(e, pikepdf.Name): r.update([k] if str(e) != '/g0' else []); k += 1
            else: k = int(e)
        return r
    own = have(procs) if run[1] != '/FZ' else have(SPARE); size = next(a[1] for a, o in reversed(ops[:run[2][0][0]]) if str(o) == 'Tf')
    for (i, d), n in reversed(list(zip(run[2], text))):
        c = 0x6a + int(n); tj = ([pikepdf.String(bytes([c]))], pikepdf.Operator('Tj'))
        if c in own: ops[i] = tj; continue
        other = SPARE; assert c in have(other), ('brak cyfry w kroju', n)   # cyfry nie ma w tym kroju: bierzemy ją z drugiego osadzonego Jost
        form.Resources.Font['/FZ'] = other
        ops[i:i + 1] = [([pikepdf.Name('/FZ'), size], pikepdf.Operator('Tf')), tj, ([pikepdf.Name(run[1]), size], pikepdf.Operator('Tf'))]
def save(form, ops): form.write(pikepdf.unparse_content_stream(ops))
SPARE = next(iter(pdf.pages[22].obj.Resources.XObject.values())).Resources.Font['/F280']   # ten sam krój z kompletem cyfr (str. 23)
a = sorted(u['area'] for u in U); lo, hi = round(a[0]), round(a[-1])
f, o, r = digits(2, lambda x, y: abs(x - 479.4) < 1 and abs(y - 335.2) < 1); put(f, o, r[0], '%d%d' % (lo, hi)); save(f, o)
f, o, r = digits(28, lambda x, y: abs(y - 542.2) < 1); put(f, o, r[0], '%d%d%d' % (len(U), lo, hi)); save(f, o)
f, o, r = digits(30, lambda x, y: 205 < y < 365 and x > 200)
for k in reversed(range(5)):
    g = sorted(u['area'] for u in U if u['rooms'] == k + 1); q = [round(g[0]), round(g[-1])]
    put(f, o, r[2 * k + 1], ''.join(map(str, q[:1] if q[0] == q[1] else q))); put(f, o, r[2 * k], str(len(g)))
save(f, o)
new = pikepdf.open(out); assert len(new.pages) == 5 and len(pdf.pages) == 38
for i in range(5): pdf.pages[30 + i] = new.pages[i]
res = os.path.join(tmp, 'k.pdf'); pdf.save(res); pdf.close(); shutil.copy(res, PDF)
print('Gotowe:', PDF, os.path.getsize(PDF))
