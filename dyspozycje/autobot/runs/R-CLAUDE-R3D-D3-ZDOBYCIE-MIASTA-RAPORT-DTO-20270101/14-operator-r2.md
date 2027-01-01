STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZDOBYCIE-MIASTA-RAPORT-DTO-20270101 (D3-74)
GOAL: Raport zdobycia miasta (miasto przejęte, łup, strata, upadek państwa) z heksem do kamery dociera z silnika przez most, jak w webie (pin 07d2fbd72). Tylko dane, bez UI. Reguł zdobycia nie zmieniono. Runda 2: scalenie wip, domknięcie luki K2 (kontrakt mostu), flaga `collapsible`.

ZMIANY/COMMIT:
- 057bf91709 — merge `--no-ff` tipu wip `8169b5f0f6` do `claude-wip/d3-zdobycie` (bez konfliktów; automatyczny merge), z poprawkami rundy 2 w tym samym commicie.
- d92f9c4d8b — komentarze i dopasowanie do bramki i18n (komentarze po angielsku w plikach rundy).
- Allowlista dotknięta (runda 2): rust-port/engine/src/domain/city_capture_report_dto.rs (flaga `collapsible` w `CaptureReportRowDto`, `build_city_capture_report_dto` przyjmuje wiersze z flagą, wiersze ofiary dziedziczą flagę po indeksie, testy), rust-port/engine/src/domain/city_capture_apply.rs (`unflagged`, oba miejsca budowy raportu przekazują wiersze z flagą do DTO; zapis karty bez zmian), rust-port/engine/tests/bridge_contract.rs (nowy test kontraktu pola `report`), src-tauri/frontend-v2/src/controller/bridgeTypes.ts (`collapsible?`), src-tauri/frontend-v2/src/controller/cityCaptureReport.ts (dekoder przepuszcza `collapsible`, tylko gdy pole obecne i typu boolean), src-tauri/frontend-v2/src/controller/cityCaptureReport.test.mjs (test flagi; fixtury po angielsku).
- Scalenie z wip nie dotknęło gra/, WERSJE.md, playbook.json, render_frame.rs ani render_payload.rs (poza tym, co wnosi sam wip, nieruszane).
- Worktree `/tmp/claude-0/s/895838939024/scratchpad/wt-zdob` zachowany; katalog `.target` usunięty po bramkach.

TABELA K1 (aktualizacja): wiersz „Surowce magazynu (przejete, collapsible)” zamknięty — flaga `collapsible` jest w DTO (`CaptureReportRowDto.collapsible`, tylko gdy `true`). Pozostałe luki bez zmian: (1) `eliminationSpectacleByLabel` w silniku, (2) klucze i18n zamiast polskich tekstów silnika, (3) rozstrzygnięcie wojny AI-AI przy zdobyciu (D-ZMA-7).

TESTY (dokładne wyniki, po poprawkach):
- cargo +1.100.1 test -p civ-engine --lib: 297 passed, 0 failed.
- cargo +1.100.1 test -p civ-engine --lib city_capture_report_dto: 11/11 (w tym nowe: `collapsible_flag_reaches_captor_and_victim_rows_by_position`, `collapsible_is_omitted_on_the_wire_when_false_and_present_when_true`).
- cargo +1.100.1 test -p civ-engine --test bridge_contract: 72 passed, 0 failed (w tym NOWY `city_capture_report_crosses_the_bridge_with_rows_hex_and_collapsible_flag`: camelCase, hex, rows/victimRows, `collapsible` tylko gdy true, round-trip JSON, brak klucza `report` gdy brak raportu).
- Mutacja (K3): w `build_city_capture_report_dto` wiersze ofiary dostały `collapsible: false` zamiast flagi źródłowej → 2 testy CZERWONE (`collapsible_flag_reaches_captor_and_victim_rows_by_position`, `collapsible_is_omitted_on_the_wire...`); plik przywrócony z kopii, cmp zgodny, testy zielone.
- cargo +1.100.1 clippy -p civ-engine --lib --tests -- -D warnings: OK.
- cargo +1.100.1 fmt --check: OK (po ręcznym złamaniu dwóch długich linii asercji w plikach rundy).
- cargo +1.88.0 check --locked -p civ-engine: OK (MSRV).
- frontend-v2: npx tsc --noEmit: OK (brak wyjścia); npm run check: OK (exit 0); node --test cityCaptureReport.test.mjs + cityAttack.test.mjs: 26/26.
- git diff --check (wobec HEAD i wobec bazy 0654e2fa14 przez bramkę): OK.
- node tools/bramki-przed-push.mjs --base 8169b5f0f6 (przebieg końcowy na d92f9c4d8b): ZIELONE: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, bridge-contract-listy-komend, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-repin-render3, frontend-v2-testy-node (czerwony test daty z poprzedniej rundy jest naprawiony przez scalenie wip), frontend-ci-sciezki-testy, engine-grupy-testy, view-model-testy, engine-inputs-clippy i pozostałe szybkie. CZERWONYCH: brak. Wynik bramki: „szybkie bramki zielone; długie i tylko-CI bramki NIE URUCHOMIONO”.
- Przebiegi pośrednie: dwa wcześniejsze przebiegi bramki były czerwone wyłącznie przez polskie komentarze/literały w nowym kodzie tej rundy (i18n) — naprawione w d92f9c4d8b; przebieg i18n na HEAD: 0 błędów.
- NIE WYKONANO lokalnie (dłuższe bramki, wg planu tylko CI lub --pelne): engine-testy (pełne testy integracyjne poza bridge_contract i --lib), engine-clippy (pełny, poza lib+tests), bridge-contract-cjs, client-testy, client-clippy, gpu3d-lokalnie, src-tauri-clippy oraz testy src-tauri. Natywna aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem).

BLOKADY:
- Brak blokad technicznych tematu.
- Do decyzji orkiestratora (rozbieżności z dispatchem, nie zmieniono samodzielnie):
  (a) SHA wip: dispatch podaje tip `rust-port-wip/civ3-claude-20261220` = `8169b5f0f6`, ale lokalny ref `rust-port-wip/civ3-claude-20261220` wskazuje `017eafde09`, który nie zawiera `8169b5f0f6`. Scalono pinowany SHA z dispatchu (8169b5f0f6), zgodnie z poleceniem.
  (b) Stopka commita: dispatch żąda `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu, a systemowa zasada atrybucji tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Commity 057bf91709 i d92f9c4d8b mają wariant z Haiku 5.5 (zasada systemowa ma pierwszeństwo przed poleceniem z dispatchu). Jeśli orkiestrator chce wariant bez modelu, wymaga to przepisania dwóch commitów (nie wykonano bez zgody).
  (c) Nie wykonano długich bramek lokalnych (lista wyżej); do potwierdzenia przez CI lub przebieg `--pelne` przed integracją.
- Luka K2 zamknięta testem w tests/bridge_contract (rust-port/engine/tests/bridge_contract.rs); wpis do tests/bridge_contract.cjs nie był wymagany (dispatch: „albo”).

RUNDY: 2/10 (runda 2 wykonana: scalenie wip, K2, `collapsible`, bramki; otwarte tylko długie bramki do CI).
NASTĘPNY KROK: Evaluator, potem Final Control na commicie d92f9c4d8b (z raportem 14-operator-r2.md). Bez integracji, bez push.
DEPLOY/PUSH: NIE WYKONANO
