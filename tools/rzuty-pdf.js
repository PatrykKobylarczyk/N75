// Generuje rzuty pięter N75 w PDF (A4) do assets/karty/N75_Rzut_pietro-N.pdf. Na GitHubie robi to samo automat .github/workflows/pdf.yml po każdej zmianie danych lokali:
//   node tools/rzuty-pdf.js http://localhost:8768/nowa
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const base = process.argv[2] || 'http://localhost:8768/nowa', out = path.join(__dirname, '../assets/karty'); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  for (const f of [1, 2, 3, 4, 5, 6, 7]) {
    await p.goto(base + '/rzut-pietra.html?f=' + f, { waitUntil: 'load' });
    await p.waitForSelector('html.rp-ready', { state: 'attached', timeout: 20000 });
    await p.pdf({ path: path.join(out, 'N75_Rzut_pietro-' + f + '.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
    process.stdout.write(f + ' ');
  }
  await b.close(); console.log('');
})();
