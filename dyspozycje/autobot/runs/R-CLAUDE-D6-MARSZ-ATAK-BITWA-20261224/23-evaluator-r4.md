STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A), runda 4/5, Evaluator
GOAL: Ocena commita 241e5418576be1f638b2cd4cbda71d22d9aaf97d (kod 4426b1491 + raport operatora 22-operator-r4): zakres diffu względem wspólnej bazy e5fad4d3f, kryteria K1-K8 z dispatchu i dopisków, bramki zmierzone w świeżym worktree.

ZMIANY/COMMIT:
- Oceniany commit: 241e5418576be1f638b2cd4cbda71d22d9aaf97d (HEAD gałęzi claude-wip/d6-marsz-bitwa). Diff względem e5fad4d3f: 37 plików, +4691 / -99. Commit raportu dodaje tylko 22-operator-r4.md.
- Allowlista: zgodna. Zmienione są wyłącznie: rust-port/engine/src/bridge.rs; rust-port/engine/src/domain/{ai_turn_attack,field_battle (nowy),mod,playable,playable/first_city,playable_movement,siege_battle_apply}.rs; rust-port/engine/tests/{bridge_contract,p4_1h_move_q6,r3d_ruch_sciezka_kontrakt}.rs oraz p6_marsz_bitwa.rs, p6_marsz_bitwa_gen.mjs, p6_marsz_bitwa_vectors/k3.json, p6_marsz_bitwa_vectors_check.py, tests/suites/*; src-tauri/frontend-v2/src/controller/{bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts} (commands.ts: tylko typy); katalog runs tematu.
- Poza allowlistą: brak (gra/, render, mapgen, gpu3d, pliki danych, WERSJE.md, Cargo.toml engine bez zmian). git diff --check: czysto.
- Uwaga o mierzeniu: dispatch podaje bazę 59b222ed; w diffie od 59b222ed są setki plików z wip (1669), więc zakres oceniono względem wspólnej bazy wip e5fad4d3f, z której startuje ten temat (log e5fad4d3f..241e5418: 20 commitów tematu).

TESTY (świeży worktree --detach 241e5418576be1f638b2cd4cbda71d22d9aaf97d, toolchain jawnie 1.100.1, CARGO_INCREMENTAL=0, CARGO_BUILD_JOBS=2, prywatny CARGO_TARGET_DIR usunięty po bramkach):
- cargo test --test suite_g08 p6_marsz_bitwa: 27 passed, 0 failed, rc=0 (w tym k1_*, k3_*, k4_*, k5_*, k6_*, k2_*).
- cargo test --test bridge_contract: 70 passed, 0 failed, rc=0 (w tym field_battle_bridge_answers_with_state_and_outcome, move_with_attack_without_war_has_war_consent_required_code_without_state_change, start_siege_storm_in_field_battle_window_is_refused). Operator w 22-operator-r4 podał 415 passed; zmierzono 70, rozbieżność do wyjaśnienia w raporcie.
- cargo test --test suite_g01 p4_1h_move_q6: 25 passed, 0 failed, rc=0.
- cargo test --test suite_g12 r3d: 84 passed, 0 failed, rc=0.
- cargo fmt --all -- --check: rc=0.
- python3 tests/suites/generate.py --check: OK. python3 tests/p6_marsz_bitwa_vectors_check.py: OK (K3 zgodne z generatorem uruchamiającym kod pinu).
- tsc --noEmit (src-tauri/frontend-v2, npm ci we własnym worktree): rc=0 (K7 zielone).
- node tools/i18n/check-new-code-en.mjs --base e5fad4d3f: 0 trafień blokujących, 36 ostrzeżeń (w tym ruch_jednostka_of, zob. ustalenie 2).
- NIE ZMIERZONO przez Evaluatora (i nieraportowane przez operatora jako wykonane): cargo clippy --all-targets -D warnings na całości, client-testy, client-clippy, src-tauri-clippy i kompilacja src-tauri/client na MSRV 1.88.0, bridge-contract-cjs, frontend-v2-testy-node w pełnym zakresie bramek. Zmiana BridgeResponse z Eq na PartialEq (bridge.rs, derive przy BridgeResponse i BridgeDispatch) jest zmianą API, której wpływ na client i src-tauri nie został zmierzony.
- K1 red-base (k1-red-base/run.sh): nie powtórzono; dowód z operatora nieweryfikowany na nowo.

BLOKADY: brak blokad zewnętrznych. Powód FAIL: ustalenia 1 (K5) i 2 (kod po angielsku), zob. niżej.

USTALENIA (plik:linia, oczekiwana poprawka):

1. [ważne, K5] rust-port/engine/src/domain/playable.rs:2562-2611 oraz 3683-3700. Metody enqueue_city_production (2562, bramka tylko ensure_no_siege_battle w 2568), remove_city_production (2578, bramka w 2583), promote_city_production (2588, bramka w 2593), set_city_production_paused (2599, bramka w 2604), build_improvement (3683) i undo_improvement (3693) NIE wołają ensure_no_field_battle. Przy otwartym oknie przed bitwą (state.field_battle = Some) można więc zmienić produkcję miasta i stawiać/cofać ulepszenia, a silnik to przyjmuje. Web: okno przed bitwą jest modalne (gra/src/ui/preBattle.ts @07d2fbd72: showMapScrim() i pushOverlay('pre-battle') przy showPreBattle; komentarz w pliku mówi o kolejce ataków za innym modalem). Oczekiwana poprawka: dodać self.ensure_no_field_battle()? do sześciu metod (lub udokumentować każdą z nich w field_battle.rs, nagłówek punkt 14, z linią webu, jeśli web to dopuszcza) oraz test w p6_marsz_bitwa.rs obok k5_during_battle_move_and_end_turn_are_rejected. Pozycja K8 powinna wymieniać tę decyzję. Brak tego = K5 nie jest zamknięte („co wolno, gdy bitwa czeka" nie ustalone z pinu dla tych komend).

2. [ważne, reguła nazw] Dispatch wymaga identyfikatorów po angielsku, bez polskich słów, w nowych liniach. Polskie identyfikatory w nowym pliku rust-port/engine/src/domain/field_battle.rs: import ruch_jednostek (107) i ruch_jednostka_of (109), wywołania ruch_jednostka_of (280, 290, 626); pre_battle_szanse_atk_pct (pole struktury, 141; funkcja, 333; lokalna zmienna szanse, 226); lead_rola (339, 345). Checker check-new-code-en.mjs traktuje brak polskich znaków jako nieblokujący, więc zielony wynik go nie zamyka. Oczekiwana poprawka: lokalny alias importu (np. `use ... ruch_jednostka_of as unit_move_of;`), zmiana szanse na angielski odpowiednik (win_chance) i lead_rola na lead_role w nowym kodzie. Pole pre_battle_szanse_atk_pct zmienia klucz JSON (camelCase preBattleSzanseAtkPct), którego używa bridgeTypes.ts (ok. linii 460): przy zmianie nazwy dodać #[serde(rename = "preBattleSzanseAtkPct")] albo zmienić też typ TS. Istniejącej nazwy rola_linia z danych nie zmieniać.

3. [K8, nit/umiarkowane] Ciche wartości domyślne mimo wymogu K8 „bez cichych wartości domyślnych”: field_battle.rs:299 `.map_or(0.0, |rec| rec.melee_attack as f64)` w combat_anchor (jednostka bez wpisu w rekordzie ma wynik 0 i cicho przegrywa wybór kotwicy); field_battle.rs:261 `.unwrap_or(i64::MAX)` przy owner_id; field_battle.rs:617-619 set_position zwraca bez błędu dla współrzędnych spoza u16, a apply_movement i tak raportuje sukces. Oczekiwana poprawka: błąd PlayableError (FieldBattleUnsupported) zamiast domyślnej wartości albo wpis w K8 z linią webu; przy set_position błąd zamiast cichego return.

4. [bramki niezmierzone, wymagane dispatchem] Operator nie wykonał i nie raportował: clippy --all-targets -D warnings na całym silniku (raport podaje tylko engine-clippy ręcznie w 1.100.1; potwierdzić), client-testy, client-clippy, src-tauri-clippy, kompilację src-tauri i client na MSRV 1.88.0 (dispatch: „MSRV 1.88.0: kompiluje się ... src-tauri, client”), bridge-contract-cjs. Zmiana derive BridgeResponse (bridge.rs, ok. 824) z Eq na PartialEq może zepsuć downstream. Oczekiwana poprawka: uruchomić wymienione bramki na 241e5418 albo wpisać je jako niewykonane z powodem; potwierdzić kompilację client i src-tauri po zmianie derive.

5. [raport, nit] 22-operator-r4.md, sekcja TESTY: „bridge_contract.rs (415 passed, 0 failed, 1 ignored)”. Zmierzone w świeżym worktree: 70 passed, 0 failed. Poprawić liczbę albo wskazać, którą komendą 415 powstało.

6. [efektywność, nit] rust-port/engine/src/domain/playable_movement.rs:815 `let mut trial = state.clone();` przy każdym rozkazie marszu klonuje cały PlayableState (w tym mapę). Oczekiwana poprawka: klonować tylko przy wejściu w ścieżkę z atakiem albo przenieść sprawdzenia przed mutacją; nie blokuje.

7. [typy, nit] src-tauri/frontend-v2/src/controller/bridgeTypes.ts:477 FieldBattleStateFieldsDto nie jest podpięty do żadnego typu stanu (State), więc typ stanu frontu nie deklaruje fieldBattle ani fieldBattlesResolved. Dane są w wire (pole serde w PlayableState), więc K2 „addytywnie” jest spełnione po stronie silnika. Oczekiwana poprawka: dołączyć typ do DTO stanu albo usunąć nieużywany typ; nie blokuje.

OCENA KRYTERIÓW (zmierzone przez Evaluatora):
- K1 (otwarcie bitwy, plan z force, przypadki osobno): testy k1_* zielone (hidden, visible-on-arrival, w zasięgu 1, dalej niż 1, dwa heksy od celu, nieistniejący cel). Ścieżka przez MoveUnit/move_unit_with_attack i odpowiedź mostu (bridge_contract) zielona. Spełnione.
- K2 (składy, kotwica, teren, premia struktury, szanse, dane w odpowiedzi): dane są w state wire (PlayableFieldBattle, pola camelCase, skip_serializing_if). Odmowa dla miasta na heksie z kodem FieldBattleUnsupported (deviation 3, D6-53/54/73). Nie zweryfikowałem mapowania premii struktury: port czyta listę ulepszeń (field_battle.rs:321) a web czyta pojedyncze hex.ulepszenie (main.ts:32978-32979); potwierdzić na modelu mapy. Częściowo spełnione.
- K3 (automatyczne rozstrzygnięcie, geometria, seed w stanie i sejwie, wektory z pinu): wektory zgodne, testy k3_* zielone, field_battles_resolved w stanie. Spełnione (poza ustaleniem 3).
- K4 (rezygnacja z okna): k4_cancel_closes_window_without_state_change zielony; web onCancel = hidePreBattle() bez zmiany stanu (main.ts:33630-33632). Spełnione.
- K5 (co wolno przy oczekującej bitwie): ruchy, select, cancel plan, advance_turn, add_player, found_first_city, set_*, StartSiegeStorm zablokowane; ZAPIS i ODCZYT ok. Produkcja i ulepszenia NIE (ustalenie 1). NIESPEŁNIONE.
- K6 (brak wojny: odmowa z kodem, bez zmiany stanu): k6 test zielony; WarConsentRequired i kod war_consent_required; declare_war w mostcie nadal odrzucany (poza zakresem). Spełnione.
- K7 (test p4_1h przypinający lukę zmieniony z uzasadnieniem, bridge_contract i typy zgodne, tsc zielone): zmieniony test ma uzasadnienie z webu (planMarchTo main.ts:31248-31251); tsc rc=0; typetest w tsc. Spełnione (zastrzeżenie ustalenie 7).
- K8 (jawna lista skutków webu bez odwzorowania, z linią): lista w field_battle.rs (nagłówek, punkty 1-16) jest obszerna i zawiera linie webu. Niepełna w zakresie ustalenia 1 i 3. CZĘŚCIOWO.

Zgodność z pinem sprawdzona na punktach: openPlayerMapUnitAttack (main.ts:33396-33402, war consent tylko przy isMe(atk) i nie-wojnie), onAuto/onCancel (main.ts:33558, 33630-33632), planMarchTo widoczność (main.ts:31248-31251), applyPostBattleMap gałęzie (post-battle-map.ts:431-467: obrońca wygrał = retreatAtkRosterToStart; remis = atakujący w swoją stronę, obrońca odwrót; spendAttackMpOnLive we wszystkich gałęziach). Odpowiada implementacji portu.

RUNDY: 4/5. Ta runda: FAIL. Po następnym FAIL w rundzie 5/5 wynik to LIMIT-5-EXCEEDED.

NASTĘPNY KROK: Operator, runda 5/5, na tym samym ID i gałęzi: ustalenia 1 i 2 (kod + testy + wpisy w K8), 3 (błędy zamiast cichych domyślnych), 4 (bramki albo jawne NIE WYKONANO z powodem), 5 (korekta liczby). Następnie Evaluator (ostatnia runda) i Final Control. Nie zmieniać gra/.

DEPLOY/PUSH: NIE WYKONANO. Brak push, merge, PR, deployu. Worktree ewaluatora usunięty, katalog cargo .target usunięty po bramkach. Raport zapisany w worktree operatora, bez commita.
