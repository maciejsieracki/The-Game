STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223
GOAL: Rzeki i tabliczki w high są porównane z webem na poziomie ROI, każda różnica ponad próg ma dowiedzioną przyczynę, a bramka wykrywa brak rzek bez zmiany progów.

# Raport Operatora, runda 1

## Wynik

- Scena `rivers` ma 14 ROI z rzutu geometrii wstęg. Brak rzek czerwieni ją w medium i high, przy niezmienionych progach.
- Tabliczki: żadne ROI w high (ani w medium) nie przekracza progu.
- Kolejność rysowania rzek i obiektów przezroczystych jest teraz porównywana z listami three.js w każdej scenie.
- To porównanie wykryło wadę portu: sortowanie po `z / w` zamiast po clip `z`. Naprawiona w `src/gpu/draw.rs`.
- Została jedna otwarta różnica: pierścień zaznaczenia i trasa na płaskim lądzie (uwaga 1).

## ZMIANY/COMMIT

Commit `08b7c271773aaf18d39aa7f8d86a6fcfd8ae2627`, baza dispatchu `e1ba52a5`, gałąź lokalna `claude-wip/d1-rzeki-sort-high`. Wszystkie pliki są w allowliście.

| plik | zmiana |
|---|---|
| `rust-port/renderer/src/gpu/draw.rs` | klucz sortowania = clip `z` bez dzielenia przez `w`; test jednostkowy |
| `rust-port/renderer/tests/gpu_web_compare.rs` | kamera i ROI sceny `rivers`, eksport `drawOrder`, wariant `WEB_COMPARE_RIVER_OVERLAY` |
| `rust-port/renderer/tests/gpu_rivers.rs` | test: rzeki przed obiektami przezroczystymi nad nimi |
| `rust-port/renderer/tools/web_compare/entry.ts` | `checkDrawOrder` |
| `rust-port/renderer/tools/web_compare/run.sh` | `rivers` w `ROI_SCENES`, opis zmiennych |
| `rust-port/renderer/tools/web_compare/README.md` | wyniki, sekcja „River ROIs” |
| `.github/workflows/rust-renderer.yml` | tylko komentarze |

## Pomiar PRZED

Wartości MAE / BAD% / SSIM (z maską chmur), baza tematu.

(a) Scena `rivers`, cała klatka, kamera startowa:

| jakość | z rzekami | bez rzek w porcie | px zmienione przez rzeki: web / port |
|---|---|---|---|
| medium | 0.20 / 0.08 / 0.9952 | 0.22 / 0.11 / 0.9949, PASS | 82 / 83 |
| high | 0.63 / 0.01 / 0.9879 | 0.65 / 0.04 / 0.9877, PASS | 117 / 120 |

Z kamery startowej web pokazuje praktycznie tylko dwa ujścia. Wstęga na lądzie ma poniżej 1 px. Leży nad lądem (y 0.54 wobec 0.46), a w zbliżeniu jest widoczna. Jej znikanie z daleka przypisuję `polygonOffset 2/2`; to wniosek z tych liczb, nie osobny pomiar. Obie strony zachowują się tak samo.

(b) ROI tabliczek: tabela przy kryterium 3. Wartości przed i po są identyczne.

(c) Kolejność przezroczystych: port zgodny z webem poza dwiema parami chmur w `coast` oraz parą pierścień/trasa. Szczegóły przy kryterium 4.

## Kryteria końca

### 1. ROI rzek: spełnione

Scena `rivers` używa teraz zbliżenia scen obiektowych (`camDist × 0.3`) na dolny bieg i ujście pierwszej rzeki. Powód: z kamery startowej ROI lądowe nie byłyby dowodem, bo rzeka nie zmienia tam pikseli weba. Lista `SCENES` bez zmian.

ROI powstają z rzutu wierzchołków wstęg: jedno na heks wstęgi lądowej i jedno na ujście. Mierzony jest każdy prostokąt leżący w całości w kadrze, bez wybierania.

| ROI | px weba med / high | medium | medium bez rzek | high | high bez rzek |
|---|---|---|---|---|---|
| river@8,4 | 59 / 92 | 0.27 / 0.27 / 0.9873 | 5.87 / 7.82 / 0.8082 FAIL | 1.21 / 0.00 / 0.9903 | 5.93 / 8.62 / 0.8504 FAIL |
| river@8,5 | 79 / 113 | 0.11 / 0.10 / 0.9967 | 6.10 / 8.23 / 0.8337 FAIL | 1.14 / 0.00 / 0.9905 | 6.06 / 8.85 / 0.8765 FAIL |
| river@8,6 | 90 / 126 | 0.11 / 0.09 / 0.9980 | 6.11 / 8.29 / 0.8581 FAIL | 0.93 / 0.00 / 0.9940 | 6.09 / 8.76 / 0.8961 FAIL |
| river@8,7 | 99 / 140 | 0.03 / 0.00 / 0.9995 | 5.95 / 8.36 / 0.9265 pass | 0.85 / 0.00 / 0.9947 | 6.01 / 8.95 / 0.9512 pass |
| river@8,8 | 117 / 154 | 0.17 / 0.22 / 0.9960 | 6.13 / 8.68 / 0.9820 pass | 1.00 / 0.00 / 0.9902 | 6.25 / 9.26 / 0.9791 pass |
| river@8,9 | 135 / 181 | 0.24 / 0.43 / 0.9937 | 7.00 / 8.60 / 0.8528 FAIL | 1.29 / 0.00 / 0.9791 | 7.57 / 9.03 / 0.8732 FAIL |
| river@8,10 | 142 / 218 | 0.03 / 0.00 / 0.9994 | 6.33 / 7.40 / 0.8192 FAIL | 0.62 / 0.00 / 0.9940 | 7.11 / 9.27 / 0.8490 FAIL |
| river@8,11 | 189 / 246 | 0.11 / 0.26 / 0.9988 | 6.86 / 8.32 / 0.8213 FAIL | 0.90 / 0.00 / 0.9923 | 7.22 / 8.92 / 0.8520 FAIL |
| river@8,12 | 251 / 313 | 0.20 / 0.43 / 0.9933 | 6.71 / 9.23 / 0.8858 FAIL | 0.77 / 0.00 / 0.9883 | 6.85 / 9.59 / 0.8883 FAIL |
| river@8,13 | 150 / 182 | 0.07 / 0.09 / 0.9977 | 9.46 / 13.39 / 0.9276 FAIL | 0.52 / 0.00 / 0.9931 | 9.76 / 15.09 / 0.9302 FAIL |
| river@16,5 | 71 / 108 | 0.38 / 0.55 / 0.9778 | 3.88 / 4.72 / 0.8516 FAIL | 1.11 / 0.06 / 0.9806 | 3.78 / 4.84 / 0.8966 FAIL |
| river@16,6 | 81 / 124 | 0.22 / 0.36 / 0.9813 | 3.93 / 5.23 / 0.9105 pass | 0.91 / 0.00 / 0.9919 | 4.01 / 5.71 / 0.9428 pass |
| river@16,7 | 90 / 142 | 0.25 / 0.37 / 0.9882 | 3.42 / 5.03 / 0.9720 pass | 0.68 / 0.00 / 0.9960 | 3.49 / 5.46 / 0.9864 pass |
| mouth@8,13 | 426 / 487 | 0.08 / 0.10 / 0.9969 | 9.85 / 14.09 / 0.7745 FAIL | 0.98 / 0.00 / 0.9895 | 10.43 / 14.65 / 0.7796 FAIL |

Cała klatka po zmianie: medium 0.13 / 0.16 / 0.9898, high 0.47 / 0.04 / 0.9905. Rzeki zmieniają 1556 px (medium) i 2063 px (high) weba, w porcie 1554 i 2030, wspólnie 1546 i 2003.

### 2. Negatyw bez rzek: spełnione

`WEB_COMPARE_NO_RIVERS=1` daje rc=1 w medium i high; czerwienieje 10 z 14 ROI. Progi bez zmian.

| margines SSIM względem 0.90 | medium | high |
|---|---|---|
| pozytyw, najsłabsze ROI | +0.0778 (river@16,5) | +0.0791 (river@8,9) |
| negatyw, najsilniejsze ROI (ujście) | −0.1255 | −0.1204 |
| negatyw, najsłabsze z czerwonych po SSIM | −0.0142 (river@8,12) | −0.0034 (river@16,5) |

Cztery ROI nie wykrywają braku rzeki: river@8,7, river@8,8, river@16,6, river@16,7. SSIM działa na luminancji, a woda (124) ma tam prawie luminancję łąki (123–132). Wstęga zajmuje tylko 5–12% prostokąta, czyli poniżej progu BAD%. Sama klatka bez rzek nadal przechodzi progi, więc bramką są ROI.

### 3. Tabliczki w high: spełnione, zero wartości ponad próg

| scena | ROI | MAE / BAD% / SSIM |
|---|---|---|
| units | unit@10,8 | 1.12 / 0.00 / 0.9752 |
| units | unit@12,5 | 1.60 / 0.00 / 0.9692 |
| units | unit@13,10 | 1.02 / 0.28 / 0.9858 |
| units | unit@15,7 | 1.26 / 0.02 / 0.9751 |
| labels_min_city | badge:7 | 1.22 / 0.00 / 0.9946 |
| labels_min_unit | plate:101 | 2.50 / 0.00 / 0.9976 |
| labels_min_icons | plate:101 | 3.16 / 1.18 / 0.9928 |
| labels_min_icons | stack:101 | 3.31 / 2.44 / 0.9327 (najniższe SSIM) |
| labels_min_icons | starving:101 | 3.04 / 4.04 / 0.9559 |
| labels_min_icons | gold:101 | 1.71 / 0.82 / 0.9708 |
| labels_min_fields | worker:10,8 | 1.46 / 1.26 / 0.9821 |
| labels_min_fields | yield:11,8 | 1.10 / 0.15 / 0.9894 |
| labels_max | badge:7 / 12 / 15 | SSIM 0.9947 / 0.9902 / 0.9947 |
| labels_max | plate:101 / 102 / 103 / 104 | SSIM 0.9401 / 0.9720 / 0.9709 / 0.9832 |
| labels_max_icons | 11 ROI | najgorsze yield:16,11 0.84 / 0.19 / 0.9761 |

W `labels_max` MAE wynosi najwyżej 2.29, a BAD% najwyżej 0.39.

### 4. Kolejność przezroczystych: spełnione dla rzek i tabliczek

- W webie rzeki są nieprzezroczyste (`scene.ts:2005-2029`), więc nie wchodzą do sortowania przezroczystych. Rysują się przed chmurami, podświetleniem, pierścieniem, granicami, tabliczkami i plakietkami.
- Woda i piasek brzegu też są nieprzezroczyste, a mgła wojny przebarwia heksy. Nie ma tam warstwy przezroczystej.
- `checkDrawOrder` porównuje kolejność portu z posortowanymi listami three.js dla każdej pary o nachodzących prostokątach ekranowych. Po poprawce 0 złych par: 35 scen medium i 31 scen high.
- `WEB_COMPARE_RIVER_OVERLAY=1` (diagnostyka poza CI) kładzie jednostki z tabliczkami, pierścień, podświetlenie i granice na rzece: 238 nachodzących par, w tym 45 rzeka × przezroczysty, 0 złych.

Mutacje kodu, cofnięte przez kopię pliku:

| mutacja | co czerwienieje |
|---|---|
| przezroczyste przed nieprzezroczystymi | nowy test w `gpu_rivers`, test w `draw.rs`, `rivers` (45 złych par), `coast`, `units` |
| odwrócony `renderOrder` | `units` (29 par), `labels_min_icons` (19), `labels_max` (36) |
| odwrócone `z` | 5 testów w `draw.rs`, `rivers` z nakładkami (77 par), `coast` |
| powrót do `z / w` | nowy test w `draw.rs`, `coast` (2 pary) |

Granice czułości: `cities` nie reaguje na odwrócony `renderOrder`, a `units` i `labels_min_icons` na odwrócone `z`. W każdej scenie `units*` 2 obiekty mają ten sam punkt sortowania co inna część żetonu, więc ich wzajemna kolejność nie jest sprawdzana.

### 5. Wady portu i rasteryzator: spełnione w zakresie rzek i tabliczek

- **Wada portu, naprawiona:** three r169 sortuje po `_vector4.z`, bez dzielenia przez `w`; port dzielił. Dla środka za płaszczyzną oka (`w < 0`) kolejność się odwracała, co dotknęło dwóch par chmur w `coast`. Poprawka nie zmieniła żadnego piksela w porównywanych scenach.
- **Rasteryzator, zmierzony:** w diagnostyce z nakładkami w medium river@8,10 ma SSIM 0.8962, poniżej progu. Ta sama klatka portu wobec weba na llvmpipe ma 0.9857. SwiftShader gubi wiersze pasków tabliczki o wysokości około 1 px. W high wszystkie ROI tego wariantu przechodzą.

### 6. Regresje: brak

Klatki portu i weba oraz metryki pozostałych 34 scen medium i 30 scen high są bitowo identyczne z bazą. Zmieniła się tylko `rivers`.

## TESTY

| bramka | wynik |
|---|---|
| `cargo test` bez cech | rc=0, 829 zaliczonych, 0 błędów |
| `cargo test` z `gpu`, szeregowo | rc=0, 951 zaliczonych, 0 błędów, 0 pominięć z braku adaptera |
| clippy `-D warnings`, oba warianty | rc=0 |
| `cargo fmt --check` | rc=0 |
| `run.sh all` medium | rc=0, 35 scen |
| high, lista z `rust-renderer.yml` | rc=0, 31 scen |
| `WEB_COMPARE_NO_RIVERS=1` medium i high | rc=1 (oczekiwane) |
| `WEB_COMPARE_DROP_OBJECT=1`, 29 scen × 2 jakości | rc=1 w każdym z 58 przebiegów, zawsze z powodu ROI |
| `check-reference.sh` | rc=0 |
| actionlint, `git diff --check` | rc=0 |

Po pełnym przebiegu bramek kod się nie zmieniał. README i komentarze w yml poprawiłem w jego trakcie; actionlint i `git diff --check` są z wersji końcowej.

## Uwagi

1. **Otwarta wada portu poza rzekami i tabliczkami.** Na płaskim lądzie pierścień zaznaczenia i rura trasy mają prawie równą głębokość (12.14272012871 wobec 12.14272013201). Web rysuje najpierw trasę, port pierścień, bo macierze `MeshBatch` są w `f32`. Różni się 11 px w medium i 13 px w high; po ręcznej zamianie kolejności średni błąd tych pikseli spada z 40 do 0 (medium) i z 29 do 1 (high). Żaden próg nie jest przekroczony. Naprawa wymaga pozycji `f64` w `MeshBatch`, więc jej nie robiłem. Wariant z nakładkami pomija przez to trasę, co opisuje README.
2. Scena `rivers` nie pokazuje już całej mapy; widok startowy pokrywa `terrain`, ale na innej mapie.
3. `src-tauri/src/gpu3d/plate_pick.rs` używa `draw_order`. Sygnatura się nie zmieniła, a dla obiektów przed okiem kolejność jest matematycznie ta sama. Testów `src-tauri` nie uruchamiałem.
4. Rust renderuje na lavapipe, z tej samej rodziny Mesa co referencja high. Zgodność nie jest dowodem dla fizycznego GPU.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator. Do rozważenia przez orkiestratora: osobny temat na uwagę 1.
DEPLOY/PUSH: NIE WYKONANO
