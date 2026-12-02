// Generuje karty mieszkań N75 w PDF (A4) do assets/karty/ – uruchom po zmianie danych lokali:
//   node tools/karty-pdf.js http://localhost:8768/nowa   (adres serwera z tą stroną; domyślnie jak obok)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const base = process.argv[2] || 'http://localhost:8768/nowa', only = process.argv[3];
  const src = fs.readFileSync(path.join(__dirname, '../assets/js/units.js'), 'utf8');
  const ids = [...src.matchAll(/"id":\s*"([^"]+)"/g)].map(m => m[1]).filter((v, i, a) => a.indexOf(v) === i && (!only || v === only));
  const out = path.join(__dirname, '../assets/karty'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  for (const id of ids) {
    await p.goto(base + '/karta.html?id=' + encodeURIComponent(id), { waitUntil: 'load' });
    try { await p.waitForSelector('html.kc-ready', { state: 'attached', timeout: 15000 }); } catch (e) { continue; }   // nie-mieszkanie (np. lokal usługowy) – pomijamy
    await p.pdf({ path: path.join(out, 'N75_Mieszkanie_' + id + '.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
    process.stdout.write(id + ' ');
  }
  await b.close(); console.log('\n' + ids.length + ' kart');
})();
