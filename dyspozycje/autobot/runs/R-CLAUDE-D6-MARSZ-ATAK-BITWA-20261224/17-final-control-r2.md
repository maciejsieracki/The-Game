# Final Control r2: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
RUNDA: 2/5 (Final Control, przegląd stanu 952de519f, gałąź claude-wip/d6-marsz-bitwa)

GOAL: Po odcinku marszu z atakiem silnik otwiera bitwę w polu zgodnie z pinem 07d2fbd72, a gracz może ją rozstrzygnąć automatycznie z tym samym skutkiem na mapie.

ZMIANY/COMMIT: Final Control nie zmieniał kodu ani nie commitował. Przegląd w świeżym worktree (detached, 952de519f), usunięty na końcu. Zakres: 29 plików zmienionych względem stanu wip (5caf8a14e^2 → 952de519f). Wszystkie są w allowliście (bridge.rs, domain/**, tests/**, bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, katalog runs tematu). Zero plików w gra/, render, mapgen, gpu3d, zero zmian w Cargo.toml. git diff --check: czysto. Diff roboczy worktree po mojej mutacji: pusty.

Uwaga o środowisku: cargo w tym przeglądzie używał katalogu /tmp/claude-0/s/681008379446/scratchpad/fc-r2.target (nie .target w worktree tematu, żeby nie ruszać cache Operatora). Katalog usunięty. Logi zostają w /tmp/claude-0/s/681008379446/scratchpad/fc-r2-logs/. Treści katalogu raportów (runs/) nie czytałem, tylko dispatch (git show) i nazwy plików.

## Zarzuty (orzeczenia)

1. NAPRAW (wykonano w b71f82d8f, zweryfikowane). Nowy test k1_segment_ends_two_hexes_from_visible_target_keeps_plan_without_battle jest w tests/p6_marsz_bitwa.rs i przechodzi. Mutacja playable_movement.rs:763 (`<= 1` → `true`): 26 passed, 1 failed, panika p6_marsz_bitwa.rs:220 („distance 2 after the segment: no battle”). Plik przywrócony, git diff pusty. Argument o nieosiągalnym przypadku „cel niewidoczny przy dojściu na dystansie ≤1” potwierdzony: w data/units.json minimalny „Widok pola” to 1 (brak wartości 0 i brakujących), a playable_movement.rs ustawia unit.position = to przed obliczeniem widoczności.

2. NAPRAW (dokumentacja, częściowo zmierzone). Czerwień zachowania potwierdzona: harness na świeżym git archive 59b222ed (z wpisem [[test]], bo autotests=false) daje FAILED na asercji tests/k1_red_base.rs:81:5 („K1: plan with force cleared on attack arrival”), nie na kompilacji. Połowa K1 („otwiera się oczekująca bitwa”) jest niezmierzalna na bazie, bo brak modułu field_battle. Trzeba to wpisać do tabeli jako niezmierzalne z powodem i zapisać odtwarzalne polecenie (harness leży poza repo).

3. NAPRAW (liczby i bramki niepowtórzone). Większość bramek potwierdzona (patrz tabela). Dwie rzeczy do poprawy: (a) liczby frontu. Zmierzone: 80 plików, 748 testów, 747 pass, 0 fail, 1 skipped; odpowiedź podaje 79/737/736. Stan 952de519f nie zmienia testów frontu, więc to błąd w raporcie, nie zmiana kodu. (b) Bramki, których FC nie powtórzył (src-tauri MSRV, src-tauri clippy, client, pełny 1.97.0, preflight), są w odpowiedzi zamknięte z logami poza repo. Trzeba je podać z odtwarzalnym dowodem albo oznaczyć CI-pending.

## Tabela kryteriów (K1–K8 z dispatchu, dopiski rund, bramki z dispatchu)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: marsz ≤1 do widocznego celu → oczekująca bitwa w sesji, plan z force skasowany | `cargo +1.100.1 test --test suite_g08 p6_marsz_bitwa` → 27 passed (także 1.97.0: 27 passed). Testy k1_target_in_reach_after_march_opens_battle_and_clears_plan, k1_visible_target_at_order_opens_battle_on_arrival | spełnione |
| K1b: cel nieistniejący / niewidoczny / dalej niż 1 → brak bitwy; osobny test na przypadek | k1_nonexistent_target_does_not_open_battle, k1_hidden_target_at_order_is_rejected_without_state_change, k1_target_farther_than_1_does_not_open_battle, k1_segment_ends_two_hexes_... → wszystkie pass. Przypadek „niewidoczny przy dojściu” nieosiągalny (patrz zarzut 1) | spełnione |
| K1c: test K1 czerwony na bazie 59b222ed | archiwum 59b222ed + harness → FAILED, k1_red_base.rs:81:5, błąd asercji | częściowo (połowa „otwiera bitwę” niezmierzalna na bazie) |
| K1 mutacja (test łapie regresję) | playable_movement.rs:763 `<= 1`→`true` → 26 passed, 1 failed (p6_marsz_bitwa.rs:220) | spełnione |
| K2: składy, kotwica (combat_anchor), teren, premia struktury, dane bitwy w stanie | k2_combat_unit_from_march_is_anchor_and_stack_joins_roster, k2_road_on_battle_hex_does_not_block_battle, k2_ai_difficulty_scales_defender_m_and_odds_not_attacker, k2_pre_battle_odds_are_auto_battle_win_pct_of_the_same_m, k2_battle_data_in_state_dto_is_additive (pole fieldBattle tylko przy oknie) → pass | spełnione |
| K2: odmowa dla zaokrętowanej „jeśli stan portu to pole ma” | PlayableUnit (playable.rs:764-774) nie ma pola embarked; combat_anchor czyta RuchJednostka::embarked, zawsze None (playable_movement.rs:138) | nie dotyczy (warunek niespełniony), udokumentowane w K8 pkt 2 |
| K3: komenda mostu rozstrzyga automatycznie (wynik, straty, usunięcie, ruch zwycięzcy, odwrót) | k3_auto_resolution_closes_window_and_counts_seed, k3_resolution_matches_pinned_web_vectors, k3_geometry_attacker/defender/tie_*, k3_movement_points_..., bridge field_battle_bridge_answers_with_state_and_outcome → pass | spełnione |
| K3: wektory z generatora uruchamiającego kod pinu, bez ręcznej edycji | git archive 07d2fbd72 gra/src gra/data; `node tests/p6_marsz_bitwa_gen.mjs <pin>/gra/src <esbuild 0.25>` → cmp z tests/p6_marsz_bitwa_vectors/k3.json: IDENTYCZNE. `python3 tests/suites/generate.py --check` → OK, EXIT 0 | spełnione |
| K3: ziarno w stanie i sejwie (DEC-5) | pole field_battles_resolved (serde pomija gdy 0); k3_save_load_round_trip_keeps_battle_counter_and_positions → pass | spełnione |
| K4: rezygnacja z okna, skutek jak web, przypięty testem | k4_cancel_closes_window_without_state_change (stan = przed, bez okna, plan już skasowany, pozycje zostają); k4_without_window_cancel_and_resolve_are_rejected. Web onCancel = hidePreBattle() (main.ts:33630-33632) | spełnione |
| K5: co wolno, gdy bitwa czeka | k5_during_battle_move_and_end_turn_are_rejected (move, cancel_planned_march, advance_turn), k5_scenario_setters_are_refused_while_window_is_open → pass. select_unit: guard playable.rs:2292-2295, bez testu | spełnione (uwaga: select_unit bez testu) |
| K5: zapis/odczyt z oknem jak web (lub opis z linią) | k5_save_with_window_does_not_contain_battle_as_web → pass; web onSave = doQuickSave(false) (main.ts:33633 w okolicy) | spełnione (opis w pkt 16 K8) |
| K6: brak wojny → jawna odmowa z kodem maszynowym, bez zmiany stanu | k6_no_war_refuses_without_state_change (WarConsentRequired, state == before); bridge.rs:911-981 kod war_consent_required; test move_with_attack_without_war_has_war_consent_required_code_without_state_change → pass. DeclareWar nie zmieniony w topic-diff | spełnione |
| K7: p4_1h_move_q6 przypina lukę zmienioną z uzasadnieniem z webu | diff: cel_wrog_ukryty_przy_rozkazie_jest_odrzucany; web main.ts:31248-31251 zweryfikowany (`Cel niewidoczny (mgła).`, return false) | spełnione |
| K7: bridge_contract i typy zgodne; tsc zielone | `node tests/bridge_contract.cjs` → PASS, EXIT 0. `npm run typecheck` → EXIT 0. FieldBattleStateFieldsDto niepodpięty do typu stanu (uwaga) | spełnione |
| K8: lista skutków webu nieobsługiwanych w porcie, z linią webu, bez cichych domyślnych | nagłówek field_battle.rs pkt 1-16. Linie webu są w pkt 1-5, 9-12, 14-16. Brak linii w pkt 6, 7, 13 | częściowo (poprawka 2) |
| Dopisek 1: fort +100 %, posterunek +50 %, bitwa się odbywa | k2_fort_and_outpost_give_bonus_and_lower_attacker_odds → pass; field_structure_bonus_pct (field_battle.rs:284-300) zgodne z main.ts:32961-32990 | spełnione |
| Dopisek 2: miasto na heksie → jawna odmowa z kodem, bez zmiany stanu, wpis K8 | k2_city_on_battle_hex_rejects_order_without_state_change → pass; FieldBattleUnsupported → engine_rejected; K8 pkt 3 | spełnione |
| Dopisek: KOD PO ANGIELSKU | `node tools/i18n/check-new-code-en.mjs --base 5caf8a14e^2 --head HEAD` → 0 trafień blokujących, 36 ostrzeżeń niebloku, EXIT 0 | spełnione |
| Dopisek: LAS (nie opierać się na Forest w nowym kodzie) | grep „Forest” w dodanych liniach rust-port/engine/src → 0 | spełnione |
| Zakres: allowlista, brak gra/ i Cargo.toml | 29 plików (wip → 952de519f), wszystkie w allowliście; 0 w gra/, render, mapgen, gpu3d; 0 w Cargo.toml | spełnione |
| Bramka: git diff --check | EXIT 0 | spełnione |
| Bramka: fmt --check (1.100.1) | EXIT 0 | spełnione |
| Bramka: clippy --locked --all-targets -D warnings (1.100.1) | EXIT 0 | spełnione |
| Bramka: cargo test --locked --all-targets --no-fail-fast (1.100.1) | 53 pliki wykonywalne: 5755 passed, 0 failed, 8 ignored | spełnione |
| Bramka: cargo test pełny (1.97.0) | nie powtórzono w całości; p6_marsz_bitwa 27 passed, EXIT 0 | niezmierzone w całości |
| Bramka: MSRV 1.88.0 silnik (lib) | cargo +1.88.0 check --locked --lib → EXIT 0 | spełnione (lib) |
| Bramka: generate.py --check | OK, EXIT 0 | spełnione |
| Bramka: tsc --noEmit | EXIT 0 | spełnione |
| Bramka: testy frontu (node --test, wszystkie *.test.mjs, jak CI) | 80 plików, 748 testów, 747 pass, 0 fail, 1 skipped, EXIT 0 (odpowiedź: 79/737/736) | spełnione; liczby do poprawy |
| Bramka: bramki-przed-push.mjs (preflight) | nie uruchomiono (koszt); i18n-kod-en uruchomiono osobno | niezmierzone |
| Bramki: src-tauri MSRV 1.88.0 (civ-desktop), src-tauri clippy (także gpu3d), client fmt/clippy, parity | nie powtórzono | niezmierzone (CI-pending lub dowód Operatora) |

Kryteria niezmierzalne lub niespełnione z powodem:
- K1: połowa „otwiera się bitwa” na bazie 59b222ed (brak API field_battle).
- K1: przypadek „cel niewidoczny przy dojściu na dystansie ≤1” nieosiągalny dla danych (minimalny zasięg widzenia 1).
- K2: odmowa dla zaokrętowanej nie dotyczy (port nie ma pola embarked w PlayableUnit).
- Bramki z wiersza „niezmierzone”.

## Ustalenia do poprawy przed integracją (defenseNeeded=true)

1. Liczby testów frontu: 80 plików, 748 testów, 747 pass, 0 fail, 1 skipped (zamiast 79/737/736).
2. K8 (field_battle.rs, nagłówek): dopisać linie webu w pinie dla pkt 6 (chargeCombatCredibilityPenalties main.ts:12251, wywołanie :34458; BattleLoot, WPISY-KRONIKI, veteran z plikiem:linia), pkt 7 (onBattlefield main.ts:33559), pkt 13 (linia webu dla marszu w późniejszej turze).
3. K1 czerwony na bazie: zapisać odtwarzalne polecenie (archiwum 59b222ed, wpis [[test]] k1_red_base, cargo +1.100.1 test --test k1_red_base → FAILED k1_red_base.rs:81) i wpisać połowę „otwiera bitwę” jako niezmierzalną z powodem.
4. Bramki niepowtórzone przez FC (src-tauri MSRV 1.88.0 civ-desktop, src-tauri clippy 1.100.1 i gpu3d, client fmt/clippy, pełny 1.97.0, preflight): podać logi z komendą i EXIT w run dir albo oznaczyć CI-pending z powodem.

Uwagi (nie blokują):
5. bridge.rs: ResolveFieldBattle i CancelFieldBattle wstawione w środku enum EngineCommand (przed EnqueueCityProduction), a nie na końcu; IZOLACJA każe dopisywać na końcu (kolizje z D6-21, D6-29a, D6-52). Analogicznie RUST_COMMAND_KINDS w bridgeTypes.typetest.ts.
6. K5: brak testu blokady select_unit (playable.rs:2292-2295).
7. K1: testy idą przez PlayableGame::move_unit_with_attack, tę samą funkcję, do której bridge.rs:2104 mapuje MoveUnit. Dodać test przez EngineCommand::MoveUnit albo zapisać w raporcie, że mapowanie jest jednoznaczne.
8. FieldBattleStateFieldsDto (bridgeTypes.ts) nie jest podpięty do typu stanu; opisać jako addytywny.

## Orzeczenia per zarzut
- Zarzut 1: NAPRAW (wykonano, zweryfikowano).
- Zarzut 2: NAPRAW (dokumentacja i odtwarzalność; czerwień potwierdzona).
- Zarzut 3: NAPRAW (liczby frontu; bramki niepowtórzone do oznaczenia).

## Werdykt
PASS-WITH-NOTES, defenseNeeded=true. Kod i testy zweryfikowane niezależnie i zgodne z odpowiedziami na zarzut 1 i 3 (poza liczbami frontu). Nie znaleziono błędu zachowania względem webu. Ustalenia 1–4 to poprawki raportu i dowodów, które trzeba zrobić przed integracją.

## Notatki procesowe
- Oba przebiegi cargo (1.100.1 pełny, 1.97.0 p6) i bridge_contract.cjs wykonane; bridge_contract raz padł na OOM (współdzielona maszyna, równoległe cargo innych tematów), powtórzony w tle i PASS.
- Dodatkowe sprawdzenie: wektory K3 odtworzone z pinu (esbuild 0.25 z registry; gra/src i gra/data z 07d2fbd72) — identyczne z repo.
- Żadnych pkill/kill po nazwie. Nie pushowano, nie mergowano, nie tworzono PR, gra/ nietknięte.

NASTĘPNY KROK: runda 3 obrony (Operator) z poprawkami 1–4 na tym samym ID; potem Evaluator i Final Control r3.
DEPLOY/PUSH: NIE WYKONANO
