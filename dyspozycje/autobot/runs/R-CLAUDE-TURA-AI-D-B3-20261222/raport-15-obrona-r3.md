# R-CLAUDE-TURA-AI-D-B3-20261222 — Obrona, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) w B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: 92753fca3a0bf214c862b10762460ef8d18d3c21 (baza ee40a9496d3f4a753f70476783d03d692acafe0b), 7 plików w rust-port/engine/src i rust-port/engine/tests.

## Ustalenie 1 — blokada oblężenia przechodziła na nową jednostkę: naprawione
- Nowe `PlayableState::drop_unit_records` (playable.rs): usuwa `economy.units` i `oblega_city_by_unit` ginącej jednostki (web: oba to pola obiektu jednostki).
- Użyte we wszystkich miejscach usuwania jednostek sesji: ai_turn_attack.rs (pętla `dead`), siege_battle_apply.rs (`remove_unit`), eliminacja.rs, city_capture_apply.rs (szturm: jednostki starego właściciela na heksie miasta, czwarte miejsce spoza listy FC; kapitulacja), siege_surrender.rs (atrycja). W dwóch ostatnich blokada była już usuwana, teraz idzie przez tę samą funkcję.
- Przez to znika też liczenie rekruta z odziedziczonym id do `engine_army`.

## TESTY
- Nowe w tests/p6_tura_ai_db3.rs: `dead_besieger_leaves_no_lock_for_the_unit_that_reuses_its_id` (scenariusz FC: zablokowana jednostka o najwyższym id ginie przez `exec_ai_attack`, nowa jednostka o tym id po `advance_turn` ma pełny ruch) i `eliminating_the_besieger_drops_its_siege_locks`.
- Po usunięciu z funkcji samego kasowania blokady: oba nowe testy FAIL (28 passed, 2 failed); z poprawką tests/p6_tura_ai_db3.rs 30/30.
- `cargo test --no-fail-fast` (engine): 601 zestawów, 4815 passed (poprzednio 4813, +2), 1 failed, 2 ignored. FAIL: `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (stan zastany).
- `cargo clippy --all-targets -- -D warnings`: pierwszy przebieg exit 101 (dwa nieużywane importy `UnitId` po mojej zmianie), po ich usunięciu przechodzi. Pełny `cargo test` skompilowano przed usunięciem tych dwóch importów; po nim nie powtarzałem testów.
- `cargo fmt --check`, `git diff --check`: exit 0.
- NIE_ZMIERZONO: ścieżki `remove_unit` (bitwa oblężnicza) i szturmu nie mają osobnego testu blokady; regeneracja wektorów (generator niezmieniony); CI; aplikacja natywna.

## Obserwacja poza zakresem (zastana, niezmieniona)
`march_attack_targets`, `march_stop_*`, `moved_by_player_this_turn` i `planned_marches` też są kluczowane id jednostki, a przy śmierci w wymienionych miejscach nie są czyszczone (z lektury, nie mierzone). Sprzed tego tematu (P4-1J / P4-1H); kandydat na osobny temat.

BLOKADY: brak.
RUNDY: 3/5
NASTĘPNY KROK: Evaluator na 92753fca3, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
