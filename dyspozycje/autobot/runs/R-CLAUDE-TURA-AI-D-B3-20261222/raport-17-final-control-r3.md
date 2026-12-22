# R-CLAUDE-TURA-AI-D-B3-20261222 — Final Control, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) dopuszczone do B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: oceniany 92753fca3a0bf214c862b10762460ef8d18d3c21 (aa3e7b696, ee40a9496, 92753fca3). merge-base z d4a2c773c i z origin/rust-port-wip/civ3-claude-20261220 (568d624c1) = d4a2c773c. 21 plików, +2391/-47, wszystkie w rust-port/engine/src i rust-port/engine/tests (allowlista). git diff --check: czysto. Final Control nie zmieniał kodu w gałęzi i nie commitował.

## Ustalenie Final Control r2 (blokada oblężenia przechodzi na nową jednostkę): naprawione
- `PlayableState::drop_unit_records` usuwa `economy.units` i `oblega_city_by_unit`.
- Wszystkie usunięcia z `state.units` w kodzie produkcyjnym engine/src idą przez tę funkcję (grep, także na scalonym drzewie): ai_turn_attack, siege_battle_apply::remove_unit, city_capture_apply (2), siege_surrender, eliminacja.
- Scenariusz z r2 (śmierć jednostki o najwyższym id przez exec_ai_attack, nowa jednostka o tym id, advance_turn) jest testem i przechodzi.

## Tezy raportów sprawdzone własnym pomiarem (świeży worktree na 92753fca3, usunięty po pomiarach)
- `cargo test --no-fail-fast` (engine): 601 celów, 4815 passed, 1 failed, 2 ignored. Jedyny FAIL: `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (tests/bridge_contract.rs:1522), stan zastany; diff tematu nie dotyka tego testu.
- `cargo clippy --all-targets -- -D warnings`: exit 0. `cargo fmt --check`: exit 0.
- tests/p6_tura_ai_db3.rs: 30/30.
- Wektory db3 przegenerowane z `git archive 07d2fbd72`: bajt w bajt identyczne (233 scenariusze decideAITurn, 433 postawy oblężenia).
- Mutacje (p6_tura_ai_db3, każda osobno): bez kasowania blokady 2 FAIL; bez zapisu założyciela przy zdobyciu 2 FAIL; stary at_war 2 FAIL; bez ponownej decyzji w oblężeniu 5 FAIL; bez skanu po turze AI 1 FAIL.
- Każde produkcyjne tworzenie miasta zapisuje założyciela (stolica startowa, first_city::push_city, exec_found_city).
- Próbne scalenie z 568d624c1 (merge-tree e51e66b48, bez commitu): bez konfliktów; `cargo check --all-targets` przechodzi; db3 30/30, db2 9/9, p4_save_load_bridge 36/36, p6_kapitulacja 15/15, p6_sesja_ai_a 12/12.
- Lektura z pinem: skan auto-oblężeń, validateActiveSieges, startMapSiege/commitBesiege, executeSilentSiegeStorm, maybeAiAssaultAfterMachines, besiegeLockTargets, odrzucenie ruchu AI na obce miasto z murem. Zgodne poza jawnymi odstępstwami.

## Uwagi nieblokujące (nie wymagają Obrony)
- N3 (znana): `end_map_siege` z bitwy nie usuwa `oblega_city_by_unit`. Web kasuje pole od razu. Wpis czyści początek następnej tury, chyba że to samo miasto zostanie oblężone ponownie w tym samym advance_turn (skan działa przed czyszczeniem). Skrajny przypadek, z lektury, nie mierzony. Dobry drobny punkt do B4.
- N1: przyrost licznika limitu machin bez testu.
- Ścieżki remove_unit, szturmu, kapitulacji i atrycji bez osobnego testu blokady (wspólna funkcja).
- Marsze kluczowane id jednostki nieczyszczone przy śmierci: zastane, poza tematem (z raportu Obrony, nie sprawdzałem).
- Do B4: bitwa szturmu na obronione miasto (w trwającym oblężeniu StormDeferred, miasto pada tylko z głodu), AI-AI bez bitwy, decideAIDiplomacy / forcedWar / decideDefensiveCopyTurn, producent kontaktu dyplomatycznego, foundedByOwner w limicie miast.
- Przy integracji zapisać raporty etapów B3 w dyspozycje/autobot/runs/R-CLAUDE-TURA-AI-D-B3-20261222/.

## NIE_ZMIERZONO
Liczby bazy "przed", różnicowy test skanu i ticka oblężenia względem main.ts, pełny cargo test i clippy na scalonym drzewie, CI, aplikacja natywna.

TESTY: jak wyżej.
BLOKADY: brak.
RUNDY: 3/5
NASTĘPNY KROK: integracja orkiestratora (92753fca3 na gałąź wip), potem dispatch B4.
DEPLOY/PUSH: NIE WYKONANO
