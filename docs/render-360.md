# Fotorealistyczne zdjęcia 360° mieszkań (Blender / Cycles)

Model 3D na stronie liczony jest na żywo w przeglądarce. Dla pełnego fotorealizmu ten sam model
renderujemy w Blenderze (silnik Cycles) jako panoramy 360° z wysokości oczu (160 cm) w każdym pokoju.
W oknie 3D na stronie pojawiają się wtedy przyciski „360° · Salon”, „360° · Pokój 1”… (także w spacerze).

Lokal próbny: **M4.03**. Lista lokali z fotorealizmem: `PHOTO` w `assets/js/dollhouse.js`.

## Kroki dla kolejnego lokalu

1. Eksport geometrii (ten sam model co na stronie):
   `python3 tools/render3d/eksport_modelu.py M4.03 /tmp/M4.03-mesh.json`
2. Render (Blender jako moduł Pythona: `pip install bpy`; CPU, ok. 10–15 min na panoramę przy 2 rdzeniach):
   `EXPO=1.25 SUN_AZ=180 python3 tools/render3d/build_scene.py /tmp/M4.03-mesh.json /tmp/M4.03-360 2560 48`
   - `SUN_AZ` – kierunek słońca (stopnie; 180 = od strony −X, czyli od okien salonu M4.03), `SUN_EL` – wysokość słońca,
     `EXPO` – ekspozycja, `SKY_K` – jasność nieba. Szybki podgląd: rozdzielczość 768, 16 próbek, ostatni argument `test`.
3. Wynik (`pano-0.jpg`, `pano-1.jpg`…, `punkty.json`) skopiuj do `assets/img/3d-foto/<ID>/` i dopisz lokal do `PHOTO`.

## Co jest w scenie

Materiały fizyczne (PBR) z fakturami proceduralnymi: dąb w jodełkę z lakierem, płytki 60×60, deska tarasowa,
tynk, fornir orzechowy, polerowany marmur z żyłkami, tkaniny z miękkim połyskiem, szkło architektoniczne.
Sufit z oczkami, fizyczne niebo (Nishita) i słońce o miękkiej tarczy, teren poniżej (4 piętro), tonacja AgX.

## Dalsze kroki do pełnego fotorealizmu

Skany prawdziwych materiałów ze standardu wykończenia (zdjęcia/próbki od dostawców), modele 3D mebli projektantów (glTF),
panorama z drona za oknami (z wysokości i w kierunku okien lokalu), dekoracje (rośliny, książki, tekstylia).

## Spacer fotograficzny (siatka panoram)

`GRID=1` rozmieszcza punkty mniej więcej co 2 m w całym mieszkaniu (z dala od mebli i ścian) i renderuje panoramę w każdym z nich.
W lokalach z listy `PHOTO` w `dollhouse.js` przycisk „Spacer” otwiera te zdjęcia zamiast modelu czasu rzeczywistego.
Przejście do kolejnego punktu: krąg na podłodze, klawisz W / strzałka, przyciski pomieszczeń.

```
UNIT_JSON=assets/data/3d/M4.03.json ENV_IMG=otoczenie-foto.jpg GRID=1 SUN_EL=13 SUN_E=3.2 EXPO=1.0 SUN_AZ=180 \
  python3 tools/render3d/build_scene.py M4.03-mesh.json wynik 2048 32
```

- Wystrój: oświetlenie 2700 K (oczka, lampy wiszące, stojące i nocne), zasłony, rośliny, poduszki, obrazy.
- `POPRAWKA='8:3.78,9.16'` przesuwa jeden punkt i renderuje tylko jego.
- Widok za oknem (`ENV_IMG`) pochodzi ze zdjęć z drona: `photos2equi.py` z ustawieniami w `zdjecia-okno.json`, z makietą 3D poniżej horyzontu.
  Alternatywnie można użyć samej makiety: `env_capture.py` (korzysta z `window.N75MkEnv` w `makieta.js`), a potem `cube2equi.py`.
- Czas renderu: około 7 min na panoramę na 2 rdzeniach CPU.
