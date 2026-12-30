# EVALUATOR, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web. Cel rundy 4: `next-army.json` w rejestrze danych testów, `testdata-gen-testy` zielone na scaleniu z wip.
ZMIANY/COMMIT: oceniony `bdc27ecd60e35c20c9295e6fd302cb001bb92ff1`. Evaluator nie poprawiał kodu i nie commitował; dodał tylko ten plik (niezatwierdzony).

## Zakres

- Od końca rundy 3 (`32fa15e242`) są trzy commity: `d344a57911` (scalenie `--no-ff` z `8bd0738bcf`, `git show --remerge-diff` pusty), `3a85a53c97` (jeden wiersz w `testdata-gen.registry.json`), `bdc27ecd60` (raport Operatora). Po scaleniu zmieniły się tylko rejestr i `22-operator-r4.md`, zgodnie z allowlistą rundy.
- Cały temat względem wip `8bd0738bcf`: 23 pliki. Brak `gra/`, `rust-port/`, `.github/`, `lib.rs`. Poza allowlistą dispatchu są `camera.rs` (dopisek rundy 2), `siege_tests.rs` (sam test, dopisek rundy 3) i rejestr (dopisek rundy 4).
- Historia nieprzepisana (`32fa15e242`, `479f0269ed`, `975ac6912f`, `819244c75f` są przodkami). Stopki trzech nowych commitów nie zawierają nazwy modelu.
- Treść wpisu w rejestrze jest zgodna ze stanem: `git grep next-army` pokazuje tylko `include_str!` w `gpu3d/arrival.rs`, odczyt w `main.nextArmy.test.mjs` i sam wpis. Nie ma generatora ani zapisu. Test rejestru nie zmieniony przez temat.

## Kryteria rundy 4 (zmierzone w świeżym worktree na `bdc27ecd60`)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| `testdata-gen-testy` zielone z wpisem | 14 testów: 10 zielonych, 0 czerwonych, 4 pominięte, kod 0 | spełnione |
| czerwone bez wpisu | po usunięciu wiersza: 9/1/4, kod 1, „next-army.json: must be the output of exactly one generator or a manual entry (0 found)”; plik przywrócony z kopii | spełnione |
| `bramki-przed-push.mjs` kod 0 | zielone: `git-diff-check`, `i18n-kod-en`, `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path`, `frontend-ci-sciezki-testy`, `testdata-gen-testy` | spełnione |
| `cargo test --features gpu3d --lib` | 366 zielonych, 0 czerwonych, 11 pominiętych | spełnione |
| clippy z `gpu3d` i bez, `cargo fmt --check` | kody 0 | spełnione |
| front `node --test` (pełna lista `src` i `tools`) | 818: 813 zielonych, 0 czerwonych, 5 pominiętych (o 4 więcej niż w r3: tryby external i excluded testu z wip); `tsc --noEmit` kod 0 | spełnione |
| KOD-EN | bazy `479f0269ed` i `8bd0738bcf`: 0 trafień, kod 0 (2 ostrzeżenia o ID tematu, nieblokujące) | spełnione |
| żaden test nie usunięty ani nie osłabiony | względem wip znika tylko `only_a_march_of_the_same_unit_and_turn_focuses` (funkcja usunięta na polecenie rundy 2); różnice względem `32fa15e242` pochodzą ze scalonego wip | spełnione |
| `git diff --check`, merge-tree z wip | kod 0, bez konfliktu | spełnione |

## Kryteria końca dispatchu (rundy 1-3)

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. tabela sytuacji | przeczytana; wyrywkowo porównane z pinem warunki końca animacji, `cycleToAdjacentPlayerUnit`, `focusCameraOnUnit`, `afterPlayerUnitSpawned`, `flushDeferredPlayerUnitReveals`, `isWorldMapUnitMode` | spełnione |
| 2. dojście bez ruchu: następna armia, kamera, zoom, raz | `a_finished_march_names_its_unit_once` i testy `main.nextArmy.test.mjs` zielone | spełnione |
| 3. brak skoku po odświeżeniu, wczytaniu, nowej grze, marszu niezaznaczonej | `the_camera_follows_the_number_of_the_march` i przypadki fixture zielone | spełnione |
| 4. nowa jednostka po turze albo BRAK ŹRÓDŁA | test frontu zielony; tabela zapisuje BRAK ŹRÓDŁA dla D6 | spełnione (uwaga 1) |
| 5. front nie liczy reguł | przegląd diffu `cameraFocusPanels.ts`: wartości z `get_state`, ta sama `nextArmy`; `npm run check` w bramce zielone | spełnione |
| 6. test na prawdziwej grze, czerwony po cofnięciu | mutacja: odłączenie `showNewUnit` i `marchFinished` w `main.ts` daje 5 czerwonych z 8 w `main.nextArmy.test.mjs`; po przywróceniu kod 0. Mutacji Rust w tej rundzie nie powtarzałem (kod niezmieniony od r3) | spełnione (uwaga 2) |
| 7. bramki | jak wyżej | spełnione |
| R2/R3: panel miasta i tryb budowy, bitwa w marszu bez dojścia | przypadki fixture i `a_storm_over_a_march_keeps_the_minimap_and_tells_no_arrival` zielone | spełnione |

## Uwagi (nieblokujące, bez pracy dla Obrony w tej rundzie)

1. `newUnitToShow` (`cameraFocusPanels.ts`) liczy wszystkie własne jednostki na heksie, a webowy `coLocatedForMergePrompt` (`game/armyMerge.ts`) pomija jednostki z `oblegaCityId`. Dziś silnik nie tworzy jednostek gracza, a przypadek wymagałby oblegającej armii na heksie nowej jednostki; osiągalności nie mierzyłem. Do sprawdzenia, gdy D6 doda rekrutację.
2. Wywołanie `send_arrived` w `thread_main` (`runtime.rs:1462`) nie jest pokryte testem: testy wołają `send_arrived` same, bo pętla wymaga powierzchni okna. Ten sam wzorzec co istniejące `send_to_main`. W kodzie wywołanie jest.

## Niezmierzone

- Natywne okno aplikacji: NIE_ZMIERZONO (zakaz z dispatchu).
- `bridge_contract` (Rust i JS) oraz części tylko-CI (Windows, MSRV, Tauri gpu3d, harnessy z Chromium): nie uruchamiane; temat nie zmienia `lib.rs`.

## TESTY

Zestawienie w tabeli rundy 4. `RUSTUP_TOOLCHAIN=1.100.1`, cargo pod wspólną blokadą z limitem czasu. Własny worktree i `CARGO_TARGET_DIR` usunięte.

BLOKADY: brak
RUNDY: 4/5
NASTĘPNY KROK: Final Control; po PASS push na `-fc` i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
