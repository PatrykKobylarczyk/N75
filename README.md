# N75 · Narutowicza 75, Łódź

Strona inwestycji mieszkaniowej N75. „Przestrzeń w dobrym kierunku”.

Statyczna strona (HTML, CSS, czysty JavaScript), bez kroku budowania. Działa po otwarciu `index.html`
w przeglądarce i na każdym hostingu statycznym (GitHub Pages, Netlify, Vercel, zwykły serwer).

## Uruchomienie lokalnie

```bash
python3 -m http.server 8000
# potem http://localhost:8000
```

## Struktura

```
index.html              Pusta strona pod adresem głównym
start.html              Cała strona (sekcje 01–07) – adres /stara/ (wygląd obecny) i /nowa/ (koncepcja 03b), patrz vercel.json
manifest.html           Podstrona „Manifest” (pozycja 00 w menu)
assets/js/page.js       Skrypt podstron: menu, animacje, galeria
assets/css/style.css    Style: tokeny kolorów, typografia, układ, responsywność
assets/js/main.js       Menu, animacje, galeria, wyszukiwarka i makieta, formularz
assets/js/plan.js       Interaktywny rzut piętra: obrysy lokali, podświetlenie, przybliżenie lokalu
assets/js/consent.js    Baner cookies, Google Consent Mode v2, Google Tag Manager (ID na górze pliku), zdarzenia konwersji, źródło wejścia (UTM)
assets/fonts/           Jost i Nunito Sans hostowane lokalnie (zamiast Google Fonts)
assets/vendor/leaflet/  Leaflet 1.9.4 (mapa) hostowany lokalnie
404.html                Strona błędu 404 (Vercel podaje ją dla nieistniejących adresów)
zrodla/narzedzia/ustaw_domene.py  Przełącza adres strony (canonical, OG, sitemap, robots) np. na https://n75.pl/
assets/js/extras.js     Ulubione, pasek kontaktu na telefonie, płynne przewijanie kółkiem, animacje numerów (wszystkie strony)
assets/js/porownaj.js   Strona porównania lokali
assets/js/dziennik.js   Wpisy dziennika budowy (sekcja ukryta, gdy pusto)
assets/js/units.js      Dane lokali (PRZYKŁADOWE, do podmiany)
assets/img/plany/       Oczyszczone rzuty pięter (bez osi, wymiarów i opisów); pietro-0.webp to parter
zrodla/rzuty/           Rzuty źródłowe (PDF) i skrypt czyszczący rzut parteru (oczysc_rzut.py)
assets/video/           Film w hero: n75-hero-film-hq6.mp4 (1080p, jeden plik dla wszystkich ekranów); n75-hero.mp4 to dawny, nieużywany film
assets/img/logo-n75.svg Logo N75 (wektor; na stronie jako <symbol>, kolor przez currentColor)
assets/img/             Wizualizacje w WebP (pełne i *-sm do miniatur) + zbliżenia materiałów
PLACEHOLDERS.md         Lista treści i danych do uzupełnienia
```

## Kierunek wizualny

- Paleta: kremowy papier `#f7f3ec`, brąz/złoto `#9c7149`, ciemny orzech `#221d18`.
- Typografia wg wytycznych: Futura PT (nagłówki wersalikami 400, etykiety i śródtytuły 500, numeracja) oraz Avenir Next 400 (tekst #44423F, podpisy, cytaty). Gdy kroje nie są zainstalowane, strona używa darmowych zamienników Jost i Nunito Sans. Logo N75 jest w SVG.
- Numerowane sekcje 01–07 z cienkimi liniami, jak w prezentacji strategii.
- Motyw okręgu z drzwi wejściowych i lastryka: kropki osi czasu, usługi, numeracja.

## Sekcje

| Nr | Sekcja | Zawartość |
|---|---|---|
| | Hero | Film w pętli, bez dźwięku (ok. 24 s, slow motion): przelot nad parkiem od zmierzchu do dnia → spacer w atrium → basen → jacuzzi → sauna, przejścia przez wygaszenie; plakat assets/img/hero-film-poster.webp; przy „ogranicz ruch” stoi na plakacie |
| | Modernizm to… | szkic ołówkiem: po wejściu na ekran kreski bryły rysują się jedna po drugiej (assets/img/szkic-modernizm.svg) |
| | Menu | Wysuwany panel z prawej (hamburger) na wszystkich ekranach |
| 01 | Inwestycja | Misja, zdjęcie budynku i sąsiedztwa, liczby |
| 02 | Architektura | Slider wizualizacji (co 3 s albo ręcznie), cytat, materiały, detale / dostępność / garaż |
| 03 | Wnętrza | Foyer, korytarze, klatka (karuzela) |
| 04 | Udogodnienia | Wellness i longevity: basen, jacuzzi i wellness (z sauną), siłownia, atrium; każde ze sliderem zdjęć i opisem |
| 05 | Mieszkania | Panoramiczny slider wnętrz mieszkań, makieta budynku (piętro → rzut z podświetlanymi lokalami → przybliżony rzut wybranego lokalu; parter z lokalami usługowymi U.0.1–U.0.3) i wyszukiwarka |
| 06 | Lokalizacja | Adres, rozwijane kategorie sąsiedztwa („Odkryj”), mapa OpenStreetMap |
| 07 | Zespół | Inwestor, architekci, kuratorka |
| | Harmonogram | Oś czasu budowy |
| 08 | Kontakt | Formularz zapytania (bez backendu), biuro sprzedaży, dane inwestora |

Podstrony: `budynek.html` (adres, architektura, udogodnienia, sąsiedztwo z „Odkryj +”), `porownaj.html` (ulubione i porównanie 2–3 lokali), `manifest.html` (sam tekst) i `mieszkanie.html?id=M1.01` (karta mieszkania, `assets/js/unit.js`: przybliżony rzut lokalu z przełącznikiem na całe piętro, pomieszczenia, cena, historia ceny, druk). Przycisk „Zapytaj o ten lokal” prowadzi do `index.html?lokal=ID#kontakt` i wybiera lokal w formularzu.

## Dane lokali

`assets/js/units.js` ustawia `window.N75_UNITS`: tablicę obiektów
`{ id, floor, levels, rooms, area, shape, label, roomsList, price, status, history }`.
Powierzchnie i ceny brutto z cennika z 15.09.2026, pomieszczenia z rzutów projektu budowlanego. `shape` to obrys lokalu na każdej kondygnacji w pikselach rzutu `assets/img/plany/pietro-N.webp` (1504×1925), `label` to punkt podpisu.
Lokale usługowe z parteru są w osobnej tablicy `window.N75_USLUGI` (ten sam plik), bez pokoi. Są na liście wyszukiwarki (piętro „Parter”, kafel z wycinkiem rzutu `lokale/U.0.N-0-sm.webp`) i prowadzą do formularza kontaktowego; nie mają karty ani ulubionych.
Statusy: `wolne`, `rezerwacja`, `sprzedane`. Ceny i powierzchnie aktualizuje się z cennika (xls/xlsx z arkuszem „cennik”):
`python3 zrodla/cennik/aktualizuj_ceny.py cennik_DD.MM.RRRR.xls` (opcja `--sprawdz` pokazuje tylko różnice). Skrypt dopisuje zmiany cen do `history`. Samego cennika nie dodajemy do repo: zawiera rabaty, marże i ceny netto.

## CRM sprzedaży (uniqum-crm)

Połączenie ze wspólnym CRM N75 i Łąkowej 12 (repozytorium `fbojdo/uniqum-crm`) konfiguruje się w jednym pliku: `assets/js/crm.js`.

- **Włączenie**: wpisz adres wdrożonego CRM w `URL` i ustaw `ENABLED: true`. Do tego czasu strona działa jak dotąd.
  Test bez publikacji: wejdź na stronę z `?crm=test` (zgłoszenia trafią do CRM ze źródłem „(TEST)”), wyłączenie: `?crm=off`.
- **Formularze** (`assets/js/extras.js`): każde zgłoszenie idzie e-mailem (FormSubmit), a kopia do CRM (`/api/lead`) z UTM, gclid i fbclid
  z pierwszego wejścia w wizycie. Formularze N75 zbierają tylko zgodę na odpowiedź, więc CRM nie wysyła tych leadów jako konwersji do Meta/Google.
- **Cennik**: zaraz po `units.js` CRM nadpisuje ceny, statusy (`wolne` / `rezerwacja` / `sprzedane`) i historię cen danymi z zakładki Lokale
  (`/api/units?p=N75&format=js`). Gdy CRM nie odpowie, zostają ceny z `units.js`.
- **dane.gov.pl**: na Vercelu tej strony ustaw `N75_PRICES_URL=<adres CRM>/api/public/n75/ceny`, wtedy pliki `/dane-gov/…` powstają z cen i historii z CRM
  (szczegóły: `docs/dane-gov.md`). Bez tej zmiennej źródłem zostaje `units.js`.
- **CRM → strona**: w CRM, w zmiennej `ALLOWED_ORIGINS`, musi być domena tej strony (np. `https://n75.vercel.app,https://n75.pl`).

## Start produkcyjny: pomiar, zgody, domena

- **Google Tag Manager**: wpisz ID kontenera w `assets/js/consent.js` (`var GTM_ID = 'GTM-…'`). GTM ładuje się dopiero po zgodzie
  na analitykę lub marketing (Consent Mode v2, tryb podstawowy). GA4, Microsoft Clarity, Google Ads i Meta Pixel ustawia się w GTM.
- **Zdarzenia w `dataLayer`** (wyzwalacze w GTM): `generate_lead` (udana wysyłka formularza, `form_name`, `unit_id`), `click_tel`,
  `click_email`, `download_katalog` (`link_location`), `view_unit` (`unit_id`, `rooms`, `area`, `floor`, `price`), `add_favorite`,
  `n75_consent`. Konwersja główna: `generate_lead`; dodatkowe: `click_tel`, `click_email`.
- **Źródło leada**: każde zgłoszenie z formularza ma pole „Źródło” (utm_source / medium / campaign, gclid, fbclid albo strona
  odsyłająca, plus strona wejścia). Linki w kampaniach oznaczaj parametrami UTM.
- **Ustawienia cookies**: link w stopce każdej strony (`data-cookie-settings`) otwiera baner ponownie.
- **Domena**: `python3 zrodla/narzedzia/ustaw_domene.py https://n75.pl/` przepina canonical, OG, dane strukturalne, sitemap i robots.
- **Nagłówki** (`vercel.json`): HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy; `noindex` dla `/nowa/`, `/podglad/`, `/zrodla/`.
- **Film w hero**: na ekranach do 900 px `n75-hero-film-720.mp4` (4 MB), na większych `n75-hero-film-hq6.mp4` (16 MB).

## Katalog i karty PDF

- **Karty mieszkań i rzuty pięter (PDF)**: odświeżają się same po każdej zmianie `assets/js/units.js`, kart lub rzutów (automat `.github/workflows/pdf.yml`). Ręcznie: `python3 tools/serwer.py` i `node tools/karty-pdf.js http://127.0.0.1:8768/nowa`, `node tools/rzuty-pdf.js http://127.0.0.1:8768/nowa`.
- **Katalog**: `python3 zrodla/katalog/aktualizuj_katalog.py` odświeża strony 2, 28 i 30–35 w `assets/N75_katalog.pdf` z `units.js` i rzutów.

## Strony mieszkań dla wyszukiwarek
Po każdej zmianie `assets/js/units.js` albo `mieszkanie.html` uruchom `python3 tools/seo-lokale.py` – odświeża `m/<ID>.html` (tytuł, opis, adres kanoniczny, podgląd linku, dane schema.org), obrazki podglądu `assets/img/og/` i `sitemap.xml`.
