# 28-obrona-r5 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Odpowiedzieć na zarzuty 1–4 Evaluatora rundy 5 i naprawić trafne bez zmian w Rust, src/, gra/ i locales/pl; bez push, merge i PR.
ZMIANY/COMMIT: commit `e93633b958e577ca54dbbfa03a416b48d7ebb942` na gałęzi `claude-wip/d5-teksty-silnik` (rodzic `9a45b3246ab5547df09c75dbd2c2488bcc76e1cd`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-silnik`). Allowlista, 9 plików:
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.mjs`: nagłówek pkt 6 (wykluczenie zakresu), liczenie odczytów poza inwentarzem, linia stderr `poza inwentarzem … : 96`.
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.spoza-inwentarza.json`: 15 wpisów (3 dotychczasowe + 12 nowych).
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.klasy.json`: `HexResourceProductionDto.resourceKey` z dowodem zamiast OTWARTE; wskazanie propozycji K3 w `CivMatrixCellDto.statusReasonPl`.
- `src-tauri/frontend-v2/tools/i18n-dto-text-fields.test.mjs`: tytuły po angielsku, nowy test przypinający liczbę 96.
- `src-tauri/frontend-v2/tools/i18n-tile-resource-keys.test.mjs` (nowy): zbiór surowców terytorium i klucze `tile-resource-*`.
- `src-tauri/frontend-v2/tools/i18n-engine-values.json`: nowy klucz `k3_propozycje_dto` (2 wpisy); `matrix_reason_szablon_k3` bez zmian.
- `src-tauri/frontend-v2/tools/i18n-engine-values.test.mjs`: tytuły po angielsku.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker.test.mjs`: 4 tytuły po angielsku.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224/11-inwentaryzacja-r5.tsv` (nowy): tabela po rundzie 5, 308 wierszy + nagłówek.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ (wariant B z zarzutu). Wykluczenie zakresu jest zapisane w nagłówku narzędzia (pkt 6), w stderr (`poza inwentarzem …: 96`) i w teście `i18n-dto-text-fields.test.mjs` (przypięte 96). Do listy spoza dopisano 12 pól: CivOption.name/styl/superJednostka (klasa b, `civDisplayName`/`civDisplayStyle`/`civDisplaySpecialUnit`, newGameFlow.ts:726-728, odczyty 1542-1690); CivOption.typGlowny (klasa a: `raw['Typ główny']` ma 0 trafień w rust-port/engine/data/civs.json i gra/data/civs.json, ścieżka martwa, newGameFlow.ts:617, 1572-1574); EpochOption.name/flavor (klasa b, `epochName`/`epochFlavor`, newGameFlow.ts:712, 717); EpochOption.badge (klasa a: tylko zapis literału, brak odczytu); FoundFirstCityAvailability.reason (klasa a: tekst zapasowy, widoczny jest `t(reasonKey)` przez LocalizedError) i reasonKey (klasa a: klucz, klucze err-found-city-* istnieją w locales/en/ui-errors.ftl); HexTileYieldState.message, HexFieldPowerState.message, LanguageSaveResult.message (klasa e z przyczyną: tekst techniczny po angielsku, nie zmierzono). Ponowny pomiar kopii narzędzia z wszystkimi typami nazwanymi: 155 odczytów, 109 klasy e, zgodnie z zarzutem. Po wpisach spoza: 96 nieklasyfikowanych poza zakresem. Klasy w tabeli: a=29 b=9 c=7 d=13 e=3 f=247 (suma 308). Jawne ograniczenie: 96 odczytów nie jest zmierzonych, a część może być widoczna (przykłady do sprawdzenia: ArmyListEntry.name, CityPickData.cityName, RivalRow.name, NewGameFlowConfig.startNotice). To wariant B z zarzutu, nie cel L2 „zero e”.
2. PRZYJMUJĘ. Dowód zastępuje OTWARTE w `i18n-dto-text-fields.klasy.json` (HexResourceProductionDto.resourceKey). Łańcuch sprawdzony w kodzie: `tile_yield_view.rs:208` (`resource_key: row.resource_key`) ← `improvements.rs:987-999` (`resource_key: resource.surowiec` z `terytorium.ulepszenia`) ← `rust-port/engine/data/derived/ulepszenia-reguly.json`. Zbiór 9 wartości: drewno, kamien, glina, ruda, ruda_zelaza, ruda_cyny, sol, kon, zloto; zywnosc nie występuje na tej ścieżce (osobna sekcja `zywnosc.ulepszenia`). Nowy test `tools/i18n-tile-resource-keys.test.mjs` przypina zbiór (test 1) i sprawdza `tile-resource-<klucz>` w `locales/en/common.ftl` (test 2), oba zielone. Mutacja: z kopii `common.ftl` usunięto `tile-resource-kon`, test 2 czerwony z `'kon'`, plik przywrócony z kopii (`cmp` zgodny, brak zmian w git).
3. PRZYJMUJĘ. Propozycja DTO dla obu szablonów w `tools/i18n-engine-values.json`, klucz `k3_propozycje_dto` (2 wpisy). Pola: `statusReasonKey: string` (kod szablonu) i `statusReasonArgs: { parametr: string }` (= parameter_id); `statusReasonPl` zostaje jako tekst PL. UNWIRED.domyslny: plik `rust-port/engine/src/domain/civ_matrix.rs:1182`, przykład `ai_agresywnosc` (tekst w `rust-port/engine/tests/p6_1e_vectors/web-vectors.json`), osiągalny. BLOCKED.grupa_walka_zablokowana: plik `civ_matrix.rs:1191`, warunek `in_list(&sets.walka_zablokowana, …)` w `civ_matrix.rs:1065` (`sets` = `civ_matrix_semantic().zbiory`, :1056), pole DTO `civ_matrix.rs:1377-1422` oraz `bridge.rs:398` i `:429`; dziś NIEOSIĄGALNY, bo `zbiory.walka_zablokowana` jest pusty w `civ-matrix-semantic.json` (sprawdzone). Wpis `statusReasonPl` w klasy.json wskazuje tę propozycję. `matrix_reason_szablon_k3` bez zmian (test liczy 2).
4. PRZYJMUJĘ CZĘŚCIOWO. Przetłumaczone 14 tytułów z polskimi znakami w 3 plikach: `i18n-engine-values.test.mjs` (6: 31, 36, 41, 50, 55, 62), `i18n-dto-text-fields.test.mjs` (4; zarzut ich nie wymienił, wykryte tym samym checkiem), `dom-harness/i18n-dto-marker.test.mjs` (4; j.w.). Wynik `tools/i18n/check-new-code-en.mjs --base 8db48a40` (tryb error): 51 → 38. Nowy kod tego tematu (9a45b3246..HEAD): 0 trafień. Pozostałe 38 trafień: 36 literałów danych PL w ciele testów i tabel (rivalsPanel.test.mjs 9, dom-harness/i18n-dto-marker-entry.ts 6, dom-harness/i18n-dto-marker.test.mjs 12, dom-harness/i18n-dto-marker.mjs 3, engineTextKeys.ts 3, rivalsPanel.ts 1, verify-repin-ui3-copies.test.mjs 2 — oczekiwane etykiety gry i teksty wyjścia narzędzia) oraz 2 komentarze cytujące dane PL (`rivalsPanel.ts:10`, `rivalsPanel.test.mjs:3`). Zarzut akceptuje literały i cytaty danych, więc nie zmieniono ich.

TESTY (na commicie `e93633b95`, worktree tematu; bez zmian w Rust, więc CARGO nie uruchamiano i nie było `CARGO_TARGET_DIR` do usunięcia):
- `node --test` (src-tauri/frontend-v2, cały zestaw): 504/504 pass, 0 fail (przed: 501; +3 nowe testy: 2 w `i18n-tile-resource-keys.test.mjs`, 1 w `i18n-dto-text-fields.test.mjs`).
- `npm run check`: exit 0.
- `npm run test:i18n`: exit 0.
- `npm run typecheck`: exit 0; `npm run typecheck:harness`: exit 0.
- `npm run harness:i18n`: WYNIK: PASS.
- `npm run harness:newgame`: exit 0.
- `npm run harness:mapa-duza`: exit 0, clickMismatches 0.
- `harness:repin-ui2c --web-dir <pin 9b019a7d8>`: exit 0, różnice=0.
- `harness:repin-ui3b --web-dir <pin>`: exit 1, różnice=37, tak jak w bazie (wg rundy 4 i operatora r5). Zbioru 37 nie porównano bajt po bajcie; kod runtime (`src/`, `rust-port/`, `gra/`, `locales/`) nie zmienił się względem `9a45b3246` (0 plików).
- `harness:repin-ui3c --web-dir <pin>`: exit 0, różnice=0; `harness:repin-ui3d --web-dir <pin>`: exit 0, różnice=0.
- `git diff --check HEAD~1 HEAD`: czysto.
- Pin wyeksportowany przez `git archive 9b019a7d8 gra` do scratchpadu (tylko odczyt), usunięty po bramkach.

BLOKADY:
- K7 (przebieg CI po pushu) nie mierzony: brak push, zgodnie z zakazem.
- Zakres L2 (zarzut 1, wariant B): 96 odczytów pól typów nazwanych spoza `*Dto` nieklasyfikowanych. Akceptacja zakresu należy do Evaluatora i Final Control; zarzut nie wymaga decyzji właściciela.
- Trzy wpisy klasy e w listingu spoza (HexTileYieldState.message, HexFieldPowerState.message, LanguageSaveResult.message): nie zmierzone w tej rundzie.
- Linia `Co-Authored-By`: użyto linii z atrybucji sesji (`Claude Haiku 5.5 <noreply@anthropic.com>`), a nie literalnej z dispatchu (`Claude <noreply@anthropic.com>`). Jeśli orkiestrator wymaga literału, poprawka commita przez amend, bez push.
- Raport `28-obrona-r5.md` i pliki 23–26 pozostają niezacommitowane (jak w rundzie 5 operatora).

RUNDY: 5/5 (ostatnia). Ostatni werdykt: zarzuty Evaluatora rundy 5. Decyzja wymagana: nie. Jeśli Evaluator rundy 5 wyda FAIL, wynik to LIMIT-5-EXCEEDED.

NASTĘPNY KROK: Evaluator rundy 5 na commicie `e93633b958e577ca54dbbfa03a416b48d7ebb942`, następnie Final Control. Integracja przez orkiestratora dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO
