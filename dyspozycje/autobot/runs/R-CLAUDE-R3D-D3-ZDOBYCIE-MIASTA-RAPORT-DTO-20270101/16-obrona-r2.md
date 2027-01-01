STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74)
GOAL: Odpowiedzieć na zarzuty Evaluatora rundy 2 (1-4) i poprawić kod tak, by zarzuty trafne zostały naprawione z dowodem, a bramki testowe pozostały zielone.
ZMIANY/COMMIT: d18d59f48d (gałąź claude-wip/d3-zdobycie, baza c4b86fb107). Allowlista: rust-port/engine/src/domain/city_capture_report_dto.rs, rust-port/engine/tests/bridge_contract.rs, src-tauri/frontend-v2/src/controller/cityAttack.ts. Pliki gra/ nietknięte. Untracked 15-evaluator-r2.md pozostawiony, nie dodany do commita.
TESTY:
- cargo test --lib city_capture_report (po zmianach): 11 passed, 0 failed.
- cargo test --test bridge_contract: 73 passed, 0 failed (w tym nowe city_capture_without_battle_report_crosses_the_bridge i zawężony city_capture_report_wire_shape_under_no_battle_capture_key).
- git diff --check: czysto.
- Nie uruchomiono pełnej suity `cargo test` ani bramek i18n/frontendu (poza zmianą komentarza w cityAttack.ts); zakres tej rundy to nazwy testów, test mostu i komentarz.
- Katalog CARGO_TARGET_DIR (.target w scratchpadzie worktree) usunięty po bramkach.
BLOKADY: brak.
RUNDY: 2/10
NASTĘPNY KROK: ponowna ocena Evaluatora (Evaluator, potem Final Control) z tym samym ID; brak integracji w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — przemianowano wszystkie polskie nazwy testów w rust-port/engine/src/domain/city_capture_report_dto.rs na angielskie: kind_zwykle_without_capital_or_elimination -> kind_regular_without_capital_or_elimination; zwykle_zdobycie_daje_raport_z_hexem_i_wierszami -> regular_capture_reports_hex_and_rows; ostatnie_miasto_ofiary_to_eliminacja -> last_city_of_victim_is_elimination; zdobycie_miasta_gracza_przez_ai_ma_lustrzane_wiersze_dla_ofiary -> ai_capture_of_player_city_mirrors_victim_rows; brak_zdobycia_nie_daje_raportu_i_nie_rusza_miasta -> no_capture_gives_no_report_and_keeps_city. Dodatkowo kind_stolica_for_capital_capture -> kind_capital_for_capital_capture i kind_eliminacja_last_city_wins_over_capital -> kind_elimination_last_city_wins_over_capital oraz polskie komunikaty expect/komentarze w tym module. Asercje bez zmian. Dowód: `cargo test --lib city_capture_report` -> 11 passed, w tym `domain::city_capture_report_dto::tests::scenarios::regular_capture_reports_hex_and_rows ... ok`. Wartości wire (`"zwykle"`, `"stolica"`, `"eliminacja"`, etykiety) pozostają po polsku celowo, bo są kontraktem z webem.

2. PRZYJMUJĘ — luka K2 zamknięta na dwa sposoby. (a) Test ręcznie budowanego DTO `city_capture_report_crosses_the_bridge_with_rows_hex_and_collapsible_flag` przemianowano na `city_capture_report_wire_shape_under_no_battle_capture_key` i jego doc mówi wprost, że to test kształtu JSON bez silnika. (b) Dodano `city_capture_without_battle_report_crosses_the_bridge` (rust-port/engine/tests/bridge_contract.rs, helper `bridge_with_capturable_city`): `bridge.handle(BridgeRequest::new("storm", EngineCommand::StartSiegeStorm { city_id: 900, unit_id: 7001 }))` na mieście bez obrony z gotową maszyną (Wieza), asercje na `payload.no_battle_capture` (captured, new_owner_id == 1), `report.kind == "zwykle"`, `rows`/`victim_rows` o tej samej długości, oraz na JSON `encoded["siegeBattle"]["noBattleCapture"]["capture"]["report"]` (kind, hex {q:4,r:3}, brak eliminatedCivLabel, rows niepuste). Test przechodzi przez most i `apply_capture_without_battle`. Dowód: `cargo test --test bridge_contract` -> 73 passed, 0 failed. Uwaga: w stanie testu dodano drugie miasto wroga (id 899, is_capital true), bo bez niego ofiara traci ostatnie miasto (kind `eliminacja`), a przy niższym id miasto 900 byłoby stolicą (`stolica`); pierwsze dwa przebiegi testu wykryły to i zostały poprawione.

3. PRZYJMUJĘ — usunięto `// i18n-allow` i polską etykietę "Ludność". Asercja w `regular_capture_reports_hex_and_rows` sprawdza teraz `r.tone.as_deref() == Some("gain") && r.value.starts_with('+')` (plik city_capture_report_dto.rs, w okolicy linii 369-372). Dowód: `grep -n 'i18n-allow' rust-port/engine/src/domain/city_capture_report_dto.rs` nie zwraca trafień; test `regular_capture_reports_hex_and_rows ... ok`. Zmiana słabi asercję z konkretnej etykiety na dowolny wiersz przyrostu; uznajemy to za akceptowalne, zgodnie z sugestią Evaluatora.

4. PRZYJMUJĘ — komentarz w src-tauri/frontend-v2/src/controller/cityAttack.ts:158 zmieniony na: `// The capture report comes from the engine (`CityCaptureResultDto.report`); a reply without it shows no rows.` Dowód: `grep -n 'capture report comes' src-tauri/frontend-v2/src/controller/cityAttack.ts` -> linia 158; `grep -n 'bilans'` w pliku nie zwraca trafień.

## Uwagi
- Pliki poza allowlistą tej rundy nie były zmieniane. Brak `git add -A`; commit obejmuje trzy konkretne pliki.
- Nie wykonano pełnej suity `cargo test` ani bramki `tools/bramki-przed-push.mjs`; zakres rundy obejmuje wyłącznie zarzuty 1-4.
- Brak push, brak PR, brak deployu, nie uruchamiano natywnej aplikacji Tauri, gra/ nietknięte.
