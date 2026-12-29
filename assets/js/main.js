(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // Strona zachowuje się tak samo niezależnie od systemowego „ogranicz ruch” (decyzja projektowa).
  var reduced = false;
  var body = document.body;

  /* ---------- Header: przezroczysty nad hero, pełny po przewinięciu ---------- */
  var header = $('#header');
  var hero = $('.hero');
  function onScroll() {
    var limit = hero ? hero.offsetHeight - 90 : 40;
    header.classList.toggle('is-solid', window.scrollY > limit);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Wysuwane menu ---------- */
  var burger = $('#burger');
  var drawer = $('#drawer');
  var overlay = $('#drawer-overlay');
  var drawerClose = $('#drawer-close');
  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    if (open) {
      overlay.hidden = false;
      requestAnimationFrame(function () { overlay.classList.add('is-open'); });
      setTimeout(function () { drawerClose.focus(); }, 50);
    } else {
      overlay.classList.remove('is-open');
      setTimeout(function () { if (!drawer.classList.contains('is-open')) overlay.hidden = true; }, 500);
      burger.focus({ preventScroll: true });
    }
  }
  burger.addEventListener('click', function () { setMenu(true); });
  drawerClose.addEventListener('click', function () { setMenu(false); });
  overlay.addEventListener('click', function () { setMenu(false); });
  $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* ---------- Aktywna pozycja menu ---------- */
  var navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { secObs.observe(s); });
  }

  /* ---------- Mapa lokalizacji (Leaflet): znacznik przypięty do współrzędnych budynku ---------- */
  var mapEl = $('#map');
  if (mapEl && !window.L) {
    // zapas, gdy Leaflet się nie wczyta: mapa OSM z wbudowanym znacznikiem (porusza się razem z mapą)
    var la = +mapEl.dataset.lat, ln = +mapEl.dataset.lng, d = .006;
    var fr = document.createElement('iframe');
    fr.title = 'Mapa: Narutowicza 75, Łódź'; fr.loading = 'lazy'; fr.referrerPolicy = 'no-referrer';
    fr.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + (ln - d * 1.6) + '%2C' + (la - d) + '%2C' + (ln + d * 1.6) + '%2C' + (la + d) + '&layer=mapnik&marker=' + la + '%2C' + ln;
    mapEl.appendChild(fr);
  }
  if (mapEl && window.L) {
    var pos = [+mapEl.dataset.lat, +mapEl.dataset.lng];
    var map = L.map(mapEl, { center: pos, zoom: +mapEl.dataset.zoom || 16, zoomSnap: .1, zoomDelta: .5, minZoom: 15, maxZoom: 19.5, scrollWheelZoom: false, wheelPxPerZoomLevel: 90, zoomControl: true, attributionControl: true });
    mapEl._n75map = map;
    // laptop: gest „szczypania” na touchpadzie (ctrl + kółko) zawsze przybliża mapę; zwykłe kółko – po kliknięciu w mapę (strona przewija się normalnie)
    mapEl.addEventListener('wheel', function (e) { if (e.ctrlKey && !map.scrollWheelZoom.enabled()) { e.preventDefault(); var z = map.getZoom() - e.deltaY * .02; map.setZoomAround(map.mouseEventToContainerPoint(e), Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), z)), { animate: false }); } }, { passive: false });
    map.on('click focus', function () { map.scrollWheelZoom.enable(); mapEl.classList.add('is-wheel'); });
    mapEl.addEventListener('mouseleave', function () { map.scrollWheelZoom.disable(); mapEl.classList.remove('is-wheel'); });
    var tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19.5, maxNativeZoom: 19, subdomains: 'abc',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    });
    // ilustrowana mapa okolicy (akwarela z danych OSM) na wyciszonym podkładzie
    var ART = [[51.7632, 19.4625], [51.7812, 19.4915]];          // akwarela: ok. 1 km wokół N75
    mapEl.classList.add('map--art');
    // akwarela (duży plik) dociągana dopiero, gdy mapa zbliża się do ekranu – szybsze pierwsze wczytanie strony
    var artDone = false, artOn = function () { if (artDone) return; artDone = true; tiles.addTo(map); labels(); L.imageOverlay('assets/img/mapa-okolica' + (window.innerWidth < 700 ? '-1200' : '') + '.webp?v=4', ART, { className: 'map__art', interactive: false }).addTo(map).bringToBack(); };
    if ('IntersectionObserver' in window) { var artIO = new IntersectionObserver(function (en) { if (en.some(function (e) { return e.isIntersecting; })) { artIO.disconnect(); artOn(); } }, { rootMargin: '800px 0px' }); artIO.observe(mapEl); }
    else artOn();
    function labels() { fetch('assets/img/mapa-okolica-opisy.svg?v=5').then(function (r) { return r.text(); }).then(function (t) {
      var box = document.createElement('div'); box.innerHTML = t; var sv = box.querySelector('svg');
      L.svgOverlay(sv, ART, { className: 'map__labels', interactive: false }).addTo(map);
      // opisy ulic w stałej, czytelnej wielkości na ekranie (niezależnie od powiększenia mapy)
      var vbW = sv.viewBox && sv.viewBox.baseVal ? sv.viewBox.baseVal.width : 5000;
      var fit = function () { var w = sv.getBoundingClientRect().width; if (w) sv.style.setProperty('--k', (vbW / w).toFixed(3)); };
      map.on('zoomend resize viewreset', fit); setTimeout(fit, 0); setTimeout(fit, 600);
    }).catch(function () {}); }
    // kadr „cover”: ilustracja wypełnia całe okno mapy; mapy nie da się oddalić ani przesunąć poza akwarelę
    var artBounds = L.latLngBounds(ART);
    map.setMaxBounds(artBounds); map.options.maxBoundsViscosity = 1;
    var coverZoom = function () { return Math.min(18, map.getBoundsZoom(artBounds, true) + .05); };
    var artView = function (fly) { map.setMinZoom(coverZoom()); var z = coverZoom(), c = artBounds.getCenter(); if (fly) map.flyTo(c, z, { duration: .6 }); else map.setView(c, z, { animate: false }); };
    artView();
    mapEl._n75cover = coverZoom; mapEl._n75bounds = artBounds;
    var compass = document.createElement('div'); compass.className = 'map__compass'; compass.setAttribute('aria-hidden', 'true');
    compass.innerHTML = '<svg viewBox="0 0 40 52"><text x="20" y="11" text-anchor="middle">N</text><circle cx="20" cy="33" r="13"/><path d="M20 15V51M7 33h26"/></svg>';
    mapEl.appendChild(compass);
    L.marker(pos, {
      icon: L.divIcon({ className: 'map__pin', html: '<span>N75</span><i></i>', iconSize: [72, 60], iconAnchor: [36, 60] }),
      keyboard: false, title: 'N75 · Narutowicza 75'
    }).addTo(map);
    // przycisk powrotu do budynku po przesunięciu mapy
    var Home = L.Control.extend({ options: { position: 'topright' }, onAdd: function () {
      var b = L.DomUtil.create('button', 'map__home caps'); b.type = 'button'; b.textContent = 'N75';
      b.setAttribute('aria-label', 'Wróć do budynku N75');
      L.DomEvent.on(b, 'click', function (e) { L.DomEvent.stop(e); artView(true); });
      return b;
    } });
    map.addControl(new Home());
    // mapa w animowanej sekcji: przelicz rozmiar po odsłonięciu
    setTimeout(function () { map.invalidateSize(); artView(); }, 1200);
    window.addEventListener('resize', function () { map.invalidateSize(); map.setMinZoom(coverZoom()); });
    mapEl._n75art = artView;
  }

  /* ---------- Lokalizacja: kategorie „Odkryj” ↔ punkty na mapie z odległością ---------- */
  var acc = $('#places-acc');
  if (acc && mapEl) {
    var home = [+mapEl.dataset.lat, +mapEl.dataset.lng];
    var hav = function (a, b) {
      var R = 6371e3, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
      var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
      return 2 * R * Math.asin(Math.sqrt(x));
    };
    // odległość w linii prostej i szacunkowy czas pieszo (droga ok. 1,3× dłuższa, 80 m/min)
    var distTxt = function (m) { var mins = Math.max(1, Math.round(m * 1.3 / 80)); return (m < 995 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km') + ' · ok. ' + mins + ' min pieszo'; };
    var pois = {};
    $$('[data-poi]', acc).forEach(function (li) {
      var d = $('.poi__dist', li), ll = [+d.dataset.lat, +d.dataset.lng], m = d.dataset.m ? +d.dataset.m : hav(home, ll);   // data-m: odległość podana ręcznie (np. do granicy parku)
      d.textContent = distTxt(m);
      pois[li.dataset.poi] = { li: li, ll: ll, name: $('.poi__name', li).textContent, m: m };
    });
    var layer = null;
    // punkt poza ilustracją: pokazany przy jej krawędzi, w kierunku prawdziwego położenia (odległość bez zmian)
    var onArt = function (ll) {
      var b = mapEl._n75bounds; if (!b) return ll;
      var padLa = (b.getNorth() - b.getSouth()) * .03, padLo = (b.getEast() - b.getWest()) * .03;
      return [Math.min(b.getNorth() - padLa, Math.max(b.getSouth() + padLa, ll[0])), Math.min(b.getEast() - padLo, Math.max(b.getWest() + padLo, ll[1]))];
    };
    function show(cat) {
      if (!window.L || !mapEl._n75map) return;
      var m = mapEl._n75map;
      if (layer) { m.removeLayer(layer); layer = null; }
      if (!cat) { if (mapEl._n75art) mapEl._n75art(true); return; }
      var items = Object.keys(pois).filter(function (k) { return k.indexOf(cat + '-') === 0; }).map(function (k) { return pois[k]; });
      layer = L.layerGroup();
      if (!items.length) { L.circle(home, { radius: 260, color: '#9c7149', weight: 1, dashArray: '4 6', fillColor: '#9c7149', fillOpacity: .06 }).addTo(layer); layer.addTo(m); m.flyTo(home, Math.max(16, mapEl._n75cover ? mapEl._n75cover() : 16), { duration: .6 }); return; }
      items.forEach(function (p) {
        var at = onArt(p.ll);
        L.polyline([home, at], { color: '#9c7149', weight: 1.5, dashArray: '4 6', opacity: .9 }).addTo(layer);
        var mk = L.marker(at, { icon: L.divIcon({ className: 'poi-pin', html: '<i></i>', iconSize: [18, 18], iconAnchor: [9, 9] }), title: p.name }).addTo(layer);
        mk.bindTooltip('<b>' + p.name + '</b><br>' + distTxt(p.m), { direction: 'top', offset: [0, -8], className: 'poi-tip', permanent: items.length <= 2 });
        p.marker = mk;
      });
      layer.addTo(m);
      var fit = L.latLngBounds([home].concat(items.map(function (p) { return onArt(p.ll); }))).pad(.2);
      var z = Math.max(mapEl._n75cover ? mapEl._n75cover() : 15, Math.min(17, m.getBoundsZoom(fit)));
      m.flyTo(fit.getCenter(), z, { duration: .7 });
    }
    $$('.place-cat', acc).forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) { $$('.place-cat', acc).forEach(function (o) { if (o !== d) o.open = false; }); show(d.dataset.cat); }
        else if (!$('.place-cat[open]', acc)) show(null);
      });
    });
    // najechanie / kliknięcie pozycji: podświetl punkt
    acc.addEventListener('mouseover', function (e) { var li = e.target.closest && e.target.closest('[data-poi]'); if (li && pois[li.dataset.poi].marker) pois[li.dataset.poi].marker.openTooltip(); });
    acc.addEventListener('click', function (e) {
      var li = e.target.closest && e.target.closest('[data-poi]'); if (!li || !mapEl._n75map) return;
      var p = pois[li.dataset.poi]; if (p.marker) { mapEl._n75map.flyTo(p.marker.getLatLng(), 17, { duration: .6 }); p.marker.openTooltip(); }
    });
  }

  /* ---------- Slidery zdjęć [data-slider]: co 3 s albo ręcznie (strzałki, kreski, przesunięcie palcem) ---------- */
  $$('[data-slider]').forEach(function (root, idx) {
    var slides = $$('.arch-slide', root), dots = $$('.arch-slider__dots button', root);
    if (slides.length < 2) return;
    var cap = $('[data-cap]', root), num = $('[data-num]', root), i = 0, timer = null, DUR = 4000, inView = false, hover = false;
    var auto = true;                              // wszystkie slidery działają tak samo: same się zmieniają, gdy są na ekranie
    var track0 = $('.arch-slider__track', root);
    // strzałki tylko pod zdjęciem (na zdjęciu żadnych) – zdjęcie przesuwa się też palcem
    $$('.arch-slider__arrow', root).forEach(function (x) { x.remove(); });
    var bar0 = $('.arch-slider__bar', root);
    if (bar0 && !$('.rail-nav', bar0)) bar0.insertAdjacentHTML('beforeend', '<div class="rail-nav"><button type="button" data-dir="prev" aria-label="Poprzednie zdjęcie"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-dir="next" aria-label="Następne zdjęcie"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>');
    // delikatne, półprzezroczyste strzałki na bokach zdjęcia (oprócz karuzeli z podglądem sąsiednich zdjęć)
    if (track0 && !root.classList.contains('arch-slider--peek') && !$('.arch-side', root)) track0.insertAdjacentHTML('beforeend', '<button type="button" class="arch-side arch-side--prev" data-dir="prev" aria-label="Poprzednie zdjęcie"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="arch-side arch-side--next" data-dir="next" aria-label="Następne zdjęcie"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>');
    $$('.arch-side', root).forEach(function (b) { ['pointerdown', 'pointerup', 'click'].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }); }); });
    var offset = idx * 450;                       // kilka sliderów obok siebie: zmiany nie w tej samej chwili
    root.style.setProperty('--arch-dur', DUR + 'ms');
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    // podpis zdjęcia zawsze w jednej linii: przy długim opisie lekko mniejsze litery
    function fitCap() {
      if (!cap) return; cap.style.fontSize = ''; cap.style.letterSpacing = '';
      var box = cap.parentElement, room = box.clientWidth - (num ? num.offsetWidth + 14 : 0);
      if (room <= 0) return;
      var fs = parseFloat(getComputedStyle(cap).fontSize), min = 8.5, ls = 0;
      while (cap.scrollWidth > room + .5 && fs > min) { fs = Math.max(min, fs * .94); cap.style.fontSize = fs.toFixed(2) + 'px'; if (++ls === 2) cap.style.letterSpacing = '.12em'; }
    }
    window.addEventListener('resize', fitCap); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCap);
    setTimeout(fitCap, 0);
    if (root.classList.contains('arch-slider--peek')) slides.forEach(function (sl, j) { var n = slides.length, d = j; if (d > n / 2) d -= n; sl.dataset.pos = Math.abs(d) <= 1 ? d : (d < 0 ? -2 : 2); var im = sl.querySelector('img'); if (im && Math.abs(d) <= 1) im.loading = 'eager'; });
    if (root.classList.contains('arch-slider--peek')) slides.forEach(function (sl, j) { sl.addEventListener('click', function (e) { if (sl.dataset.pos === '1' || sl.dataset.pos === '-1') { e.preventDefault(); e.stopPropagation(); go(j); } }, true); });
    function go(k) {
      i = (k + slides.length) % slides.length;
      slides.forEach(function (sl, j) { sl.classList.toggle('is-on', j === i); sl.setAttribute('aria-hidden', String(j !== i));
        var d = j - i, n = slides.length; if (d > n / 2) d -= n; if (d < -n / 2) d += n; sl.dataset.pos = Math.abs(d) <= 1 ? d : (d < 0 ? -2 : 2); });   // karuzela z podglądem sąsiednich zdjęć
      dots.forEach(function (d, j) { d.setAttribute('aria-selected', String(j === i)); });
      var bar = dots[i].querySelector('i'); bar.style.display = 'none'; void bar.offsetWidth; bar.style.display = '';
      cap.textContent = slides[i].querySelector('img').dataset.lightbox;
      fitCap();
      num.textContent = pad(i + 1) + ' / ' + pad(slides.length);
      play(0);
    }
    function play(extra) {
      clearTimeout(timer);
      var run = inView && !hover && !document.hidden;
      root.classList.toggle('is-paused', !run);
      if (run && auto) timer = setTimeout(function () { go(i + 1); }, DUR + (extra || 0));
    }
    $$('[data-dir]', root).forEach(function (b) { b.addEventListener('click', function () { go(i + (b.dataset.dir === 'next' ? 1 : -1)); }); });
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.dataset.i); }); });
    root.addEventListener('mouseenter', function () { hover = true; play(); });
    root.addEventListener('mouseleave', function () { hover = false; play(); });
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); });
    var track = $('.arch-slider__track', root), x0 = null, y0 = 0;
    track.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    track.addEventListener('pointerup', function (e) {
      if (x0 === null || e.pointerType === 'touch') { x0 = null; return; }
      var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(i + (dx < 0 ? 1 : -1)); root.dataset.swiped = '1'; setTimeout(function () { delete root.dataset.swiped; }, 50); }
    });
    track.addEventListener('pointercancel', function () { x0 = null; });
    // telefon: przesunięcie palcem w lewo / prawo (pionowe przewijanie strony bez zmian)
    var tx0 = null, ty0 = 0;
    track.addEventListener('touchstart', function (e) { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (tx0 === null) return; var t = e.changedTouches[0], dx = t.clientX - tx0, dy = t.clientY - ty0; tx0 = null; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { go(i + (dx < 0 ? 1 : -1)); root.dataset.swiped = '1'; setTimeout(function () { delete root.dataset.swiped; }, 350); }
    }, { passive: true });
    track.addEventListener('click', function (e) { if (root.dataset.swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { var was = inView; inView = en[0].isIntersecting; play(!was && inView ? offset : 0); }, { threshold: .3 }).observe(root);
    else { inView = true; play(offset); }
    document.addEventListener('visibilitychange', function () { play(); });
  });

  /* ---------- Dziennik budowy (dane: assets/js/dziennik.js) ---------- */
  var diary = $('#dziennik'), entries = (window.N75_DZIENNIK || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  if (diary && entries.length) {
    var M = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
    var dtxt = function (d) { var p = d.split('-'); return (+p[2]) + ' ' + M[+p[1] - 1] + ' ' + p[0]; };
    var drail = $('#diary-rail');
    drail.innerHTML = entries.map(function (e) {
      return '<article class="diary__item">' + (e.img ? '<figure><img src="' + e.img + '" alt="' + (e.title || 'Budowa N75') + ', ' + dtxt(e.date) + '" loading="lazy" data-lightbox="' + dtxt(e.date) + (e.title ? ' · ' + e.title : '') + '"></figure>' : '') +
        '<time class="caps bronze" datetime="' + e.date + '">' + dtxt(e.date) + '</time>' + (e.title ? '<h4>' + e.title + '</h4>' : '') + (e.text ? '<p class="muted">' + e.text + '</p>' : '') + '</article>';
    }).join('');
    diary.hidden = false;
    $$('[data-diary]', diary).forEach(function (b) { b.addEventListener('click', function () { drail.scrollBy({ left: (b.dataset.diary === 'next' ? 1 : -1) * drail.clientWidth * .8, behavior: 'smooth' }); }); });
  }

  /* ---------- Szkic ołówkiem: po wejściu na ekran kreski rysują się jedna po drugiej, z „grafitem” prowadzącym linię ----------
     Ten sam mechanizm dla szkicu modernizmu i pierzei ul. Narutowicza.
     opts: total (ms całej animacji), gap (ms przerwy po każdej długiej kresce), tip (promień grafitu), host (element dostający .is-drawn) */
  function sketch(lines, stage, opts) {
    if (!lines || !stage || !window.fetch) return;
    var paths = [], tip = null, ready = false, seen = false, run = 0;
    var SPEED = { line: 1.25, light: 2.2, hatch: 3.2 };    // px/ms
    var host = opts.host || stage;
    var words = opts.words || [];
    function reset() { run++; paths.forEach(function (p) { p.el.style.strokeDashoffset = p.L; }); words.forEach(function (w) { w.el.classList.remove('is-on'); }); if (tip) tip.style.opacity = 0; host.classList.remove('is-drawn'); host.classList.add('is-drawing'); }
    function finish() { paths.forEach(function (p) { p.el.style.strokeDashoffset = 0; }); words.forEach(function (w) { w.el.classList.add('is-on'); }); if (tip) tip.style.opacity = 0; host.classList.add('is-drawn'); }
    // odtwarzane za każdym razem, gdy szkic wchodzi na ekran (także po powrocie przewijaniem)
    // jedna oś czasu dla wszystkich kresek: kilka krótkich kresek może narysować się w jednej klatce
    function play() {
      if (!ready || !seen) return;
      if (reduced) { finish(); return; }
      reset(); words.forEach(function (w) { w.on = 0; }); if (opts.follow) opts.follow.reset && opts.follow.reset(); var my = run, t0 = null, idx = 0; tip.style.opacity = 1;
      var total = paths.length ? paths[paths.length - 1].s + paths[paths.length - 1].d : 0;
      (function step(ts) {
        if (my !== run) return;
        if (t0 === null) t0 = ts;
        var el = ts - t0;
        while (idx < paths.length && paths[idx].s + paths[idx].d <= el) { paths[idx].el.style.strokeDashoffset = 0; idx++; }
        words.forEach(function (w) { if (w.t <= el && !w.on) { w.on = 1; w.el.classList.add('is-on'); } });
        if (idx < paths.length && paths[idx].s <= el) {
          var p = paths[idx], t = (el - p.s) / p.d, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          p.el.style.strokeDashoffset = (p.L * (1 - e)).toFixed(1);
          var pt = p.el.getPointAtLength(p.L * e); tip.setAttribute('cx', pt.x); tip.setAttribute('cy', pt.y);
        }
        if (opts.follow) opts.follow(Math.min(1, el / total));
        if (el < total) requestAnimationFrame(step); else { finish(); if (opts.follow) opts.follow.end(); }
      })(performance.now());
    }
    // rysunek (duży plik SVG) dociągany dopiero, gdy sekcja zbliża się do ekranu
    var loaded = false, load = function () { if (loaded) return; loaded = true;
    fetch(lines.dataset.src).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (svg) {
      lines.innerHTML = svg;
      var root = $('svg', lines);
      paths = $$('path', root).map(function (el) {
        var L = el.getTotalLength(); el.style.strokeDasharray = L + ' ' + L; el.style.strokeDashoffset = L;
        return { el: el, L: L, k: (el.getAttribute('class') || 's-line').replace('s-', '') };
      });
      tip = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      tip.setAttribute('r', opts.tip || 3.2); tip.setAttribute('class', 'draw__tip'); root.appendChild(tip);
      // czasy kresek: proporcjonalne do długości, z minimum; całość skalowana do opts.total
      var gap = opts.gap === undefined ? 22 : opts.gap;
      paths.forEach(function (p) { p.d = Math.max(p.k === 'line' ? 70 : 16, p.L / (SPEED[p.k] || SPEED.line)); });
      var gaps = paths.filter(function (p) { return p.k === 'line'; }).length * gap;
      var raw = paths.reduce(function (a, p) { return a + p.d; }, 0), k = Math.max(.05, (opts.total - gaps) / Math.max(1, raw));
      var acc = 0;
      paths.forEach(function (p) { p.d = Math.max(opts.min || 8, p.d * k); p.s = acc; acc += p.d + (p.k === 'line' ? gap : 0); });
      // słowa nad budynkami: każde pojawia się, gdy narysuje się większość kresek „jego” kamienicy
      words.forEach(function (w) {
        var ends = paths.filter(function (p) { if (p.cx === undefined) { var b = p.el.getBBox(); p.cx = b.x + b.width / 2; } return p.cx >= w.x0 && p.cx < w.x1; })
          .map(function (p) { return p.s + p.d; }).sort(function (a, b) { return a - b; });
        w.t = ends.length ? ends[Math.floor(ends.length * .55)] : 0;
      });
      ready = true; host.classList.add('is-drawing'); play();
    }).catch(function () { host.classList.add('is-drawn'); }); };
    if ('IntersectionObserver' in window) { var lio = new IntersectionObserver(function (en) { if (en.some(function (e) { return e.isIntersecting; })) { lio.disconnect(); load(); } }, { rootMargin: '1200px 0px' }); lio.observe(stage); } else load();
    if ('IntersectionObserver' in window) {
      var timer = null;
      var io = new IntersectionObserver(function (en) {
        var e = en[0];
        if (e.intersectionRatio >= .4) { if (!seen) { seen = true; clearTimeout(timer); timer = setTimeout(play, 250); } }
        else if (!e.isIntersecting) { seen = false; clearTimeout(timer); reset(); }   // całkiem poza ekranem: przygotuj do ponownego rysowania
      }, { threshold: [0, .4] });
      io.observe(stage);
    } else seen = true;
  }
  sketch($('#draw-lines'), $('#draw-stage'), { total: 4500, gap: 14 });
  /* na telefonie pasek jest szerszy od ekranu: kamera podąża za ołówkiem od lewej do N75, żeby było widać każde słowo zdania */
  var pzSc = $('#pierzeja-scroll'), pzHand = false, pzCur = 0, pzX0 = 0, pzY0 = 0;
  // tylko świadomy poziomy gest palcem zatrzymuje „kamerę” (pionowe przewijanie strony jej nie wyłącza)
  if (pzSc) {
    pzSc.addEventListener('touchstart', function (e) { pzX0 = e.touches[0].clientX; pzY0 = e.touches[0].clientY; }, { passive: true });
    pzSc.addEventListener('touchmove', function (e) { var dx = Math.abs(e.touches[0].clientX - pzX0), dy = Math.abs(e.touches[0].clientY - pzY0); if (dx > 12 && dx > dy * 1.5) pzHand = true; }, { passive: true });
    pzSc.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) pzHand = true; }, { passive: true });
  }
  var pzMaxS = function () { return Math.max(0, pzSc.scrollWidth - pzSc.clientWidth); };
  var pzFollow = function (k) {
    var m = pzMaxS(); if (pzHand || m < 4) return;
    var t = m * Math.min(1, k * 1.08);   // „kamera” jedzie od lewej i dojeżdża do N75 tuż przed końcem rysunku
    pzCur += (t - pzCur) * .12; pzSc.scrollLeft = pzCur;
  };
  pzFollow.reset = function () { pzHand = false; pzCur = 0; if (pzSc) pzSc.scrollLeft = 0; };
  pzFollow.end = function () { if (!pzHand && pzMaxS() >= 4) pzSc.scrollTo({ left: pzMaxS(), behavior: 'smooth' }); };
  sketch($('#pierzeja-lines'), $('#pierzeja-scroll'), { total: 5500, gap: 0, tip: 4, min: 1, host: $('#pierzeja-fig'), follow: pzFollow,
    words: $$('#pierzeja-fig [data-x0]').map(function (el) { return { el: el, x0: +el.dataset.x0, x1: +el.dataset.x1 }; }) });

  /* ---------- Modernizm to… (zmieniające się słowo) ---------- */
  var rot = $('#modern-rot');
  if (rot) {
    var words = ['kanon', 'etos', 'klasa', 'proporcja', 'rytm', 'szyk', 'kunszt', 'esencja'];
    // dopasowanie wielkości: najdłuższe słowo musi zmieścić się w szerokości kolumny (każdy font, każdy ekran)
    var title = rot.closest('.modern__title');
    var fitTitle = function () {
      title.style.fontSize = '';
      var probe = document.createElement('span');
      probe.className = 'modern__word'; probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      rot.appendChild(probe);
      var widest = 0;
      words.concat(['Modernizm to', 'styl']).forEach(function (w) { probe.textContent = w; widest = Math.max(widest, probe.getBoundingClientRect().width); });
      rot.removeChild(probe);
      var avail = title.getBoundingClientRect().width;
      if (widest > avail) title.style.fontSize = (parseFloat(getComputedStyle(title).fontSize) * avail / widest * .98) + 'px';
    };
    fitTitle();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle);
    window.addEventListener('resize', fitTitle);
    // słowa przewijają się raz, a sekwencja zatrzymuje się na „styl” + pogrubione „…w którym lepiej się mieszka.”
    var wEl = $('.modern__word', rot), wi = 0, endEl = $('.modern__end'), seq = words, timer = null, goneT = null;
    wEl.textContent = seq[0];
    var step = function () {
      wEl.classList.add('is-out');
      setTimeout(function () {
        if (!timer) return; wi++; wEl.textContent = seq[wi]; wEl.classList.remove("is-out");
        // po ostatnim słowie całe „Bo modernizm to…” znika (zwija się), zostaje sam cytat
        if (wi === seq.length - 1) { clearInterval(timer); goneT = setTimeout(function () { title.style.maxHeight = title.offsetHeight + 'px'; title.offsetHeight; title.classList.add('is-gone'); if (endEl) endEl.classList.add('is-on'); }, 2200); }
      }, 650);
    };
    // start dopiero, gdy tytuł jest dobrze widoczny; po wyjściu z ekranu reset – przy każdym powrocie animacja od początku
    var reset = function () { clearInterval(timer); clearTimeout(goneT); timer = null; wi = 0; title.classList.remove('is-gone'); title.style.maxHeight = ''; wEl.textContent = seq[0]; wEl.classList.remove('is-out'); title.classList.remove('is-final'); if (endEl) endEl.classList.remove('is-on'); };
    var startRot = function () { if (!timer && wi < seq.length - 1) timer = setInterval(step, 2200); };
    var startT = null;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      var r = e[0];
      if (r.isIntersecting && r.intersectionRatio >= .6) { if (!timer && !startT && wi < seq.length - 1) startT = setTimeout(function () { startT = null; startRot(); }, 350); }
      else if (!r.isIntersecting) { clearTimeout(startT); startT = null; reset(); }
      else { clearTimeout(startT); startT = null; }
    }, { threshold: [0, .6], rootMargin: '-8% 0px -8% 0px' }).observe(title);
    else startRot();
  }

  /* ---------- Animacje wejścia ---------- */
  var revealEls = $$('.reveal, .reveal-img');
  if ('IntersectionObserver' in window && !reduced) {
    var rObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { (e.target._reveal || e.target).classList.add('is-in'); rObs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    // .reveal-img jest na starcie całkowicie przycięty (clip-path), więc obserwator nigdy by go nie „zobaczył”:
    // obserwujemy jego ramkę i odsłaniamy obrazek
    revealEls.forEach(function (el) {
      var t = el.classList.contains('reveal-img') && el.parentElement ? el.parentElement : el;
      if (t !== el) t._reveal = el;
      rObs.observe(t);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Licznik w faktach ---------- */
  $$('[data-count]').forEach(function (el) {
    if (reduced || !('IntersectionObserver' in window)) return;
    var target = +el.dataset.count;
    var o = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      o.disconnect();
      var t0 = performance.now();
      (function tick(t) {
        var p = Math.min(1, (t - t0) / 1400);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
    o.observe(el);
  });

  /* ---------- Karuzela wnętrz: na komputerze przewijanie strony przesuwa zdjęcia w poziomie,
     a zdjęcia można też „złapać” i przeciągnąć myszką; na telefonie przesuwanie palcem ---------- */
  var rail = $('#rail'), hs = $('#hscroll'), hsBar = $('#hscroll-bar');
  var hMode = false, hMax = 0;
  var wantH = window.matchMedia('(min-width: 901px) and (pointer: fine)');
  function hLayout() {
    hMode = false; // strona przewija się normalnie – galerię przesuwa się strzałkami, myszką lub palcem
    document.body.classList.toggle('h-rail', hMode);
    hs.style.height = '';
    if (!hMode) return;
    hMax = Math.max(0, rail.scrollWidth - rail.clientWidth);
    hs.style.height = (hs.firstElementChild.offsetHeight + hMax) + 'px';
    hTick();
  }
  function hProgress() { var r = hs.getBoundingClientRect(); return hMax ? Math.min(1, Math.max(0, -r.top / hMax)) : 0; }
  function hTick() {
    if (hMode) rail.scrollLeft = hProgress() * hMax;
    if (hsBar) hsBar.style.transform = 'scaleX(' + (hMode ? hProgress() : (rail.scrollLeft / Math.max(1, rail.scrollWidth - rail.clientWidth))) + ')';
  }
  if (rail && hs) {
    window.addEventListener('scroll', function () { requestAnimationFrame(hTick); }, { passive: true });
    rail.addEventListener('scroll', function () { if (!hMode) requestAnimationFrame(hTick); }, { passive: true });
    window.addEventListener('resize', hLayout);
    if (wantH.addEventListener) wantH.addEventListener('change', hLayout);
    $$('img', rail).forEach(function (im) { if (!im.complete) im.addEventListener('load', hLayout, { once: true }); });
    hLayout();
    // strzałki
    $$('[data-rail]').forEach(function (b) {
      b.addEventListener('click', function () {
        var step = (rail.firstElementChild.getBoundingClientRect().width + 20) * (b.dataset.rail === 'next' ? 1 : -1);
        if (hMode) window.scrollBy({ top: step, behavior: 'smooth' });
        else rail.scrollBy({ left: step, behavior: 'smooth' });
      });
    });
    // przeciąganie myszką
    var dx0 = null, moved = 0, startX = 0;
    rail.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; dx0 = e.clientX; startX = e.clientX; moved = 0; rail.classList.add('is-drag'); e.preventDefault(); });
    window.addEventListener('pointermove', function (e) {
      if (dx0 === null) return;
      var d = e.clientX - dx0; dx0 = e.clientX; moved = Math.max(moved, Math.abs(e.clientX - startX));
      if (hMode) window.scrollBy({ top: -d, behavior: 'instant' }); else rail.scrollLeft -= d;
    });
    window.addEventListener('pointerup', function () { if (dx0 === null) return; dx0 = null; rail.classList.remove('is-drag'); });
    rail.addEventListener('click', function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
    rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* ---------- Lightbox ---------- */
  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbCap = $('#lb-cap');
  var allLb = $$('img[data-lightbox]'), gallery = allLb;
  var lbIdx = 0, lastFocus = null;
  // galeria tylko w obrębie jednej grupy (np. zdjęcia okolicy), a nie wszystkie obrazy strony
  var lbGroup = function (img) { return img.closest('[data-lb-group], [data-slider], .gallery, section') || document.body; };
  function showLb(i) {
    lbIdx = (i + gallery.length) % gallery.length;
    var g = gallery[lbIdx];
    lbImg.src = g.dataset.full || g.currentSrc || g.src;
    lbImg.alt = g.alt;
    lbCap.textContent = g.dataset.lightbox + '  ·  ' + String(lbIdx + 1).padStart(2, '0') + ' / ' + String(gallery.length).padStart(2, '0');
  }
  function openLb(i) { lastFocus = document.activeElement; showLb(i); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); }
  function closeLb() { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); body.style.overflow = ''; if (lastFocus) lastFocus.focus(); }
  allLb.forEach(function (img) {
    img.style.cursor = 'zoom-in';
    img.tabIndex = 0;
    var go = function () { var g = lbGroup(img); gallery = allLb.filter(function (x) { return lbGroup(x) === g; }); openLb(gallery.indexOf(img)); };
    img.addEventListener('click', go);
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  });
  $('.lb-prev', lb).addEventListener('click', function () { showLb(lbIdx - 1); });
  $('.lb-next', lb).addEventListener('click', function () { showLb(lbIdx + 1); });
  $('.lb-close', lb).addEventListener('click', closeLb);
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  /* ---------- Wyszukiwarka mieszkań ---------- */
  var units = window.N75_UNITS || [];
  var uslugi = window.N75_USLUGI || [];
  var all = units.concat(uslugi);  // wyszukiwarka: mieszkania i lokale usługowe z parteru
  function isShop(u) { return u.floor === 0; }
  var out = $('#units-out');
  // domyślnie tabela (lista), kafle jako opcja
  var state = { rooms: [], area: '', floor: '', budget: '', avail: false, view: 'table', sort: 'id', dir: 1, all: false };
  var PAGE = 14;
  var moreBtn = $('#f-more');
  moreBtn.addEventListener('click', function () { state.all = true; render(); });
  $$('.view button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view)); });
  var fmt = new Intl.NumberFormat('pl-PL');
  var fmtA = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var STATUS = { wolne: 'Wolne', rezerwacja: 'Rezerwacja', sprzedane: 'Sprzedane' };

  var floors = Array.from(new Set(all.map(function (u) { return u.floor; }))).sort(function (a, b) { return a - b; });
  var fFloor = $('#f-floor');
  floors.forEach(function (f) { var o = document.createElement('option'); o.value = f; o.textContent = f === 0 ? 'Parter' : 'Piętro ' + f; fFloor.appendChild(o); });

  var cUnit = $('#c-unit');
  all.filter(function (u) { return u.status !== 'sprzedane'; }).forEach(function (u) {
    var o = document.createElement('option'); o.value = u.id; o.textContent = u.id + ' · ' + fmtA.format(u.area) + ' m²'; cUnit.appendChild(o);
  });
  /* index.html?lokal=M1.01#kontakt: formularz z wybranym lokalem (przycisk z karty mieszkania) */
  var askFor = new URLSearchParams(location.search).get('lokal');
  if (askFor && cUnit.querySelector('option[value="' + askFor.replace(/[^\w.]/g, '') + '"]')) cUnit.value = askFor;
  // z porównywarki: index.html?porownanie=M1.01,M2.03#kontakt
  var cmp = (new URLSearchParams(location.search).get('porownanie') || '').replace(/[^\w.,]/g, '');
  if (cmp) { var msg = $('#c-msg'); if (msg && !msg.value) msg.value = 'Dzień dobry, proszę o informacje o lokalach: ' + cmp.split(',').join(', ') + '.'; }
  function cardUrl(id) { return 'm/' + encodeURIComponent(id) + '.html'; }
  // lokale usługowe nie mają karty: prowadzą do formularza z wybranym lokalem
  function unitUrl(u) { return isShop(u) ? '?lokal=' + encodeURIComponent(u.id) + '#kontakt' : cardUrl(u.id); }
  function urlById(id) { return unitUrl(all.filter(function (u) { return u.id === id; })[0]); }

  function ppm(u) { return u.price ? Math.round(u.price / u.area) : null; }
  function priceTxt(u) { return u.status === 'sprzedane' ? '—' : u.price ? fmt.format(u.price) + ' zł' : 'Na zapytanie'; }
  function PH(u, h) { return window.N75PH && u.price && u.status !== 'sprzedane' ? window.N75PH.wrap(u.id, h) : h; }   // cena → historia ceny
  function ppmTxt(u) { return u.status === 'sprzedane' || !u.price ? '—' : fmt.format(ppm(u)) + ' zł'; }
  function roomsTxt(u) { return isShop(u) ? 'Usługi' : u.rooms; }
  function floorTxt(u) { return isShop(u) ? 'Parter' : u.levels.join('–'); }

  function filtered() {
    var list = all.filter(function (u) {
      if (state.rooms.length) {
        if (isShop(u)) return false;
        var r = u.rooms >= 4 ? 4 : u.rooms;
        if (state.rooms.indexOf(r) < 0) return false;
      }
      if (state.area) { var p = state.area.split('-'); if (u.area < +p[0] || u.area >= +p[1]) return false; }
      if (state.floor !== '' && u.floor !== +state.floor) return false;
      if (state.budget) { var bp = state.budget.split('-'); if (!u.price || u.status === 'sprzedane' || u.price < +bp[0] || u.price >= +bp[1]) return false; }
      if (state.avail && u.status !== 'wolne') return false;
      return true;
    });
    var k = state.sort, d = state.dir;
    list.sort(function (a, b) {
      var va = k === 'ppm' ? ppm(a) : a[k], vb = k === 'ppm' ? ppm(b) : b[k];
      if (k === 'price' || k === 'ppm') { if (va == null) va = Infinity; if (vb == null) vb = Infinity; }
      if (k === 'id') { va = a.floor * 100 + parseInt(a.id.split('.')[1], 10); vb = b.floor * 100 + parseInt(b.id.split('.')[1], 10); }
      return (va > vb ? 1 : va < vb ? -1 : 0) * d;
    });
    return list;
  }

  // miniatura prawdziwego rzutu lokalu (z meblami); dwupoziomowe: obie kondygnacje obok siebie
  function planThumb(u) {
    return u.levels.map(function (l) {
      return '<img src="assets/img/plany/lokale/' + u.id + '-' + l + '-sm.webp?v=1798019800" alt="Rzut lokalu ' + u.id + (u.levels.length > 1 ? ', piętro ' + l : '') + '" loading="lazy">';
    }).join('');
  }

  var COLS = [['id', 'Lokal', 'Lokal'], ['floor', 'Piętro', 'P.'], ['rooms', 'Pokoje', 'Pok.'], ['area', 'Metraż', 'm²'], ['price', 'Cena', 'Cena'], ['ppm', 'Cena za m²', ''], ['status', 'Status', '']];
  if (document.documentElement.hasAttribute('data-bez-cen')) COLS = COLS.filter(function (c) { return c[0] !== 'price' && c[0] !== 'ppm'; });
  // krótka cena do wąskich ekranów: 1,24 mln / 475 tys.
  function priceShort(u) { if (u.status === 'sprzedane') return '—'; if (!u.price) return 'zapyt.'; return u.price >= 1e6 ? (u.price / 1e6).toFixed(2).replace('.', ',') + ' mln' : Math.round(u.price / 1000) + ' tys.'; }

  function render() {
    var full = filtered();
    var nA = full.filter(function (u) { return !isShop(u); }).length, nS = full.length - nA;
    $('#f-count').textContent = nA + ' z ' + units.length + ' mieszkań' + (uslugi.length ? ' · ' + nS + ' z ' + uslugi.length + ' lokali usługowych' : '');
    var list = state.all ? full : full.slice(0, PAGE);
    moreBtn.hidden = full.length <= list.length;
    moreBtn.textContent = 'Pokaż wszystkie lokale (' + full.length + ')';
    if (!list.length) { out.innerHTML = '<div class="empty">Brak lokali spełniających kryteria. <button class="bronze" data-reset>Wyczyść filtry</button></div>'; return; }
    var html;
    if (state.view === 'table') {
      html = '<div class="table-scroll"><table class="units"><thead><tr>' +
        COLS.map(function (c) {
          var cls = state.sort === c[0] ? (state.dir > 0 ? 'asc' : 'desc') : '';
          var aria = state.sort === c[0] ? (state.dir > 0 ? 'ascending' : 'descending') : 'none';
          return '<th data-sort="' + c[0] + '" class="' + cls + ' c-' + c[0] + '" aria-sort="' + aria + '" tabindex="0"><span class="l">' + c[1] + '</span><span class="s" aria-hidden="true">' + c[2] + '</span></th>';
        }).join('') + '<th class="c-go"></th><th class="c-fav"><span class="sr-only">Ulubione</span></th></tr></thead><tbody>' +
        list.map(function (u) {
          return '<tr data-id="' + u.id + '" tabindex="0" class="' + (u.status === 'sprzedane' ? 'is-sold' : '') + '">' +
            '<td class="unit-id">' + u.id + '</td><td>' + (isShop(u) ? 'P' : u.floor) + '</td><td>' + roomsTxt(u) + '</td>' +
            '<td class="c-area">' + fmtA.format(u.area) + '<span class="l"> m²</span></td>' +
            '<td class="price c-price">' + PH(u, '<span class="l">' + priceTxt(u) + '</span><span class="s">' + priceShort(u) + '</span>') + '</td><td class="c-ppm">' + ppmTxt(u) + '</td>' +
            '<td class="c-status"><span class="status status--' + u.status + '" title="' + STATUS[u.status] + '"><span class="l">' + STATUS[u.status] + '</span></span></td>' +
            '<td class="go caps c-go"><a href="' + unitUrl(u) + '" tabindex="-1">' + (isShop(u) ? 'Zapytaj' : 'Karta') + '</a></td>' +
            '<td class="c-fav">' + (window.N75Fav && !isShop(u) ? window.N75Fav.heart(u.id) : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      html = '<div class="tiles">' + list.map(function (u) {
        return '<a class="tile" href="' + unitUrl(u) + '" data-id="' + u.id + '">' +
          '<div class="tile__top"><span class="tile__id">' + u.id + '</span><span class="status status--' + u.status + '">' + STATUS[u.status] + '</span>' + (window.N75Fav && !isShop(u) ? window.N75Fav.heart(u.id) : '') + '</div>' +
          '<div class="tile__plan' + (u.levels.length > 1 ? ' tile__plan--two' : '') + '">' + planThumb(u) + '</div>' +
          '<dl><div><dt>Metraż</dt><dd>' + fmtA.format(u.area) + ' m²</dd></div><div><dt>' + (isShop(u) ? 'Rodzaj' : 'Pokoje') + '</dt><dd>' + roomsTxt(u) + '</dd></div>' +
          '<div><dt>Piętro</dt><dd>' + floorTxt(u) + '</dd></div><div><dt>Cena</dt><dd>' + PH(u, priceTxt(u)) + '</dd></div></dl></a>';
      }).join('') + '</div>';
    }
    out.innerHTML = html;
  }

  $$('#f-rooms .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      var v = +c.dataset.v, i = state.rooms.indexOf(v);
      if (i < 0) state.rooms.push(v); else state.rooms.splice(i, 1);
      c.setAttribute('aria-pressed', String(i < 0));
      render();
    });
  });
  $('#f-area').addEventListener('change', function (e) { state.area = e.target.value; render(); });
  fFloor.addEventListener('change', function (e) { state.floor = e.target.value; render(); });
  // przekrój budynku → lista lokali tylko z wybranego piętra; „Cały budynek” lub wyjście poza sekcję → pełna lista
  var floorNote = document.createElement('div'); floorNote.className = 'floor-note'; floorNote.hidden = true;
  var cnt0 = $('#f-count'); if (cnt0 && cnt0.parentElement) cnt0.parentElement.parentElement.insertBefore(floorNote, cnt0.parentElement);
  function setFloorFilter(f) {
    var on = f !== null && f !== undefined && f !== '' && +f >= 0;
    state.floor = on ? String(+f === 7 ? 6 : +f) : ''; fFloor.value = state.floor; state.all = false; render();
    floorNote.hidden = !on;
    if (on) floorNote.innerHTML = '<span class="caps">Lokale: ' + (+state.floor === 0 ? 'parter' : 'piętro ' + state.floor) + '</span><button type="button" class="caps" data-all>Pokaż cały budynek <span aria-hidden="true">×</span></button>';
  }
  floorNote.addEventListener('click', function (e) { if (e.target.closest('[data-all]')) { setFloorFilter(''); document.dispatchEvent(new CustomEvent('n75:building')); } });
  document.addEventListener('n75:floor', function (e) { setFloorFilter(e.detail); });
  var secM = document.getElementById('mieszkania');
  if (secM && window.IntersectionObserver) new IntersectionObserver(function (en) { var r = en[0]; if (!r.isIntersecting && r.boundingClientRect.bottom < 0 && state.floor !== '' && !floorNote.hidden) setFloorFilter(''); }).observe(secM);
  $('#f-avail').addEventListener('change', function (e) { state.avail = e.target.checked; render(); });
  var fBudget = $('#f-budget'); if (fBudget) fBudget.addEventListener('change', function (e) { state.budget = e.target.value; render(); });

  /* szybka wyszukiwarka na początku sekcji: pokoje, piętro, budżet + licznik; przycisk ustawia pełne filtry i przewija do listy */
  (function () {
    var qf = $('#qf'); if (!qf) return;
    var qr = $('#qf-rooms'), ql = $('#qf-floor'), qb = $('#qf-budget');
    floors.forEach(function (f) { if (f < 1) return; var o = document.createElement('option'); o.value = f; o.textContent = f + '. piętro'; ql.appendChild(o); });
    var count = function () {
      var r = qr.value, fl = ql.value, b = qb.value ? qb.value.split('-') : null;
      return units.filter(function (u) {
        if (u.status === 'sprzedane') return false;
        if (r && (u.rooms >= 4 ? 4 : u.rooms) !== +r) return false;
        if (fl && u.floor !== +fl) return false;
        if (b && (!u.price || u.price < +b[0] || u.price >= +b[1])) return false;
        return true;
      }).length;
    };
    var upd = function () { var n = count(); $('#qf-n').textContent = n; $('#qf-w').textContent = n === 1 ? 'apartament' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'apartamenty' : 'apartamentów'; $('#qf-go').disabled = !n; };
    [qr, ql, qb].forEach(function (e) { e.addEventListener('change', upd); }); upd();
    $('#qf-go').addEventListener('click', function () {
      state.rooms = qr.value ? [+qr.value] : []; state.floor = ql.value; state.budget = qb.value; state.avail = true;
      $$('#f-rooms .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(state.rooms.indexOf(+c.dataset.v) >= 0)); });
      fFloor.value = state.floor; if (fBudget) fBudget.value = state.budget; $('#f-avail').checked = true;
      render(); var fd = $('#finder'); if (fd) fd.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.N75Track) window.N75Track('quick_search', { rooms: qr.value, floor: ql.value, budget: qb.value });
    });
  })();
  function resetFilters() {
    state.rooms = []; state.area = ''; state.floor = ''; state.budget = ''; state.avail = false;
    $$('#f-rooms .chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    $('#f-area').value = ''; fFloor.value = ''; $('#f-avail').checked = false; if (fBudget) fBudget.value = '';
    render();
  }
  $('#f-reset').addEventListener('click', resetFilters);
  $$('.view button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.view = b.dataset.view;
      $$('.view button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      render();
    });
  });
  function sortBy(k) { if (state.sort === k) state.dir *= -1; else { state.sort = k; state.dir = 1; } render(); }
  out.addEventListener('click', function (e) {
    if (e.target.closest('[data-reset]')) { resetFilters(); return; }
    var th = e.target.closest('th[data-sort]');
    if (th) { sortBy(th.dataset.sort); return; }
    var row = e.target.closest('tr[data-id]');
    if (row && !e.target.closest('a')) { remember(row.dataset.id); location.href = urlById(row.dataset.id); }
  });
  out.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var th = e.target.closest('th[data-sort]');
    if (th) { sortBy(th.dataset.sort); return; }
    var row = e.target.closest('tr[data-id]');
    if (row) { remember(row.dataset.id); location.href = urlById(row.dataset.id); }
  });
  render();

  /* ---------- Powrót z karty mieszkania do tego samego miejsca na liście ----------
     Przed przejściem do karty zapamiętujemy lokal, filtry, widok i pozycję. Po „wstecz” (także z pamięci Safari)
     albo po kliknięciu „Apartamenty” na karcie wracamy do tego lokalu na liście i na chwilę go podświetlamy. */
  var BACK_KEY = 'n75-lista';
  function pagePath() { return location.pathname.replace(/(index|start)\.html$/, ''); }
  function remember(id, list) {
    try { sessionStorage.setItem(BACK_KEY, JSON.stringify({ id: id, list: list !== false, y: window.scrollY, path: pagePath(), t: Date.now(),
      st: { rooms: state.rooms, area: state.area, floor: state.floor, budget: state.budget, avail: state.avail, view: state.view, sort: state.sort, dir: state.dir, all: state.all } })); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="mieszkanie.html"]'); if (!a) return;
    var m = a.getAttribute('href').match(/[?&]id=([^&#]+)/); if (m) remember(decodeURIComponent(m[1]), !!a.closest('#units-out'));
  }, true);
  function backTarget() {
    var r; try { r = JSON.parse(sessionStorage.getItem(BACK_KEY) || 'null'); } catch (e) {}
    if (!r || r.path !== pagePath() || Date.now() - r.t > 3 * 3600e3) return null;
    return r;
  }
  function restoreList(r) {
    if (!r.list) { var y = r.y || 0, back = function () { window.scrollTo(0, y); }; back(); setTimeout(back, 120); setTimeout(back, 450); window.addEventListener('load', back, { once: true }); return; }
    var s = r.st || {}, changed = false;
    ['area', 'floor', 'budget', 'avail', 'view', 'sort', 'dir', 'all'].forEach(function (k) { if (k in s && state[k] !== s[k]) { state[k] = s[k]; changed = true; } });
    if (Array.isArray(s.rooms) && s.rooms.join() !== state.rooms.join()) { state.rooms = s.rooms.slice(); changed = true; }
    $$('#f-rooms .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(state.rooms.indexOf(+c.dataset.v) >= 0)); });
    $('#f-area').value = state.area; fFloor.value = state.floor; $('#f-avail').checked = !!state.avail; if (fBudget) fBudget.value = state.budget;
    $$('.view button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.view === state.view)); });
    var sel = '[data-id="' + String(r.id).replace(/[^\w.]/g, '') + '"]';
    if (!$(sel, out)) { state.all = true; changed = true; }
    if (changed) render();
    var go = function (smooth) {
      var el = $(sel, out); if (!el) { window.scrollTo(0, r.y || 0); return; }
      var top = el.getBoundingClientRect().top + window.scrollY - Math.max(120, window.innerHeight * 0.35);
      window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
      return el;
    };
    var el = go(false);
    // obrazy i sekcje nad listą mogą jeszcze zmienić wysokość strony – poprawka po chwili
    setTimeout(function () { go(false); }, 120); setTimeout(function () { go(false); }, 450);
    window.addEventListener('load', function () { go(false); }, { once: true });
    if (el) { el.classList.add('is-back'); setTimeout(function () { el.classList.remove('is-back'); }, 2600); }
  }
  (function () {
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type;
    var fromCard = /mieszkanie\.html/.test(document.referrer) && location.hash === '#mieszkania';
    var r = backTarget();
    if (r && (nav === 'back_forward' || fromCard)) restoreList(r);
    // Safari / iPad: strona wraca z pamięci podręcznej bez ponownego ładowania skryptów
    window.addEventListener('pageshow', function (e) { if (e.persisted) { var r2 = backTarget(); if (r2) restoreList(r2); } });
  })();

  /* ---------- Makieta budynku: piętro → rzut z lokalami → karta mieszkania ---------- */
  var mkSvg = $('#mk-svg'), mkPanel = $('#mk-panel');
  if (mkSvg && mkPanel) {
    var NS = 'http://www.w3.org/2000/svg';
    // [x0, x1, y0, y1] kondygnacji wg elewacji PB-AR-301: 5, 6 i 7 cofnięte tarasowo
    var GEO = { 7: [199, 341, 100, 160], 6: [107, 401, 160, 220], 5: [76, 435, 220, 280], 4: [40, 460, 280, 340], 3: [40, 460, 340, 400], 2: [40, 460, 400, 460], 1: [40, 460, 460, 520] };
    var onFloor = function (f) { return f === 0 ? uslugi.slice() : units.filter(function (u) { return u.levels.indexOf(f) >= 0; }); };
    var free = function (l) { return l.filter(function (u) { return u.status === 'wolne'; }).length; };
    var lokali = function (n) { return n === 1 ? 'lokal' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'lokale' : 'lokali'); };
    var wolnych = function (n) { return n === 1 ? 'wolny' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'wolne' : 'wolnych'); };
    function el(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      if (parent) parent.appendChild(e);
      return e;
    }
    var X = function (v) { return 40 + (v - 135) / 1845 * 420; }; // oś x elewacji DWG → makieta
    function bars(g, x0, x1, y0, y1, step) {
      var d = 'M' + x0 + ' ' + y0 + 'H' + x1 + 'M' + x0 + ' ' + y1 + 'H' + x1;
      for (var x = x0; x <= x1 + .01; x += step) d += 'M' + x.toFixed(1) + ' ' + y0 + 'V' + y1;
      el('path', { d: d, class: 'mk-bar' }, g);
    }
    // okno francuskie: dwa skrzydła, opcjonalnie balustrada francuska w dolnej części
    function win(g, x, y, w, h, juliet, single) {
      el('rect', { x: x, y: y, width: w, height: h, class: 'mk-win' }, g);
      if (!single) el('path', { d: 'M' + (x + w / 2) + ' ' + y + 'V' + (y + h), class: 'mk-ln' }, g);
      if (juliet) bars(g, x - .6, x + w + .6, y + h * .56, y + h, 2.2);
    }
    function facade(g, x0, x1, y0, y1, n, opt) {
      var bw = (x1 - x0) / n;
      // gzyms / pas stropowy
      el('rect', { x: x0, y: y0, width: x1 - x0, height: opt.band, class: 'mk-band' }, g);
      for (var i = 0; i < n; i++) {
        var bx = x0 + i * bw;
        if (i) el('path', { d: 'M' + (bx - .9) + ' ' + (y0 + opt.band) + 'V' + y1 + 'M' + (bx + .9) + ' ' + (y0 + opt.band) + 'V' + y1, class: 'mk-ln mk-ln--pil' }, g);
        var single = opt.lastSingle && i === n - 1;
        win(g, bx + bw * .16, y0 + opt.band + opt.top, bw * .68, y1 - y0 - opt.band - opt.top - opt.bot, opt.juliet && !single, single);
      }
    }
    // garaż i parter (bez wyboru)
    var base = el('g', { class: 'mk-base' }, mkSvg);
    var gG = el('g', { class: 'mk-floor mk-floor--garage', tabindex: 0, role: 'button', 'data-floor': -1, 'aria-label': 'Garaż podziemny: miejsca postojowe' }, mkSvg);
    el('rect', { x: 40, y: 598, width: 420, height: 50, class: 'mk-garage' }, gG);
    el('text', { x: 250, y: 628, 'text-anchor': 'middle', class: 'mk-small' }, gG).textContent = 'GARAŻ PODZIEMNY';
    el('text', { x: 478, y: 618, class: 'mk-num' }, gG).textContent = '-1';
    el('text', { x: 478, y: 634, class: 'mk-small' }, gG).textContent = 'MIEJSCA POSTOJOWE';
    gG.addEventListener('click', function () { selectFloor(-1, true); });
    gG.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectFloor(-1, true); } });
    var gGarage = gG;
    el('line', { x1: 0, y1: 594, x2: 600, y2: 594, class: 'mk-groundline' }, base);
    var floorEls = {};
    floorEls[-1] = gGarage;
    // parter: lobby i lokale usługowe (wybieralny jak piętra)
    (function () {
      var list = onFloor(0), nFree = free(list);
      var g = el('g', { class: 'mk-floor mk-floor--0', tabindex: 0, role: 'button', 'data-floor': 0,
        'aria-label': 'Parter: lobby i ' + list.length + ' ' + lokali(list.length) + ' usługowe, ' + nFree + ' ' + wolnych(nFree) }, mkSvg);
      el('rect', { x: 40, y: 520, width: 420, height: 72, class: 'mk-body mk-ground' }, g);
      el('rect', { x: 40, y: 520, width: 420, height: 9, class: 'mk-band' }, g);
      [[210, 355, 'p'], [355, 498, 'p'], [575, 718, 's'], [718, 860, 's'], [938, 1082, 'p'], [1082, 1225, 'p'], [1305, 1445, 's'], [1445, 1588, 's'], [1665, 1785, 's'], [1787, 1933, 'd']].forEach(function (o) {
        var x0 = X(o[0]) + .8, x1 = X(o[1]) - .8, y0 = 537, y1 = 592;
        el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, class: 'mk-door' + (o[2] === 's' ? ' mk-door--glass' : '') }, g);
        if (o[2] === 's') { el('path', { d: 'M' + x0 + ' ' + (y0 + 9) + 'H' + x1, class: 'mk-ln' }, g); return; }
        // panele perforowane (kółka) jak na elewacji
        var cols = o[2] === 'd' ? 3 : 6, rows = 6, cw = (x1 - x0) / cols;
        if (o[2] !== 'd') el('path', { d: 'M' + x0 + ' ' + (y0 + 9) + 'H' + x1, class: 'mk-ln' }, g);
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++)
          el('circle', { cx: x0 + cw * (c + .5), cy: y0 + (o[2] === 'd' ? 8 : 15) + r * 6.4, r: 1.6, class: 'mk-perf' }, g);
      });
      el('path', { d: 'M' + X(198) + ' 529V592M' + X(1980) + ' 529V592', class: 'mk-ln' }, g);
      el('line', { x1: 464, y1: 556, x2: 470, y2: 556, class: 'mk-lead' }, g);
      el('text', { x: 478, y: 552, class: 'mk-num' }, g).textContent = '00';
      el('text', { x: 478, y: 570, class: 'mk-small' }, g).textContent = 'LOBBY · USŁUGI';
      g.addEventListener('click', function () { selectFloor(0, true); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectFloor(0, true); } });
      floorEls[0] = g;
    })();
    [7, 6, 5, 4, 3, 2, 1].forEach(function (f) {
      var gm = GEO[f], list = onFloor(f), nFree = free(list);
      var g = el('g', { class: 'mk-floor', tabindex: 0, role: 'button', 'data-floor': f,
        'aria-label': f === 7 ? 'Piętro 7: górne poziomy apartamentów z 6. piętra' : 'Piętro ' + f + ': ' + list.length + ' ' + lokali(list.length) + ', ' + nFree + ' ' + wolnych(nFree) }, mkSvg);
      if (f === 7) {
        // penthouse: bryła z lamelami pionowymi, przeszklenia i balustrada tarasu
        el('rect', { x: gm[0], y: gm[2] + 6, width: gm[1] - gm[0], height: 54, class: 'mk-body' }, g);
        el('rect', { x: gm[0] - 1, y: gm[2] + 4, width: gm[1] - gm[0] + 2, height: 4, class: 'mk-band' }, g);
        [[X(975), X(1100)], [X(1195), X(1285)]].forEach(function (s) { for (var x = s[0]; x < s[1]; x += 1.8) el('path', { d: 'M' + x.toFixed(1) + ' ' + (gm[2] + 9) + 'V' + (gm[2] + 60), class: 'mk-ln mk-ln--lam' }, g); });
        win(g, X(885), gm[2] + 20, X(975) - X(885) - 3, 22, false); win(g, X(1290), gm[2] + 20, X(1430) - X(1290), 22, false);
        bars(g, X(440), X(1730), 142, 160, 2.4);
        el('rect', { x: gm[0], y: gm[2], width: gm[1] - gm[0], height: gm[3] - gm[2], class: 'mk-hit' }, g);
      } else if (f >= 5) {
        // kondygnacje cofnięte: gzyms, okna francuskie, balustrada tarasu na stropie niżej
        el('rect', { x: gm[0], y: gm[2], width: gm[1] - gm[0], height: gm[3] - gm[2], class: 'mk-body' }, g);
        facade(g, gm[0], gm[1], gm[2], gm[3], f === 5 ? 9 : 7, { band: 9, top: 6, bot: 6, juliet: false });
        if (f === 5) bars(g, 40, 460, 263, 280, 2.4); else bars(g, X(305), X(1870), 203, 220, 2.4);
      } else {
        el('rect', { x: gm[0], y: gm[2], width: gm[1] - gm[0], height: gm[3] - gm[2], class: 'mk-body' }, g);
        facade(g, gm[0], gm[1], gm[2], gm[3], 10, { band: 6, top: 9, bot: 8, juliet: true, lastSingle: true });
      }
      var ty = (gm[2] + gm[3]) / 2;
      el('line', { x1: gm[1] + 4, y1: ty, x2: 470, y2: ty, class: 'mk-lead' }, g);
      el('text', { x: 478, y: ty - 2, class: 'mk-num' }, g).textContent = (f < 10 ? '0' : '') + f;
      el('text', { x: 478, y: ty + 16, class: 'mk-small' }, g).textContent = f === 7 ? 'M6.01 · M6.04 – POZIOM GÓRNY' : nFree + ' ' + wolnych(nFree).toUpperCase() + ' / ' + list.length;
      g.addEventListener('click', function () { selectFloor(f, true); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectFloor(f, true); } });
      floorEls[f] = g;
    });

    var plan = null, curFloor = null;
    function shopPrice(u) { return u.status === 'sprzedane' ? '—' : u.price ? fmt.format(u.price) + ' zł' : 'Cena na zapytanie'; }
    function unitRows(list) {
      return list.map(function (u) {
        return '<li><a class="mk-unit" href="' + cardUrl(u.id) + '" data-id="' + u.id + '">' +
          '<span class="mk-unit__id">' + u.id + '</span>' +
          '<span class="status status--' + u.status + '">' + STATUS[u.status] + '</span>' +
          '<span class="mk-unit__meta">' + u.rooms + ' pok. · ' + fmtA.format(u.area) + ' m²' + (u.levels.length > 1 ? ' · 2 poziomy' : '') + '</span>' +
          '<span class="mk-unit__price">' + PH(u, priceTxt(u)) + '</span></a></li>';
      }).join('');
    }
    var FRAME_UP = null;
    function selectFloor(f, user) {
      curFloor = f;
      if (user) document.dispatchEvent(new CustomEvent('n75:floor', { detail: f >= 0 ? f : '' }));
      Object.keys(floorEls).forEach(function (k) {
        floorEls[k].classList.toggle('is-active', +k === f);
        floorEls[k].setAttribute('aria-pressed', String(+k === f));
      });
      var list = onFloor(f).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
      var nFree = free(list);
      var g0 = f === 0, gm1 = f === -1, PK = (window.N75_PARKING || {});
      var pkInfo = function (k) { var a = PK[k] || []; return a; };
      if (gm1) {
        var liftSp = pkInfo('-1').filter(function (s) { return s.k === 'lift'; }), lifts = liftSp.length, moto = pkInfo('-1').filter(function (s) { return s.k === 'moto'; }).length;
        var plats = liftSp.reduce(function (a, s) { return a + (s.pl || 1); }, 0), cars = liftSp.reduce(function (a, s) { return a + (s.cnt || 0); }, 0), dbl = liftSp.filter(function (s) { return s.pl === 2; }).length;
        mkPanel.innerHTML =
          '<div class="mk__head"><span class="num">Poziom</span><h3 class="display h3">−1</h3><span class="caps muted">Garaż podziemny · ' + lifts + ' platform parkingowych · ' + moto + ' miejsca dla motocykli</span></div>' +
          '<p class="muted mk__note">Hala garażowa z&nbsp;' + lifts + ' stanowiskami Parklift (G01–G' + (lifts < 10 ? '0' : '') + lifts + '): ' + dbl + ' podwójnych (2 platformy obok siebie) i&nbsp;' + (lifts - dbl) + ' pojedyncze – razem ' + plats + ' platform dwupoziomowych, czyli ' + cars + ' miejsc (numeracja 15–58 wg projektu). Razem z&nbsp;' + pkInfo('0').length + ' miejscami na parterze daje to ok. ' + (cars + pkInfo('0').length) + ' miejsc w&nbsp;budynku. Do tego 2 miejsca dla motocykli, 10 komórek lokatorskich (2–3&nbsp;m²), wózkownia (15,46&nbsp;m²), pomieszczenie porządkowe oraz bezpośrednie wejście do klatki i&nbsp;windy przez przedsionki przeciwpożarowe. Wjazd rampą z&nbsp;parteru. Dostępność miejsc potwierdzi biuro sprzedaży.</p>' +
          '<div class="mk__body"><div class="mk__plan" id="mk-plan"></div><div class="mk__side" id="mk-side" hidden></div></div>';
        plan = window.N75Plan.create($('#mk-plan'), { floor: -1, units: [], frame: [70, 100, 1424, 1720], href: function () { return '#'; } });
        if (user && window.matchMedia('(max-width: 900px)').matches) mkPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      mkPanel.innerHTML =
        '<div class="mk__head"><span class="num">' + (g0 ? 'Poziom' : 'Piętro') + '</span><h3 class="display h3">' + (g0 ? 'Parter' : f) + '</h3>' +
        '<span class="caps muted">' + (f === 7 ? 'Górne poziomy ' + list.map(function (u) { return u.id; }).join(' i ') : list.length + ' ' + lokali(list.length) + (g0 ? ' usługowe' : '') + ' · ' + nFree + ' ' + wolnych(nFree)) + '</span></div>' +
        (f === 7 ? '<p class="muted mk__note">Na 7. kondygnacji nie ma samodzielnych mieszkań – to górne poziomy dwupoziomowych apartamentów ' + list.map(function (u) { return u.id; }).join(' i ') + ' z&nbsp;6. piętra. Kliknij apartament, aby zobaczyć cały lokal.</p>' : '') +
        (g0 ? '<p class="muted mk__note">Lobby z&nbsp;recepcją, hala garażowa z&nbsp;' + pkInfo('0').length + ' miejscami postojowymi (P01–P' + pkInfo('0').length + '), komórki lokatorskie i&nbsp;trzy lokale usługowe od strony ulic Narutowicza i&nbsp;Tramwajowej. Przeznaczenie lokali do ustalenia z&nbsp;najemcą lub nabywcą.</p>' : '') +
        '<div class="mk__body"><div class="mk__plan" id="mk-plan"></div>' +
        '<div class="mk__side" id="mk-side" hidden></div></div>' +
        '<div class="mk__foot">' +
        '<a class="mk__cat caps" href="assets/N75_katalog.pdf?v=1798022400" download="N75_katalog.pdf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg><span>Pobierz katalog</span></a></div>';
      // jeden kadr dla wszystkich pięter mieszkalnych: rzuty w tej samej skali i położeniu
      if (!FRAME_UP) {
        var bx = [Infinity, Infinity, -Infinity, -Infinity];
        units.forEach(function (u) { Object.keys(u.shape || {}).forEach(function (k) { if (k !== '0') u.shape[k].forEach(function (p) { bx[0] = Math.min(bx[0], p[0]); bx[1] = Math.min(bx[1], p[1]); bx[2] = Math.max(bx[2], p[0]); bx[3] = Math.max(bx[3], p[1]); }); }); });
        var pw = (bx[2] - bx[0]) * .04, ph = (bx[3] - bx[1]) * .04;
        FRAME_UP = [bx[0] - pw, bx[1] - ph, bx[2] - bx[0] + 2 * pw, bx[3] - bx[1] + 2 * ph];
      }
      var zones = (window.N75_STREFY || []).filter(function (z) { return z.floor === f; });
      plan = window.N75Plan.create($('#mk-plan'), {
        floor: f, units: list.concat(zones), frame: g0 ? [70, 100, 1424, 1720] : FRAME_UP, href: function (u) { return u.kind ? ({ foyer: '#wnetrza', wellness: '#udogodnienia' }[u.kind] || '#' + u.id.toLowerCase()) : g0 ? '?lokal=' + encodeURIComponent(u.id) + '#kontakt' : cardUrl(u.id); },
        onPick: function (u, ev) { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault();
          // drugie kliknięcie w zaznaczony lokal = przejście na jego podstronę
          if (shownId === u.id && !u.kind && u.floor !== 0) { location.href = 'm/' + encodeURIComponent(u.id) + '.html'; return; }
          showUnit(u); }
      });
      if (user && window.matchMedia('(max-width: 900px)').matches) mkPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function showZone(u) {
      var side = $('#mk-side');
      side.hidden = false; side.parentNode.classList.add('has-detail');
      var n = u.gallery.length, i = 0;
      side.innerHTML = '<div class="mk-detail mk-zone">' +
        '<button type="button" class="mk-back caps" data-back>← Wszystkie lokale</button>' +
        '<div class="mk-detail__head"><div class="mk-detail__id display">' + u.title + '</div></div>' +
        '<p class="muted mk-zone__txt">' + u.text + '</p>' +
        '<div class="mk-zone__sl"><div class="mk-zone__track">' + u.gallery.map(function (g, k) {
          return '<figure class="mk-zone__fig' + (k ? '' : ' is-on') + '"><img src="assets/img/' + g[0] + '.webp" alt="' + g[1] + '"' + (k ? ' loading="lazy"' : '') + '></figure>';
        }).join('') + '</div>' +
        '<div class="mk-zone__nav"><span class="mk-zone__cap caps"></span><span class="mk-zone__count caps"></span>' +
        '<button type="button" class="mk-zone__btn" data-z="-1" aria-label="Poprzednie zdjęcie">←</button><button type="button" class="mk-zone__btn" data-z="1" aria-label="Następne zdjęcie">→</button></div></div>' +
        '<a class="btn btn--line caps" href="' + u.link[0] + '">' + u.link[1] + '</a>' +
      '</div>';
      var figs = $$('.mk-zone__fig', side), cap = $('.mk-zone__cap', side), cnt = $('.mk-zone__count', side);
      function go(k) {
        i = (k + n) % n;
        figs.forEach(function (f, x) { f.classList.toggle('is-on', x === i); });
        cap.textContent = u.gallery[i][1]; cnt.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      }
      go(0);
      $$('[data-z]', side).forEach(function (b) { b.addEventListener('click', function () { go(i + +b.dataset.z); }); });
      var sl = $('.mk-zone__sl', side), x0 = null;
      sl.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      sl.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
      plan.zoomTo(u.id);
      var back = $('[data-back]', side); back.focus({ preventScroll: true });
      back.addEventListener('click', function () {
        plan.zoomOut();
        side.innerHTML = ''; side.hidden = true; side.parentNode.classList.remove('has-detail');
      });
    }
    var shownId = null;
    function showUnit(u) {
      shownId = u.id;
      if (u.kind) { showZone(u); return; }
      var side = $('#mk-side');
      side.hidden = false; side.parentNode.classList.add('has-detail');
      var shop = u.floor === 0;
      var two = !shop && u.levels.length > 1;
      side.innerHTML = shop ?
        '<div class="mk-detail">' +
          '<button type="button" class="mk-back caps" data-back>← Wszystkie lokale</button>' +
          '<div class="mk-detail__head"><div class="mk-detail__id display">' + u.id + '</div></div>' +
          '<span class="status status--' + u.status + '">' + STATUS[u.status] + '</span>' +
          '<dl class="mk-detail__spec">' +
            '<div><dt>Rodzaj</dt><dd>' + u.name + '</dd></div>' +
            '<div><dt>Powierzchnia</dt><dd>' + fmtA.format(u.area) + ' m²</dd></div>' +
            '<div><dt>Poziom</dt><dd>Parter</dd></div>' +
            (document.documentElement.hasAttribute('data-bez-cen') ? '' : '<div><dt>Cena</dt><dd>' + PH(u, shopPrice(u)) + '</dd></div>') +
          '</dl>' +
          '<a class="btn btn--solid caps" href="?lokal=' + encodeURIComponent(u.id) + '#kontakt" data-ask="' + u.id + '">Zapytaj o lokal <span class="arrow"></span></a>' +
        '</div>' :
        '<div class="mk-detail">' +
          '<button type="button" class="mk-back caps" data-back>← Wszystkie lokale</button>' +
          '<div class="mk-detail__head"><div class="mk-detail__id display">' + u.id + '</div>' + (window.N75Fav ? window.N75Fav.heart(u.id) : '') + '</div>' +
          '<span class="status status--' + u.status + '">' + STATUS[u.status] + '</span>' +
          '<dl class="mk-detail__spec">' +
            '<div><dt>Powierzchnia</dt><dd>' + fmtA.format(u.area) + ' m²</dd></div>' +
            '<div><dt>Pokoje</dt><dd>' + u.rooms + '</dd></div>' +
            '<div><dt>Piętro</dt><dd>' + u.levels.join('–') + (two ? ' <small>(2 poziomy)</small>' : '') + '</dd></div>' +
            (document.documentElement.hasAttribute('data-bez-cen') ? '' : '<div><dt>Cena</dt><dd>' + PH(u, priceTxt(u)) + '</dd></div>' +
            '<div><dt>Cena za m²</dt><dd>' + fmt.format(ppm(u)) + ' zł</dd></div>') +
          '</dl>' +
          '<button type="button" class="btn btn--line caps mk-3d" data-3d="' + u.id + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Zm0 0v9m0 9v-9m9-4.5L12 12 3 7.5"/></svg><span>Wersja 3D</span></button>' +
          '<a class="btn btn--solid caps" href="' + cardUrl(u.id) + '">Karta mieszkania <span class="arrow"></span></a>' +
          '<a class="btn btn--line caps" href="?lokal=' + encodeURIComponent(u.id) + '#kontakt" data-ask="' + u.id + '">Zapytaj o lokal</a>' +
        '</div>';
      plan.zoomTo(u.id);
      var back = $('[data-back]', side); back.focus({ preventScroll: true });
      back.addEventListener('click', function () {
        plan.zoomOut();
        side.innerHTML = ''; side.hidden = true; side.parentNode.classList.remove('has-detail'); shownId = null;
      });
      $('[data-ask]', side).addEventListener('click', function (e) {
        e.preventDefault(); cUnit.value = u.id; $('#kontakt').scrollIntoView({ behavior: 'smooth' });
      });
      var b3 = $('[data-3d]', side);
      if (b3) b3.addEventListener('click', function () { if (window.N75Doll) window.N75Doll.open(u.id, 'Apartament ' + u.id); });
    }
    // lista ↔ rzut: podświetlenie i wybór lokalu
    function hl(e, on) {
      var a = e.target.closest && e.target.closest('.mk-unit[data-id]');
      if (a && plan) plan.highlight(a.dataset.id, on);
      if (!a) return;
      a.classList.toggle('is-hl', on);
    }
    mkPanel.addEventListener('mouseover', function (e) {
      var p = e.target.closest && e.target.closest('.pl-unit[data-id]');
      if (p) { var li = $('.mk-unit[data-id="' + p.dataset.id + '"]', mkPanel); if (li) li.classList.add('is-hl'); }
      hl(e, true);
    });
    mkPanel.addEventListener('mouseout', function (e) {
      var p = e.target.closest && e.target.closest('.pl-unit[data-id]');
      if (p) { var li = $('.mk-unit[data-id="' + p.dataset.id + '"]', mkPanel); if (li) li.classList.remove('is-hl'); }
      hl(e, false);
    });
    mkPanel.addEventListener('focusin', function (e) { hl(e, true); });
    mkPanel.addEventListener('focusout', function (e) { hl(e, false); });
    mkPanel.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.mk-unit[data-id]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      showUnit(units.concat(uslugi).filter(function (u) { return u.id === a.dataset.id; })[0]);
    });
    selectFloor(0, false);

    // „Budynek rośnie”: przy pierwszym pojawieniu się makiety piętra składają się od garażu po dach, z licznikiem
    var mkHint = $('.mk__hint'), mkWrap = $('#makieta');
    if (mkWrap && 'IntersectionObserver' in window) {
      mkSvg.classList.add('mk--prebuild');
      var hintTxt = mkHint ? mkHint.textContent : '';
      var build = function () {
        var order = [mkSvg.querySelector('.mk-base')].concat([0, 1, 2, 3, 4, 5, 6, 7].map(function (f) { return floorEls[f]; }));
        mkSvg.classList.remove('mk--prebuild'); mkSvg.classList.add('mk--building');
        order.forEach(function (g, i) {
          setTimeout(function () {
            g.classList.add('is-built');
            if (mkHint) mkHint.innerHTML = i > 1 ? 'Kondygnacja <b>0' + (i - 1) + '</b> / 07' : (i ? 'Parter' : 'Garaż');
            if (i === order.length - 1) setTimeout(function () { mkSvg.classList.remove('mk--building'); if (mkHint) mkHint.textContent = hintTxt; }, 900);
          }, 180 + i * 230);
        });
      };
      var bo = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { bo.disconnect(); build(); } }, { threshold: .35 });
      bo.observe(mkSvg);
    }
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lb.classList.contains('is-open')) closeLb();
      else if (body.classList.contains('menu-open')) setMenu(false);
    }
    if (lb.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') showLb(lbIdx - 1);
      if (e.key === 'ArrowRight') showLb(lbIdx + 1);
    }
  });

  /* ---------- Formularz (bez backendu; do podpięcia) ---------- */
  var form = $('#form'), msg = $('#form-msg');
  form.addEventListener('input', function once() { form.removeEventListener('input', once); if (window.N75Track) window.N75Track('form_start', { form_name: 'Strona główna – Porozmawiajmy' }); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#c-name').value.trim(), contact = $('#c-contact').value.trim();
    var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact), okTel = contact.replace(/[^\d]/g, '').length >= 9 && /^[+\d\s()-]+$/.test(contact);
    if (!name || !(okMail || okTel)) { msg.textContent = 'Podaj imię oraz numer telefonu lub adres e-mail.'; return; }
    if (!$('#c-consent').checked) { msg.textContent = 'Zaznacz zgodę na przetwarzanie danych.'; return; }
    if (form.elements._honey && form.elements._honey.value) return;
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true; msg.textContent = 'Wysyłanie…';
    window.N75Send({ 'Imię': name, 'Kontakt': contact, 'Lokal': cUnit.value || '', 'Wiadomość': $('#c-msg').value.trim(), 'Formularz': 'Strona główna – Porozmawiajmy' }).then(function () {
      var EN = document.documentElement.lang === 'en', ok = document.createElement('div');
      ok.className = 'form__ok'; ok.setAttribute('role', 'status');
      ok.innerHTML = '<p class="display h3">' + (EN ? 'Thank you, ' : 'Dziękujemy, ') + name.replace(/[<>&"]/g, '') + '!</p><p>' +
        (EN ? 'We have your enquiry. Your advisor will call you back within 1 working day (9:00–18:00) to arrange a private presentation.' : 'Mamy Twoje zgłoszenie. Doradca oddzwoni w ciągu 1 dnia roboczego (9:00–18:00), żeby umówić prywatną prezentację.') +
        '</p><p class="form__ok-alt">' + (EN ? 'In a hurry? Call ' : 'Pilna sprawa? Zadzwoń: ') + '<a href="tel:+48799278344">+48 799 278 344</a></p>';
      form.reset(); msg.textContent = ''; form.classList.add('is-sent'); form.appendChild(ok); ok.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }).catch(function () {
      msg.innerHTML = 'Nie udało się wysłać formularza. Zadzwoń: <a href="tel:+48799278344">+48 799 278 344</a> lub napisz: <a href="mailto:mieszkania@uniqum.pl">mieszkania@uniqum.pl</a>.';
    }).then(function () { btn.disabled = false; });
  });


  /* ---------- Przekrój budynku pod makietą 3D: kondygnacje z opisem, kliknięcie wybiera piętro na makiecie ---------- */
  (function () {
    var box = document.getElementById('przekroj-svg'); if (!box) return;
    var U = window.N75_UNITS || [], cnt = function (f) { return U.filter(function (u) { return u.floor === f; }).length; };
    var apt = function (n) { return n + (n === 1 ? ' apartament' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? ' apartamenty' : ' apartamentów'); };
    var G = 430, H = 44, X0 = 300, W = 470, LX = 832;   // linia terenu, wysokość kondygnacji, lico ulicy, szerokość budynku
    var L = [
      { f: -1, y: G, h: 64, x1: X0 + W + 10, label: 'Garaż podziemny', sub: '44 miejsca na platformach · komórki lokatorskie' },
      { f: 0, y: G - 54, h: 54, x1: X0 + W, label: 'Parter', sub: 'Foyer z recepcją · 3 lokale usługowe · hala na 14 aut' },
      { f: 1, label: '1. piętro', sub: apt(cnt(1)) + ' · basen, jacuzzi, sauna, siłownia' },
      { f: 2, label: '2. piętro', sub: apt(cnt(2)) },
      { f: 3, label: '3. piętro', sub: apt(cnt(3)) },
      { f: 4, label: '4. piętro', sub: apt(cnt(4)) },
      { f: 5, label: '5. piętro', sub: apt(cnt(5)) + ' · tarasy', x1: X0 + W - 46 },
      { f: 6, label: '6. piętro', sub: apt(cnt(6)) + ' · tarasy na dachu', x1: X0 + W - 110 }
    ];
    var top = G - 54;
    L.forEach(function (l) { if (l.f > 0) { l.h = H; l.y = top - H; top = l.y; } if (!l.x1) l.x1 = X0 + W; });
    var o = '<svg viewBox="0 0 1180 ' + (G + 92) + '" class="przekroj__img">';
    // park po drugiej stronie ulicy
    for (var t = 0; t < 4; t++) { var tx = 44 + t * 40, tr = 18 + (t % 2) * 6; o += '<circle class="pk-tree" cx="' + tx + '" cy="' + (G - 34 - tr) + '" r="' + tr + '"/><path class="pk-line" d="M' + tx + ' ' + (G - 34) + 'V' + G + '"/>'; }
    o += '<text class="pk-note" x="104" y="' + (G + 22) + '" text-anchor="middle">park im. Staszica</text><text class="pk-note" x="' + (X0 - 56) + '" y="' + (G + 22) + '" text-anchor="middle">ul. Narutowicza</text>';
    o += '<path class="pk-ground" d="M10 ' + G + 'H' + (LX - 20) + '"/>';
    L.slice().reverse().forEach(function (l) {
      var y = l.f < 0 ? G : l.y, h = l.h, x1 = l.x1;
      o += '<g class="pk-floor" tabindex="0" role="button" data-floor="' + l.f + '" aria-label="' + l.label + ': ' + l.sub + '">' +
        '<rect class="pk-slab" x="' + X0 + '" y="' + y + '" width="' + (x1 - X0) + '" height="' + h + '"/>';
      if (l.f >= 1) for (var k = 1; k < 6; k++) { var wx = X0 + 16 + k * ((x1 - X0 - 32) / 6); if (wx < x1 - 20) o += '<rect class="pk-win" x="' + (wx - 14) + '" y="' + (y + 9) + '" width="28" height="' + (h - 16) + '"/>'; }
      if (l.f === 1) o += '<rect class="pk-pool" x="' + (X0 + W / 2 - 70) + '" y="' + (y + h - 16) + '" width="140" height="11"/>';
      if (l.f === 0) o += '<rect class="pk-door" x="' + (X0 + 40) + '" y="' + (y + 14) + '" width="36" height="' + (h - 14) + '"/><rect class="pk-win" x="' + (X0 + 120) + '" y="' + (y + 12) + '" width="120" height="' + (h - 22) + '"/><rect class="pk-win" x="' + (X0 + 270) + '" y="' + (y + 12) + '" width="80" height="' + (h - 22) + '"/>';
      if (l.f === -1) for (var c = 0; c < 9; c++) { var cx = X0 + 26 + c * 50; o += '<path class="pk-car" d="M' + cx + ' ' + (y + 24) + 'h34M' + cx + ' ' + (y + 46) + 'h34"/>'; }
      var rail = function (a, b, yy) { var r = '<path class="pk-rail" d="M' + a + ' ' + (yy - 10) + 'H' + b; for (var q = a; q <= b; q += 12) r += 'M' + q + ' ' + yy + 'v-10'; return r + '"/>'; };
      if (l.f === 5) o += rail(x1 + 4, X0 + W - 4, y + h);
      if (l.f === 6) o += rail(x1 + 4, L[6].x1 - 4, y + h) + rail(X0 + 4, x1 - 4, y);
      var ly = y + h / 2;
      o += '<path class="pk-lead" d="M' + (x1 + 6) + ' ' + ly + 'H' + (LX - 12) + '"/>' +
        '<text class="pk-lab" x="' + LX + '" y="' + (ly - 3) + '">' + l.label + '</text><text class="pk-sub" x="' + LX + '" y="' + (ly + 12) + '">' + l.sub + '</text></g>';
    });
    o += '</svg>';
    box.innerHTML = o;
    var go = function (g) {
      var f = g.getAttribute('data-floor'), t = document.querySelector('#mk-svg .mk-floor[data-floor="' + f + '"]');
      var mk = document.getElementById('makieta'); if (mk) mk.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (t) setTimeout(function () { t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, 350);
    };
    $$('.pk-floor', box).forEach(function (g) {
      g.addEventListener('click', function () { go(g); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(g); } });
    });
  })();

  /* ---------- Parallax hero: film wolniej niż strona, napisy odpływają i gasną; nagłówki sekcji z lekkim opóźnieniem ---------- */
  (function () {
    if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var hero = $('.hero'), media = hero && $('.hero__media', hero), content = hero && $('.hero__content', hero), raf = 0;
    var heads = $$('main h2.display').filter(function (h) { return !h.closest('.hero, .values, .modern, .draw'); });
    var run = function () {
      raf = 0; var y = window.scrollY, vh = window.innerHeight;
      if (hero && y < hero.offsetHeight + 50) {
        if (media) media.style.translate = '0 ' + (y * 0.35).toFixed(1) + 'px';
        if (content) { content.style.translate = '0 ' + (y * -0.12).toFixed(1) + 'px'; content.style.opacity = Math.max(0, 1 - y / (vh * 0.75)).toFixed(3); }
      }
      heads.forEach(function (h) { var r = h.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return; var k = (r.top + r.height / 2 - vh / 2) / vh; h.style.translate = '0 ' + (k * 34).toFixed(1) + 'px'; });
    };
    var ask = function () { if (!raf) raf = requestAnimationFrame(run); };
    window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask); run();
  })();

  /* ---------- Parallax: zdjęcia przesuwają się wolniej niż strona (tylko przy pełnym ruchu) ---------- */
  (function () {
    if (reduced || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var imgs = $$('.panorama img, .arch-slide img, .arka__bg, img.px');
    if (!imgs.length) return;
    var vis = new Set(), raf = 0;
    var frameOf = function (e) { return e.closest('.arch-slide, .panorama, .px-box') || e; };
    var run = function () {
      raf = 0; var vh = window.innerHeight;
      vis.forEach(function (e) {
        var r = frameOf(e).getBoundingClientRect(), k = ((r.top + r.height / 2) - vh / 2) / (vh + r.height);   // -0.5 … 0.5
        e.style.setProperty('--px', (k * -14).toFixed(2) + '%');
      });
    };
    var ask = function () { if (!raf) raf = requestAnimationFrame(run); };
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { var img = x.target._pxImg; if (x.isIntersecting) vis.add(img); else vis.delete(img); }); ask(); }, { rootMargin: '120px 0px' });
    imgs.forEach(function (e) { e.classList.add('has-px'); var f = frameOf(e); f._pxImg = e; io.observe(f); });
    window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
  })();

  /* ---------- 5 filarów: długie słowa (np. LOKALIZACJA) zmniejszane tak, żeby zawsze mieściły się w szerokości ekranu ---------- */
  (function () {
    var words = $$('.values .vw__word'); if (!words.length) return;
    var fit = function () {
      // wszystkie słowa w tej samej wielkości: dopasowanie do najdłuższego (np. ARCHITEKTURA)
      var max = Math.min(document.documentElement.clientWidth * 0.9, 1500), fs = 1e9;
      words.forEach(function (w) { w.style.fontSize = ''; });
      words.forEach(function (w) { var cur = w.scrollWidth, f = parseFloat(getComputedStyle(w).fontSize); fs = Math.min(fs, max > 0 && cur > max ? f * max / cur : f); });
      if (fs < 1e9) words.forEach(function (w) { w.style.fontSize = fs.toFixed(1) + 'px'; });
    };
    var t; var later = function () { clearTimeout(t); t = setTimeout(fit, 60); };
    fit(); window.addEventListener('resize', later); window.addEventListener('load', later);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
    // zmiana języka lub koncepcji (inne litery / krój) – dopasuj ponownie
    var mo = new MutationObserver(later); words.forEach(function (w) { mo.observe(w, { childList: true, subtree: true, characterData: true }); });
    new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['data-kierunek', 'data-k3b', 'data-k4', 'data-k5', 'lang'] });
  })();

  /* ---------- Cztery wartości: typograficzna sekwencja odtwarzana automatycznie (gdy sekcja jest na ekranie) ---------- */
  (function () {
    var tr = document.getElementById('values-track'); if (!tr) return;
    var ws = $$('.vw', tr), nav = $$('.values__nav span', tr), gh = $$('.values__ghost span', tr), num = document.getElementById('values-n');
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, cl = function (v) { return Math.min(1, Math.max(0, v)); };
    var L = ws.map(function (w) { return $$('.vl > span', w); }), cur = -1, N = ws.length;
    // przy „ograniczonym ruchu” (często domyślnie w Windows) słowa tylko przenikają się, bez wjazdu liter
    var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var PER = 7500, x = -.2, last = 0, on = false, paused = false, hover = false, resumeT = 0;   // ok. 7,5 s na filar
    function draw() {
      ws.forEach(function (w, k) {
        var Lk = $$('.vl > span', w), t = ((x - k + .5) % N + N) % N - .5, n = Lk.length;   // litery czytane na bieżąco (wersja EN podmienia słowa)
        Lk.forEach(function (s, i) {
          // przewijanie jak bęben: stare słowo w całości odjeżdża do góry, a nowe w tym samym czasie wjeżdża od dołu
          var d = i / Math.max(1, n - 1) * .03;
          var inn = ease(cl((t + .16 - d) / .16)), out = ease(cl((t - .84 - d) / .16));
          s.style.setProperty('--y', ((1 - inn) * 135 - out * 135).toFixed(2) + '%');   // 135%: ogonki liter (J) chowają się całe
        });
        var o = cl((t + .02) / .2) * (1 - cl((t - .7) / .14));
        w.style.setProperty('--o', o.toFixed(3)); w.classList.toggle('is-on', o > .5);
      });
      var xm = ((x % N) + N) % N, i = Math.floor(xm + .2) % N;
      nav.forEach(function (s, k) { s.style.setProperty('--b', k === i ? cl(xm - k + .2 > N - 1 ? xm - N - k + .2 : xm - k + .2).toFixed(3) : (k < i ? 1 : 0)); });
      if (i !== cur) { cur = i; if (num) num.textContent = '0' + (i + 1); nav.forEach(function (s, k) { s.classList.toggle('is-on', k === i); }); gh.forEach(function (g, k) { g.classList.toggle('is-on', k === i); }); }
    }
    function tick(ts) {
      if (!on) return;
      var dt = last ? Math.min(100, ts - last) : 0; last = ts;
      if (!paused && !hover) x += dt / PER;
      draw(); requestAnimationFrame(tick);
    }
    new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!v) on = false; }, { threshold: .35 }).observe(tr);
    // pauza: kliknięcie w hasło zatrzymuje (drugie wznawia); etykiety na dole przełączają hasło bez zatrzymywania
    var setP = function (v) { paused = v; tr.classList.toggle('is-paused', v); };
    nav.forEach(function (s, k) { s.setAttribute('role', 'button'); s.setAttribute('tabindex', '0'); var go = function () { x = Math.floor(x / N) * N + k - .02; if (x < 0) x += N; draw(); clearTimeout(resumeT); setP(false); };   /* przełącza hasło i animacja leci dalej (bez pauzy) */ s.addEventListener('click', go); s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    var stage = tr.querySelector('.values__stage');
    stage.addEventListener('click', function (e) { if (e.target.closest('.vw__to')) return; e.preventDefault(); e.stopPropagation(); clearTimeout(resumeT); setP(!paused); }, true);
    draw();
  })();


  /* ---------- Hero: film startuje sam (wyciszony), gdy przeglądarka wstrzyma autoodtwarzanie – rusza przy pierwszym dotyku/przewinięciu; poza ekranem pauza ---------- */
  (function () {
    var v = $('.hero__video'); if (!v) return;
    // oszczędzanie danych / wolne łącze komórkowe: zamiast filmu (ok. 3 MB) sam kadr startowy
    var cn = navigator.connection; if (cn && (cn.saveData || /(^|-)2g|3g/.test(cn.effectiveType || ''))) { v.removeAttribute('autoplay'); v.preload = 'none'; $$('source', v).forEach(function (s) { s.remove(); }); v.load(); return; }
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true;
    var inView = true;
    v.addEventListener('playing', function () { v.classList.add('is-playing'); });
    if (!v.paused && v.currentTime > 0) v.classList.add('is-playing');
    var root = document.documentElement, held = root.classList.contains('intro-on');
    var play = function () { if (!inView || held) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); };
    // film zawsze od początku: czeka za ekranem powitalnym i rusza od 0 s dopiero po jego zniknięciu
    var restart = function () { try { v.currentTime = 0; } catch (e) {} play(); };
    if (held) {
      v.pause(); try { v.currentTime = 0; } catch (e) {}
      new MutationObserver(function (m, o) { if (!root.classList.contains('intro-on')) { o.disconnect(); held = false; restart(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
      v.addEventListener('play', function () { if (held) v.pause(); });
    }
    // ponowne otwarcie strony (przeglądarka w Messengerze/Instagramie, powrót z innej aplikacji, „wstecz”): też od początku
    window.addEventListener('pageshow', function (e) { if (e.persisted) restart(); });
    var hiddenAt = 0;
    document.addEventListener('visibilitychange', function () { if (document.hidden) { hiddenAt = Date.now(); return; } if (hiddenAt && Date.now() - hiddenAt > 15000 && window.scrollY < innerHeight) restart(); });
    play();
    v.addEventListener('loadeddata', play); v.addEventListener('canplay', play);
    ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'scroll', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function once() { if (v.paused) play(); }, { passive: true, once: true });
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) play(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { inView = e[0].isIntersecting; if (inView) play(); else v.pause(); }).observe(v);
    // Sceny filmu: [początek (s), środek kadru na wąskim ekranie, powiększenie od→do (powolny najazd = głębia), wysokość punktu najazdu]
    // Scena 1: budynek powiększony i podniesiony, jesienne gałęzie schodzą na dół kadru jako rama.
    var SC = [[0, .47, 1.1, 1.13, '30%'], [1.9, .48, 1, 1.07, '50%'], [6.4, .6, 1, 1.07, '50%'], [10.6, .6, 1, 1.06, '50%'], [14.8, .36, 1, 1.06, '50%']], END = 18.83;
    var GROUP = [0, 1, 2, 2, 2];   // trzy punkty: architektura, atrium, wellness
    var hero = v.closest('.hero'), dots = document.createElement('div');
    dots.className = 'hero__dots';
    dots.innerHTML = ['Architektura', 'Atrium', 'Wellness'].map(function (n, i) { return '<button type="button" aria-label="' + n + '" data-g="' + i + '"></button>'; }).join('');
    hero.appendChild(dots);
    dots.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var g = +b.dataset.g; v.currentTime = SC[GROUP.indexOf(g)][0] + .05; play(); });
    var lastScene = -1, lastW = 0;
    (function frame() {
      requestAnimationFrame(frame);
      var W = v.clientWidth, H = v.clientHeight; if (!W || !H) return;
      var t = v.currentTime, si = 0;
      for (var i = 0; i < SC.length; i++) if (t >= SC[i][0]) si = i;
      if (si === lastScene && W === lastW) return;
      var c = SC[si], newScene = si !== lastScene; lastScene = si; lastW = W;
      // kadr liczony tylko przy zmianie sceny albo szerokości – nie przy chowaniu się paska adresu
      var vis = Math.min(1, (W / H) / (16 / 9));
      if (vis > .8) v.style.objectPosition = '';
      else v.style.objectPosition = Math.max(0, Math.min(100, (c[1] - vis / 2) / (1 - vis) * 100)).toFixed(1) + '% 50%';
      dots.querySelectorAll('button').forEach(function (b) { b.classList.toggle('is-on', +b.dataset.g === GROUP[si]); });
      if (!newScene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var dur = ((si + 1 < SC.length ? SC[si + 1][0] : END) - t);
      v.style.transition = 'none'; v.style.transformOrigin = '50% ' + c[4]; v.style.transform = 'scale(' + c[2] + ')';
      void v.offsetWidth;
      v.style.transition = 'transform ' + Math.max(.5, dur).toFixed(2) + 's linear'; v.style.transform = 'scale(' + c[3] + ')';
    })();
  })();

  /* ---------- Hero: żywa wizualizacja – przelatujące ptaki, auto na Narutowicza, światła w oknach N75 ---------- */
  (function () {
    var media = $('.hero__media'), img = media && $('img', media); if (!img) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var IW = 3200, IH = 2400;
    var WIN = [[1546,388,11,15],[1434,403,33,35],[1470,406,28,33],[1501,406,12,39],[1355,466,27,26],[1461,479,13,24],[1508,483,16,32],[1256,522,42,34],[1243,527,8,11],[1313,529,22,33],[1401,540,31,23],[1446,546,34,36],[1631,548,15,28],[1574,550,47,13],[1494,552,30,37],[1853,553,13,39],[1587,563,9,17],[1739,581,27,36],[1845,610,18,38],[1460,620,21,20],[1162,639,9,10],[1191,643,23,25],[1273,655,24,27],[1324,665,16,35],[1348,671,40,35],[1849,671,12,24],[1394,677,16,31],[1425,680,10,30],[1499,693,29,25],[1149,697,29,33],[1769,697,19,40],[1846,696,14,13],[1589,700,20,29],[1570,707,14,12],[1742,711,8,20],[1284,724,17,21],[1349,734,12,39],[1767,740,23,10],[1649,746,16,21],[1136,764,11,23],[1558,772,21,37],[1289,785,14,20],[1129,799,19,17],[1457,819,27,39]];
    var fx = document.createElement('div'); fx.className = 'hero__fx'; fx.setAttribute('aria-hidden', 'true');
    var inn = document.createElement('div'); inn.className = 'hero__fxin'; fx.appendChild(inn); media.appendChild(fx);
    // okna: nakładka „zgaszonego” okna i ciepłego rozbłysku, każde w swoim rytmie
    WIN.forEach(function (w, i) {
      var d = document.createElement('i'); d.className = 'hfx-win';
      d.style.cssText = 'left:' + w[0] + 'px;top:' + w[1] + 'px;width:' + w[2] + 'px;height:' + w[3] + 'px;animation-duration:' + (48 + (i * 7.3) % 40).toFixed(1) + 's;animation-delay:-' + ((i * 11.7) % 80).toFixed(1) + 's';
      if (i % 3 === 0) d.classList.add('hfx-win--warm');
      inn.appendChild(d);
    });
    // klucz ptaków na tle nieba
    var birds = document.createElement('div'); birds.className = 'hfx-birds';
    [[0, 0, 1], [-46, 18, .9], [-92, 34, .85], [-40, -16, .92], [-86, -30, .8], [-138, 48, .75], [-128, -44, .78]].forEach(function (b, k) {
      var s = document.createElement('span'); s.className = 'hfx-bird'; s.style.cssText = 'left:' + b[0] + 'px;top:' + b[1] + 'px;transform:scale(' + b[2] + ');animation-delay:-' + (k * .13).toFixed(2) + 's';
      s.innerHTML = '<svg viewBox="0 0 40 16"><path d="M0 9 Q10 0 20 8 Q30 0 40 9 Q30 4 20 12 Q10 4 0 9Z"/></svg>'; birds.appendChild(s);
    });
    inn.appendChild(birds);
    // prawdziwe auta z wizualizacji: w miejscu postoju łata jezdni, a samo auto (wycięte z obrazu) powoli jedzie swoim pasem
    [['a', 1715, 928, 108, 66], ['b', 1849, 868, 92, 62]].forEach(function (c) {
      var road = document.createElement('img'); road.className = 'hfx-road'; road.src = 'assets/img/hero-droga-' + c[0] + '.webp?v=2'; road.alt = '';
      road.style.cssText = 'left:' + c[1] + 'px;top:' + c[2] + 'px;width:' + c[3] + 'px;height:' + c[4] + 'px'; inn.appendChild(road);
      var car = document.createElement('img'); car.className = 'hfx-auto hfx-auto--' + c[0]; car.src = 'assets/img/hero-auto-' + c[0] + '.webp?v=2'; car.alt = '';
      car.style.cssText = 'left:' + c[1] + 'px;top:' + c[2] + 'px;width:' + c[3] + 'px;height:' + c[4] + 'px'; inn.appendChild(car);
    });
    function fit() {
      var W = media.clientWidth, H = media.clientHeight, s = Math.max(W / IW, H / IH);
      var op = getComputedStyle(img).objectPosition.split(' ').map(function (v) { return parseFloat(v) / 100; });
      var x = (W - IW * s) * (isNaN(op[0]) ? .5 : op[0]), y = (H - IH * s) * (isNaN(op[1]) ? .5 : op[1]);
      inn.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(5) + ')';
    }
    fit(); window.addEventListener('resize', fit);
    // poza ekranem animacje stoją
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { fx.classList.toggle('is-paused', !e[0].isIntersecting); }).observe(media);
  })();

  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();




})();
