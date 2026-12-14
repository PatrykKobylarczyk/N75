/* CRM sprzedaży (uniqum-crm): jedno miejsce konfiguracji połączenia strony N75 z CRM.
   - formularze (assets/js/extras.js): kopia każdego zgłoszenia trafia do CRM (e-mail przez FormSubmit działa jak dotąd),
   - cennik: ceny, statusy (wolne / rezerwacja / sprzedane) i historia cen z zakładki Lokale w CRM.
     Gdy CRM nie odpowie, strona pokazuje ceny z assets/js/units.js.
   Ten plik stoi zaraz po units.js (strony z lokalami) albo po extras.js (pozostałe).

   UKRYTE: dopóki ENABLED = false, strona działa jak dotąd.
   Test bez publikacji: otwórz stronę z ?crm=test (zapamiętuje się w tej przeglądarce), wyłączenie: ?crm=off.
   Publicznie: wpisz adres wdrożonego CRM (np. https://uniqum-crm.vercel.app) i ustaw ENABLED = true.
   Pliki dla dane.gov.pl: na Vercelu tej strony ustaw N75_PRICES_URL = <adres CRM>/api/public/n75/ceny (docs/dane-gov.md). */
(function () {
  'use strict';
  var CRM = window.N75_CRM = { URL: 'https://uniqum-crm.vercel.app', ENABLED: true, PROJECT: 'N75' };
  var test = false;
  try {
    var cq = new URLSearchParams(location.search).get('crm');
    if (cq === 'test') localStorage.setItem('n75-crm-test', '1');
    if (cq === 'off') localStorage.removeItem('n75-crm-test');
    test = localStorage.getItem('n75-crm-test') === '1';
  } catch (e) {}
  CRM.base = CRM.URL.replace(/\/$/, '');
  CRM.test = test && !CRM.ENABLED;               // zgłoszenia testowe trafiają do CRM ze źródłem „(TEST)”
  CRM.active = !!CRM.base && (CRM.ENABLED || test);

  // ceny z CRM: skrypt musi wykonać się przed skryptami strony, dlatego wstawiany synchronicznie zaraz po units.js
  if (CRM.active && window.N75_UNITS && document.readyState === 'loading') {
    document.write('<script src="' + CRM.base + '/api/units?p=N75&format=js"><\/script>');
  }
})();
