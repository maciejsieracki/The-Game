STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-RUST-MODELE-KAMIEN-20261230
GOAL: modele epoki kamienia w rust-port/renderer wyglądają 1:1 jak nowe modele web z a3e12ef35.

Obrona, runda 2. Baza `8134769a0`. Wszystkie trzy zarzuty z `15-evaluator-r2.md` przyjęte i naprawione.
Kod renderera (`src/**`) bez zmian: tylko dwa nowe testy, nagłówek generatora i warunek w `build-web.sh`.

## Odpowiedzi

1. PRZYJMUJĘ — dodane dwa testy (w `rust-port/renderer`):
   - `tests/gpu_frame_cache.rs:236` `cached_frames_draw_the_far_version_of_a_small_figure`: figura z `figure_lod`
     (daleka wersja to jeden z dwóch trójkątów) z bliska (12), z daleka (30) i znów z bliska na jednej
     `GpuFrameCache`. Obraz z `render_batches_persistent_target` równa się `render_batches_with` i zwykłej partii
     z oczekiwaną wersją, a wersje dają różne obrazy.
   - `tests/gpu_units.rs:947` `unit_batches_lod_cuts_a_merged_mesh_to_its_visible_parts`: Rydwan (woły),
     każdy pośredni próg każdej scalonej siatki (135 progów), `indices.len() == ends[keep-1]` i prefiks pełnych indeksów.
   - Mutacje (cofnięte kopią pliku): `draw.rs:2182` na `&b.indices` - czerwony (`30: window path`);
     `mesh_key(b, &b.indices)` - czerwony (`30: window path`); usunięty `truncate` w `part_lod.rs:106` -
     czerwony (`unit:1#1: 1 parts`, left 73554, right 96).
2. PRZYJMUJĘ — `tests/fixtures/units_kamien/gen.ts:5` ma teraz `node v22.24.0`, jak README. Dane bez zmian.
3. PRZYJMUJĘ — `tools/web_compare/build-web.sh:31-32`: warunek dodatkowo wymaga
   `! git -C "$REPO" cat-file -e "$PIN:gra/src/render/kamien-roblox-g1.ts"`. Sprawdzone przebiegami:

| przebieg | kod |
|---|---|
| stary skrypt, `PIN=a3e12ef35 STONE_PIN=`, świeży katalog | 2 (błąd odtworzony) |
| nowy, `PIN=a3e12ef35 STONE_PIN=`, świeży katalog | 0 |
| nowy, to samo, ten sam katalog | 0 |
| nowy, domyślne (nakładka), świeży katalog | 0 |
| nowy, `STONE_PIN=` na katalogu z nakładką, domyślny `PIN` | 2 (strażnik działa) |
| nowy, `STONE_PIN=`, świeży katalog, domyślny `PIN` | 0 |

## ZMIANY/COMMIT

- `87336c03f5bbfe90effdad2a1e39990d5ff94d08` - testy, `gen.ts`, `build-web.sh`;
- `b3cf2f02842ad0728ceb0ecb6f8c8632f402b209` - `i18n-allow` przy literale `"Rydwan (woły)"` w nowym teście
  (bramka `i18n-kod-en` była na nim czerwona);
- commit tego raportu (razem z `15-evaluator-r2.md`, którego Evaluator nie zacommitował; treść bez zmian).

## TESTY

| bramka | przed (`8134769a0`, Evaluator) | po |
|---|---|---|
| renderer `cargo test` | 858 / 0 / 2 | 858 / 0 / 2 |
| renderer `--features gpu`, serial, `REQUIRE_GPU=1` | 1003 / 0 / 3 | 1005 / 0 / 3 |
| renderer clippy 1.100.1 (bez i z gpu), `fmt --check` | czyste | czyste |
| `cargo +1.88 check --locked --all-targets` (renderer bez i z gpu) | OK | OK |
| `run.sh all` medium | 71/71, 0 FAIL | 71/71, 0 FAIL |
| `run.sh all` high | 71/71, 0 FAIL | 71/71, 0 FAIL |
| `check-web-compare-high.mjs` i jego testy, `web-compare-pin`, `check-web-pins-ci`, `web-pins.test.sh` | OK | OK |
| `bramki-przed-push.mjs` (po `npm ci`) | 17 zielonych, 0 czerwonych | 17 zielonych, 0 czerwonych, actionlint niesprawdzony (kod 2) |
| `git diff --check 68d4d78ca..HEAD` | czyste | czyste |

Pełne testy, `run.sh` i MSRV szły na `87336c03f`. Po `b3cf2f028` (sam komentarz w teście) powtórzone:
`bramki-przed-push.mjs`, `gpu_units` i `gpu_frame_cache` (3/3 i 7/7), clippy z gpu, `git diff --check`.

Pierwszy przebieg testów gpu w tle przerwał limit czasu zadania (10 min); powtórzony z dłuższym limitem
przeszedł w całości.

Nie powtarzałem: `src-tauri --features gpu3d`, `rust-port/client` i negatywu obrazowego `STONE_PIN=` w scenach.
Zmiana nie dotyka `src/**` renderera ani plików, które te bramki kompilują.

## Uwagi

- `build-web.sh` nie rozpakowuje ponownie źródeł, gdy katalog roboczy ma już `node_modules` (tak było wcześniej).
  Po zmianie z zarzutu 3 `PIN=a3e12ef35 STONE_PIN=` na katalogu zbudowanym z domyślnym pinem nie kończy się już
  kodem 2, tylko buduje z tego, co w katalogu. Przy zmianie `PIN` brać świeży katalog.
- Uwagi Evaluatora dla integracji (konflikty z wip, rasteryzacja `unit_set_*`) pozostają aktualne.
  Medium `Taran#owner`: SSIM 0.9015 przy progu 0.9.

BLOKADY: brak.
RUNDY: 2/10
NASTĘPNY KROK: Final Control dla całego tematu.
DEPLOY/PUSH: NIE WYKONANO
