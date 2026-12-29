"""Podmienia na ostatniej stronie assets/N75_katalog.pdf adres e-mail, adres strony i kod QR. Reszta katalogu zostaje bez zmian.
Użycie (z katalogu głównego repo): python3 zrodla/katalog/ostatnia_strona.py
Wymaga: pikepdf, numpy, segno, google-chrome albo chromium (CHROME=ścieżka)."""
import os, re, subprocess, sys, tempfile
import numpy as np, pikepdf, segno
MAIL, WWW, QR = 'mieszkania@uniqum.pl', 'uniqum.pl/n75', 'https://www.uniqum.pl/n75'   # uniqum.pl/n75 przekierowuje na aktualną stronę N75
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(ROOT)
PDF = 'assets/N75_katalog.pdf'; H = 594.96
# prostokąty w punktach od lewego górnego rogu strony: stary e-mail, stary adres strony
AREAS = [(410, 143, 540, 166), (120, 516, 190, 530)]
pdf = pikepdf.open(PDF, allow_overwriting_input=True); pg = pdf.pages[-1]
xo = pg.Resources.XObject; form = xo[list(xo.keys())[0]]
M = lambda a: np.array([[a[0], a[1], 0], [a[2], a[3], 0], [a[4], a[5], 1]], float)
base = np.eye(3)
stack = []
for a, o in pikepdf.parse_content_stream(pg):   # przekształcenie, z którym rysowana jest treść strony
    if str(o) == 'q': stack.append(base)
    elif str(o) == 'Q': base = stack.pop()
    elif str(o) == 'cm': base = M(a) @ base
    elif str(o) == 'Do': break
if '/Matrix' in form: base = M(form.Matrix) @ base
st, C, T, L, out, cut = [], base, np.eye(3), np.eye(3), [], 0
for a, o in pikepdf.parse_content_stream(form):
    s = str(o)
    if s == 'q': st.append(C)
    elif s == 'Q': C = st.pop()
    elif s == 'cm': C = M(a) @ C
    elif s == 'BT': T = L = np.eye(3)
    elif s == 'Tm': T = L = M(a)
    elif s in ('Td', 'TD'): T = L = M([1, 0, 0, 1, a[0], a[1]]) @ L
    elif s in ('Tj', 'TJ'):
        P = T @ C; x, y = P[2][0], H - P[2][1]
        if any(x0 - 2 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in AREAS): cut += 1; continue
    out.append((a, o))
print('usunięte napisy:', cut)
if not cut: sys.exit('Nie znaleziono starych napisów – nic nie zmieniam.')
form.write(pikepdf.unparse_content_stream(out))
t = tempfile.mkdtemp(); F = 'file://' + ROOT + '/assets/fonts/'
svg = segno.make(QR, error='m').svg_inline(border=0, dark='#171310', light=None, omitsize=True)
open(t + '/a.html', 'w', encoding='utf8').write(f'''<!doctype html><meta charset="utf-8"><style>@font-face{{font-family:J;src:url({F}jost-latin-wght-normal.woff2);font-weight:100 900}}@font-face{{font-family:N;src:url({F}nunito-sans-latin-opsz-normal.woff2);font-weight:200 1000}}
@page{{size:841.92pt 594.96pt;margin:0}}body{{margin:0;background:transparent}}p,div{{position:absolute;margin:0;white-space:nowrap;line-height:1}}</style>
<p style="left:413pt;top:145.5pt;font:300 16.4pt J;line-height:1;color:#f5efe6">{MAIL}</p><p style="left:124.7pt;top:520.6pt;font:400 7.4pt N;line-height:1;color:#c9a27e;letter-spacing:.03em">{WWW}</p>
<div style="left:45.3pt;top:482.2pt;width:62.8pt;height:62.4pt;background:#f7f2ea"></div><div style="left:50pt;top:486.6pt;width:53.6pt;height:53.6pt">{svg.replace('<svg','<svg style="width:53.6pt;height:53.6pt;display:block"')}</div>''')
chrome = os.environ.get('CHROME', 'google-chrome')
subprocess.run([chrome, '--headless', '--no-sandbox', '--allow-file-access-from-files', '--no-pdf-header-footer', '--virtual-time-budget=3000', '--print-to-pdf=' + t + '/a.pdf', 'file://' + t + '/a.html'], check=True, capture_output=True)
ov = pikepdf.open(t + '/a.pdf'); assert len(ov.pages) == 1
pg.add_overlay(ov.pages[0]); pdf.save(PDF)
