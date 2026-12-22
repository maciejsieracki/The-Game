# R-CLAUDE-TURA-AI-D-B3-20261222 — Evaluator, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B3-20261222
GOAL: (a) foundedBy i klasyfikacja odbitych miast jak web; (b) hasContactWith i at_war z właścicieli miast; (c) oblężenie i szturm AI; (d) dopuszczone do B4. 1:1 wg pinu 07d2fbd72.

ZMIANY/COMMIT: oceniany 92753fca3a0bf214c862b10762460ef8d18d3c21 (aa3e7b696 + obrona r2 ee40a9496 + obrona r3), baza d4a2c773c (= merge-base). 21 plików, +2391/-47, wszystkie w rust-port/engine/src i rust-port/engine/tests (allowlista). Evaluator nie commitował i nie pushował; mutacje tylko we własnym worktree, usuniętym po pomiarach.

## Ustalenie Final Control r2 (blokada oblężenia przechodzi na nową jednostkę): naprawione
- `PlayableState::drop_unit_records` usuwa `economy.units` i `oblega_city_by_unit`.
- Przejrzane miejsca usuwania jednostek z `state.units` w engine/src (grep): ai_turn_attack (pętla dead), siege_battle_apply::remove_unit, city_capture_apply (szturm i kapitulacja), siege_surrender (atrycja), eliminacja. Wszystkie idą przez tę funkcję. Pozostałe trafienia działają na czystych strukturach (siege_transfer, turn_economy_attrition), na testach albo na cofnięciu tury. Poza engine nie znaleziono usuwania jednostek sesji.
- Mutacje (tests/p6_tura_ai_db3.rs):
  - M1, brak kasowania blokady w funkcji: 28 passed, 2 failed.
  - M2, stary kod w ai_turn_attack: 29 passed, 1 failed.
  - M3, stary kod w eliminacja: 29 passed, 1 failed.

## Kryteria z dispatchu
- (a), (b), (c): zrobione; (d) przeniesione do B4, dispatch to dopuszcza. Zapis założyciela jest we wszystkich ścieżkach tworzenia miasta sesji (start z gotową stolicą, first_city/spawn AI, exec_found_city) i w obu ścieżkach zdobycia.
- Sejw: nowe pola mają serde default.

## TESTY (własny świeży worktree na 92753fca3)
- `cargo test --no-fail-fast` (engine): 601 celów, 4815 passed, 1 failed, 2 ignored. FAIL: `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract` (tests/bridge_contract.rs:1522), stan zastany; diff tematu go nie dotyka. Pierwszy przebieg uciął mój własny limit 590 s; liczby są z drugiego, pełnego. Domyka to lukę z raportu Obrony (po usunięciu dwóch importów testy nie były powtórzone).
- tests/p6_tura_ai_db3.rs: 30 testów, wszystkie przechodzą.
- `cargo clippy --all-targets -- -D warnings`: exit 0. `cargo fmt --check`: exit 0. `git diff --check`: exit 0.
- Wektory db3 przegenerowane z `git archive 07d2fbd72`: bajt w bajt identyczne.
- Próbne scalenie (merge-tree, bez commitu) z origin/rust-port-wip/civ3-claude-20261220 @ 568d624c1: bez konfliktów; na scalonym drzewie `cargo check --all-targets` przechodzi, db2 9/9, db3 30/30.

## Uwagi nieblokujące (nie wymagają Obrony)
- Ścieżki `remove_unit`, szturmu, kapitulacji i atrycji nie mają osobnego testu blokady; sprawdzone lekturą (wspólna funkcja).
- N1: przyrost licznika limitu machin bez testu (z r2). N3: po `end_map_siege` z bitwy wpis blokady znika dopiero na początku następnej tury (z r2, nieodtworzone).
- Inne mapy kluczowane id jednostki (marsze) nieczyszczone przy śmierci: zastane, poza tematem (z raportu Obrony, nie sprawdzałem).
- Jawne odstępstwa do B4: bitwa szturmu na obronione miasto, AI-AI bez bitwy, decideAIDiplomacy / forcedWar / decideDefensiveCopyTurn, producent kontaktu dyplomatycznego, foundedByOwner w limicie miast.
- Przy integracji zapisać raporty etapów B3 w runs/<ID>/.

## NIE_ZMIERZONO
Liczby bazy "przed", różnicowy test skanu i ticka oblężenia względem main.ts, pełny zestaw testów i clippy na scalonym drzewie, CI, aplikacja natywna.

BLOKADY: brak.
RUNDY: 3/5
NASTĘPNY KROK: Final Control na 92753fca3.
DEPLOY/PUSH: NIE WYKONANO
