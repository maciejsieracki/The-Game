# R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74), Final Control, runda 4

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101
GOAL: Raport zdobycia miasta (przejęcie, łup, strata, upadek państwa) z heksem do kamery dociera z silnika przez most; stan końcowy f868e4e6ce6543ae55f1b4f8378babd00fe0decb (gałąź claude-wip/d3-zdobycie). Bez zmiany reguł zdobycia.
ZMIANY/COMMIT: brak zmian przez FC (nie poprawiano kodu, nie commitowano). Zakres tematu względem bazy scalenia 8169b5f0f6: 22 pliki, wszystkie w allowliście (rust-port/engine/src/domain/{city_capture_apply.rs, city_capture_report_dto.rs (nowy), mod.rs}; rust-port/engine/tests/{bridge_contract.rs, p6_zdobycie_miasta_b.rs}; rust-port/view-model/src/{city_capture_report.rs (nowy), lib.rs}; src-tauri/frontend-v2/src/controller/{bridgeTypes.ts, cityAttack.ts, cityCaptureReport.ts (nowy), cityCaptureReport.test.mjs (nowy)}; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101/). Poza zakresem tematu: scalenie 057bf91709 wnosi wip (597 plików względem 0654e2fa14), dozwolone dispatchem rundy 2. Nietknięte: gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, rust-port/engine/src/bridge.rs, tests/bridge_contract.cjs, tools/i18n/kod-en-dopuszczenia.tsv. Zarzuty: brak. Odpowiedzi: brak.
TESTY: patrz tabela K1 poniżej oraz sekcja pomiarów.
BLOKADY: brak blokad tematu. Nierozstrzygnięte uwagi w sekcji NOTATKI.
RUNDY: 4/10
NASTĘPNY KROK: decyzja orkiestratora o integracji (bez deploy/push); potwierdzenie tabeli K1 w raporcie operatora przez orkiestratora (patrz niżej).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi
Brak zarzutów i odpowiedzi, więc żadnego werdyktu NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie wydano.

## Kryteria końca (K1–K4) z dispatchu 00-dispatch.md i dopisków rund (20-dispatch-r2, 21-dispatch-fc-r3)

Dopiski rund 3 i 4 zastępują dwie pozycje: „teksty jako klucze” (rozstrzygnięte: teksty wierszy pozostają polskie, jako stan silnika; przeniesienie do kluczy i18n to nazwana luka D3-78, nie ustalenie) oraz bazę bramek (runda 2: --base 8169b5f0f6). Obie wersje --base zmierzono poniżej.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 tabela w raporcie (pole powiadomienia → reguła weba → zapis w kodzie → jest/brak) | Nie zmierzone przez FC: tabela leży w raporcie operatora w katalogu runs, którego FC nie czyta (zakaz w zleceniu). Nie sprawdzono też zgodności tabeli z kodem. | Nie da się zmierzyć (patrz „Nie da się zmierzyć”) |
| K2 dane przechodzą przez most (test kontraktu) | `cargo +1.100.1 test --locked -j2 --test bridge_contract` w rust-port/engine → 73 passed, 0 failed, rc=0. Objęte testy: `city_capture_report_wire_shape_under_no_battle_capture_key` (kształt camelCase pod `siegeBattle.noBattleCapture.capture.report`, collapsible tylko tam, gdzie web) i `city_capture_without_battle_report_crosses_the_bridge` (przejście przez most). Dekoder TS: `cityCaptureReport.test.mjs` (5 testów) zielony w bramce frontend-v2-testy-node. | spełnione |
| K3 testy zielone, jedna mutacja czerwona i cofnięta | Zielone: `cargo +1.100.1 test --locked --lib` → 297 passed, rc=0; `cargo +1.100.1 test --locked -j2 --test suite_g07` (zawiera p6_zdobycie_miasta_b i p6_zdobycie_miasta_b_bridge) → rc=0. Scenariusze weba w testach jednostkowych: zwykłe (`regular_capture_reports_hex_and_rows`), ostatnie miasto (`last_city_of_victim_is_elimination`), AI zdobywa miasto gracza (`ai_capture_of_player_city_mirrors_victim_rows`), brak zdobycia (`no_capture_gives_no_report_and_keeps_city`), stolica i eliminacja (`kind_*`). Mutacja FC: w `capture_report_row_dto` zmieniono `collapsible: row.collapsible` na `collapsible: !row.collapsible` → `cargo test --lib city_capture_report`: 2 czerwone (`collapsible_flag_reaches_captor_and_victim_rows_by_position`, `collapsible_is_omitted_on_the_wire_when_false_and_present_when_true`), 9 zielonych; plik przywrócony przez `git checkout`, `git status` czysty. | spełnione |
| K4a engine testy tematu, --lib, bridge_contract | Patrz K2, K3: lib 297 ok, bridge_contract 73 ok, suite_g07 rc=0. Uwaga: `p6_zdobycie_miasta_b` nie jest osobnym targetem Cargo (`no test target named`), wchodzi przez suite_g07. | spełnione |
| K4b view-model i src-tauri testy | view-model: bramka view-model-testy zielona (rc=0). src-tauri (Rust): nie uruchomiono. Powód: topik nie zmienia plików src-tauri/src (zmiany TS w src-tauri/frontend-v2 są sprawdzone niżej); pełny build Tauri wymaga zależności systemowych. | view-model: spełnione; src-tauri Rust: nie da się zmierzyć (patrz niżej) |
| K4c cargo +1.100.1 fmt --check | `cargo +1.100.1 fmt --check` w rust-port/engine → rc=0. Dla view-model osobno nie uruchomiono; bramka view-model-testy nie jest bramką fmt. | spełnione (engine); view-model nie zmierzono osobno |
| K4d cargo +1.100.1 clippy --all-targets -D warnings | `cargo +1.100.1 clippy --locked --all-targets -j2 -- -D warnings` w rust-port/engine → rc=0. View-model osobno nie uruchomiono (bramka engine-inputs-clippy zielona, to inny zakres). | spełnione (engine); view-model nie zmierzono osobno |
| K4e cargo +1.88.0 check --locked | `cargo +1.88.0 check --locked -j2` w rust-port/engine → rc=0. | spełnione (engine) |
| K4f front tsc, npm run check, testy kontrolera | `npm ci` w src-tauri/frontend-v2 ok (0 vulnerabilities). `npx tsc --noEmit -p .` → rc=0. `npm run check` → rc=0. Testy kontrolera: bramka frontend-v2-testy-node (wszystkie `*.test.mjs` w src i tools) → zielona. | spełnione |
| K4g node tools/bramki-przed-push.mjs --base 8169b5f0f6 | EXIT=0, wszystkie uruchomione bramki zielone (m.in. bridge-contract-engine, engine-inputs-clippy, frontend-v2-testy-node, view-model-testy). Bez --pelne: długie bramki nie były uruchamiane (zgodnie z trybem skryptu). | spełnione |
| K4h node tools/bramki-przed-push.mjs --base 0654e2fa14 | EXIT=1. Jedyna czerwona bramka: git-diff-check, wynik z 2 linii z białymi znakami na końcu w `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/12-obrona-r1.md` (linie 5 i 33). Plik spoza tematu, wniesiony przez scalenie wip; `git diff --check 8169b5f0f6 HEAD` → rc=0. Nie dotyczy tematu. actionlint: NIE SPRAWDZONO (brak narzędzia). | niespełnione literalnie (czerwona bramka pochodzi spoza tematu, patrz NOTATKI) |
| K4i git diff --check | `git diff --check 8169b5f0f6 HEAD` → rc=0. `git diff --check 0654e2fa14 HEAD -- rust-port src-tauri/frontend-v2/src tools tests` → rc=0. | spełnione (zakres tematu) |

## Nie da się zmierzyć
1. K1 (tabela w raporcie operatora): FC nie czyta katalogu raportów. Orkiestrator powinien potwierdzić obecność tabeli i jej zgodność z kodem w raporcie operatora.
2. K4b src-tauri (testy Rust): nie uruchomiono, bo topik nie dotyka src-tauri/src, a build Tauri wymaga zależności systemowych. Kontrakt TS w src-tauri/frontend-v2 sprawdzono przez K4f.
3. View-model fmt i clippy oraz actionlint: nie zmierzono osobno (patrz tabela). actionlint nie jest zainstalowany.
4. Bramki CI-only (listowane jako „Tylko CI” przez skrypt) nie są zielone, tylko nie sprawdzone.

## NOTATKI (bez zarzutu, bez poprawki wymaganej przed integracją)
1. Czerwona bramka git-diff-check przy bazie 0654e2fa14 pochodzi z pliku R-CLAUDE-D5-HARNESS-K08C-MUTANTY-20261231/12-obrona-r1.md, już obecnego w stanie 8169b5f0f6 (pochodzenie: wip, nie ten temat). Orkiestrator decyduje, czy literalny warunek K4 przy bazie 0654e2fa14 obowiązuje, czy stosuje się baza 8169b5f0f6 z dopisku rundy 2. Poprawka należy do gałęzi D5, nie do tego tematu.
2. Luka D3-78 (teksty wierszy raportu jako klucze i18n) jest nazwana zgodnie z dopiskiem rundy 3 i nie jest ustaleniem tej rundy.
3. Kod nie zmienia reguł zdobycia (pliki w domain/ rozszerzają wynik o raport, nie zmieniają gałęzi reguł); nie stwierdzono regresji w testach p6 i bridge.

## Sprzątanie
Worktree FC /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-ASTA-RAPORT-DTO-20270101-r4 usunięto (git worktree remove), katalog target-zdob usunięto. Worktree tematu (wt-zdob) nietknięte, czysty na f868e4e6ce. Logi bramek zostawiono w /tmp/claude-0/s/895838939024/scratchpad/kontrola/ (bramki-base8169-r4.log, bramki-base0654-r4.log, engine-r4.log, tsc-r4.log, check-r4.log).
