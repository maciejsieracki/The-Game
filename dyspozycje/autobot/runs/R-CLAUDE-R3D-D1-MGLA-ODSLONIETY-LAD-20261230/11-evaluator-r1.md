# 11 EVALUATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230
GOAL: w stanie "cały ląd odkryty" i przy odsłoniętych rzekach klatka portu zgadza się z webem (ocean, rzeki, mgła) i pilnuje tego stała scena.

## Wynik

Cel w zakresie rendererze jest spełniony. Na commicie `9b11965c8` zmierzyłem we własnym świeżym worktree: sceny `reveal_land` i `reveal_rivers` przechodzą w medium i high, wszystkie negatywy z kryterium 3 są czerwone, `run.sh all` daje 68/68 w medium i 68/68 w high. Liczby Operatora się potwierdzają. Zostają trzy drobne wady w zakresie tematu (test danych, README, komentarz), do naprawy przed FC.

## Zakres diffu (baza `cc01c6d46`)

Zmienione pliki: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/gpu_web_compare.rs`, `.../gpu_web_compare/reveal.rs` (nowy), `tools/web_compare/entry.ts`, `tools/web_compare/run.sh` oraz dispatch. Wszystko mieści się w allowliście. `src/**`, `gra/`, `src-tauri`, engine i client bez zmian. Nowe sceny dopisane na końcu list, progi bez zmian. Cały diff kodu przeczytany.

## Kryteria końca

| Kryterium | Ocena | Mój pomiar |
|---|---|---|
| 1. Sceny z ROI na oceanie, rzece i granicy mgły, run.sh medium i high rc 0 | spełnione | po 18 ROI na scenę, rc 0 |
| 2. Test danych bit w bit z webem | spełnione z uwagą (ustalenie 1) | `revealInfo`: 240 i 19 heksów terenu, 8 wstęg, `wrong: 0` |
| 3. Negatywy czerwone | spełnione | tabela niżej |
| 4. Różnice naprawione albo opisane | spełnione | brak różnic w rendererze; brak skrótu M opisany (poza allowlistą) |
| 5. Dotychczasowe klatki bez zmian | spełnione | `src` bez zmian; `run.sh all` 68/68 medium i 68/68 high |

Reguła przeciw samooszukiwaniu: obejrzałem klatki web obok Rust (high). W obu kadrach są jednocześnie heksy odsłonięte i nieznane, obrazy się zgadzają.

| scena | medium, najgorsze ROI SSIM | high: MAE / SSIM, najgorsze ROI SSIM |
|---|---|---|
| reveal_land | 0.9751 (`river@8,9`) | 0.30 / 0.9928, 0.9752 (`river@8,9`) |
| reveal_rivers | 0.9810 (`river@8,9`) | 0.10 / 0.9980, 0.9635 (`river@8,6`) |

### Negatywy (ROI czerwone / 18)

| negatyw | medium | high |
|---|---|---|
| `REVEAL=off` | land 13, rivers 2, FAIL | land 13, rivers 2, FAIL |
| `REVEAL=no-ocean` (land) | 4, FAIL | 4, FAIL |
| `NO_RIVERS=1` | land 13, rivers 6, FAIL | land 13, rivers 6, FAIL |
| `off` + `REVEAL_DATA=1` | dane czerwone: 219 i 1 różnic | - |
| `no-ocean` + `REVEAL_DATA=1` | dane czerwone: 3 różnice | - |
| `NO_RIVERS` + `REVEAL_DATA=1` | dane czerwone: 8 i 1 | - |
| `no-plane` | ROI przechodzą | - |
| `no-plane` + `REVEAL_DATA=1` | dane czerwone: `backdrop meshes: web 5, Rust 4` | - |

`no-plane` przechodzi progi, tak jak opisał Operator. Zwykły przebieg ma porównanie danych włączone, więc taka regresja i tak daje FAIL.

## Web kontra port

Sprawdzone w pinie `07d2fbd72`: `scene.ts` (`setFog`, pętla rzek, `applyZoomLodDecor`, tafla, ramka, tło, `scene.fog`), `visibility.ts:215-251`, `main.ts` (`refreshFog`, `startRevealKeysForRiverFog`, `toggleDevFogFull`, `toggleDevRevealAllLand`, klawisz M). Tabela Operatora zgadza się z kodem. Jedna pomyłka w raporcie 10: `exploredSetForRender` w porcie to `engine/src/domain/state.rs:1029-1043`, nie `:1001-1009`. Brak komendy przełączającej `reveal_all_land` potwierdzony (w `playable.rs` tylko pole i reset).

## Ustalenia do naprawy

1. `rust-port/renderer/tests/gpu_web_compare/reveal.rs:201-214` i `rust-port/renderer/tools/web_compare/entry.ts:821-836`: test danych porównuje dla wstęg tylko liczbę indeksów. Port, który schowałby inne odcinki rzeki w tej samej liczbie, przejdzie porównanie danych, a kryterium 2 wymaga zgodności bit w bit. Poprawka: emitować w `revealData.rivers` tablicę indeksów i porównywać ją element po elemencie z `g.index` web. Sprawdziłem to tymczasową sondą (cofniętą): na obecnym kodzie tablice są identyczne w obu scenach, więc zaostrzony test zostanie zielony.
2. `rust-port/renderer/tools/web_compare/README.md:181`, `:431`, `:1349`: nadal "66 scenes", a jest 68. README nie opisuje `reveal_land` / `reveal_rivers` ani ich przełączników. Poprawka: poprawić liczbę na 68, dodać obie sceny do listy przy `:182-188` i dopisać na końcu pliku sekcję (ROI, porównanie danych, `WEB_COMPARE_REVEAL=off|no-ocean|no-plane`, `WEB_COMPARE_REVEAL_DATA=1`, informacja że `no-plane` przechodzi ROI).
3. `rust-port/renderer/tests/gpu_web_compare/reveal.rs:457`: komentarz "also in CI without it" jest nieprawdziwy. Krok CI `cargo test --features gpu` uruchamia tylko domyślną scenę, więc `check_reference` działa wyłącznie przez `run.sh` z `WEB_COMPARE_SCENE=reveal_*`. Poprawka: usunąć to zdanie z nawiasu albo napisać, że działa przed renderem webowym w `run.sh`.

## ZMIANY/COMMIT

Oceniany commit `9b11965c86515450e96c3bfcc182b0c95bb27c77`. Niczego nie poprawiałem i nie commitowałem; dodany tylko ten raport.

## TESTY

- `run.sh` `reveal_land reveal_rivers` medium i high: rc 0. `run.sh all` medium 68/68, high 68/68, rc 0.
- `cargo test --locked --all-targets -- --test-threads=1`: 854 PASS, 0 FAIL, 2 ignored.
- To samo z `--features gpu --no-fail-fast`: 999 PASS, 0 FAIL, 3 ignored, bez SKIPPED.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` bez cech i z gpu: rc 0. `cargo +1.88 check --all-targets --features gpu`: rc 0. `cargo fmt --check`: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (68/68). `node --test` strażników web_compare, po-lint i `reference.test.mjs`: 118 PASS. `actionlint`: rc 0. `git diff --check`: rc 0.
- `node tools/bramki-przed-push.mjs`: szybkie bramki zielone (w tym i18n-kod-en); WYNIK NIEPEŁNY, bo `frontend-v2-*` bez node_modules (temat nie dotyka frontendu).
- Pominięte: `src-tauri --features gpu3d` i `rust-port/client` (dispatch wymaga ich po zmianie `src`, a `src` bez zmian).

Sprzątanie: mój worktree, `.target` i katalog roboczy usunięte.

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Final Control. Osobny temat poza tą allowlistą: przełącznik "odkryj ląd" (M) w silniku i oknie.
DEPLOY/PUSH: NIE WYKONANO
