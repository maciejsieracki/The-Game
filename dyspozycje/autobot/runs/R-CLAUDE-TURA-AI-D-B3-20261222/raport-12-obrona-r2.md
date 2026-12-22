# R-CLAUDE-TURA-AI-D-B3-20261222 — Obrona, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) w B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: ee40a9496d3f4a753f70476783d03d692acafe0b (baza aa3e7b6969ad2b15b6eb0e97447f23c93defa168), 7 plików w rust-port/engine/src i rust-port/engine/tests.

## Ustalenie 1 (c) — naprawione
- `PlayableCitySiege::siege_turn` (web `siegeTurnByCity`; serde default): 1 w `start_map_siege`, +1 w `run_siege_turn`, zerowany przez `end_siege`.
- Nowe `ai_auto_siege::ai_siege_turn` = web `maybeAiAssaultAfterMachines` (main.ts:18126-18152), wołane z ticka oblężenia (main.ts:38870-38873): `siege_build` kupuje machinę, `assault` = cichy szturm, przy braku wojny oblężenie jest zdejmowane (`AutoSiegeOutcome::Lifted`). Wynik w `SiegeTickEntry::ai_decision`.
- Limit machin na turę: `siege_engine_builds_this_turn` (web `city.siegeEngineBuildsThisTurn`); bramka `at_war` liczona ze stanu; armia bez zablokowanych jednostek = sąsiednie jednostki (web `siegeEngineArmy`).

## Ustalenie 2 (a) — naprawione
Testy: szturm i kapitulacja na mieście bez wpisu `founded_by` (oraz zachowanie istniejącego założyciela), założenie przez AI i pierwsze miasto gracza. Usunięta pusta asercja. Mutacje: usunięcie każdego z 4 zapisów osobno daje 1 FAIL; wyłączenie ponownej decyzji daje 5 FAIL.

## Uwagi 3 i 4 — naprawione
- `human_contact_allows` czyta meta w id webu (człowiek 0, AI = id portu - 1). Testy kontaktu przestawione na ten format; wektory web bez zmian.
- Początek tury usuwa wpisy `oblega_city_by_unit` miast nieobleganych (test `stale_siege_lock_is_dropped_at_the_turn_start`).

## Odstępstwa i B4 (jawne, w nagłówku ai_auto_siege.rs)
- Bitwa szturmu na obronione miasto nieprzeportowana: w trwającym oblężeniu decyzja `assault` daje `StormDeferred`, a miasto może paść tylko z głodu. Web stoczyłby bitwę w tej turze.
- AI-AI zdobycie bez bitwy: błąd D-ZMA-7, oblężenie trwa.
- Sejw zaimportowany z webu: licznik tur oblężenia startuje od 1 (surowe `war.opaque` ma id webu).
- B4 bez zmian: decideAIDiplomacy, forcedWar, decideDefensiveCopyTurn, producent kontaktu, foundedByOwner w limicie miast.

## TESTY
- `cargo test --no-fail-fast` (engine): 601 celów, 4813 passed (+10), 1 failed, 2 ignored. FAIL: `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (stan zastany).
- `tests/p6_tura_ai_db3.rs`: 28/28.
- `cargo clippy --all-targets -- -D warnings`: exit 0. `cargo fmt --check`: exit 0. `git diff --check`: exit 0.
- NIE_ZMIERZONO: różnicowy test ticka oblężenia względem main.ts (domknięcie w main.ts; są testy zachowania), ponowna regeneracja wektorów (generator niezmieniony), CI, aplikacja natywna.

BLOKADY: brak.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator na ee40a9496.
DEPLOY/PUSH: NIE WYKONANO
