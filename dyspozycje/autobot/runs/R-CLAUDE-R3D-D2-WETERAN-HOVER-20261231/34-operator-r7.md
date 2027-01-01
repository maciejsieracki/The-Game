STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231
GOAL: Najazd na gwiazdki weterana w oknie 3D pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: 74b03f8aa11644769ce89b1cee9359398f03c496, merge --no-ff (rodzice: b4f8a832 i wip 30a789e6ef), gałąź claude-wip/d2-weteran. Ręcznie zmieniony tylko src-tauri/src/gpu3d/runtime.rs (konflikt). Bez nowych funkcji. Ten raport jest osobnym, następnym commitem.

## Rozwiązanie konfliktu (4 miejsca, zachowane obie strony)
- importy: `hint::{Hint, VeteranTip}` oraz `map_click::{map_cursor_at, .., MapCursor, MapMouse}`;
- pola `World`: `veteran_tip`, `hover_signs` oraz `cursor`, `cursor_at`, `cursor_to_window`;
- inicjalizacja w `test_world` i w `thread_main`: te same pięć pól.
Zakres względem wip (`git diff --stat wip...HEAD` przed raportem): 21 plików, te same co w temacie (locales, battlePanels, gpu3d/{hint,mod,plate_pick,runtime,state_event}.rs, runs).

## TESTY (na 74b03f8aa1, Rust 1.100.1)
| Bramka | Wynik |
|---|---|
| cargo test --features gpu3d --lib | 510 passed, 0 failed, 14 ignored (przed scaleniem 491) |
| cargo clippy --features gpu3d --lib --tests -D warnings | rc=0 |
| cargo clippy --lib --tests -D warnings | rc=0 |
| cargo fmt --check | rc=0 |
| git diff --check wip...HEAD | rc=0 |
| tsc --noEmit | rc=0 |
| node --test src/battlePanels/*.test.mjs tools/testdata-gen.test.mjs | 68 passed, 0 failed |
| npm run check | rc=0 |
| harness:i18n, typecheck:harness, harness:i18n:mutate | rc=0 każdy |
| check-new-code-en (--base 95b4b156 i --base wip) | 0 trafień, rc=0 |
| node tools/bramki-przed-push.mjs | rc=0, szybkie zielone |

Nie uruchomiono: długie i tylko-CI bramki z bramki-przed-push (w tym gpu3d na lavapipe, bridge-contract), natywne okno i Windows (NIE_ZMIERZONO). bridge_contract: temat nie zmienia lib.rs względem wip. Mutacji z rund 6 nie powtarzałem (kod tematu bez zmian). Katalog .target usunięty.

## Uwagi
- Uwagi Final Control rundy 6 (koszt drugiego `SignList` przy ruchu kursora, inne panele z `isWorldMapUnitMode`) pozostają bez zmian.

BLOKADY: brak.
RUNDY: 7/10
NASTĘPNY KROK: Evaluator, potem Final Control i push na rust-port-wip/claude-d2-weteran-fc, integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
