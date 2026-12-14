"""Eksport geometrii modelu 3D mieszkania (ten sam, co na stronie) do pliku JSON dla Blendera.

Uruchamia lokalny serwer z katalogiem repozytorium, otwiera stronę w Chromium (Playwright)
i zapisuje wynik N75Doll._model(dane) – trójkąty, kolory, materiały, pomieszczenia, przeszkody.

Użycie (z katalogu repozytorium):
  python3 tools/render3d/eksport_modelu.py M4.03 /tmp/M4.03-mesh.json
Wymaga: pip install playwright && python3 -m playwright install chromium
"""
import sys, json, threading, http.server, functools, asyncio, os
from playwright.async_api import async_playwright

uid, out = sys.argv[1], sys.argv[2]
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/mieszkanie.html?id=%s' % (srv.server_address[1], uid)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(url, wait_until='load')
        r = await pg.evaluate("""id => fetch('assets/data/3d/' + id + '.json').then(r => r.json()).then(d => { const m = N75Doll._model(d, 0);
          const pack = M => ({ p: Array.from(M.p, v => +v.toFixed(4)), n: Array.from(M.n, v => +v.toFixed(3)), c: Array.from(M.c, v => +(+v).toFixed(3)), m: Array.from(M.m) });
          return { M: pack(m.M), G: pack(m.G), box: m.box, walk: { floors: m.walk.floors, block: m.walk.block } }; })""", uid)
        json.dump(r, open(out, 'w'))
        print('zapisano', out, 'trójkąty:', len(r['M']['p']) // 9)
        await b.close()
asyncio.run(main()); srv.shutdown()
