STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74), runda 2, ocena Evaluatora
GOAL: Ocena commita c4b86fb107 (gałąź claude-wip/d3-zdobycie; operator: 057bf91709 scalenie wip 8169b5f0f6, d92f9c4d8b komentarze i18n, c4b86fb107 raport). Sprawdzono: zakres diffu względem wip = allowlista, kryteria K1-K4 z 00-dispatch.md i 20-dispatch-r2.md, zgodność z pinem web 07d2fbd72. Nie poprawiano kodu, nie commitowano.

ZMIANY/COMMIT:
- Diff własny tematu względem wip 8169b5f0f6 (12 plików kodu + runs/), wszystkie w allowliście:
  rust-port/engine/src/domain/city_capture_apply.rs, rust-port/engine/src/domain/city_capture_report_dto.rs (nowy), rust-port/engine/src/domain/mod.rs, rust-port/engine/tests/bridge_contract.rs, rust-port/engine/tests/p6_zdobycie_miasta_b.rs (fixture `report: None`), src-tauri/frontend-v2/src/controller/bridgeTypes.ts, src-tauri/frontend-v2/src/controller/cityAttack.ts, src-tauri/frontend-v2/src/controller/cityCaptureReport.ts (nowy), src-tauri/frontend-v2/src/controller/cityCaptureReport.test.mjs (nowy), runs/R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101/.
- Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs (poza tym, co wnosi sam wip).
- Merge 057bf91709 (wip) to 584 plików względem pierwszego rodzica: to treść wip, nie praca tematu; zgodne z dispatchem.
- Zgodność z pinem web (git show 07d2fbd72): gra/src/main.ts:1804 ustawia collapsible: true dla surowców magazynu; gra/src/main.ts:1917 mirrorCaptureReportRowsForVictim zachowuje pola wiersza (spread). Rust: city_capture_apply.rs:2362 ustawia r.collapsible = true (flaga z wip, nie z tej rundy); mirror_capture_report_rows_for_victim (siege_capture_events.rs:134) zachowuje długość, więc zip po indeksie w build_city_capture_report_dto jest równoważny.
- git diff --check 8169b5f0f6..c4b86fb107: OK.

TESTY (wykonane przez Evaluatora we własnym worktree c4b86fb107, usunięty po ocenie):
- cargo +1.100.1 test -j2 --lib city_capture_report_dto (rust-port/engine): 11 passed, 0 failed.
- cargo +1.100.1 test -j2 --test bridge_contract city_capture_report: 1 passed, 0 failed.
- Mutacja Evaluatora: w build_city_capture_report_dto victim collapsible := false -> 2 testy CZERWONE (collapsible_flag_reaches_captor_and_victim_rows_by_position, collapsible_is_omitted_on_the_wire_when_false_and_present_when_true). Plik przywrócony (git checkout), worktree usunięty.
- cargo +1.100.1 fmt --check (engine): OK.
- cargo +1.100.1 clippy -j2 -p civ-engine --lib --tests -- -D warnings: OK.
- npm ci (src-tauri/frontend-v2, worktree Evaluatora): OK; npx tsc --noEmit: OK; node --test cityCaptureReport.test.mjs cityAttack.test.mjs: 26/26 OK.
- NIE powtórzono (wg raportu operatora: OK, nie weryfikowano samodzielnie): bramki-przed-push.mjs w pełnym zakresie, npm run check, cargo +1.88.0 check --locked (MSRV), pełne testy engine, clippy client/src-tauri, testy src-tauri. Natywnej aplikacji Tauri nie uruchamiano.
- K1 (tabela): wiersz "Surowce magazynu (przejete, collapsible)" był LUKĄ w 10-operator-r1.md:28; flaga jest teraz w DTO (CaptureReportRowDto.collapsible, tylko gdy true). Sama tabela w 14-operator-r2.md nie była audytowana wiersz po wierszu poza tym wierszem.

BLOKADY:
- Brak blokad technicznych.
- Uwaga: trailer commitów ma "Co-Authored-By: Claude Haiku 5.5" zamiast wariantu z dispatchu (bez nazwy modelu). Operator zgłosił to jako decyzję; zasada atrybucji sesji ma pierwszeństwo, nie liczę tego jako wady.

RUNDY: 2/10
NASTĘPNY KROK: Operator (runda 3) usuwa ustalenia 1-2 poniżej (nazwy testów po angielsku; test K2 przez most), potem Evaluator r3 i Final Control. Bez integracji, bez push.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (defenseNeeded = true):
1. rust-port/engine/src/domain/city_capture_report_dto.rs:160 (kind_zwykle_without_capital_or_elimination), :360 (zwykle_zdobycie_daje_raport_z_hexem_i_wierszami), :377 (ostatnie_miasto_ofiary_to_eliminacja), :388 (zdobycie_miasta_gracza_przez_ai_ma_lustrzane_wiersze_dla_ofiary), :408 (brak_zdobycia_nie_daje_raportu_i_nie_rusza_miasta). Nazwy testów są po polsku; dispatch (00-dispatch.md, sekcja Zasady) wymaga nazw testów po angielsku. Bramka i18n tego nie łapie. Oczekiwana poprawka: przemianować na angielskie, np. kind_regular_without_capital_or_elimination, regular_capture_reports_hex_and_rows, last_city_of_victim_is_elimination, ai_capture_of_player_city_mirrors_victim_rows, no_capture_gives_no_report_and_keeps_city; bez zmiany treści asercji.
2. rust-port/engine/tests/bridge_contract.rs:2647-2738 (city_capture_report_crosses_the_bridge_with_rows_hex_and_collapsible_flag). Test K2 NIE przechodzi przez most: ręcznie buduje CityCaptureResultDto przez build_city_capture_report_dto i serializuje SiegeBattlePayload::captured_without_battle. Inne testy tego pliku (np. start_siege_storm_in_field_battle_window_is_refused, ok. linia 2521-2545) wołają bridge.handle(BridgeRequest::new(..., EngineCommand::StartSiegeStorm{..})). Prawdziwa ścieżka to playable.rs:2726 -> apply_capture_without_battle (city_capture_apply.rs:1475), pokryta tylko testami scenariuszy w city_capture_report_dto.rs (wołają apply_capture_without_battle wprost). Kryterium K2 "dane przechodzą przez most" jest więc potwierdzone na poziomie serializacji, nie na ścieżce komendy. Oczekiwana poprawka: dodać test, który buduje stan z miastem bez obrony i gotową maszyną, wywołuje bridge.handle(StartSiegeStorm) i sprawdza siegeBattle.noBattleCapture.capture.report (kind, cityId, hex, rows, victimRows, collapsible); albo zawęzić K2 w raporcie i nazwać tę lukę.
3. rust-port/engine/src/domain/city_capture_report_dto.rs:372: `// i18n-allow:` omija bramkę dla polskiego literału "Ludność" w asercji. Nit: akceptowalne, bo to tekst silnika; warto przenieść asercję na tone/group albo dopisać w komentarzu, że literał to tekst silnika (już jest w opisie modułu, pkt. 13 nagłówka).
4. src-tauri/frontend-v2/src/controller/cityAttack.ts, blok `noBattle` (komentarz "The bilans comes from the engine"): polskie słowo "bilans" w komentarzu angielskim. Nit: zamienić na "The capture report comes from the engine".
