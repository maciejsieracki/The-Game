# OPERATOR, runda 1: R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223
GOAL: każde pominięcie testu GPU widoczne w zwykłym logu cargo test, komunikaty o adapterze prawdziwe, run.sh all w high z rc=0 bez ukrywania różnicy.

## ZMIANY/COMMIT

Commit `13a48f7a7abbc70c76a260d9369844b01a933078` (gałąź lokalna `claude-wip/d1-gpu-komunikaty-clouds`, rodzic: commit dispatchu 0dff5ac6 na bazie 95123339). 11 plików, wszystkie z allowlisty. Raport nie jest commitowany, zgodnie z sekcją IZOLACJA.

- `tests/gpu_battle_lights.rs`: SKIPPED idzie przez `std::io::stderr()` (funkcja `report`, jak w pozostałych testach GPU) zamiast `eprintln!`.
- `tests/atlas_gpu.rs`: usunięte `#[ignore]`; brak adaptera (`RequestAdapterError::NotFound`) daje SKIPPED z nazwą testu, każdy inny błąd adaptera to FAIL. Nagłówek poprawiony, tak samo komentarz w `src/raster/atlas/gpu.rs`.
- `tools/web_compare/reference.mjs`: jedna reguła. Jakość przebiegu wybiera rasteryzator, jakość, w której scena jest rysowana, wybiera liczbę próbek (4 tylko w high, jak `antialias` w `resolveRenderPreset` pinu). Sceny z własną jakością są wymienione z nazwy: `clouds_low` = low, `clouds_medium` = medium.
- `entry.ts` odczytuje `renderQuality` przekazane do `buildScene`; `render-web.mjs`, `compare.mjs` i `run.sh` przekazują nazwę sceny do reguły. Niezgodna jakość albo liczba próbek to FAIL.
- `rust-renderer.yml`: `clouds_low clouds_medium` na końcu listy high, liczby 33 z 35. README opisuje regułę i wyniki.

Progi, lista scen i kod rysujący klatki bez zmian.

## POMIAR PRZED

- (a) `gpu_battle_lights` bez adaptera (`VK_DRIVER_FILES`, `VK_ICD_FILENAMES` i `__EGL_VENDOR_LIBRARY_FILENAMES` wskazują nieistniejący plik, tylko w środowisku procesu): 4 passed, rc=0, ani jednej linii SKIPPED:
```
test gpu::battle_frame_uses_battle_lights_and_aces ... ok
test gpu::lambert_ground_under_battle_lights_matches_cpu_aces ... ok
test result: ok. 4 passed; 0 failed; 0 ignored
```
- (b) `atlas_gpu -- --ignored` z adapterem: `upload_and_read_back_every_level ... ok`, 1 passed. Test przechodzi na llvmpipe.
- (c) `run.sh all` w high: rc=1. Padają tylko `clouds_low` i `clouds_medium`, z powodu referencji („WebGL samples = 0, expected 4”), nie progów: do porównania obrazu nie dochodziło. Pozostałe 33 sceny PASS. `run.sh all` w medium: rc=0.

## POMIAR PO

### Kryterium 1: SKIPPED w zwykłym logu
Bez adaptera i bez `--nocapture` (końcówki linii skrócone):
```
SKIPPED [lambert_ground_under_battle_lights_matches_cpu_aces]: no GPU adapter (...)
test gpu::lambert_ground_under_battle_lights_matches_cpu_aces ... ok
SKIPPED [battle_frame_uses_battle_lights_and_aces]: no GPU adapter (...)
test gpu::battle_frame_uses_battle_lights_and_aces ... ok
```
Inne testy GPU: przejrzane wszystkie gałęzie `NoAdapter` / `NotFound` w `tests/*.rs`; tylko `gpu_battle_lights.rs` używał `eprintln!`. Pełny zestaw bez adaptera: linii SKIPPED 55 PRZED, 58 PO (+2 battle_lights, +1 atlas). PO ta sama liczba (58) z `--nocapture` i bez, więc żadna linia nie jest przechwytywana.

### Kryterium 2: atlas_gpu
Z adapterem 3 passed, 0 ignored. Bez adaptera 3 passed i `SKIPPED [upload_and_read_back_every_level]`.

### Kryterium 3: run.sh all w high
rc=0, 35 z 35 scen porównanych, żadna nie jest pominięta. Referencja obu scen chmur: llvmpipe, samples=0.

| scena (high) | kadr maskowany MAE / BAD% / SSIM | ROI | najgorszy SSIM ROI | wynik |
|---|---|---|---|---|
| clouds_low | 0.1234 / 0.1336 / 0.9978 | 34 | cloud@2#0 0.9963 | PASS |
| clouds_medium | 0.1370 / 0.1074 / 0.9980 | 87 | cloud@2#0 0.9975 | PASS |

Negatywy w high czerwienieją (rc=1 w obu przebiegach):

| negatyw | clouds_low | clouds_medium |
|---|---|---|
| WEB_COMPARE_DROP_OBJECT=1 | FAIL, cloud@0#0 SSIM 0.7542, cloud@1#0 0.8938 | FAIL, 0.7541 i 0.8938 |
| WEB_COMPARE_WRONG_CLOUDS=1 | FAIL kadru i ROI, np. cloud@50#0 0.4850 | FAIL ROI, np. cloud@50#0 0.5439 |

W tych negatywach referencja ma PASS, więc FAIL pochodzi z obrazu.

### Kryterium 4: kontrola referencji
- `reference.test.mjs`: 6 z 6 (4 dotychczasowe + 2 nowe). Do danych wejściowych starych testów doszło pole `renderQuality`; ich asercje są bez zmian.
- `check-reference.sh`: rc=0 (z ukrytym sterownikiem render high to błąd).
- Próby na prawdziwej stronie, llvmpipe, high:

| próba | wynik |
|---|---|
| clouds_low, web z wymuszonym MSAA (podmieniony bundle) | FAIL: samples = 4, expected 0 |
| clouds_medium, jw. | FAIL: samples = 4, expected 0 |
| clouds (zwykła scena), web bez MSAA | FAIL: samples = 0, expected 4 |
| cities z dopisanym `opts.renderQuality: medium` w scene.json | FAIL: jakość i liczba próbek |
| clouds_low bez `opts` | FAIL: jakość i liczba próbek |
| clouds_low i clouds_medium na SwiftShader | FAIL: zły rasteryzator |
| clouds_low i clouds_medium bez sterownika EGL | FAIL: brak kontekstu WebGL |

W czterech pierwszych próbach obraz mieścił się w progach (frame i roi PASS), więc zatrzymała je wyłącznie kontrola referencji. To samo dotyczy SwiftShadera.

### Kryterium 5: brak regresji
`run.sh all` w medium: rc=0. `web.png`, `rust.png` i `scene.json` PRZED i PO są identyczne co do bajtu: medium 35 z 35 scen, high 33 z 33 (dla dwóch scen chmur brak kompletu wyników PRZED, bo padały na referencji).

## TESTY (bramki)

| bramka | wynik |
|---|---|
| cargo fmt --check | rc=0 |
| clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| cargo test bez cech | 829 passed, 0 failed, 2 ignored |
| cargo test z gpu, --test-threads=1 | 950 passed, 0 failed, 3 ignored, SKIPPED 0 |
| cargo test z gpu bez adaptera | 950 passed, SKIPPED 58 |
| run.sh all medium / high | rc=0 / rc=0 |
| check-reference.sh | rc=0 |
| actionlint, git diff --check | czysto |

README i yml zmieniane po starcie przebiegów web_compare; skrypty i testy użyte w pomiarach PO są takie jak w commicie.

## UWAGI

1. Nieaktualny komentarz poza allowlistą: nagłówek `rust-renderer.yml` („Known gap: an `eprintln!` skip ... (tests/gpu_battle_lights.rs)”) po tej zmianie jest nieprawdziwy. Allowlista dopuszcza w tym pliku tylko listę high oraz liczby i komentarze web_compare, więc go nie ruszałem. Do usunięcia potrzebna zgoda orkiestratora na jedno zdanie.
2. `fog_edge` i `shore` przechodzą w high (kadr SSIM 0.9886 i 0.9913, najgorsze ROI 0.9932 i 0.9857), a nie są na liście high w CI. Dispatch mówi tylko o chmurach, więc ich nie dopisałem; są nazwane w komentarzu yml.
3. Bramka sprawdza próbki strony web. Liczba próbek Rusta jest tylko w logu (`msaa samples=`: 1 dla obu scen chmur, 4 dla pozostałych w high); tak było przed zmianą.
4. Nowa scena z własnym `renderQuality` wymaga wpisu w `SCENE_QUALITY`; bez niego w high dostanie FAIL, nie ciche przejście.
5. Workflow nie był uruchomiony na GitHubie z tą zmianą; wszystkie wyniki są lokalne.

Po pracy usunięte: `.target`, katalog roboczy bundla i klatki. Logi zostały w `/tmp/claude-0/s/218333677448/scratchpad/tmp-komunikaty`.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
