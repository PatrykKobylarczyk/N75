/* Karta mieszkania: mieszkanie.html?id=M1.01. Dane z assets/js/units.js. */
(function () {
  'use strict';
  var NOP = document.documentElement.hasAttribute('data-bez-cen');   // wersja bez cennika
  var root = document.getElementById('unit-root');
  var units = window.N75_UNITS || [];
  var um = document.querySelector('meta[name=n75-unit]');   // strona m/<ID>.html (dla wyszukiwarek) albo mieszkanie.html?id=<ID>
  var id = new URLSearchParams(location.search).get('id') || (um && um.content);
  var u = units.filter(function (x) { return x.id === id; })[0];
  var fmt = new Intl.NumberFormat('pl-PL');
  var fmtA = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var STATUS = { wolne: 'Wolne', rezerwacja: 'Rezerwacja', sprzedane: 'Sprzedane' };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var card = function (x) { return 'm/' + encodeURIComponent(x.id) + '.html'; };
  // widok z okien: kierunek okien z modelu 3D (północ – park, wnętrze kwartału – patio, południe – planowany skwer)
  var VIEWS = {"M1.01": ["park im. Staszica"], "M1.02": ["park im. Staszica"], "M1.03": ["park im. Staszica", "zabudowa miejska od zachodu"], "M1.04": ["zabudowa miejska od zachodu"], "M1.05": ["zabudowa miejska od zachodu"], "M1.06": ["planowany skwer", "zabudowa miejska od zachodu"], "M1.07": ["planowany skwer"], "M1.08": ["planowany skwer"], "M2.01": ["park im. Staszica", "zielone patio"], "M2.02": ["park im. Staszica"], "M2.03": ["park im. Staszica", "zabudowa miejska od zachodu"], "M2.04": ["zabudowa miejska od zachodu"], "M2.05": ["zabudowa miejska od zachodu"], "M2.06": ["planowany skwer", "zabudowa miejska od zachodu"], "M2.07": ["planowany skwer"], "M2.08": ["planowany skwer", "zabudowa miejska od wschodu"], "M2.09": ["zielone patio"], "M2.10": ["zielone patio"], "M2.11": ["zielone patio"], "M3.01": ["park im. Staszica", "zielone patio"], "M3.02": ["park im. Staszica"], "M3.03": ["park im. Staszica", "zabudowa miejska od zachodu"], "M3.04": ["zabudowa miejska od zachodu"], "M3.05": ["zabudowa miejska od zachodu"], "M3.06": ["planowany skwer", "zabudowa miejska od zachodu"], "M3.07": ["planowany skwer"], "M3.08": ["zielone patio", "planowany skwer"], "M3.09": ["zielone patio"], "M3.10": ["zielone patio"], "M4.01": ["park im. Staszica", "zielone patio"], "M4.02": ["park im. Staszica"], "M4.03": ["park im. Staszica", "zabudowa miejska od zachodu"], "M4.04": ["zabudowa miejska od zachodu"], "M4.05": ["zabudowa miejska od zachodu"], "M4.06": ["planowany skwer", "zabudowa miejska od zachodu"], "M4.07": ["planowany skwer"], "M4.08": ["zielone patio", "planowany skwer"], "M4.09": ["zielone patio"], "M4.10": ["zielone patio"], "M5.01": ["park im. Staszica", "zielone patio"], "M5.02": ["park im. Staszica", "zabudowa miejska od zachodu"], "M5.03": ["zabudowa miejska od zachodu"], "M5.04": ["planowany skwer", "zabudowa miejska od zachodu"], "M5.05": ["planowany skwer", "zabudowa miejska od wschodu"], "M5.06": ["zielone patio"], "M5.07": ["zielone patio"], "M6.01": ["park im. Staszica", "zielone patio"], "M6.02": ["park im. Staszica", "zielone patio"], "M6.03": ["planowany skwer", "zielone patio"], "M6.04": ["planowany skwer", "zielone patio"]};
  var TEL = '+48799278344', TEL_TXT = '+48 799 278 344', MAIL = 'mieszkania@uniqum.pl';

  if (!u) {
    root.innerHTML = '<section class="u-hero"><div class="wrap"><nav class="crumbs caps" aria-label="Ścieżka"><a href="index.html">N75</a><span>/</span><a href="index.html#mieszkania">Apartamenty</a></nav>' +
      '<h1 class="display u-title">Nie znaleziono lokalu</h1><p class="lead">Lokal ' + esc(id || '') + ' nie istnieje w&nbsp;ofercie N75.</p>' +
      '<a class="btn btn--solid caps" href="index.html#mieszkania">Odkryj apartamenty <span class="arrow"></span></a></div></section>';
    return;
  }

  document.title = 'Apartament ' + u.id + ' – ' + u.rooms + ' ' + (u.rooms === 1 ? 'pokój' : u.rooms < 5 ? 'pokoje' : 'pokoi') + ', ' + String(u.area).replace('.', ',') + ' m² · N75 Łódź';
  (function () {
    var d = 'Apartament ' + u.id + ' w N75, ul. Narutowicza 75, Łódź: ' + u.rooms + ' ' + (u.rooms === 1 ? 'pokój' : u.rooms < 5 ? 'pokoje' : 'pokoi') + ', ' + String(u.area).replace('.', ',') + ' m², piętro ' + u.floor + (VIEWS[u.id] && VIEWS[u.id].length ? ', widok: ' + VIEWS[u.id][0] : '') + '. Rzut, cena i historia ceny.';
    var m = document.querySelector('meta[name=description]'); if (m) m.setAttribute('content', d);
    var c = document.querySelector('link[rel=canonical]'); if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.appendChild(c); }
    c.href = 'https://n75.vercel.app/stara/m/' + encodeURIComponent(u.id) + '.html';
    if (!document.querySelector('script[type="application/ld+json"]')) {
    var ld = document.createElement('script'); ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Apartment', name: 'Apartament ' + u.id + ' – N75', url: c.href, numberOfRooms: u.rooms, floorLevel: String(u.floor),
      floorSize: { '@type': 'QuantitativeValue', value: u.area, unitCode: 'MTK' }, address: { '@type': 'PostalAddress', streetAddress: 'ul. Narutowicza 75', postalCode: '90-132', addressLocality: 'Łódź', addressCountry: 'PL' },
      offers: u.status === 'sprzedane' ? undefined : { '@type': 'Offer', price: u.price, priceCurrency: 'PLN', availability: u.status === 'wolne' ? 'https://schema.org/InStock' : 'https://schema.org/LimitedAvailability' } });
    document.head.appendChild(ld); }
    if (window.N75Track) window.N75Track('view_unit', { unit_id: u.id, rooms: u.rooms, area: u.area, floor: u.floor, price: u.status === 'sprzedane' ? null : u.price, status: u.status });
  })();
  var sold = u.status === 'sprzedane';
  var two = u.levels.length > 1;
  var floorTxt = two ? u.levels.join(' i ') + ' (dwupoziomowy)' : String(u.floor);
  var ppm = Math.round(u.price / u.area);
  var pokoje = u.rooms === 1 ? 'pokój' : (u.rooms < 5 ? 'pokoje' : 'pokoi');

  // pomieszczenia: w dwupoziomowych numeracja z rzutu obu kondygnacji
  var rooms = u.roomsList.map(function (r) {
    return '<tr><td>' + r[0] + '. ' + esc(r[1]) + '</td><td>' + fmtA.format(r[2]) + ' m²</td></tr>';
  }).join('');

  var hist = u.history.slice().reverse().map(function (h, i, arr) {
    var d = h[0].split('-'), prev = arr[i + 1];
    var ch = prev ? ((h[1] - prev[1]) / prev[1] * 100) : null;
    return '<tr><td>' + d[2] + '.' + d[1] + '.' + d[0] + '</td><td>' + fmt.format(Math.round(h[1] / u.area)) + ' zł</td><td>' + fmt.format(h[1]) + ' zł' +
      (ch !== null ? ' <small class="muted">(' + (ch > 0 ? '+' : '') + ch.toFixed(1).replace('.', ',') + '%)</small>' : '') + '</td></tr>';
  }).join('');

  var viz;
  // wizualizacja poglądowa, wspólna dla wszystkich mieszkań
  viz = ['assets/img/salon-m2-03.webp', 'Przykładowe wnętrze apartamentu w N75', 'Wizualizacja poglądowa'];

  var same = units.filter(function (x) { return x.floor === u.floor; });
  var i = same.indexOf(u), prev = same[i - 1], next = same[i + 1];

  var tabs = two ? '<div class="u-tabs" role="group" aria-label="Kondygnacja">' + u.levels.map(function (l, k) {
    return '<button type="button" data-level="' + l + '" aria-pressed="' + (k === 0) + '">Piętro ' + l + '</button>';
  }).join('') + '</div>' : '';

  var outd = u.outdoor || [], outA = outd.reduce(function (a, o) { return a + o[1]; }, 0);
  var outTxt = outd.length ? outd.map(function (o) { return esc(o[0]) + ' ' + (o[1] ? fmtA.format(o[1]) + '&nbsp;m²' : ''); }).join(' + ') : 'brak';
  var views = VIEWS[u.id] || [];
  var subj = encodeURIComponent('Apartament ' + u.id + ' – N75');
  var body = encodeURIComponent('Dzień dobry,\nproszę o kontakt w sprawie apartamentu ' + u.id + ' (' + fmtA.format(u.area) + ' m², piętro ' + u.floor + ').\n');
  // widok i światło – argument sprzedażowy: kompas z ekspozycją, opis światła i widoki z okien
  var DIRS = [['północ', 0, 'N', 'równe, rozproszone światło przez cały dzień – dobre do pracy i czytania'], ['wschód', 90, 'E', 'poranne słońce na dzień dobry'],
    ['południe', 180, 'S', 'najwięcej słońca w ciągu dnia'], ['zachód', 270, 'W', 'popołudniowe i wieczorne słońce, zachody słońca z okien']];
  var ori = String(u.orient || '').split(/,\s*/).filter(Boolean);
  var arc = function (a) { var r = 46, f = function (d) { var t = (d - 90) * Math.PI / 180; return (60 + r * Math.cos(t)).toFixed(1) + ' ' + (60 + r * Math.sin(t)).toFixed(1); }; return '<path d="M' + f(a - 38) + 'A' + r + ' ' + r + ' 0 0 1 ' + f(a + 38) + '"/>'; };
  var compass = '<svg class="u-compass" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="46" class="u-compass__ring"/><g class="u-compass__on">' +
    DIRS.filter(function (d) { return ori.indexOf(d[0]) >= 0; }).map(function (d) { return arc(d[1]); }).join('') + '</g>' +
    '<path d="M60 26L66 60L60 94L54 60Z" class="u-compass__needle"/><path d="M60 26L66 60H54Z" class="u-compass__n"/>' +
    DIRS.map(function (d) { var t = (d[1] - 90) * Math.PI / 180; return '<text x="' + (60 + 57 * Math.cos(t)).toFixed(1) + '" y="' + (60 + 57 * Math.sin(t) + 3.5).toFixed(1) + '" text-anchor="middle">' + ({ N: 'N', E: 'E', S: 'S', W: 'W' })[d[2]] + '</text>'; }).join('') + '</svg>';
  var park = views.some(function (v) { return /park/i.test(v); }), skwer = views.some(function (v) { return /skwer/i.test(v); });
  var light = DIRS.filter(function (d) { return ori.indexOf(d[0]) >= 0; }).map(function (d) { return '<li><span class="caps bronze">' + d[0] + '</span><span>' + d[3] + '</span></li>'; }).join('');
  var vlTxt = ori.length + (ori.length === 1 ? ' strona świata' : ' strony świata');
  // kadry wnętrz z renderu (assets/img/kadry/<ID>/kadr-N.webp) – lista nazw kadrów
  var KADRY = window.N75_KADRY || {};
  var nK = KADRY[u.id] ? KADRY[u.id].length : 0;
  var N2 = function (k) { k += nK ? 1 : 0; return (k < 10 ? '0' : '') + k; };
  var has360 = (window.N75_360 || []).indexOf(u.id) >= 0;
  // kalkulator: cena z miejscem postojowym i komórką + orientacyjna rata
  var calcBlock = (NOP || u.status === 'sprzedane') ? '' : '<section class="u-section u-calc"><div class="wrap">' +
    '<div class="sec-head"><span class="num">' + N2(2) + '</span><span class="line"></span><span class="caps">Kalkulator</span></div>' +
    '<div class="u-calc__grid"><form class="u-calc__in" id="u-calc" onsubmit="return false">' +
      '<label><span class="caps">Miejsce postojowe</span><select name="park"><option value="0">bez miejsca</option><option value="70000">w hali na parterze · 70 000 zł</option><option value="35000">na platformie w garażu · 35 000 zł</option><option value="10000">dla motocykla · 10 000 zł</option></select></label>' +
      '<label><span class="caps">Komórka lokatorska</span><select name="stor"><option value="0">bez komórki</option><option value="2">2 m² · 10 000 zł</option><option value="3">3 m² · 15 000 zł</option><option value="4">4 m² · 20 000 zł</option><option value="5">5 m² · 25 000 zł</option></select></label>' +
      '<label><span class="caps">Wkład własny <output name="ownO">20%</output></span><input type="range" name="own" min="10" max="80" step="5" value="20"></label>' +
      '<label><span class="caps">Okres kredytu <output name="yrsO">25 lat</output></span><input type="range" name="yrs" min="5" max="35" step="1" value="25"></label>' +
      '<label><span class="caps">Stopa bazowa <output name="baseO">3,88%</output></span><input type="range" name="base" min="1" max="8" step="0.01" value="3.88"></label>' +
      '<label><span class="caps">Marża banku <output name="marO">2,00%</output></span><input type="range" name="mar" min="0.8" max="4" step="0.05" value="2"></label>' +
      '<label><span class="caps">Rodzaj rat</span><select name="typ"><option value="r">raty równe</option><option value="m">raty malejące</option></select></label>' +
    '</form><div class="u-calc__out" aria-live="polite">' +
      '<div><small class="caps">Razem</small><b id="u-calc-total">—</b><span id="u-calc-parts"></span></div>' +
      '<div><small class="caps">Kredyt</small><b id="u-calc-loan">—</b><span id="u-calc-own"></span></div>' +
      '<div class="u-calc__rate"><small class="caps">Orientacyjna rata</small><b id="u-calc-rate">—</b><span id="u-calc-rtyp">miesięcznie, raty równe</span></div>' +
      '<dl class="u-calc__zal" id="u-calc-zal"></dl>' +
      '<p class="u-note">Wyliczenie orientacyjne, nie stanowi oferty kredytowej. Ostateczne warunki zależą od banku – chętnie polecimy sprawdzonego doradcę.</p>' +
    '</div></div></div></section>';
  var viewBlock = '<section class="u-section u-light"><div class="wrap">' +
    '<div class="sec-head"><span class="num">' + N2(1) + '</span><span class="line"></span><span class="caps">Widok i światło</span></div>' +
    '<div class="u-light__grid">' +
      '<div class="u-light__compass">' + compass + '<p class="caps muted">Ekspozycja: ' + vlTxt + '</p></div>' +
      '<a class="u-okno" href="makieta.html?okno=' + encodeURIComponent(u.id) + '"><img src="assets/img/okno/' + encodeURIComponent(u.id) + '.webp?v=1798019800" alt="Widok z okna apartamentu ' + u.id + ' w makiecie 3D" loading="lazy" onerror="this.parentNode.remove()"><span class="caps">Widok z okna · makieta 3D →</span></a>' +
      '<div class="u-light__txt">' +
        '<p class="u-light__view">' + (views.length ? 'Z okien: ' + esc(views.join(' · ')) : 'Widok z okien do potwierdzenia') + '</p>' +
        (park ? '<p class="u-light__park">Park im. Staszica po drugiej stronie ulicy – zieleń w oknach przez cały rok.</p>' : '') +
        (skwer ? '<p class="u-light__park">Od południa planowany skwer – Miasto przygotowuje zieleń na terenie dawnej zajezdni MPK, a jej fragment wykona inwestor N75.</p>' : '') +
        '<ul class="u-light__list">' + light + '</ul>' +
        '<div class="u-light__cta"><a class="btn btn--solid caps" href="makieta.html?okno=' + encodeURIComponent(u.id) + '">Zobacz widok z okna w 3D <span class="arrow"></span></a>' +
        '<a class="btn btn--line caps" href="#u-form">Umów prezentację na miejscu</a></div>' +
      '</div>' +
    '</div></div></section>';
  // najbliższe dni robocze (pon.–sob.) do wyboru terminu prezentacji
  // bez świąt, Wigilii i 31 grudnia – ta sama lista co w kalendarzu CRM (uniqum-crm, api/_swieta.js)
  var closed = function (iso) {
    if (['01-01', '01-06', '05-01', '05-03', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26', '12-31'].indexOf(iso.slice(5)) >= 0) return true;
    var y = +iso.slice(0, 4), a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, k = c % 4, l = (32 + 2 * e + 2 * (c >> 2) - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114,
      easter = Date.UTC(y, Math.floor(n / 31) - 1, n % 31 + 1);
    return [0, 1, 49, 60].some(function (x) { return new Date(easter + x * 864e5).toISOString().slice(0, 10) === iso; });   // Wielkanoc, poniedziałek, Zielone Świątki, Boże Ciało
  };
  var slotDays = function () {
    var DN = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'], out = [], t = new Date(); t.setHours(12, 0, 0, 0);
    for (var i = 1; out.length < 6 && i < 21; i++) { var x = new Date(t.getTime() + i * 864e5); if (x.getDay() === 0) continue;
      var iso = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); if (closed(iso)) continue;
      out.push('<label class="u-slot__d"><input type="radio" name="visit_day" value="' + iso + '"><span><small>' + DN[x.getDay()] + '</small>' + x.getDate() + '.' + ('0' + (x.getMonth() + 1)).slice(-2) + '</span></label>'); }
    return out.join('');
  };
  var spec = function (dt, dd, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + dt + '</dt><dd>' + dd + '</dd></div>'; };

  root.innerHTML =
    '<section class="u-hero"><div class="wrap">' +
      '<nav class="crumbs caps" aria-label="Ścieżka"><a href="index.html">N75</a><span>/</span><a href="index.html#mieszkania">Apartamenty</a><span>/</span><a href="index.html#makieta">Piętro ' + u.floor + '</a><span>/</span><span aria-current="page">' + u.id + '</span></nav>' +
      '<div class="u-head">' +
        '<div>' +
          '<div class="caps bronze">Apartament · piętro ' + floorTxt + '</div>' +
          '<div class="u-title-row"><h1 class="display u-title">' + u.id + '</h1>' + (window.N75Fav ? window.N75Fav.heart(u.id, 'fav--lg') : '') + '</div>' +
          '<p class="lead u-lead">' + u.rooms + ' ' + pokoje + ' · ' + fmtA.format(u.area) + ' m²' + (outA ? ' + ' + fmtA.format(outA) + ' m² ' + (outd.length > 1 ? 'na zewnątrz' : esc(outd[0][0].toLowerCase())) : outd.length ? ' + ' + esc(outd[0][0].toLowerCase()) : '') + (two ? ' · dwa poziomy' : '') + '</p>' +
        (views.length ? '<p class="u-vhl"><span class="caps bronze">Widok</span> ' + esc(views.join(' · ')) + ' <span class="muted">· ' + esc(ori.join(', ')) + '</span></p>' : '') +
        '</div>' +
        '<div class="u-keys">' +
          '<div class="u-key u-key--area"><small class="caps">Powierzchnia</small><b>' + fmtA.format(u.area) + '<i>m²</i></b>' + (outA ? '<span>+ ' + fmtA.format(outA) + ' m² ' + (outd.length > 1 ? 'na zewnątrz' : esc(outd[0][0].toLowerCase())) + '</span>' : outd.length ? '<span>+ ' + esc(outd[0][0].toLowerCase()) + '</span>' : '<span>&nbsp;</span>') + '</div>' +
          (NOP ? '' : '<div class="u-key u-key--price"><small class="caps">Cena brutto</small>' + (sold ? '<b>—</b><span>&nbsp;</span>' : '<b>' + (window.N75PH ? N75PH.wrap(u.id, fmt.format(u.price) + ' zł') : fmt.format(u.price) + ' zł') + '</b><span>' + fmt.format(ppm) + ' zł/m²</span>') + '</div>') +
          '<div class="u-key u-key--st"><small class="caps">Dostępność</small><span class="u-pill u-pill--' + u.status + '"><i></i>' + (u.status === 'wolne' ? 'Dostępny' : STATUS[u.status]) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="u-actions" role="group" aria-label="Zobacz apartament">' +
        (has360 ? '<button type="button" class="btn btn--solid caps" id="u-360"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/></svg><span>Spacer 360°</span></button>' : '') +
        '<button type="button" class="btn btn--line caps mk-3d" id="u-3d"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Zm0 0v9m0 9v-9m9-4.5L12 12 3 7.5"/></svg><span>Model 3D</span></button>' +
        '<a class="btn btn--line caps" id="u-pdf" href="assets/karty/N75_Mieszkanie_' + encodeURIComponent(u.id) + '.pdf?v=1798019800" download="N75_Mieszkanie_' + u.id + '.pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6"/></svg><span>Karta PDF</span></a>' +
        u.levels.map(function (l) { return '<a class="btn btn--line caps" href="assets/karty/N75_Rzut_pietro-' + l + '.pdf?v=1798019900" download="N75_Rzut_pietro-' + l + '.pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 12h8M12 4v10M16 12v8"/></svg><span>Rzut piętra ' + l + ' PDF</span></a>'; }).join('') +
      '</div>' +
      '<ul class="u-facts">' +
        '<li><small class="caps">Piętro</small>' + (two ? u.levels.join(' i ') + ' · dwa poziomy' : (u.floor === 0 ? 'parter' : u.floor)) + '</li>' +
        '<li><small class="caps">Pokoje</small>' + u.rooms + '</li>' +
        '<li><small class="caps">Loggia / taras</small>' + (outd.length ? outd.map(function (o) { return esc(o[0]) + ' ' + (o[1] ? fmtA.format(o[1]) + ' m²' : ''); }).join(', ') : 'brak') + '</li>' +
        '<li><small class="caps">Widok</small>' + (park ? 'na park im. Staszica' : views.some(function (v) { return /patio/i.test(v); }) ? 'na zielone patio' : views.length ? esc(views[0]) : '—') + '</li>' +
        (sold ? '' : '<li class="u-facts__cta"><a class="btn btn--solid caps" href="#u-contact">Zapytaj o ten apartament</a><a class="u-facts__tel caps" href="tel:' + TEL + '">' + TEL_TXT + '</a></li>') +
      '</ul>' +
      '<div class="u-main">' +
        '<div class="u-planbox">' + tabs +
          '<div class="mk__plan u-plan--big" id="u-plan"></div>' +
          '<div class="u-plan-foot"><p class="u-plan-cap">Rzut apartamentu ' + u.id + '. Na widoku całego piętra kliknij inny lokal, aby otworzyć jego kartę.</p>' +
          '<button type="button" class="u-whole caps" id="u-whole" aria-pressed="false">Pokaż całe piętro</button></div>' +
          '<dl class="u-spec u-spec--3">' +
            spec('Powierzchnia', fmtA.format(u.area) + ' m²') +
            (NOP ? '' : spec('Cena', sold ? '—' : window.N75PH ? N75PH.wrap(u.id, fmt.format(u.price) + ' zł') : fmt.format(u.price) + ' zł') +
            spec('Cena za m²', sold ? '—' : fmt.format(ppm) + ' zł')) +
            spec('Pokoje', u.rooms) +
            spec('Piętro', two ? u.levels.join(' i ') : u.floor) +
            spec('Status', '<span class="status status--' + u.status + '">' + STATUS[u.status] + '</span>') +
            spec('Ekspozycja', esc(u.orient || '—'), 'u-spec__txt') +
            spec('Powierzchnia zewnętrzna', outTxt, 'u-spec__txt') +
            spec('Miejsce postojowe', NOP ? 'opcjonalnie: w hali na parterze, na platformie w garażu podziemnym lub dla motocykla' : 'opcjonalnie: 70 000 zł w hali na parterze, 35 000 zł na platformie w garażu podziemnym, 10 000 zł dla motocykla', 'u-spec__txt') +
            spec('Komórka lokatorska', NOP ? 'opcjonalnie' : 'opcjonalnie: 5 000 zł za m² komórki', 'u-spec__txt') +
            spec('Widok z okien', (views.length ? esc(views.join(', ')) : '—') + ' <a class="u-link caps" href="makieta.html?okno=' + encodeURIComponent(u.id) + '">Zobacz widok z okna w 3D →</a>', 'u-spec__txt u-spec__wide') +
          '</dl>' +
        '</div>' +
        '<aside class="u-contact" id="u-contact" aria-label="Kontakt w sprawie apartamentu ' + u.id + '">' +
          '<span class="caps bronze">Prywatna prezentacja</span>' +
          '<h2 class="display u-contact__t">Porozmawiajmy o&nbsp;' + u.id + '</h2>' +
          (sold ? '<p class="muted">Ten apartament jest już sprzedany. Chętnie pokażemy podobne lokale.</p>' :
          '<p class="muted">Pokażemy ten apartament na rzutach i&nbsp;w&nbsp;biurze sprzedaży, odpowiemy na pytania o&nbsp;cenę, miejsce postojowe i&nbsp;komórkę.</p>') +
          '<div class="u-contact__direct">' +
            '<a class="btn btn--solid caps" href="tel:' + TEL + '">Zadzwoń · ' + TEL_TXT + '</a>' +
            '<a class="btn btn--line caps" href="mailto:' + MAIL + '?subject=' + subj + '&amp;body=' + body + '">Napisz e-mail</a>' +
          '</div>' +
          '<form class="u-form" id="u-form" novalidate>' +
            '<input type="hidden" name="unit" value="' + u.id + '"><input type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">' +
            '<label><span class="caps">Imię</span><input name="name" id="u-name" autocomplete="given-name" required></label>' +
            '<label><span class="caps">Telefon lub e-mail</span><input name="contact" id="u-contactf" autocomplete="email" required></label>' +
            (sold ? '' : '<fieldset class="u-slot"><legend class="caps">Termin prezentacji <span class="opt">(opcjonalnie)</span></legend>' +
              '<div class="u-slot__days" role="radiogroup" aria-label="Dzień">' + slotDays() + '</div>' +
              '<div class="u-slot__times" role="radiogroup" aria-label="Pora dnia">' + ['9:00–12:00', '12:00–15:00', '15:00–18:00'].map(function (t, i) { return '<label class="u-slot__t"><input type="radio" name="visit_time" value="' + t + '"><span>' + ['rano', 'w południe', 'po południu'][i] + '<small>' + t + '</small></span></label>'; }).join('') + '</div></fieldset>') +
            '<fieldset class="u-form__opts"><legend class="caps">Interesuje mnie też <span class="opt">(opcjonalnie)</span></legend>' +
              '<label class="u-chk"><input type="checkbox" name="parking"> miejsce postojowe</label><label class="u-chk"><input type="checkbox" name="storage"> komórka lokatorska</label></fieldset>' +
            '<label><span class="caps">Wiadomość <span class="opt">(opcjonalnie)</span></span><textarea name="message" rows="2"></textarea></label>' +
            '<label class="u-chk u-consent"><input type="checkbox" id="u-consent" required><span>Zgoda na przetwarzanie danych w&nbsp;celu odpowiedzi, zgodnie z&nbsp;<a href="polityka-prywatnosci.html" target="_blank">polityką prywatności</a>.</span></label>' +
            '<button type="submit" class="btn btn--solid caps">Umów prezentację ' + u.id + '</button>' +
            '<p class="form__msg" id="u-msg" aria-live="polite"></p>' +
          '</form>' +
        '</aside>' +
      '</div>' +
    '</div></section>' +

    (nK ? '<section class="u-section u-kadry"><div class="wrap">' +
      '<div class="sec-head"><span class="num">01</span><span class="line"></span><span class="caps">Wnętrza ' + u.id + '</span></div>' +
      '<div class="u-kadry__grid" style="--n:' + Math.max(1, nK - 1) + '">' + KADRY[u.id].map(function (k, i) {
        var src = 'assets/img/kadry/' + encodeURIComponent(u.id) + '/kadr-' + i + '.webp?v=1798019800';
        return '<figure class="u-kadr' + (i === 0 ? ' u-kadr--big' : '') + '"><img src="' + src + '" alt="' + esc(k) + ' – wizualizacja apartamentu ' + u.id + '" loading="lazy" data-lightbox="' + esc(k) + ' · ' + u.id + '"><figcaption class="caps">' + esc(k) + '</figcaption></figure>'; }).join('') + '</div>' +
      '<p class="u-note">Wizualizacje poglądowe z&nbsp;przykładową aranżacją – układ ścian i&nbsp;okien według projektu, meble i&nbsp;dodatki przykładowe.</p>' +
    '</div></section>' : '') +
    viewBlock + calcBlock +
    '<section class="u-section"><div class="wrap u-two">' +
      '<div><div class="sec-head"><span class="num">' + N2(calcBlock ? 3 : 2) + '</span><span class="line"></span><span class="caps">Pomieszczenia</span></div>' +
        '<table class="u-table"><thead><tr><th>Pomieszczenie</th><th>Powierzchnia</th></tr></thead><tbody>' + rooms + '</tbody>' +
        '<tfoot><tr><td>Powierzchnia użytkowa' + (NOP ? '' : ' wg cennika') + '</td><td>' + fmtA.format(u.area) + ' m²</td></tr></tfoot></table></div>' +
      (NOP ? '' : '<div><div class="sec-head"><span class="num">' + N2(calcBlock ? 4 : 3) + '</span><span class="line"></span><span class="caps">Historia ceny</span></div>' +
        (sold ? '<p class="muted">Lokal sprzedany.</p>' :
        '<table class="u-table"><thead><tr><th>Data zmiany</th><th>Cena za m²</th><th>Cena</th></tr></thead><tbody>' + hist + '</tbody></table>') +
        '<p class="u-note">Ceny brutto. Ceny i&nbsp;statusy lokali mają charakter informacyjny i&nbsp;nie stanowią oferty w&nbsp;rozumieniu Kodeksu cywilnego. Powierzchnie lokalu i&nbsp;pomieszczeń według projektu technicznego z&nbsp;21.12.2026; ceny według cennika z&nbsp;15.09.2026 przeliczone do tych powierzchni przy tej samej cenie za m².</p></div>') +
    '</div></section>' +

    (nK ? '' : '<section class="u-section"><div class="wrap">' +
      '<figure class="u-viz"><img src="' + viz[0] + '" alt="' + viz[1] + '" loading="lazy" data-lightbox="' + viz[2] + '"><figcaption>' + viz[2] + '</figcaption></figure>' +
    '</div></section>') +

    '<section class="u-section"><div class="wrap u-pager">' +
      (prev ? '<a href="' + card(prev) + '"><span class="caps muted">← Poprzedni</span><strong>' + prev.id + '</strong><span class="muted">' + fmtA.format(prev.area) + ' m²</span></a>' : '<span></span>') +
      (next ? '<a href="' + card(next) + '"><span class="caps muted">Następny →</span><strong>' + next.id + '</strong><span class="muted">' + fmtA.format(next.area) + ' m²</span></a>' : '') +
    '</div></section>';

  var plan = document.getElementById('u-plan');
  var planApi = null, wholeFloor = false;
  function showLevel(l) {
    plan.innerHTML = '';
    var others = units.filter(function (x) { return x.levels.indexOf(l) >= 0; });
    planApi = window.N75Plan.create(plan, { floor: l, units: others, href: card, current: u.id, onPick: function (x, ev) {
      if (x.id !== u.id) return;            // inny lokal: przejście do jego karty
      ev.preventDefault();                  // ten lokal: bez przeładowania strony – przybliżenie rzutu
      if (planApi.zoomed() !== u.id) { planApi.zoomTo(u.id); wholeFloor = false; tog.setAttribute('aria-pressed', 'false'); tog.textContent = 'Pokaż całe piętro'; return; }
      openPlanLb(l);
    } });
    if (!wholeFloor) planApi.zoomTo(u.id, 0);
    plan.dataset.level = l;
    Array.prototype.forEach.call(document.querySelectorAll('.u-tabs button[data-level]'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.level === l)); });
  }
  // rzut lokalu w powiększeniu (lightbox strony)
  function openPlanLb(l) {
    var lb = document.getElementById('lightbox'), im = document.getElementById('lb-img'), cap = document.getElementById('lb-cap');
    var src = 'assets/img/plany/lokale/' + u.id + '-' + l + '.webp';
    if (!lb || !im) { window.open(src, '_blank'); return; }
    im.src = src; im.alt = 'Rzut apartamentu ' + u.id;
    if (cap) cap.textContent = 'Rzut apartamentu ' + u.id + (u.levels.length > 1 ? ' · poziom ' + l : '') + '  ·  ' + String(u.area).replace('.', ',') + ' m²';
    lb.classList.add('is-open', 'is-single'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    var c = lb.querySelector('.lb-close'); if (c) c.focus();
    var off = function () { if (!lb.classList.contains('is-open')) { lb.classList.remove('is-single'); obs.disconnect(); } };
    var obs = new MutationObserver(off); obs.observe(lb, { attributes: true, attributeFilter: ['class'] });
  }
  showLevel(u.levels[0]);
  Array.prototype.forEach.call(document.querySelectorAll('.u-tabs button[data-level]'), function (b) {
    b.addEventListener('click', function () { showLevel(+b.dataset.level); });
  });
  var tog = document.getElementById('u-whole');
  tog.addEventListener('click', function () {
    wholeFloor = !wholeFloor;
    tog.setAttribute('aria-pressed', String(wholeFloor));
    tog.textContent = wholeFloor ? 'Pokaż tylko lokal' : 'Pokaż całe piętro';
    if (wholeFloor) planApi.zoomOut(); else planApi.zoomTo(u.id);
  });
  var ask = document.querySelector('.mbar__ask'); if (ask) { ask.href = '#u-contact'; var sp = ask.querySelector('span'); if (sp) sp.textContent = 'Zapytaj o ' + u.id; }
  var uf = document.getElementById('u-form'), um = document.getElementById('u-msg');
  if (uf) uf.addEventListener('input', function once() { uf.removeEventListener('input', once); if (window.N75Track) window.N75Track('form_start', { form_name: 'Karta lokalu', unit_id: u.id }); });
  uf.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = document.getElementById('u-name').value.trim(), c = document.getElementById('u-contactf').value.trim();
    var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c), okTel = c.replace(/[^\d]/g, '').length >= 9 && /^[+\d\s()-]+$/.test(c);
    if (!n || !(okMail || okTel)) { um.textContent = 'Podaj imię oraz numer telefonu lub adres e-mail.'; return; }
    if (!document.getElementById('u-consent').checked) { um.textContent = 'Zaznacz zgodę na przetwarzanie danych.'; return; }
    if (uf.elements._honey && uf.elements._honey.value) return;
    var extra = [uf.elements.parking.checked ? 'miejsce postojowe' : '', uf.elements.storage.checked ? 'komórka lokatorska' : ''].filter(Boolean).join(', ');
    var btn = uf.querySelector('button[type=submit]'); btn.disabled = true; um.textContent = 'Wysyłanie…';
    var vd = uf.querySelector('input[name=visit_day]:checked'), vt = uf.querySelector('input[name=visit_time]:checked');
    var termin = vd ? vd.value.split('-').reverse().join('.') + (vt ? ', ' + vt.value : '') : vt ? 'dowolny dzień, ' + vt.value : '';
    window.N75Send({ 'Imię': n, 'Kontakt': c, 'Lokal': u.id + ' (' + fmtA.format(u.area) + ' m², piętro ' + u.floor + (NOP ? '' : ', ' + fmt.format(u.price) + ' zł') + ')', 'Proponowany termin prezentacji': termin, 'Dodatkowo': extra, 'Wiadomość': uf.elements.message.value.trim(), 'Formularz': 'Karta mieszkania' }).then(function () {
      um.textContent = 'Dziękujemy! Doradca skontaktuje się w sprawie ' + u.id + (termin ? ', żeby potwierdzić termin prezentacji (' + termin + ')' : '') + ' w ciągu jednego dnia roboczego.';
      uf.reset();
    }).catch(function () {
      um.innerHTML = 'Nie udało się wysłać formularza. Zadzwoń: <a href="tel:' + TEL + '">' + TEL_TXT + '</a> lub napisz: <a href="mailto:' + MAIL + '">' + MAIL + '</a>.';
    }).then(function () { btn.disabled = false; });
  });
  // „Pobierz kartę PDF”: okno druku przeglądarki z gotowym układem karty; tytuł = nazwa pliku PDF
  document.getElementById('u-3d').addEventListener('click', function () { if (window.N75Doll) window.N75Doll.open(u.id, 'Apartament ' + u.id); });
  var b360 = document.getElementById('u-360');
  if (b360) b360.addEventListener('click', function () { if (window.N75Doll) window.N75Doll.open(u.id, 'Apartament ' + u.id, { walk: true }); if (window.N75Track) window.N75Track('walk360', { unit_id: u.id }); });
  var cf = document.getElementById('u-calc');
  if (cf) {
    var calc = function () {
      var EN = document.documentElement.lang === 'en', E = cf.elements;
      var pc = function (v) { return EN ? v.toFixed(2) + '%' : v.toFixed(2).replace('.', ',') + '%'; };
      var zl = function (v) { return fmt.format(Math.round(v)) + ' zł'; };   // i18n zamienia na PLN 1,234
      var park = +E.park.value, stor = +E.stor.value * 5000, own = +E.own.value, yrs = +E.yrs.value, base = +E.base.value, mar = +E.mar.value, dec = E.typ.value === 'm';
      var rate = base + mar, yl = EN ? (yrs === 1 ? ' year' : ' years') : (yrs % 10 >= 2 && yrs % 10 <= 4 && (yrs < 10 || yrs > 20) ? ' lata' : ' lat');
      E.ownO.value = own + '%'; E.yrsO.value = yrs + yl; E.baseO.value = pc(base); E.marO.value = pc(mar);
      var tot = u.price + park + stor, loan = Math.round(tot * (1 - own / 100)), r = rate / 1200, n = yrs * 12;
      var inst = dec ? loan / n + loan * r : (r ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n);
      var last = dec ? loan / n * (1 + r) : inst, sum = dec ? loan + loan * r * (n + 1) / 2 : inst * n;
      document.getElementById('u-calc-total').textContent = zl(tot);
      document.getElementById('u-calc-parts').textContent = (EN ? 'apartment ' : 'apartament ') + zl(u.price) + (park ? (EN ? ' + parking ' : ' + miejsce ') + zl(park) : '') + (stor ? (EN ? ' + storage ' : ' + komórka ') + zl(stor) : '');
      document.getElementById('u-calc-loan').textContent = zl(loan);
      document.getElementById('u-calc-own').textContent = (EN ? 'down payment ' : 'wkład własny ') + zl(tot - loan);
      document.getElementById('u-calc-rate').textContent = zl(inst);
      document.getElementById('u-calc-rtyp').textContent = dec ? (EN ? 'first instalment, decreasing to ' : 'pierwsza rata, maleje do ') + zl(last) : (EN ? 'per month, equal instalments' : 'miesięcznie, raty równe');
      var row = function (k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; };
      document.getElementById('u-calc-zal').innerHTML = '<p class="caps">' + (EN ? 'Assumptions' : 'Przyjęte założenia') + '</p>' +
        row(EN ? 'Interest rate' : 'Oprocentowanie', pc(rate) + ' <small>(' + (EN ? 'base rate ' : 'stopa bazowa ') + pc(base) + ' + ' + (EN ? 'margin ' : 'marża ') + pc(mar) + ')</small>') +
        row(EN ? 'Rate type' : 'Rodzaj oprocentowania', EN ? 'variable (WIBOR 3M, from 2027 POLSTR)' : 'zmienne (WIBOR 3M, od 2027 POLSTR)') +
        row(EN ? 'Down payment' : 'Wkład własny', own + '% · ' + zl(tot - loan)) +
        row(EN ? 'Loan amount' : 'Kwota kredytu', zl(loan)) +
        row(EN ? 'Loan term' : 'Okres', yrs + yl + ' · ' + n + (EN ? ' instalments' : ' rat')) +
        row(EN ? 'Instalments' : 'Raty', dec ? (EN ? 'decreasing' : 'malejące') : (EN ? 'equal' : 'równe')) +
        row(EN ? 'Total repaid' : 'Łącznie do spłaty', zl(sum) + ' <small>(' + (EN ? 'interest ' : 'odsetki ') + zl(sum - loan) + ')</small>') +
        '<p class="u-calc__src">' + (EN ? 'Base rate: WIBOR 3M 3.88% (GPW Benchmark, 1 Dec 2026). Excludes bank fees, insurance and commission; APR (RRSO) will be higher.' : 'Stopa bazowa: WIBOR 3M 3,88% (GPW Benchmark, 1.12.2026). Bez prowizji, ubezpieczeń i opłat banku – RRSO będzie wyższe.') + '</p>';
    };
    cf.addEventListener('input', calc); calc();
    new MutationObserver(calc).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.addEventListener('load', calc);
  }
  /* ---------- karta PDF: osobny, elegancki układ A4 (2 strony) – drukowany zamiast strony ---------- */
  function buildPrintCard() {
    var old = document.getElementById('pcard'); if (old) old.remove();
    var planSvg = document.querySelector('#u-plan svg'), plan = planSvg ? planSvg.outerHTML : '';
    var row = function (k, v) { return '<tr><th>' + k + '</th><td>' + v + '</td></tr>'; };
    var histRows = u.history.slice().reverse().map(function (h) { var d = h[0].split('-'); return '<tr><td>' + d[2] + '.' + d[1] + '.' + d[0] + '</td><td>' + fmt.format(h[1]) + ' zł</td><td>' + fmt.format(Math.round(h[1] / u.area)) + ' zł/m²</td></tr>'; }).join('');
    var roomRows = u.roomsList.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td><td>' + fmtA.format(r[2]) + ' m²</td></tr>'; }).join('');
    var today = new Date(), dt = ('0' + today.getDate()).slice(-2) + '.' + ('0' + (today.getMonth() + 1)).slice(-2) + '.' + today.getFullYear();
    var logo = '<svg class="pc-logo" viewBox="36 38 1000 518" aria-hidden="true"><use href="#n75-logo"/></svg>';
    var head = function (n) { return '<header class="pc-head">' + logo + '<span>Apartament ' + u.id + '</span><span>ul. Narutowicza 75 · Łódź</span><span>' + n + ' / 2</span></header>'; };
    var foot = '<footer class="pc-foot"><span>N75 · UNIQUM</span><span>' + TEL_TXT + ' · ' + MAIL + '</span><span>n75.pl</span></footer>';
    var el = document.createElement('div'); el.id = 'pcard'; el.className = 'pcard'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<section class="pc-page">' + head(1) +
        '<div class="pc-top"><div><div class="pc-kick">Karta lokalu · piętro ' + floorTxt + '</div><h1 class="pc-id">' + u.id + '</h1>' +
          '<p class="pc-sub">' + u.rooms + ' ' + pokoje + ' · ' + fmtA.format(u.area) + ' m²' + (outA ? ' + ' + fmtA.format(outA) + ' m² ' + (outd.length > 1 ? 'na zewnątrz' : esc(outd[0][0].toLowerCase())) : outd.length ? ' + ' + esc(outd[0][0].toLowerCase()) : '') + (two ? ' · dwa poziomy' : '') + '</p></div>' +
          (NOP ? '' : '<div class="pc-price">' + (sold ? '<b>Sprzedane</b>' : '<small>Cena brutto</small><b>' + fmt.format(u.price) + ' zł</b><small>' + fmt.format(ppm) + ' zł/m² · ' + STATUS[u.status] + '</small>') + '</div>') + '</div>' +
        '<div class="pc-plan">' + plan + '</div>' +
        '<div class="pc-cols"><table class="pc-t pc-facts">' +
          row('Powierzchnia', fmtA.format(u.area) + ' m²') + row('Pokoje', u.rooms) + row('Piętro', floorTxt) + row('Ekspozycja', esc(u.orient || '—')) +
          row('Na zewnątrz', outd.length ? outd.map(function (o) { return esc(o[0]) + ' ' + (o[1] ? fmtA.format(o[1]) + ' m²' : ''); }).join(', ') : '—') + row('Widok z okien', views.length ? esc(views.join(', ')) : '—') +
        '</table><table class="pc-t pc-rooms"><thead><tr><th colspan="3">Pomieszczenia</th></tr></thead>' + roomRows + '<tr class="pc-sum"><td></td><td>Powierzchnia' + (NOP ? '' : ' wg cennika') + '</td><td>' + fmtA.format(u.area) + ' m²</td></tr></table></div>' +
        foot + '</section>' +
      '<section class="pc-page">' + head(2) +
        '<div class="pc-cols pc-cols--2">' +
          '<div><h2 class="pc-h">Widok i światło</h2><div class="pc-light">' + compass + '<div><p>' + (views.length ? 'Z okien: ' + esc(views.join(' · ')) : 'Widok z okien do potwierdzenia') + '</p>' + (park ? '<p>Park im. Staszica po drugiej stronie ulicy – zieleń w oknach przez cały rok.</p>' : '') + (skwer ? '<p>Od południa planowany skwer – Miasto przygotowuje zieleń na terenie dawnej zajezdni MPK, a jej fragment wykona inwestor N75.</p>' : '') + '<ul>' + light + '</ul></div></div></div>' +
          (NOP ? '' : '<div><h2 class="pc-h">Historia ceny</h2><table class="pc-t pc-hist"><thead><tr><th>Data</th><th>Cena</th><th>Za m²</th></tr></thead>' + histRows + '</table></div>') +
        '</div>' +
        '<h2 class="pc-h">Do lokalu można dokupić</h2><table class="pc-t pc-extra">' + row('Miejsce postojowe w hali na parterze', NOP ? 'tak' : '70 000 zł') + row('Miejsce na platformie w garażu podziemnym', NOP ? 'tak' : '35 000 zł') + row('Miejsce dla motocykla', NOP ? 'tak' : '10 000 zł') + row('Komórka lokatorska', NOP ? 'tak' : '5 000 zł za m²') + '</table>' +
        '<h2 class="pc-h">W budynku</h2><p class="pc-txt">Basen, jacuzzi i sauna, siłownia, zielone atrium, recepcja z concierge. Architektura Design Lab, wysokość pomieszczeń ok. 3 m, szlachetne materiały: trawertyn, orzech, lastryko. Vis-à-vis parku im. Staszica, w ścisłym centrum Łodzi.</p>' +
        '<div class="pc-contact"><div><small>Biuro sprzedaży</small><b>ul. Gdańska 130, Łódź</b></div><div><small>Telefon</small><b>' + TEL_TXT + '</b></div><div><small>E-mail</small><b>' + MAIL + '</b></div><div><small>Karta online</small><b>n75.vercel.app/nowa/mieszkanie.html?id=' + u.id + '</b></div></div>' +
        '<p class="pc-legal">Karta ma charakter informacyjny i&nbsp;nie stanowi oferty w&nbsp;rozumieniu Kodeksu cywilnego. Rzut i&nbsp;powierzchnie poglądowe; wiążące są dane z&nbsp;prospektu informacyjnego i&nbsp;umowy. Ceny brutto, stan na ' + dt + '.</p>' +
        foot + '</section>';
    document.body.appendChild(el);
  }
  window.addEventListener('beforeprint', function () { if (wholeFloor) { wholeFloor = false; planApi.zoomTo(u.id, 0); } buildPrintCard(); });
  // „Pobierz kartę PDF” pobiera gotowy plik z assets/karty (generator: tools/karty-pdf.js)
  document.getElementById('u-pdf').addEventListener('click', function () { if (window.N75Track) window.N75Track('download_card', { unit_id: u.id }); });
})();
