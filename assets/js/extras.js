/* Wspólne dodatki dla wszystkich stron: ulubione lokale, pasek kontaktu na telefonie,
   płynne przewijanie i wejście numerów sekcji. Bez zależności. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KEY = 'n75-ulubione';
  var PHONE = '+48799278344', PHONE_TXT = '+48 799 278 344';
  /* Wysyłka zgłoszeń z formularzy na e-mail działu sprzedaży (FormSubmit, bez własnego serwera).
     Pierwsze zgłoszenie wysyła na adres prośbę o aktywację – trzeba w niej kliknąć „Activate Form”. */
  var LEAD_MAIL = 'fryderyk@uniqum.pl';

  /* CRM sprzedaży (uniqum-crm): kopia każdego zgłoszenia trafia do CRM.
     UKRYTE: dopóki ENABLED = false, strona działa jak dotąd (tylko e-mail przez FormSubmit).
     Test bez publikacji: otwórz stronę z ?crm=test (zapamiętuje się w tej przeglądarce), wyłączenie: ?crm=off.
     Publicznie: wpisz URL wdrożonego CRM i ustaw ENABLED = true. */
  var CRM = { URL: '', ENABLED: false, PROJECT: 'N75' };
  var crmTest = false;
  try {
    var cq = new URLSearchParams(location.search).get('crm');
    if (cq === 'test') localStorage.setItem('n75-crm-test', '1');
    if (cq === 'off') localStorage.removeItem('n75-crm-test');
    crmTest = localStorage.getItem('n75-crm-test') === '1';
  } catch (e) {}
  function crmSend(data) {
    if (!CRM.URL || !(CRM.ENABLED || crmTest)) return;
    var src = {}; try { src = JSON.parse(sessionStorage.getItem('n75-zrodlo') || '{}'); } catch (e) {}
    var c = data['Kontakt'] || '', isMail = /@/.test(c);
    var msg = [data['Wiadomość'], data['Dodatkowo'] ? 'Dodatkowo: ' + data['Dodatkowo'] : '', data['Formularz'] ? 'Formularz: ' + data['Formularz'] : '',
      window.N75Source ? 'Źródło: ' + window.N75Source() : ''].filter(Boolean).join('\n');
    var body = { project: CRM.PROJECT, name: data['Imię'] || '', email: isMail ? c : '', phone: isMail ? '' : c, unit: data['Lokal'] || '', message: msg,
      consent: true, consent_text: 'Zgoda na przetwarzanie danych w celu odpowiedzi na zapytanie (formularz na stronie N75)', page: location.href, test: crmTest && !CRM.ENABLED };
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'].forEach(function (k) { if (src[k]) body[k] = src[k]; });
    // osobno od e-maila: błąd CRM nigdy nie blokuje wysyłki formularza
    try { fetch(CRM.URL.replace(/\/$/, '') + '/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(function () {}); } catch (e) {}
  }

  window.N75Send = function (data) {
    crmSend(data);
    var body = { _subject: 'N75 – zapytanie' + (data['Lokal'] ? ' o ' + data['Lokal'] : '') + ' (' + (data['Imię'] || '') + ')', _template: 'table', _captcha: 'false', 'Strona': location.href };
    Object.keys(data).forEach(function (k) { if (data[k]) body[k] = data[k]; });
    // skąd przyszedł klient (kampania, wyszukiwarka, portal) – assets/js/consent.js
    if (window.N75Source) { try { body['Źródło'] = window.N75Source(); } catch (e) {} }
    if (/@/.test(data['Kontakt'] || '')) body._replyto = data['Kontakt'];
    return fetch('https://formsubmit.co/ajax/' + LEAD_MAIL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === 'false' || j.success === false) throw new Error(j.message || ('HTTP ' + r.status)); return j; }); })
      .then(function (j) {
        // konwersja do GA4 / Google Ads / Meta (przez GTM): tylko po udanej wysyłce
        if (window.N75Track) window.N75Track('generate_lead', { form_name: data['Formularz'] || '', unit_id: data['Lokal'] || '' });
        return j;
      });
  };
  var onIndex = !!document.getElementById('kontakt');
  var base = onIndex ? '' : 'index.html';

  /* ---------- Ulubione (pamiętane w tej przeglądarce) ---------- */
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  var favs = read();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(favs)); } catch (e) {} }
  function has(id) { return favs.indexOf(id) >= 0; }
  function toggle(id) {
    if (has(id)) favs.splice(favs.indexOf(id), 1); else favs.push(id);
    save(); sync();
    document.dispatchEvent(new CustomEvent('n75:fav', { detail: { id: id, on: has(id), list: favs.slice() } }));
  }
  function sync() {
    $$('[data-fav]').forEach(function (b) {
      var on = has(b.dataset.fav);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', (on ? 'Usuń z ulubionych: ' : 'Dodaj do ulubionych: ') + b.dataset.fav);
      var l = $('.fav__label', b); if (l) l.textContent = on ? 'W ulubionych' : 'Dodaj do ulubionych';
    });
    var n = favs.length;
    $$('.fav-count').forEach(function (c) { c.textContent = n; c.hidden = !n; });
    $$('.fav-link').forEach(function (a) { a.classList.toggle('has-favs', !!n); });
  }
  // kliknięcie serduszka nie otwiera karty lokalu ani wiersza tabeli
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fav]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    toggle(b.dataset.fav);
  }, true);
  window.N75Fav = { list: function () { return favs.slice(); }, has: has, toggle: toggle, sync: sync,
    heart: function (id, extra) {
      return '<button type="button" class="fav' + (extra ? ' ' + extra : '') + '" data-fav="' + id + '" aria-pressed="false" aria-label="Dodaj do ulubionych: ' + id + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg></button>';
    } };

  // link „Ulubione” w nagłówku
  var hr = $('.header__right');
  if (hr && !$('.fav-link', hr)) {
    var a = document.createElement('a');
    a.href = 'porownaj.html'; a.className = 'fav-link caps'; a.setAttribute('aria-label', 'Ulubione lokale i porównanie');
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg><span class="fav-count" hidden>0</span>';
    hr.insertBefore(a, hr.firstChild);
  }
  sync();
  // treść dodana później (tabela, kafle, makieta) też dostaje stan serduszek
  if ('MutationObserver' in window) {
    var t = null;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(sync, 30); }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- WhatsApp: zwykły link do czatu (bez wtyczek i skryptów zewnętrznych), z gotową wiadomością ---------- */
  function waUrl() {
    var id = new URLSearchParams(location.search).get('id'), en = document.documentElement.lang === 'en';
    var msg = id && /mieszkanie\.html/.test(location.pathname) ? (en ? 'Hello, I am interested in apartment ' + id + ' at N75.' : 'Dzień dobry, pytam o apartament ' + id + ' w N75.') : (en ? 'Hello, I am interested in the N75 apartments.' : 'Dzień dobry, pytam o apartamenty N75.');
    return 'https://wa.me/' + PHONE.replace(/\D/g, '') + '?text=' + encodeURIComponent(msg);
  }
  /* kontakt na wierzchu w nagłówku (laptop): telefon i WhatsApp */
  var hr = $('.header__right');
  if (hr && !$('.hdr-contact')) {
    var hc = document.createElement('div'); hc.className = 'hdr-contact';
    hc.innerHTML = '<a href="tel:' + PHONE + '" class="hdr-contact__a" aria-label="Zadzwoń: ' + PHONE_TXT + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5l2.6 3.3-1.7 2.4a11.5 11.5 0 0 0 7.3 7.3l2.4-1.7 3.3 2.6-1.6 3a3 3 0 0 1-3 1.3C9.6 20.5 3.5 14.4 2.3 8a3 3 0 0 1 1.3-3z"/></svg><span>' + PHONE_TXT + '</span></a>' +
      '<a href="' + waUrl() + '" target="_blank" rel="noopener" class="hdr-contact__a hdr-contact__wa" aria-label="Napisz na WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M8.6 7.9c.3-.6.6-.6.9-.6h.6c.2 0 .4.1.5.4l.8 1.9c.1.2 0 .5-.1.7l-.5.6c-.1.2-.2.4 0 .6.4.8 1 1.5 1.7 2.1.6.5 1.2.8 1.8 1.1.2.1.4 0 .6-.1l.7-.8c.2-.2.4-.3.7-.2l1.8.9c.3.1.4.3.4.5 0 .5-.2 1.4-1.1 1.9-.7.4-1.7.5-3.2-.1-1.6-.6-3.2-2-4.3-3.5-.9-1.3-1.4-2.6-1.4-3.5 0-.8.3-1.5.6-1.9z" fill="currentColor" stroke="none"/></svg><span>WhatsApp</span></a>';
    hr.insertBefore(hc, hr.firstChild);
  }
  /* ---------- Pasek kontaktu przyklejony do dołu (telefon) ---------- */
  if (!$('.mbar')) {
    var bar = document.createElement('div');
    bar.className = 'mbar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Szybki kontakt');
    bar.innerHTML =
      '<a class="mbar__call" href="tel:' + PHONE + '" aria-label="Zadzwoń: ' + PHONE_TXT + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5l2.6 3.3-1.7 2.4a11.5 11.5 0 0 0 7.3 7.3l2.4-1.7 3.3 2.6-1.6 3a3 3 0 0 1-3 1.3C9.6 20.5 3.5 14.4 2.3 8a3 3 0 0 1 1.3-3z"/></svg><span>Zadzwoń</span></a>' +
      '<a class="mbar__wa" href="' + waUrl() + '" target="_blank" rel="noopener" aria-label="Napisz na WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M8.6 7.9c.3-.6.6-.6.9-.6h.6c.2 0 .4.1.5.4l.8 1.9c.1.2 0 .5-.1.7l-.5.6c-.1.2-.2.4 0 .6.4.8 1 1.5 1.7 2.1.6.5 1.2.8 1.8 1.1.2.1.4 0 .6-.1l.7-.8c.2-.2.4-.3.7-.2l1.8.9c.3.1.4.3.4.5 0 .5-.2 1.4-1.1 1.9-.7.4-1.7.5-3.2-.1-1.6-.6-3.2-2-4.3-3.5-.9-1.3-1.4-2.6-1.4-3.5 0-.8.3-1.5.6-1.9z" fill="currentColor" stroke="none"/></svg><span>WhatsApp</span></a>' +
      '<a class="mbar__ask" href="' + base + '#kontakt"><span>Zapytaj o lokal</span><span class="arrow" aria-hidden="true"></span></a>';
    document.body.appendChild(bar);
    // strona główna: pasek tylko w sekcji „Odkryj apartamenty”; karta lokalu: cały czas poza hero i formularzem; inne podstrony: bez paska
    var hero = $('.hero'), list = document.getElementById('mieszkania');
    var isUnit = /mieszkanie\.html/.test(location.pathname) || !!document.getElementById('u-contact');
    var upd = function () {
      var y = window.scrollY, vh = window.innerHeight, show;
      if (list) { var kt = document.getElementById('kontakt'), kr = kt ? kt.getBoundingClientRect() : null; show = !(hero && y < hero.offsetHeight * .7) && !(kr && kr.top < vh * .7 && kr.bottom > 0); var vt = document.getElementById('values-track'); if (vt) { var vr = vt.getBoundingClientRect(); if (vr.top < vh * .5 && vr.bottom > vh * .5) show = false; } }
      else if (isUnit) { show = !(hero && y < hero.offsetHeight * .6); var contact = document.getElementById('u-contact'); if (contact) { var r = contact.getBoundingClientRect(); if (r.top < vh * .85 && r.bottom > 0) show = false; } }
      else show = false;
      document.body.classList.toggle('has-mbar', !!(list || isUnit));
      bar.classList.toggle('is-on', show);
    };
    window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  }

  /* ---------- Wejście numerów sekcji ---------- */
  var nums = $$('.sec-head .num');
  if (nums.length && 'IntersectionObserver' in window) {
    nums.forEach(function (n) { n.classList.add('num-in'); });
    // obserwujemy cały nagłówek sekcji: sam numer jest przed wejściem przycięty (clip-path) i przeglądarka uznaje go za niewidoczny
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { var n = e.target.querySelector('.num'); if (n) n.classList.add('is-shown'); io.unobserve(e.target); } });
    }, { threshold: .5 });
    nums.forEach(function (n) { io.observe(n.parentNode); });
  }

  /* ---------- Kotwice na tej samej stronie: przewijanie bez dopisywania #sekcji do adresu ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var h = a.getAttribute('href'), i = h.indexOf('#');
    if (i < 0) return;
    var path = h.slice(0, i), id = h.slice(i + 1);
    if (path && path !== location.pathname.split('/').pop() && !(path === 'index.html' && /\/(index\.html)?$/.test(location.pathname))) return;
    var t = id === 'top' || id === '' ? document.body : document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    if (t === document.body) window.scrollTo({ top: 0, behavior: 'smooth' }); else t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ---------- Płynne przewijanie kółkiem myszy (komputer) ----------
     Ruch kółka trafia do „celu”, a strona dopływa do niego z wygaszaniem. Natywny scroll pozostaje
     źródłem prawdy (działają sticky, kotwice, klawiatura, pasek przewijania). Ekrany dotykowe bez zmian. */
  (function () {
    var fine = window.matchMedia('(pointer: fine)'), reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || reduce.matches || !window.requestAnimationFrame) return;
    var root = document.documentElement, target = window.scrollY, current = window.scrollY, raf = null, ours = false;
    var EASE = .095;                                   // 0–1: mniejsze = dłuższe dopływanie
    var maxY = function () { return root.scrollHeight - window.innerHeight; };
    // czy element pod kursorem sam przewija się w pionie (menu, listy, mapy, tabele)
    function scrollableParent(el, dy) {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.classList && (el.classList.contains('leaflet-container'))) return true;
        var st = getComputedStyle(el), oy = st.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
          if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
        }
      }
      return false;
    }
    function loop() {
      current += (target - current) * EASE;
      if (Math.abs(target - current) < .4) current = target;
      ours = true; window.scrollTo({ top: current, behavior: 'instant' });
      raf = current === target ? null : requestAnimationFrame(loop);
    }
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented) return;                                  // powiększanie strony
      if (document.body.classList.contains('menu-open') || document.querySelector('.lightbox.is-open')) return;
      var dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (Math.abs(e.deltaX) > Math.abs(dy)) return;                                // przewijanie w bok (gładzik)
      if (scrollableParent(e.target, dy)) return;
      e.preventDefault();
      if (!raf) { current = window.scrollY; target = current; }
      target = Math.max(0, Math.min(maxY(), target + dy));
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: false });
    // inne źródła przewijania (kotwice, klawiatura, pasek, skrypty) przejmują stery
    window.addEventListener('scroll', function () {
      if (ours) { ours = false; return; }
      if (raf) { cancelAnimationFrame(raf); raf = null; }
      current = target = window.scrollY;
    }, { passive: true });
    window.addEventListener('resize', function () { target = Math.min(target, maxY()); });
  })();
})();
