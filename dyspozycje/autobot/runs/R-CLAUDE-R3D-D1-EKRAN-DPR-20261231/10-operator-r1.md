STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231
GOAL: Przy skalowaniu ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

# Operator, runda 1

## Wynik w skrócie

- Dodałem sceny `hidpi_quarter` (1,25), `hidpi_half` (1,5) i `hidpi_double` (2). run.sh medium i high: rc 0, progi bez zmian, 17 ROI na scenę.
- W rendererze (`src/**`) nie znalazłem różnic zależnych od skali, więc `src` nie zmieniłem.
- Różnica jest w oknie `src-tauri`: plakietki miast są malowane przy skali 1. Opis niżej, kodu nie ruszałem (poza allowlistą).
- Po stronie referencji weba musiałem zneutralizować dwie właściwości rasteryzatorów (sekcja "Uwagi do sprawdzenia").

## (a) Miejsca weba zależne od devicePixelRatio (pin 07d2fbd72)

Pełna lista z `git grep -n -E 'devicePixelRatio|effectivePixelRatio|setPixelRatio|pixelRatio' 07d2fbd72 -- gra/src`.

| Web | Co robi | Port | Okno przekazuje skalę |
|---|---|---|---|
| `render/scene.ts:1630` | `setPixelRatio(min(dpr, pixelRatioMax))` | `renderer/src/gpu/quality.rs:120`; `src-tauri/src/gpu3d/runtime.rs:271-303` | tak (`rig.scale()`, `runtime.rs:598-608`) |
| `render/scene.ts:3243`, `render/zoomLod.ts:117-120` | `min(dpr, max(0,75, max*mul))` po zmianie poziomu zoomu | `quality.rs:139`, `core/zoom_lod.rs:165` | tak |
| `render/zoomLod.ts:25,61-111` | `pixelRatioMul` | `core/zoom_lod.rs:68-155` | nie dotyczy (stałe) |
| `render/mapRenderStyle.ts:91,134,143,156` | `pixelRatioMax` 1,0 / 2,0 / 2,0 | `core/map_style.rs:196,256,264,275` | nie dotyczy (stałe) |
| `render/cityMapStatChip.ts:149-152,183-185,847-849` | płótno plakietki `round(W*skala)`, skala = `min(dpr[1..3]*LOD, 4)`, bez limitu `pixelRatioMax` | `raster/atlas/scale.rs`, `cities/overlay/stat_chip.rs:643-656`, `cities/sync/stat_chips.rs:137,342` | **NIE**: `gpu3d/scene.rs:408` `CityStatChips::new(None)`, `scene.rs:645-650` `city_badge_sprites(.., None, ..)` |
| `battle/battleScene.ts:3414` | `setPixelRatio(dpr)` bitwy | `gpu3d/battle.rs:356-365` | tak |
| `battle/manualBattle.ts:569` | osobny tryb bitwy demo | brak odpowiednika | nie dotyczy |
| three.js 0.169 (niejawnie) | `gl.lineWidth(linewidth * pixelRatio)` | linie `LineList` 1 px (`gpu/draw.rs:832`) | nie dotyczy, patrz niżej |
| `perf/hardwareProfile.ts:35,235-247` | odczyt do panelu sprzętu | poza rendererem | nie dotyczy |
| `ui/perfTestPanel.ts:237-238,305,446` | panel i benchmark (`setPixelRatio(1)`) | poza rendererem | nie dotyczy |
| `wonderpreview/main.ts:61` | narzędzie podglądu | brak | nie dotyczy |
| `main.ts:29685,29932` | raport diagnostyczny | brak | nie dotyczy |

## (b) Pomiar przed zmianą

Przed tym tematem nie było żadnej sceny przy skali innej niż 1 (`render-web.mjs` miał `deviceScaleFactor: 1` na sztywno). Pierwsza wersja nowych scen, niezmieniony renderer i niezmieniona referencja (bez trzymania szerokości linii i bez przesunięcia kamery). Ostatni wiersz tabeli mierzony już po tych dwóch zmianach:

| Pomiar | 1,25 | 1,5 | 2 |
|---|---|---|---|
| medium, cała klatka MAE / BAD% / SSIM | 0,17 / 0,16 / 0,9924 | 0,16 / 0,13 / 0,9924 | 0,15 / 0,14 / 0,9928 |
| medium, ROI plate:101 SSIM | 0,9606 | 0,6237 FAIL | 0,8805 FAIL |
| medium, ROI plate:102 SSIM | 0,9694 | 0,8426 FAIL | 0,9044 |
| high, najgorszy ROI linii SSIM | 0,9380 | 0,9187 | 0,7772 FAIL |
| plakietki jak w oknie (płótno 1x), ROI nazwy MAE (próg 8) | 14,47 FAIL | 10,16 FAIL | 21,15 FAIL |

Czerwień w tabliczkach i liniach nie pochodzi z portu:

1. **Tabliczki (medium).** Ta sama klatka Rust wobec weba na llvmpipe (`WEB_COMPARE_ANGLE=gl-egl`, diagnostyka): plate SSIM 0,9848 / 0,9830 (1,5) i 0,9986 / 0,9970 (2). Krawędzie pasków leżały prawie na środkach pikseli: przy 1,5 krawędź y = 403,477 (środek 403,5). Zaokrąglenie SwiftShadera (4 bity subpikselowe; wartość znana, nie odczytana z urządzenia, bo ANGLE raportuje 4 dla obu) daje inny wiersz niż lavapipe (8 bitów).
2. **Linie (high).** three.js prosi o `gl.lineWidth(dpr)`. Odczytany `ALIASED_LINE_WIDTH_RANGE`: SwiftShader 1..1, llvmpipe 1..255. llvmpipe rysuje więc linie 2 px przy skali 2.

## Zmiany

Commit `bb8e98296edfe372910adb0dad76d599731b11cc`.

- `tests/gpu_web_compare/hidpi.rs` (nowy): sceny, ROI, dane rozmiarów, negatywy.
- `tests/gpu_web_compare.rs`: 3 sceny na końcu `SCENES`; `label_scene` bierze skalę płótna z `LabelZoom` (dla `labels_*` nadal 1,0).
- `tools/web_compare/render-web.mjs`: `deviceScaleFactor` z `scene.json` `hidpi.scale`, domyślnie 1.
- `tools/web_compare/entry.ts`: `checkHidpi`, `holdLineWidth` (tylko `hidpi_*`), `zoomLimit.free`.
- `run.sh` (lista ROI na końcu, komentarz), `README.md`, `rust-renderer.yml` (3 sceny na końcu kroku high, licznik 74 -> 77).

## Kryteria końca

1. **Sceny.** Klatki web i Rust w pikselach (sprawdzone na plikach PNG, obie jakości): 800x500, 960x600, 1280x800. Obejrzałem całe klatki web i Rust przy 1,5 (z pierwszego przebiegu, przed przesunięciem kamery) i wycinek końcowych klatek przy 2 (web, Rust, negatyw `canvas`, negatyw `frame`).
   - ROI: linie (4), etykiety (plakietki, ich nazwy, tabliczki, plony), ikony (stos, głód, złoto, robotnik, medaliony).

   | Scena | medium MAE / BAD% / SSIM, najgorszy ROI | high MAE / BAD% / SSIM, najgorszy ROI |
   |---|---|---|
   | hidpi_quarter | 0,16 / 0,15 / 0,9930, line:12#1 0,9336 | 0,51 / 0,04 / 0,9901, line:7#0 0,9337 |
   | hidpi_half | 0,18 / 0,18 / 0,9906, stack:101 0,9634 | 0,44 / 0,03 / 0,9912, line:7#0 0,9329 |
   | hidpi_double | 0,14 / 0,12 / 0,9937, line:7#0 0,9082 | 0,36 / 0,04 / 0,9917, line:7#0 0,9372 |

2. **Test danych** (`checkHidpi`, wobec kodu weba w tej samej stronie): bufor i płótna plakietek klatki (np. przy 2: 1280x800, 348x96 i 328x96), 90 rozmiarów bufora (skale 1 / 1,25 / 1,5 / 1,75 / 2 / 3, trzy jakości, pięć poziomów zoomu, w tym powyżej `pixelRatioMax`) i 18 tabel płócien (6 skal, 3 poziomy LOD). Wszystko równe.
3. **Negatywy** (`WEB_COMPARE_HIDPI`, tylko strona Rust), czerwone przy wszystkich trzech skalach, w medium i high:

   | Negatyw | run.sh | Progi obrazu (compare.mjs na klatce negatywu) |
   |---|---|---|
   | `canvas` (plakietki przy 1, tak robi okno) | rc 1, np. "badge 7 web 348x96 rust 174x48" | FAIL: name@7, name@12 |
   | `frame` (cała klatka w CSS i rozciągnięta) | rc 1, np. "drawing buffer web 1280x800 rust 640x400" | FAIL: prawie wszystkie ROI (medium 16 z 17) |
   | `no-lines` (bez obwódek) | rc 1 | FAIL: 4 ROI linii |

   Przy `canvas` i `frame` run.sh kończy na porównaniu danych i nie dochodzi do progów, dlatego progi obrazu uruchomiłem osobno.
4. **Różnice w rendererze:** brak, więc nie ma czego mierzyć "po".
5. **Skala 1.** 74 dotychczasowe sceny: `rust.png` identyczne bajtowo z bazą 74/74 w medium i 74/74 w high, `scene.json` również. Czas CI niżej.

## Różnice w oknie src-tauri (do osobnego tematu)

1. `src-tauri/src/gpu3d/scene.rs:408` (`CityStatChips::new(None)`) i `:645-650` (`city_badge_sprites(.., None, ..)`): płótna plakietek mają skalę 1 przy każdej skali ekranu, więc napisy są rozmyte. Zmierzony odpowiednik: negatyw `canvas`. Web: `cityMapStatChip.ts:149-152,847`.
   - Poprawka: przekazać `Some(rig.scale())` w obu miejscach.
   - `CityStatChips` zapamiętuje skalę przy tworzeniu, więc po `ScaleFactorChanged` (`gpu3d/mod.rs:893`) trzeba ją też odświeżyć. Wymaga to metody ustawiającej skalę w `cities/sync/stat_chips.rs` albo przebudowy chipów.
2. `gpu3d/runtime.rs:285-303` (`render_target_size`): liczy `floor((fizyczne / skala) * ratio)`. Web liczy od `canvas.clientWidth`, który jest całkowity (`scene.ts:1616-1620`). Przykład: 1283 px przy 1,25 daje w porcie 1283, w webie prawdopodobnie 1282. To wniosek z kodu, **niezmierzony** w przeglądarce.

## Uwagi do sprawdzenia przez Evaluatora

- **Szerokość linii w referencji.** `entry.ts` w scenach `hidpi_*` ignoruje `gl.lineWidth`. Podstawa: jedyny cel bundla to Windows (`tauri.conf.json` `msi`, `nsis`), a tam ANGLE D3D11 ma zakres 1..1. Zakresu D3D11 **nie zmierzyłem** (brak Windows), to ZAŁOŻENIE. Na platformie z szerokimi liniami web rysowałby linie o szerokości `dpr`, a port 1 px.
- **Przesunięcie kamery** `TARGET_DZ = 0,18` w `hidpi.rs`, dobrane tak, żeby żaden wierzchołek tabliczki nie był bliżej niż 0,05 px od środka piksela (asercja w teście; marginesy 0,139 / 0,067 / 0,059 px).
- **Progi obrazu a rozmycie.** ROI całej plakietki i medalionu przechodzą przy płótnie 1x. Wyłapują je tylko ROI nazwy (MAE) i test danych.
- **Mały zapas.** ROI line:7#0 w medium przy skali 2 ma SSIM 0,9082 przy progu 0,90.
- Poza tematem: `src-tauri/src` nie wywołuje `small_part_cutoff` (web: `main.ts:44291-44294`). Nie zależy to od skali.

## TESTY

| Bramka | Wynik |
|---|---|
| run.sh all medium (77 scen) | rc 0, 553 s |
| run.sh all high (77 scen) | rc 0, 592 s |
| cargo test bez cech, `--test-threads=1` | 856 passed, 0 failed, 2 ignored |
| cargo test `--features gpu`, `--test-threads=1` | 1003 passed, 0 failed, 3 ignored, 0 SKIPPED |
| clippy 1.100.1 `-D warnings` (bez cech i gpu), fmt --check | rc 0 |
| cargo +1.88 check `--all-targets --features gpu` | rc 0 |
| check-web-compare-high | rc 0, 77 / 77 |
| actionlint (z shellcheck), git diff --check | rc 0 |
| i18n-kod-en | 0 trafień |
| bramki-przed-push, szybkie | wymienione jako zielone, w tym frontend-v2-szybkie; wynik ogólny "NIEPELNY" (długich nie uruchamia; actionlint w tym przebiegu bez shellcheck, sprawdzony osobno) |

- `src-tauri --features gpu3d` i `rust-port/client`: nie uruchamiałem, bo `src` renderera bez zmian.
- **Czas CI.** Na runnerze nie mierzyłem. Lokalnie 3 nowe sceny: 32 s w medium i 42 s w high. Ostatnie udane przebiegi joba `web-compare` (61 scen): kroki porównania po 291-498 s, cały job 790-1380 s przy limicie 2700 s.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator; osobny temat na dwie różnice w oknie.
DEPLOY/PUSH: NIE WYKONANO.
