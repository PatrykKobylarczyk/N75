# Rzuty na stronę z plików DWG

Rzuty kondygnacji (`assets/img/plany/`) i lokali (`assets/img/plany/lokale/`) wygenerowano z projektu technicznego
Design Lab, wydanie REW0 z 21.12.2026 (arkusze N75A-PT-AR-100…108). Plików DWG nie ma w repozytorium.

1. `conv.mjs` – DWG → JSON (biblioteka `@mlightcad/libredwg-web`), 2. `r0.py` – wyciąga geometrię,
3. `units.py KATALOG` – piętra 1–7, lokale i `meta.json` (obrysy, podpisy, kadry do `units.js`), 4. `ground.py KATALOG` – parter i garaż.
Ścieżki robocze w skryptach (`/home/claude/...`) trzeba dostosować. `zestawienie.json` to tabele powierzchni z arkuszy.
