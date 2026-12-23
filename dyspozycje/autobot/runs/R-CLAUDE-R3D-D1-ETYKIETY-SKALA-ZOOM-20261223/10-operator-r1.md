STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223
GOAL: Etykiety i plakietki na mapie 3D przy minimalnym i maksymalnym zoomie wyglądają w porcie jak w webie: rozmiar, położenie, widoczność i przezroczystość.

# Raport Operatora, runda 1

## Wynik

- Same etykiety były w porcie zgodne z webem już przed zmianą: rozmiar, położenie, widoczność i przezroczystość. Największa różnica położenia etykiety web–Rust to 0,0006 px.
- Przy maksymalnym oddaleniu różniło się to, co widać pod etykietami. Port rysował modele miast, jednostek, góry i brzeg, które web tam chowa. Przez to 6 z 7 ROI etykiet nie przechodziło.
- Brakującą regułę weba (chowanie części modeli mniejszych niż 3 px) przeniosłem do crate renderera. W medium przechodzą wszystkie sceny.
- **Okno gry jeszcze tego nie pokazuje.** Funkcje trzeba podłączyć w `src-tauri`, który jest poza allowlistą (uwaga 1).

## 1. Reguły weba (pin 07d2fbd72) i port

Ścieżki weba: `gra/src/`. Ścieżki portu: `rust-port/renderer/src/`.

| # | Reguła weba | Web | Port | Stan |
|---|---|---|---|---|
| 1 | Granice kamery: 8/3 oraz max(320, max(W,H)·1,85·1,2) | `main.ts:2193-2199`, `render/camera.ts:154-161` | `pick/camera.rs`, `camera.rs` | zgodne |
| 2 | Plakietka miasta: stała wysokość 0,52, pozycja (0; 0,92; 0), bez testu głębi, krycie 1. Zoom nie zmienia jej skali, krycia ani widoczności | `render/cityMapStatChip.ts:1111-1124` | `cities/overlay/stat_chip.rs` | zgodne |
| 3 | Gęstość tekstury plakietki: < 5,5 → ×3, < 11 → ×2, dalej ×1; razem z DPI najwyżej ×4 | `render/zoomLod.ts:161-189`, `cityMapStatChip.ts:173-185` | `core/zoom_lod.rs`, `raster/atlas/scale.rs` | zgodne |
| 4 | Zmiana poziomu przemalowuje plakietki i usuwa stare tekstury (`setBadgeZoomLod`) | `render/cities.ts:644-682`, `main.ts:44302-44303` | `cities/sync/stat_chips.rs` | zgodne |
| 5 | Plakietka jednostki: stałe wymiary, pochylenie 52°, brak reguły zależnej od zoomu | `render/unitStatPlate.ts` | `units/overlay/stat_plate.rs`, `gpu/plates.rs` | zgodne |
| 6 | Pozostałe etykiety: stałe wymiary w świecie (bunt 0,9; oblężenie 1,35; tura trasy 0,55×0,22; pracownik 0,72 przy kryciu 0,9; plony 1,404; licznik stosu 0,38) | `cities.ts:821-828`, `siegeMarker.ts:118-127`, `units.ts:6487-6490`, `:6705-6708`, `workerFieldOverlay.ts:12-125`, `cityOkolicaOverlay.ts:81-226` | `cities/revolt/sprite.rs`, `models/misc/siege.rs`, `map_units/consts.rs`, `cities/overlay/` | zgodne |
| 7 | Mgła sceny obejmuje też etykiety; to jedyne ich blednięcie z odległością | `render/scene.ts:3072-3074` | `gpu/effects.rs` | zgodne (sceny) |
| 8 | Drabina zoomu t = 0,2 / 0,4 / 0,6 / 0,8: dekoracje, rzeki, cienie | `zoomLod.ts:36-115` | `core/zoom_lod.rs` | zgodne |
| 9 | Bufor obrazu min(DPR, max(0,75; 2·mnożnik)) | `zoomLod.ts:117-120`, `scene.ts:3241-3250` | `effective_pixel_ratio` | funkcja zgodna, okno jej nie woła |
| 10 | Od poziomu 2 bez gór, wzgórz i brzegu | `scene.ts:3373-3396` | `retain_terrain_at_zoom` (`gpu/session_map.rs`) | reguła była w `session_world_batches`; wydzielona do funkcji |
| 11 | Części modeli miast i jednostek < 3 px znikają, etykiety nigdy (`SmallPartLod`) | `render/smallPartLod.ts:76-141`, `main.ts:44291`, `:44294` | `gpu/part_lod.rs` | **brakowało, naprawione** |

Dokumentacja `map_units/mod.rs` twierdziła, że `SmallPartLod` nie zmienia obrazu. To była nieprawda; poprawiłem ją.

## 2. Odległość kamery i etykieta w kadrze

Oba silniki dostają zdarzenia kółka aż do zatrzymania na granicy; web używa własnego `CameraController` z pinu.

| Scena | Odległość web / Rust | LOD zoomu / plakietki | Etykieta w Rust |
|---|---|---|---|
| `labels_min_city` | 2,6667 / 2,6667 | 0 / 2 | plakietka 2142 × 591 px, wypełnia cały kadr 640 × 400 |
| `labels_min_unit` | 2,6667 / 2,6667 | 0 / 2 | plakietka 264,3 × 86,9 px, cała w kadrze |
| `labels_max` | 320 / 320 | 4 / 0 | 3 plakietki miast 11,2–14,2 × 3,9 px, 4 plakietki jednostek ok. 3,2 × 1,1 px, wszystkie w kadrze |

- Przy minimum nie da się pokazać całej plakietki miasta: kamera jest 2,10 nad podłożem, a środek plakietki 1,75. Porównywany jest widoczny fragment.
- `labels_max` używa okna 3840 × 2160 (bufor 2880 × 1620). W oknie 640 × 400 plakietka miasta miałaby poniżej 1 px i scena niczego by nie dowodziła.
- Scena nie przechodzi, gdy różni się odległość, poziom LOD, położenie etykiety (> 0,02 px) albo liczba ukrytych części modeli. Ta ostatnia zgadza się dokładnie dla 7 odległości od 8/3 do 320.

## 3. Pomiar przed i po (progi bez zmian: MAE 8, BAD 12 %, SSIM 0,90)

| Scena | Jakość | Najgorszy ROI etykiety (MAE / BAD % / SSIM) | Wynik |
|---|---|---|---|
| `labels_min_city` | medium przed i po | 1,14 / 0,00 / 0,9954 | PASS |
| `labels_min_unit` | medium przed i po | 2,36 / 0,00 / 0,9978 | PASS |
| `labels_max` | medium **przed** | 31,94 / 54,69 / 0,2906 | **FAIL, 6 z 7 ROI** |
| `labels_max` | medium **po** | 0,58 / 1,17 / 0,9643 | PASS, 7 z 7 |
| `labels_min_city` | high po | 1,15 / 0,00 / 0,9953 | PASS |
| `labels_min_unit` | high po | 2,71 / 0,89 / 0,9961 | PASS |
| `labels_max` | high po | 1,59 / 0,00 / **0,8953** | **FAIL, 1 z 7** (plate:101) |

„Przed” oznacza nowe sceny na niezmienionym `src/`.

`labels_max` w high: plate:101 ma ok. 3 × 1 px. Web renderowany przez llvmpipe wobec tej samej klatki Rust przechodzi w 7 z 7 ROI (plate:101 0,9401). Web SwiftShader wobec web llvmpipe, bez udziału Rust, daje tam 0,9365. Większość różnicy pochodzi więc z rasteryzera referencji. Sceny nie dopisałem do listy CI high; dopisałem `labels_min_city` i `labels_min_unit`.

## 4. Negatywy (tylko klatka Rust, SSIM ROI)

| ROI | Jakość | Brak plakietki | Skala 0,8 | Skala 1,25 |
|---|---|---|---|---|
| miasto, min | medium | 0,2635 FAIL | 0,5806 FAIL | 0,6218 FAIL |
| jednostka, min | medium | 0,2868 FAIL | 0,3415 FAIL | 0,4787 FAIL |
| miasto badge:7, max | medium | 0,3266 FAIL | 0,6189 FAIL | 0,1852 FAIL |
| jednostka plate:101, max | medium | 0,8780 FAIL | 0,9643 niewykryte | 0,9550 niewykryte |

- Każdy przebieg negatywny kończy się rc=1 na wszystkich trzech scenach, także w high (brak plakietki, skala 1,25).
- Przy maksimum obraz nie wykrywa pewnie złej skali plakietki jednostki. Jej rozmiar pilnują tam kontrola położenia w `entry.ts` i test liczbowy.

## ZMIANY/COMMIT

Commit `73ef1939b857222995b18327b4e7b75ac50e495d`, gałąź lokalna `claude-wip/d1-etykiety-skala-zoom`. Wszystkie pliki w allowliście:

- `rust-port/renderer/src/gpu/part_lod.rs` (nowy), `src/gpu.rs`, `src/gpu/session_map.rs`, `src/map_units/mod.rs` (komentarz)
- `rust-port/renderer/tests/label_zoom_web.rs` (nowy), `tests/gpu_web_compare.rs`
- `rust-port/renderer/tools/web_compare/{entry.ts,run.sh,README.md}`
- `.github/workflows/rust-renderer.yml`: lista high, a przy niej nazwa kroku (16 → 18 scen) i komentarz

`run.sh` nie przerywa już całego przebiegu, gdy nie uda się render weba jednej sceny. Zapisuje ją jako FAIL i idzie dalej; kod wyjścia pozostaje 1.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --locked --all-targets` | rc=0, 819 zaliczonych, 0 błędów, 1 pominięty |
| to samo z `--features gpu` | rc=0, 931 zaliczonych, 0 błędów, 2 pominięte |
| clippy `-D warnings` bez cech i z `gpu` | rc=0, rc=0 |
| `cargo fmt --check`, `git diff --check`, actionlint | czyste |
| `run.sh all` medium | rc=0, 27 scen |
| 24 dotychczasowe sceny medium przed i po | klatki Rust i web identyczne bajtowo |
| `run.sh all` high | rc=1: `animals` (znany artefakt, 0,8597) i `labels_max` (0,8953) |

- Pierwszy pełny przebieg testów był czerwony: `jsmath_wiring` odrzucił `.powi` w nowym pliku. Poprawiłem to i powtórzyłem oba zestawy oraz nowe sceny w medium (`labels_max` bajtowo ta sama). `run.sh all` w obu jakościach pochodzi sprzed tej poprawki; nie powtarzałem go w całości.
- `label_zoom_web.rs` ma 6 testów: granice, wartości tuż pod i nad każdym progiem LOD, położenie etykiet wobec pomiaru z weba, pozostałe etykiety, próg ukrywania części.
- 10 mutacji reguł (progi 5,5, 11 i 0,80, bufor 0,75, wysokość i pozycja plakietki miasta, szerokość plakietki jednostki, minimalna odległość, próg 3 px, skala tekstury): każda czerwieni test.
- Mutacja progu części 3 → 2 px czerwieni także scenę `labels_min_unit` (web 39, Rust 18 ukrytych części).

## UWAGI

1. **Okno gry (`src-tauri`) nie stosuje czterech reguł zoomu.** Stwierdzone z czytania kodu; okna nie uruchamiałem. Potrzebny osobny temat:
   - ukrywanie części modeli: `unit_batches` i `city_batches` w `src-tauri/src/gpu3d/scene.rs` zastąpić wersjami `_lod`;
   - góry, wzgórza i brzeg od poziomu 2: `retain_terrain_at_zoom`;
   - zmniejszenie bufora obrazu z zoomem: `effective_pixel_ratio` w `runtime.rs`;
   - minimalna grubość pierścienia generała: `apply_general_ring_lod` istnieje, ale nic go nie woła.
2. Kryterium bramki „high: nie przechodzi wyłącznie `animals`” nie jest spełnione dosłownie przez nową scenę `labels_max`. Kryterium 3 dopuszcza zapisanie wyniku high bez dopisywania do listy CI.
3. Etykiety z wiersza 6 sprawdzają testy liczbowe, a nie sceny przy skrajnym zoomie. Skali znaku oblężenia nowy test nie obejmuje; porównałem ją tylko w kodzie.
4. Nie kompilowałem `src-tauri`. Zmiany w API renderera są wyłącznie dodane, istniejące sygnatury się nie zmieniły.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
