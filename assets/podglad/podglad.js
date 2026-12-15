/* PODGLĄD KONCEPCJI N75 – trzy kierunki graficzne, każdy z własnym logo (tylko gałąź podglądu) */
(function () {
  'use strict';
  var KEY = 'n75-podglad2', H = document.documentElement;
  var DIR = [
    ['', 'Obecny', 'Kremowy papier, mosiądz, cienki geometryczny krój. Obecne logo liniowe.'],
    ['k1', 'Koncepcja 01', 'Geometria i konstrukcja: koła, półkola i łuki, polska awangarda. Bordo, glina, róż, fiolet. Logo z figur geometrycznych.'],
    ['k2', 'Koncepcja 02', 'Rytm i modularność: prostokąty, pionowe podziały, szachownica i efekt luksferów. Zieleń, brąz, błękit. Logo modułowe z pionowych pasów.'],
    ['k3', 'Koncepcja 03', 'Kolory obecnej strony (kremowy papier, mosiądz, ciepła czerń) z krojami, kształtami i logo Koncepcji 01: koła, półkola, łuki, zaokrąglone przyciski, logo geometryczne.'],
    ['k3b', 'Koncepcja 03b', 'Koncepcja 03 delikatnie poprawiona: hero z ćwiartką koła i trzema liniami w stylu streamline lat 30., lżejsze nagłówki, wszystkie łuki do góry, numery w mosiądzu, 5 powodów bez numerów i linków, cieńsze przyciski.'],
    ['k4', 'Koncepcja 04', 'Koncepcja 03b w klimacie szyldów lat 30.: logo i nagłówki w kroju „N75 Szyld” (wzór: neon księgarni S. Seipelta, Łódź), nagłówki w pasie dwóch linii, drobne napisy wąskimi wersalikami, liczby i ceny jak numeracja na tablicach, barwy czarno-białej fotografii z mosiądzem, delikatne światło neonu w hero, separatory z trzech linii i tabliczka adresowa w stopce.'],
    ['k6', 'Koncepcja 05', 'Narutowicza75: modernizm Bauhausu i łódzkich szyldów lat 30. Kremowy papier, bordo, wiśnia, chłodny błękit i orzech. Logo NARUTOWICZA75 z obłych liter jak All Round Gothic, teksty jak Rivett Grotesk (kroje zastępcze: Urbanist i Hanken Grotesk). Duży napis NARUTOWICZA75 u dołu hero, bordowe przyciski-pigułki, błękitny pasek i orzechowe liczby.'],
    ['k5', 'Koncepcja 05 (brąz)', 'Koncepcja 03b z jednolitą typografią lat 30.: logo i wszystkie napisy jednym geometrycznym groteskiem jak z malowanego szyldu przy pl. Marszałka Józefa Piłsudskiego (Łódź, lata 30.) – wersaliki, równa kreska, szerokie odstępy. Mocny akcent metalicznego brązu: logo, nagłówki, przyciski, liczby i linie z połyskiem metalu, tabliczka z adresem w hero i w stopce.']
  ];
  var STY = [['', 'Obecna'], ['kamien', 'Lata 30 · kamień'], ['mosiadz', 'Lata 30 · mosiężne litery'], ['szyld', 'Lata 30 · szyld']];
  var ACC = [['', 'Mosiądz', '#9c7149'], ['zielen', 'Zieleń', '#4f7262'], ['rosso', 'Rosso', '#9a3b32'], ['blekit', 'Błękit', '#4f7a8a']];
  /* n75.vercel.app/nowa/ – publiczna wersja strony w koncepcji 03b, bez panelu podglądu */
  var FIX = /^\/(nowa(?:-\d[\d-]*)?|en)(\/|$)/.test(location.pathname);
  var st = {}; if (FIX) st = { kierunek: 'k3b' }; else { try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  var q = new URLSearchParams(location.search); ['akcent', 'kierunek', 'styl'].forEach(function (k) { if (q.has(k)) st[k] = q.get(k); }); }

  var fl = document.createElement('link'); fl.rel = 'stylesheet';
  fl.href = 'https://fonts.googleapis.com/css2?family=Syne:wght@500;600;700&family=Outfit:wght@300;400;500;600&family=Archivo:wdth,wght@100..125,300..700&family=Instrument+Sans:wght@400;500&family=Major+Mono+Display&family=Josefin+Sans:ital,wght@0,200..600;1,200..500&family=Poiret+One&family=Sacramento&family=Urbanist:wght@300..700&family=Hanken+Grotesk:wght@300..600&display=swap';
  // /nowa i /en: krój Outfit jest lokalny (podglad.css) i ładowany od razu – Google Fonts tylko w podglądzie kierunków
  if (!FIX) document.head.appendChild(fl);

  /* ---------- logo ---------- */
  // Koncepcja 01: logo z figur geometrycznych (wg przesłanego wzoru)
  // /nowa: krótki znak n75 z planszy Koncepcji 02 (obły, jak napis NARUTOWICZA75)
  var LN = { vb: '0 0 231 100', svg: '<path d="M17.7 99.7C18.7 99.1 18.6 102.5 18.7 68.8C18.8 39.0 18.8 39.0 19.0 38.1C19.2 37.5 19.3 36.7 19.4 35.6C19.5 33.9 19.7 33.1 20.8 30.1C22.3 25.9 26.2 21.6 29.9 20.1C30.4 19.9 31.2 19.6 31.7 19.4C32.1 19.2 33.4 18.8 34.4 18.5L36.3 18.0L42.1 18.0L47.9 18.0L49.8 18.5C50.8 18.8 52.0 19.2 52.5 19.4C52.9 19.6 53.7 19.9 54.3 20.1C58.0 21.6 61.9 25.9 63.4 30.1C64.4 33.1 64.6 33.9 64.8 35.6C64.8 36.7 65.0 37.5 65.1 38.1C65.4 39.0 65.4 39.0 65.5 68.8C65.5 98.5 65.5 98.6 65.8 99.0C66.3 100.0 65.9 99.9 74.8 99.9C83.8 99.9 83.3 100.0 83.9 99.0C84.3 98.3 84.2 36.8 83.8 35.3C83.7 34.6 83.5 33.7 83.5 32.7C83.4 31.2 83.2 30.6 81.9 25.5C81.8 25.0 81.5 24.2 81.3 23.7C81.1 23.3 80.7 22.4 80.5 21.7C78.9 17.4 74.3 11.3 70.6 8.7C70.1 8.3 69.2 7.7 68.7 7.3C67.5 6.3 61.8 3.5 59.7 2.8C58.1 2.3 54.8 1.4 54.3 1.4C54.2 1.4 53.5 1.3 52.8 1.1C51.8 0.9 51.0 0.8 49.6 0.7C48.3 0.7 47.5 0.6 46.8 0.3C45.2 -0.1 39.0 -0.1 37.4 0.3C36.7 0.6 35.9 0.7 34.5 0.7C33.2 0.8 32.3 0.9 31.4 1.1C30.7 1.3 30.0 1.4 29.9 1.4C29.4 1.4 26.1 2.3 24.5 2.8C22.4 3.5 16.7 6.3 15.4 7.3C14.9 7.7 14.1 8.3 13.5 8.7C9.9 11.3 5.3 17.4 3.7 21.7C3.4 22.4 3.1 23.3 2.9 23.7C2.7 24.2 2.4 25.0 2.3 25.5C0.9 30.6 0.8 31.2 0.7 32.7C0.7 33.7 0.5 34.6 0.3 35.3C-0.0 36.7 -0.1 98.3 0.3 99.0C0.8 100.0 0.7 100.0 9.6 100.0C17.1 99.9 17.3 99.9 17.7 99.7Z"/><path d="M126.4 99.7C127.3 99.2 127.3 99.3 127.3 92.9C127.4 87.5 127.4 87.2 127.7 86.3C127.9 85.6 128.0 85.0 128.1 82.7C128.1 80.6 128.2 79.8 128.4 79.1C128.5 78.6 128.7 77.7 128.8 77.0C128.8 76.3 129.0 75.4 129.1 74.8C129.3 74.3 129.4 73.3 129.5 72.7C129.6 72.0 129.7 71.0 129.9 70.3C130.1 69.6 130.2 68.9 130.2 68.7C130.2 68.4 130.8 66.0 131.3 64.0C131.6 62.7 132.1 60.7 132.4 59.6C132.6 58.5 134.7 52.4 135.1 51.4C135.3 51.1 135.7 50.1 136.0 49.3C136.7 47.4 137.1 46.6 138.1 45.0C138.6 44.3 139.1 43.4 139.2 43.1C139.7 42.2 142.6 37.9 143.5 36.7C144.0 36.1 144.5 35.4 144.7 35.1C145.0 34.7 146.0 33.5 147.1 32.4C148.2 31.2 149.3 29.9 149.6 29.5C150.3 28.5 150.8 28.0 151.8 27.3C153.1 26.4 157.0 22.7 157.3 22.1C157.6 21.3 157.6 3.7 157.2 3.1C156.7 2.1 160.3 2.2 124.0 2.2C87.3 2.2 91.2 2.0 90.4 3.7C89.8 4.8 89.8 7.6 90.3 9.4C90.7 10.8 90.7 13.6 90.3 15.1C89.8 16.8 90.0 17.9 90.9 18.4C91.3 18.6 91.5 18.6 108.9 18.7C128.3 18.8 127.0 18.7 129.0 19.7C131.5 21.0 131.6 24.3 129.2 27.3C128.2 28.5 125.3 32.8 124.9 33.7C124.7 34.1 124.2 34.9 123.7 35.6C122.7 37.2 120.9 40.9 120.1 42.8C119.8 43.6 119.4 44.6 119.3 45.0C118.8 45.9 116.1 54.1 115.9 55.1C115.8 55.6 115.6 56.3 115.5 56.8C115.0 58.7 114.4 61.2 114.4 61.5C114.4 61.8 114.3 62.3 113.4 65.8C113.2 66.5 113.0 67.7 112.9 68.4C112.9 69.0 112.7 70.0 112.6 70.5C112.5 71.0 112.3 72.0 112.2 72.7C112.2 73.3 112.0 74.3 111.9 74.8C111.7 75.4 111.6 76.5 111.5 77.4C111.4 78.3 111.3 79.3 111.1 79.9C110.9 80.7 110.9 81.2 110.8 85.3C110.7 89.5 110.7 89.8 110.4 90.7C110.0 92.0 110.0 98.3 110.3 99.0C110.9 100.0 110.8 100.0 118.9 100.0C125.8 99.9 126.0 99.9 126.4 99.7Z"/><path d="M197.1 99.6C197.7 99.5 198.6 99.4 199.9 99.3C202.1 99.2 203.6 98.8 206.5 97.9C208.6 97.3 214.3 94.4 215.5 93.4C216.0 93.0 216.9 92.4 217.4 92.0C218.5 91.2 222.3 87.4 222.9 86.5C223.1 86.2 223.7 85.5 224.1 84.9C226.3 82.1 227.4 80.1 228.6 76.5C229.9 72.7 230.1 71.9 230.2 70.6C230.3 69.9 230.5 68.9 230.6 68.3C231.0 66.8 231.0 61.2 230.6 59.7C230.5 59.2 230.3 58.2 230.2 57.6C230.1 56.1 229.3 53.0 228.8 51.8C228.6 51.4 228.2 50.5 228.0 49.8C227.3 48.0 226.1 45.6 224.9 43.9C222.8 40.6 216.8 35.0 213.8 33.5C213.4 33.3 212.7 32.9 212.2 32.6C211.7 32.3 210.8 31.8 210.3 31.6C209.8 31.4 209.0 31.1 208.6 30.9C208.1 30.7 207.3 30.4 206.7 30.3C206.0 30.1 204.7 29.7 203.8 29.4L202.0 28.8L195.1 28.8C187.1 28.7 187.3 28.7 186.7 27.5C185.9 26.0 186.8 21.6 188.1 20.4C189.1 19.4 187.1 19.5 209.5 19.4C229.4 19.4 229.6 19.4 230.0 19.1C230.9 18.6 230.9 18.9 230.9 10.8C230.9 2.6 230.9 3.0 230.0 2.5C229.3 2.0 176.3 2.1 175.6 2.5C174.7 3.0 174.0 4.5 173.4 7.1C172.9 9.4 172.5 10.8 171.9 12.6C171.4 14.3 171.0 15.8 170.5 18.0C170.4 18.5 170.1 19.7 169.8 20.6C169.3 22.2 168.9 23.4 168.3 25.9C167.7 28.4 167.4 29.6 166.9 31.3C166.4 33.0 166.1 34.2 165.5 36.7C164.9 39.2 164.5 40.4 164.0 42.1C163.7 43.1 163.4 44.2 163.3 44.6C163.2 45.0 162.9 46.1 162.6 47.1C161.0 52.2 160.5 54.8 161.1 55.5C161.6 56.1 161.9 56.1 169.7 56.1C178.2 56.0 177.6 56.2 179.3 53.8C180.7 51.7 184.1 48.6 185.9 47.8C190.8 45.3 195.1 44.7 199.5 45.9C203.1 46.8 205.1 48.0 207.8 50.7C211.2 54.0 211.9 55.1 213.2 59.4C213.9 61.5 213.8 67.5 213.1 69.5C212.1 72.5 210.9 74.3 207.8 77.3C205.2 80.0 204.4 80.5 200.4 81.8C196.2 83.2 193.7 83.1 188.7 81.4C186.4 80.7 182.4 77.9 181.4 76.4C181.2 76.1 180.7 75.4 180.2 74.8C179.8 74.3 179.1 73.4 178.8 72.9C177.1 70.4 177.9 70.6 169.1 70.6C162.0 70.6 161.8 70.6 161.4 70.8C159.9 71.7 160.3 74.0 163.2 79.7C165.6 84.4 166.1 85.1 170.0 89.0C173.4 92.4 176.6 94.8 179.7 96.3C182.1 97.5 187.7 99.1 190.0 99.3C190.6 99.3 191.5 99.5 192.1 99.6C193.5 100.0 193.5 100.0 194.9 99.9C195.8 99.9 196.5 99.8 197.1 99.6Z"/>' };
  var L1 = { vb: '0 0 925 435', svg:
    '<path d="M0 433V0h27a105 115 0 0 1 105 115v318z"/>' +
    '<path d="M152 0h132v433h-32a100 115 0 0 1-100-115z"/>' +
    '<path d="M320 0h282v127H320z"/>' +
    '<path d="M437 433V240a131 95 0 0 1 131-95v148a91 140 0 0 1-91 140z"/>' +
    '<path d="M640 0h128v160a96 117 0 0 1-96 117h-32z"/>' +
    '<circle cx="704" cy="367" r="68"/>' +
    '<path d="M790 0h132v127h-30A102 127 0 0 1 790 0z"/>' +
    '<path d="M790 145h10a125 140 0 0 1 125 140v8a125 140 0 0 1-125 140h-10z"/>' };
  // Koncepcja 04: logo z kroju N75 Szyld (neon księgarni S. Seipelta) w pasie dwóch linii
  var L4 = { vb: '-28 -74 1208 868', svg: '<path d="M-28 692L-28 177L-27 159L-24 141L-19 123L-13 106L-4 89L6 73L18 59L31 46L45 34L61 24L78 15L95 9L113 4L131 1L150 0L169 1L187 4L205 9L222 15L239 24L255 34L269 46L282 59L294 73L304 89L313 106L319 123L324 141L327 159L328 177L328 692L328 697L326 702L324 706L321 710L318 713L314 716L310 718L305 720L300 720L295 720L290 718L286 716L282 713L279 710L276 706L274 702L272 697L272 692L272 179L271 165L269 153L266 140L261 128L256 117L249 106L241 96L232 87L222 79L211 72L200 67L188 62L175 59L163 57L150 56L137 57L125 59L112 62L100 67L89 72L78 79L68 87L59 96L51 106L44 117L39 128L34 140L31 153L29 165L28 179L28 692L28 697L26 702L24 706L21 710L18 713L14 716L10 718L5 720L0 720L-5 720L-10 718L-14 716L-18 713L-21 710L-24 706L-26 702L-28 697ZM436 0L726 0L731 0L736 2L740 4L744 7L747 10L750 14L752 18L754 23L754 28L754 33L752 38L750 42L747 46L744 49L740 52L736 54L731 56L726 56L436 56L431 56L426 54L422 52L418 49L415 46L412 42L410 38L408 33L408 28L408 23L410 18L412 14L415 10L418 7L422 4L426 2L431 0ZM753 36L550 700L548 705L545 709L542 712L538 715L534 718L529 719L524 720L520 720L515 719L510 717L506 714L503 711L500 707L497 703L496 698L495 693L495 689L496 684L699 20L701 15L704 11L707 8L711 5L715 2L720 1L725 0L729 0L734 1L739 3L743 6L746 9L749 13L752 17L753 22L754 27L754 31ZM1152 56L872 56L867 56L862 54L858 52L854 49L851 46L848 42L846 38L844 33L844 28L844 23L846 18L848 14L851 10L854 7L858 4L862 2L867 0L872 0L1152 0L1157 0L1162 2L1166 4L1170 7L1173 10L1176 14L1178 18L1180 23L1180 28L1180 33L1178 38L1176 42L1173 46L1170 49L1166 52L1162 54L1157 56ZM900 29L890 301L889 306L888 311L886 315L883 319L879 322L875 325L871 327L866 328L861 328L856 327L851 326L847 324L843 321L840 317L837 313L835 309L834 304L834 299L844 27L845 22L846 17L848 13L851 9L855 6L859 3L863 1L868 0L873 0L878 1L883 2L887 4L891 7L894 11L897 15L899 19L900 24ZM862 272L1008 272L1026 273L1045 277L1064 284L1082 294L1098 305L1113 319L1127 334L1140 352L1150 370L1160 390L1167 411L1173 433L1177 456L1179 478L1180 502L1179 525L1175 547L1171 569L1164 591L1155 611L1145 631L1134 649L1121 665L1106 680L1090 693L1073 703L1055 711L1036 717L1017 720L998 720L978 717L960 712L942 704L924 693L909 681L894 666L881 650L869 632L859 612L850 592L844 571L843 567L843 562L843 557L845 552L847 548L850 544L854 541L858 538L862 536L867 535L872 535L877 536L881 537L886 539L890 542L893 546L896 550L897 555L903 573L910 589L917 603L926 617L936 628L946 639L956 647L968 654L979 659L990 662L1002 664L1013 664L1024 662L1036 659L1047 654L1058 647L1069 638L1079 628L1088 616L1097 603L1105 588L1111 572L1116 555L1120 537L1123 519L1124 500L1124 482L1122 463L1118 445L1114 428L1108 412L1101 396L1093 382L1083 369L1074 358L1063 349L1052 341L1041 336L1030 331L1018 329L1006 328L862 328L857 328L852 326L848 324L844 321L841 318L838 314L836 310L834 305L834 300L834 295L836 290L838 286L841 282L844 279L848 276L852 274L857 272ZM-28 -74H1180V-52H-28ZM-28 772H1180V794H-28Z"/>' };
  // Koncepcja 05: N75 złożone tym samym krojem co wszystkie napisy (geometryczny grotesk z malowanego szyldu lat 30.)
  var L5 = { vb: '91 0 3523 1344', svg: '<path d="M332.5799560546875 239.7325439453125 350.944091796875 242.762939453125V1320.0H91.574462890625V0.0H448.33984375L1029.02978515625 1075.4188232421875L1011.0595703125 1079.0552978515625V0.0H1270.0352783203125V1320.0H911.45166015625ZM1594.7872314453125 0.0H2514.276611328125V176.79150390625L1863.9453125 1320.0H1576.817626953125L2210.60302734375 227.641357421875H1594.7872314453125ZM2909.669921875 972.9659423828125Q2917.9124755859375 997.5118408203125 2934.1851196289062 1024.0875244140625Q2950.457763671875 1050.6632080078125 2976.8513793945312 1073.5568237304688Q3003.2449951171875 1096.450439453125 3041.244384765625 1110.6470947265625Q3079.2437744140625 1124.84375 3131.333740234375 1124.84375Q3236.1197509765625 1124.84375 3294.9519653320312 1057.5419311523438Q3353.7841796875 990.2401123046875 3352.996337890625 881.3331298828125Q3352.20849609375 777.9410400390625 3297.7094116210938 720.3358764648438Q3243.2103271484375 662.730712890625 3150.241943359375 662.730712890625Q3091.3033447265625 662.730712890625 3048.0009155273438 683.4273681640625Q3004.698486328125 704.1240234375 2977.7291870117188 732.7598876953125Q2950.7598876953125 761.395751953125 2940.214599609375 785.8194580078125L2722.5130615234375 707.817626953125L2838.39208984375 0.0H3554.4869384765625V227.641357421875H3057.97265625L3010.0948486328125 526.3306884765625Q3015.3070068359375 518.361083984375 3042.6553344726562 500.89178466796875Q3070.003662109375 483.4224853515625 3116.6395263671875 468.34710693359375Q3163.275390625 453.271728515625 3225.3349609375 453.271728515625Q3323.698486328125 453.271728515625 3412.3653564453125 496.9534912109375Q3501.0322265625 540.63525390625 3557.6082153320312 631.9534912109375Q3614.1842041015625 723.271728515625 3614.578125 866.7872314453125Q3614.9720458984375 1010.514892578125 3555.1383056640625 1118.0604858398438Q3495.3045654296875 1225.6060791015625 3388.7738647460938 1284.8030395507812Q3282.2431640625 1344.0 3141.031005859375 1344.0Q3035.3641357421875 1344.0 2956.77294921875 1318.0151977539062Q2878.1817626953125 1292.0303955078125 2823.5753784179688 1251.0Q2768.968994140625 1209.9696044921875 2735.4534912109375 1163.02978515625Q2701.93798828125 1116.0899658203125 2686.028564453125 1074.179931640625Z"/>' };
  // Koncepcja 05 (Narutowicza75): napis NARUTOWICZA75 z obłych liter jak All Round Gothic
  var L6 = { vb: '0 0 1119 100', svg: '<use href="assets/img/narutowicza75.svg#w"/>' };
  // Koncepcja 02: logo modułowe – litery z prostokątów, wypełnione rytmem pionowych pasów
  var shapes = '<path d="M0 0h60v300H0zM180 0h60v300h-60zM60 0h30v80H60zM90 70h30v80H90zM120 150h30v80h-30zM150 220h30v80h-30z' +
    'M280 0h220v60H280zM440 60h60v60h-60zM410 120h60v60h-60zM380 180h60v60h-60zM350 240h60v60h-60z' +
    'M540 0h220v60H540zM540 60h60v60h-60zM540 120h160a60 60 0 0 1 60 60v60a60 60 0 0 1-60 60H540v-60h160v-60H540z"/>';
  var bars = ''; for (var x = 0; x < 760; x += 30) bars += '<rect x="' + x + '" y="0" width="21" height="300"/>';
  var L2 = { vb: '0 0 760 300', svg: '<defs><clipPath id="k2-clip">' + shapes + '</clipPath></defs><g clip-path="url(#k2-clip)">' + bars + '</g>' };

  // Lata 30 · mosiężne litery: geometryczna monolinia z zaokrąglonymi końcami
  var LM = { vb: '0 0 500 230', svg: '<g fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M30 200V30l120 170V30"/><path d="M200 30h120L250 200"/><path d="M262 120h52"/>' +
    '<path d="M470 30h-100v100"/><path d="M370 130a52 52 0 1 1 1 36"/></g>' };
  // Lata 30 · szyld: cienkie wersaliki art déco w ramie z linii, z tabliczką
  var LS = { vb: '0 0 600 300', svg: '<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M40 64h155M405 64h155M40 250h520M40 262h520M40 64v186M560 64v186"/>' +
    '<rect x="195" y="46" width="210" height="36" rx="4"/>' +
    '<path d="M110 228V96l100 132V96"/><path d="M258 96h104l-70 132"/><path d="M285 166h56"/>' +
    '<path d="M490 96h-78l-6 60c12-10 26-14 40-14a44 44 0 1 1-38 66"/></g>' +
    '<text x="300" y="70" text-anchor="middle" font-family="Josefin Sans, Jost, sans-serif" font-size="16" textLength="176" lengthAdjust="spacingAndGlyphs" fill="currentColor">NARUTOWICZA 75</text>' };
  // Lata 30 · kamień: monogram z grubych cyfr z przerwami (jak kute „1930”) + ażurowy napis NARUTOWICZA 75
  var LK = { vb: '0 0 584 202', svg: '<path d="M0 0h38v200H0z"/><path d="M50 0h40l68 200h-40z"/><path d="M170 0h38v200h-38z"/><path d="M250 0h156v38H250z"/><path d="M366 50h42L330 200h-42z"/><path d="M448 0h134v38H448z"/><path d="M448 48h38v58h-38z"/><path d="M501.6 80.9A60 60 0 1 1 460.0 170.0L491.2 152.0A24 24 0 1 0 507.8 116.4Z"/><circle cx="475.6" cy="161.0" r="22"/>' };
  var WORD = { vb: '-4 -4 1296 88', svg: '<g fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="butt" stroke-linejoin="miter"><path transform="translate(0 0)" d="M0 80V0L56 80V0"/><path transform="translate(96 0)" d="M0 80L32 0L64 80M22 54H48"/><path transform="translate(200 0)" d="M0 80V0H30a20 20 0 0 1 0 40H0M28 40L52 80"/><path transform="translate(292 0)" d="M0 0V52a26 26 0 0 0 23 26M33 78A26 26 0 0 0 56 52V0"/><path transform="translate(388 0)" d="M0 0H56M28 0V80"/><path transform="translate(484 0)" d="M0.3 35.1A40 40 0 0 1 79.7 35.1M79.7 44.9A40 40 0 0 1 0.3 44.9"/><path transform="translate(604 0)" d="M0 0L19 80L42 14L65 80L84 0"/><path transform="translate(728 0)" d="M0 0V34M0 46V80"/><path transform="translate(768 0)" d="M72.6 65.7A40 40 0 1 1 72.6 14.3"/><path transform="translate(878 0)" d="M0 0H54L0 80H54"/><path transform="translate(972 0)" d="M0 80L32 0L64 80M22 54H48"/><path transform="translate(1146 0)" d="M0 0H38M48 0L20 80"/><path transform="translate(1236 0)" d="M50 0H6L3 34C12 29 20 27 26 27a26 26 0 1 1-24 36"/></g>' };
  (function () { var defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.style.position = 'absolute';
    defs.innerHTML = '<symbol id="n75-word" viewBox="' + WORD.vb + '">' + WORD.svg + '</symbol>' +
      '<linearGradient id="k5-brz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a3517"/><stop offset=".3" stop-color="#b47c45"/><stop offset=".48" stop-color="#f2c993"/><stop offset=".64" stop-color="#a5662d"/><stop offset="1" stop-color="#4a2a12"/></linearGradient>'; (document.body || document.documentElement).appendChild(defs); })();
  var sym = document.getElementById('n75-logo'), L0 = sym ? { vb: sym.getAttribute('viewBox'), svg: sym.innerHTML } : null;
  function setLogo(L) {
    if (!sym || !L) return;
    sym.innerHTML = L.svg; sym.setAttribute('viewBox', L.vb);
    var p = L.vb.split(' '); var own = L === L0 ? L.vb : '0 0 ' + p[2] + ' ' + p[3];
    document.querySelectorAll('svg.logo-svg').forEach(function (s) { if (s.querySelector('use')) s.setAttribute('viewBox', own); });
  }

  /* ---------- dekoracje ---------- */
  function deco() {
    document.querySelectorAll('.k-geo, .k-strip, .k-bars').forEach(function (e) { e.remove(); });
    var put = function (sel, html, first) { var t = document.querySelector(sel); if (!t) return; var d = document.createElement('div'); d.innerHTML = html; while (d.firstChild) { if (first) t.insertBefore(d.lastChild, t.firstChild); else t.appendChild(d.firstChild); } };
    if (st.kierunek === 'k1' || st.kierunek === 'k3' || st.kierunek === 'k3b' || st.kierunek === 'k4' || st.kierunek === 'k5') {
      put('.hero', '<i class="k-geo k-h1" aria-hidden="true"></i><i class="k-geo k-h2" aria-hidden="true"></i><i class="k-geo k-h3" aria-hidden="true"></i>');
      put('#inwestycja', '<i class="k-geo k-m1" aria-hidden="true"></i><i class="k-geo k-m2" aria-hidden="true"></i>', true);
    }
    if (st.kierunek === 'k2') {
      put('.hero', '<i class="k-bars" aria-hidden="true"></i><i class="k-strip" aria-hidden="true"></i>');
      ['#inwestycja', '#udogodnienia', '#mieszkania', '#kontakt'].forEach(function (s) { put(s, '<i class="k-strip" aria-hidden="true"></i>', true); });
    }
  }

  /* ---------- pełne przebarwienie obecnej strony na wybrany akcent ---------- */
  var PAL = {
    zielen: { '#9c7149': '#4f7262', '#c4a27f': '#93b0a0', '#b88c62': '#5f8673', '#b0946c': '#7c9a8a', '#7b4f2e': '#2f4a3e', '#d99a5b': '#7fa48f',
      '156, 113, 73': '79, 114, 98', '196, 162, 127': '147, 176, 160',
      '#f7f3ec': '#f4f4ee', '#efe9df': '#e9ede4', '#d9cfc1': '#cdd5c9', '#d8cfc2': '#ccd4c8', '#726a60': '#5f6a62', '#8c8478': '#7a857c',
      '#221d18': '#16221c', '#2d2721': '#1e2d26', '#342a21': '#21332b', '#f4ede2': '#eef1e9', '#e6d6c2': '#d6e0d6', '#efe6d8': '#e5ece4' },
    rosso: { '#9c7149': '#9a3b32', '#c4a27f': '#cf948b', '#b88c62': '#a8493f', '#b0946c': '#b56c63', '#7b4f2e': '#6e2420', '#d99a5b': '#c7675b',
      '156, 113, 73': '154, 59, 50', '196, 162, 127': '207, 148, 139',
      '#f7f3ec': '#f8f2ee', '#efe9df': '#f1e5df', '#d9cfc1': '#e0cbc4', '#d8cfc2': '#dfcac3', '#726a60': '#76625e', '#8c8478': '#907c77',
      '#221d18': '#26120f', '#2d2721': '#341915', '#342a21': '#3d1e19', '#f4ede2': '#f5e9e4', '#e6d6c2': '#e9d0c9', '#efe6d8': '#f0e1db' },
    blekit: { '#9c7149': '#4f7a8a', '#c4a27f': '#9fb6be', '#b88c62': '#5f8a9a', '#b0946c': '#7f9ea8', '#7b4f2e': '#34525c', '#d99a5b': '#7fa6b4',
      '156, 113, 73': '79, 122, 138', '196, 162, 127': '159, 182, 190',
      '#f7f3ec': '#f3f5f4', '#efe9df': '#e7ecec', '#d9cfc1': '#ccd6d7', '#d8cfc2': '#cbd5d6', '#726a60': '#5e6a6e', '#8c8478': '#7b878b',
      '#221d18': '#131b1f', '#2d2721': '#1c272c', '#342a21': '#22313a', '#f4ede2': '#edf1f1', '#e6d6c2': '#d4dfe2', '#efe6d8': '#e4ebec' }
  };
  /* arkusze akcentów są wpięte w <head> jako <link media="not all"> – tu tylko je włączamy */
  function recolor(name) {
    Object.keys(PAL).forEach(function (k) { var l = document.getElementById('pg-ak-' + k); if (l) l.media = (k === name) ? 'all' : 'not all'; });
  }



  function apply() {
    var k4 = st.kierunek === 'k4', k5 = st.kierunek === 'k5', k6 = st.kierunek === 'k6';
    var k3 = st.kierunek === 'k3' || st.kierunek === 'k3b' || k4 || k5 || k6;
    var kd = k3 ? 'k1' : st.kierunek;
    if (st.kierunek === 'k3b' || k4 || k5 || k6) H.setAttribute('data-k3b', ''); else H.removeAttribute('data-k3b');
    if (k4) H.setAttribute('data-k4', ''); else H.removeAttribute('data-k4');
    if (k5) H.setAttribute('data-k5', ''); else H.removeAttribute('data-k5');
    if (k6) H.setAttribute('data-k6', ''); else H.removeAttribute('data-k6');
    document.querySelectorAll('.k4-plate, .k5-plate, .k6-tag').forEach(function (e) { e.remove(); });
    var hm = document.querySelector('.hero__main');
    if (k6 && hm) hm.insertAdjacentHTML('afterbegin', '<p class="k6-tag" aria-hidden="true">Zjawiskowa inwestycja, dopracowana w&nbsp;niespotykany dotąd sposób</p>');
    var fb = document.querySelector('.footer__bottom');
    if (k4 && fb) fb.insertAdjacentHTML('afterbegin', '<p class="k4-plate" aria-hidden="true">N75 · ul. Narutowicza 75 · Łódź</p>');
    if (k5 && fb) fb.insertAdjacentHTML('afterbegin', '<p class="k5-plate" aria-hidden="true">Narutowicza <b>75</b></p>');
    var hr = document.querySelector('.hero__rule');
    if (k5 && hr) hr.insertAdjacentHTML('beforebegin', '<p class="k5-plate k5-plate--hero" aria-hidden="true">ul. Narutowicza 75 · Łódź</p>');
    if (kd) H.setAttribute('data-kierunek', kd); else H.removeAttribute('data-kierunek');
    if (k3) H.setAttribute('data-paleta', 'obecna'); else H.removeAttribute('data-paleta');
    if (st.akcent && !st.kierunek) H.setAttribute('data-akcent', st.akcent); else H.removeAttribute('data-akcent');
    var styl = '';
    var kam = styl === 'kamien';
    setLogo(k6 ? L6 : k5 ? L5 : k4 ? L4 : st.kierunek === 'k3b' ? LN : (st.kierunek === 'k1' || k3) ? L1 : st.kierunek === 'k2' ? L2 : styl === 'mosiadz' ? LM : styl === 'szyld' ? LS : kam ? LK : L0);
    var narrow = matchMedia('(max-width: 700px)').matches;
    document.querySelectorAll('.header .logo use, .drawer .logo use, .footer .logo use').forEach(function (u) {
      var svg = u.ownerSVGElement, small = narrow && !u.closest('.footer'), w = kam && !small;
      u.setAttribute('href', w ? '#n75-word' : '#n75-logo');
      if (w) svg.setAttribute('viewBox', '0 0 ' + WORD.vb.split(' ')[2] + ' 88');
    });
    /* /nowa (03b): spokojniejszy nagłówek i hero – CTA „Odkryj apartamenty”, serce przy katalogu */
    var nw = st.kierunek === 'k3b';
    var hb = document.querySelector('.hero__btn');
    if (hb) { if (!hb.dataset.txt) hb.dataset.txt = hb.innerHTML; hb.innerHTML = nw ? 'Odkryj apartamenty <span class="arrow" aria-hidden="true"></span>' : hb.dataset.txt; }
    var fm = document.querySelector('.finder__meta'), fv = fm && fm.querySelector('.view'), ft = fm && fm.querySelector('.finder__tools');
    if (nw && fv && !ft) {
      ft = document.createElement('div'); ft.className = 'finder__tools';
      ft.innerHTML = '<a href="porownaj.html" class="fav-link fav-link--finder caps" aria-label="Ulubione lokale i porównanie"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg><span class="fav-link__t">Ulubione</span><span class="fav-count" hidden>0</span></a>';
      fv.before(ft); ft.appendChild(fv);
    } else if (!nw && ft) { ft.before(fv); ft.remove(); }
    if (window.N75Fav && window.N75Fav.sync) window.N75Fav.sync();
    // pasek przed filarami: nowe zdania (tylko /nowa)
    // jedno stałe hasło z dwóch zdań (bez rotacji – drugie zdanie samo nie ma podmiotu)
    var NEWCB = ['Jedna z\u00a0najbardziej niezwykłych inwestycji mieszkaniowych w\u00a0Łodzi. Dopracowana dla przyszłych mieszkańców jak żadna\u00a0inna.'];
    document.querySelectorAll('.claimband__rot .claimband__big').forEach(function (p, i) {
      if (!p.dataset.txt) p.dataset.txt = p.innerHTML;
      if (nw && NEWCB[i]) p.textContent = NEWCB[i]; else p.innerHTML = p.dataset.txt;
    });
    if (FIX && nw) polish();
    var hw = document.querySelector('.k-word'); if (hw) hw.remove();
    if (kam) { var h1 = document.querySelector('.hero__logo'); if (h1) { var d = document.createElement('div'); d.className = 'k-word'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<svg viewBox="0 0 ' + WORD.vb.split(' ')[2] + ' 88"><use href="#n75-word"/></svg>'; h1.after(d); } }
    if (styl) H.setAttribute('data-styl', styl); else H.removeAttribute('data-styl');
    recolor(st.kierunek ? '' : st.akcent);
    if (document.body) deco();
    try { FIX || localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
    H.classList.remove('pg-wait');
    if (panel) {
      panel.querySelectorAll('button[data-k]').forEach(function (b) { b.setAttribute('aria-pressed', String((st[b.dataset.k] || '') === b.dataset.v)); });
      var d = DIR.filter(function (x) { return x[0] === (st.kierunek || ''); })[0]; panel.querySelector('.pg-desc').textContent = d[2];
      panel.querySelectorAll('.pg-acc').forEach(function (e) { e.hidden = !!st.kierunek; });
    }
  }
  /* ---------- /nowa: porządkowanie strony (12.2026) – jednorazowo, tylko pod stałym adresem /nowa i /en ---------- */
  var polished = false;
  function polish() {
    if (polished || !document.body) return; polished = true;
    var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

    // zespół w jednym miejscu: UNIQUM pod Małgorzatą Wojdal, osobna sekcja „Za każdym projektem stoją ludzie” znika
    var kur = $('.kurator'), oldTeam = $('#zespol'), lh = $('.kurator__grid--lh');
    if (kur && lh && !$('.kurator__grid--uq')) {
      lh.insertAdjacentHTML('afterend',
        '<div class="kurator__grid kurator__grid--essay kurator__grid--uq">' +
          '<figure class="kurator__photo"><img src="assets/img/zespol-uniqum-sm.webp" alt="Zarząd i zespół UNIQUM" width="160" height="200" loading="lazy"><figcaption class="caps">Zespół UNIQUM</figcaption></figure>' +
          '<div class="kurator__txt kurator__essay"><span class="caps bronze">Inwestor</span><h3 class="kurator__name">UNIQUM</h3>' +
          '<p class="kurator__role caps">UNIQUM 5 sp. z o.o. · Łódź</p>' +
          '<p class="kurator__lede">Budujemy z pieczołowitością, stawiając na szlachetne materiały, kunszt wykonania i wartość, która zostaje na lata.</p></div>' +
        '</div>');
      if (oldTeam) oldTeam.remove();
      kur.id = 'zespol';
      var w = $('.wrap', kur); if (w && !$('.sec-head', kur)) w.insertAdjacentHTML('afterbegin', '<div class="sec-head reveal is-in"><span class="num">03</span><span class="line"></span></div>');
    }

    // spójna numeracja: menu i nagłówki sekcji mają te same numery i nazwy
    var ORDER = [['#inwestycja', 'Idea N75'], ['#wnetrza', 'Wnętrza'], ['#zespol', 'Zespół'], ['#architektura', 'Architektura'], ['#udogodnienia', 'Udogodnienia'], ['#mieszkania', 'Wybór mieszkań'], ['#lokalizacja', 'Lokalizacja'], ['#kontakt', 'Kontakt']];
    var nav = $('.drawer__nav');
    if (nav) ORDER.forEach(function (o, i) {
      var a = $('a[href="' + o[0] + '"]', nav); if (!a) return;
      var n = String(i + 1).padStart(2, '0');
      $('.num', a).textContent = n; $('.display', a).textContent = o[1];
      nav.appendChild(a.parentNode);
      var sec = o[0] === '#inwestycja' ? null : $(o[0]);
      var sh = sec && $('.sec-head', sec);
      if (sh) { $('.num', sh).textContent = n; if (!$('.sec-head__t', sh)) $('.num', sh).insertAdjacentHTML('afterend', '<span class="caps sec-head__t">' + o[1] + '</span>'); }
    });

    // sekcja 01 (Idea N75): taki sam duży numer jak w pozostałych sekcjach zamiast małego dopisku „01 — Idea N75”
    var ak = $('#styl .arka-kick');
    if (ak && !$('#styl .sec-head')) ak.insertAdjacentHTML('beforebegin', '<div class="sec-head reveal is-in"><span class="num">01</span><span class="caps sec-head__t">Idea N75</span><span class="line"></span></div>');

    // aktywny rozdział w menu
    if ('IntersectionObserver' in window && nav) {
      var links = $$('a[href^="#"]', nav), cur = null;
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) cur = e.target.id; });
        links.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + cur || (cur === 'styl' && a.getAttribute('href') === '#inwestycja')); });
      }, { rootMargin: '-45% 0px -50% 0px' });
      ORDER.map(function (o) { return $(o[0]); }).concat([$('#styl')]).forEach(function (s) { if (s) io.observe(s); });
    }

    // link „Apartamenty” w nagłówku po przewinięciu
    var hr = $('.header__right'), bg = $('#burger');
    if (hr && bg && !$('.hdr-apt', hr)) bg.insertAdjacentHTML('beforebegin', '<a href="#mieszkania" class="hdr-apt caps">Apartamenty</a>');

    // cytat w sekcji Idea: poprawne polskie cudzysłowy; pierzeja: jedno zdanie zamiast słów rozrzuconych po rysunku
    var pz = $('.pierzeja');
    if (pz && !$('.pierzeja__title', pz)) pz.insertAdjacentHTML('afterbegin', '<p class="wrap display pierzeja__title">Piszemy nowy rozdział łódzkiego modernizmu.</p>');

    // ulubione: pływający przycisk do porównania
    var fab = document.createElement('a'); fab.className = 'cmp-fab caps'; fab.href = 'porownaj.html'; fab.hidden = true;
    document.body.appendChild(fab);
    var paintFab = function () {
      var n = window.N75Fav ? window.N75Fav.list().length : 0;
      fab.hidden = !n;
      fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg><span>' + (n > 1 ? 'Porównaj' : 'Ulubione') + '</span><b>' + n + '</b>';
    };
    paintFab(); document.addEventListener('n75:fav', paintFab);

    // lokalizacja: przy otwartej kategorii mapa zostaje na ekranie
    var loc = $('.location'), acc = $('#places-acc');
    if (loc && acc) $$('.place-cat', acc).forEach(function (d) { d.addEventListener('toggle', function () { loc.classList.toggle('has-cat', !!$('.place-cat[open]', acc)); }); });
  }

  var panel = null;
  function build() {
    panel = document.createElement('aside'); panel.className = 'pg-panel'; panel.setAttribute('aria-label', 'Podgląd koncepcji');
    panel.innerHTML = '<div class="pg-panel__h"><span>Podgląd koncepcji</span><span>zwiń / rozwiń</span></div><div class="pg-panel__b">' +
      '<label>Kierunek graficzny i logo<span class="pg-opts">' + DIR.map(function (o) { return '<button type="button" data-k="kierunek" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span></label>' +
      '<p class="pg-desc"></p>' +
      
      '<label class="pg-acc">Kolor zamiast mosiądzu (obecny kierunek)<span class="pg-opts">' + ACC.map(function (o) { return '<button type="button" data-k="akcent" data-v="' + o[0] + '"><span class="pg-sw" style="background:' + o[2] + '"></span>' + o[1] + '</button>'; }).join('') + '</span></label>' +
      '<p class="pg-note">Wersja robocza do porównania – widoczna tylko pod tym adresem. Kroje zastępcze zamiast płatnych z prezentacji.</p></div>';
    document.body.appendChild(panel);
    panel.querySelector('.pg-panel__h').onclick = function () { panel.classList.toggle('is-min'); };
    panel.addEventListener('click', function (e) { var b = e.target.closest('button[data-k]'); if (!b) return; st[b.dataset.k] = b.dataset.v; apply(); });
    apply();
  }
  apply();
  if (!FIX) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build(); }
})();
