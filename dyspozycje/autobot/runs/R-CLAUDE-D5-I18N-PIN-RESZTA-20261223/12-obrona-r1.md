# 12-obrona-r1 — R-CLAUDE-D5-I18N-PIN-RESZTA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PIN-RESZTA-20261223
GOAL: każdy plik portu będący adaptacją pliku z weba ma bramkę: różnice wobec przypiętego weba są policzone i uzasadnione, a nowa różnica bez wpisu czerwieni `npm run check`.
BAZA OBRONY: d3a6c34c9 (commit Operatora r1, ocenionego przez Evaluatora r1 jako FAIL). Gałąź claude-wip/d5-pin-reszta; SHA końcowego commita w polu `commit` wyniku.

ZMIANY/COMMIT (allowlista zachowana; bez zmian w `src/`, `locales/`, `gra/`, workflow):
- `src-tauri/frontend-v2/tools/repin-r4-exclusions.json`: tylko pola `reason.uzasadnienia` (7 klas z ustalenia 2 z wynikiem próby; szablony komentarze/importy/typy/kod_portu_lokalny z prefiksem pliku i bez nieweryfikowalnego zdania „web czerpie je z modułów logiki”) oraz jedna etykieta klasy w DECYZJA-4 (`src/ui/diplomacyAudience.ts`, −„    incoming,”: importy → wywolanie_logiki_web, `reason.klasy` importy 46→45, wywolanie_logiki_web 14→15; suma bez zmian). Liczby wpisów (2204) i onlyPortCount bez zmian.
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.mjs`: nowa kontrola KLASA-TREŚĆ (klasy komentarze / importy / struktura_nawiasy; ta sama definicja co TRESC_KLASY w ui3; importy w bloku `import { … } from` tekstu źródłowego).
- `src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs`: testy M13 (linia komentarza będąca kodem) i M14 (specyfikator poza blokiem importu), 42/42.
- `src-tauri/frontend-v2/tools/verify-port-completeness.test.mjs`: brak obiektów git dla pinu = asercja (czerwień z nazwą pinu) zamiast cichego `return` w 3 testach.
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`: tylko tekst notatki N1 (newGameFlow): liczba 849 usunięta; 620 podane z metodą (630 wpisów = 467 onlyPort + 163 odziedziczone, minus 2×5 par +/− o tej samej treści).
- `runs/R-CLAUDE-D5-I18N-PIN-RESZTA-20261223/k4-kandydaci.txt`: usunięte końcowe spacje w 27 wierszach (zarzut 1); 96 wierszy unitMiniPreview.ts przeklasyfikowane UDOKUMENTOWANE → KANDYDAT-K4 (zarzut 3); wiersz sciencePicker.ts:1078 przywrócony do pełnej treści (był ucięty do 150 znaków, stąd rozbieżność zauważona przez Evaluatora); dopisany podział statusów 216 / 282.
- `runs/.../12-obrona-r1.md`: ten raport.
- Nie dodano `runs/.../11-evaluator-r1.md` (artefakt Evaluatora pozostaje nieśledzony w worktree).

## ODPOWIEDZI NA ZARZUTY EVALUATORA r1

1. PRZYJMUJĘ — `k4-kandydaci.txt`: usunięte końcowe spacje w 27 wierszach (27 → 0). Dowód: `grep -c " $" k4-kandydaci.txt` = 0; `git diff --check` na pliku (względem HEAD obrony) RC=0; pełny `git diff --check d3a6c34c9..HEAD` po commicie: patrz sekcja TESTY. Liczba wierszy danych bez zmian (498).

2. PRZYJMUJĘ — próba 20 linii na klasę >40 z kodem weba (seed 11, `random.Random(11).sample` po wpisach onlyPort danej klasy; ścieżka web = `git show <pin>:gra/<src>`, numer linii web/port podany w uzasadnieniu). Wyniki:
   - diplomacyTradeBasket.ts `kod_webu_bez_portu` (104): 13/20 zweryfikowane mechanizmem (sideDisplayOfferPw/treatyEffectivePn → zapytanie treatyBasketSummary, port :1105; sumBasketPn → s.givePn, port :2050-2058; computeQuickDealBasket → diplomacyQueries().quickDealBasket, :2543; validateTradeBasketSides → validateTradeBasketSidesQ, :35; trustGained/dobraWola → s.trust/s.dobraWola, :2084; proposalPnTurnsMultiplier/balanceGiveItemsToFairMin → zapytanie, :2755; defaultUnitOptions = martwy kod: web nie ma ani jednego wywołania poza definicją). 7/20 NIE potwierdzone → KANDYDAT-K4: `ctx.tradeFairnessPreview?.()` (web :2073; hook to ewaluator AI z main.ts:24140, port go nie przekazuje i liczy panel przez basketSummary), `playerOwnerId/proposerOwnerId: 0` (web :200-201, :2771-2772), `ourResourceOptions/theirResourceOptions: []` (web :3064-3065), `ourGoldAvailable: ctx.playerSkarbiec ?? 0` (web :3063), `tempoGry ?? 'standardowa'` (web :188). Wszystkie 104 linie są w k4-kandydaci.txt jako KANDYDAT-K4 (bez zmiany).
   - unitMiniPreview.ts `kod_webu_bez_portu` (96): 20/20 to renderer 3D z weba (ensureGl, placeCamera, buildUnitModel, scene/renderer, SKY, MODEL_CENTER_Y, dispose); port nie ma three ani sceny (0 trafień w kodzie; trafienie w nagłówku to komentarz). Mechanizm potwierdzony, ale różnica widoczna → wszystkie 96 linii KANDYDAT-K4 (patrz zarzut 3).
   - diplomacyTradeBasket.ts `importy` (50): 20/20 zweryfikowane. Port nie importuje żadnego modułu game/, data/, audio/, render/ (grep: 0 trafień; web ma 17 takich importów). Nazwy zastąpione zapytaniami diplomacyQueries(), staticCatalog() i typami z viewmodel/types; `import unitsJson` = martwy kod (defaultUnitOptions bez wywołań na pinie 9b019a7d8).
   - diplomacyTradeBasket.ts `kod_portu_lokalny` (93): 20/20 zgodnych: wywołania zapytań zamiast funkcji web z game/*, odczyty pól DTO (s.brief, s.dobraWola, s.trust.cap, s.giftTrust), lokalne wrappery staticCatalog() (:45-48), lokalna etykieta zasobu (:62).
   - diplomacyAcceptanceBalance.ts `komentarze` (137): 20/20 zgodnych: komentarze web opisują logikę przeniesioną do Rust (pickPrimaryNegotiationRow, hasTreatyComponent: 0 trafień w porcie; treatyPwForRole/diplomacyFairGivePn tylko w komentarzach portu :470-472).
   - diplomacyAcceptanceBalance.ts `typy` (43): 20/20 zgodnych: interfejsy web paneli PW zastąpione polami DTO (import type z viewmodel/types :12-18: AcceptanceSideBalanceDto, DiplomacyTreatyBasketPreviewDto, RelationDealDto, PnBalancePanelDto).
   - diplomacyAcceptanceBalance.ts `kod_portu_lokalny` (45): 20/20 zgodnych: odczyty pól DTO preview.treatyGate/gate.basketFair/preview.relation.modPct itd., które web liczył lokalnie (treatyPnGate, relationPnModPct, treatyPwForRole; port: 0 definicji).
   - Klasa diplomacyAcceptanceBalance.ts `kod_webu_bez_portu` (216) nie była na liście zarzutu 2; próbę Operatora potwierdził Evaluator, nie zmieniano jej.
   Uzasadnienia w ledgerze zapisują wynik próby i numery linii (`reason.uzasadnienia`), a niezweryfikowane linie są w K4.

3. PRZYJMUJĘ — 96 wierszy `src/ui/unitMiniPreview.ts` przeklasyfikowane UDOKUMENTOWANE → KANDYDAT-K4. Nagłówek k4-kandydaci.txt: UDOKUMENTOWANE 216, KANDYDAT-K4 282 (łącznie 498). Dowód: `grep -c "| UDOKUMENTOWANE |"` = 216, `grep -c "| KANDYDAT-K4 |"` = 282, wszystkie 96 wierszy unitMiniPreview ma KANDYDAT-K4. Uzasadnienie w ledgerze (`kod_webu_bez_portu` unitMiniPreview) mówi to samo: „Różnica widoczna dla gracza … KANDYDAT-K4”. Nagłówek portu (src/ui/unitMiniPreview.ts:4-8) opisuje placeholder 80×80 zamiast modelu 3D.

4. PRZYJMUJĘ — dodano kontrolę treści klas w `verify-repin-r4-exclusions.mjs` (`KLASA_TRESC`, błąd `KLASA-TREŚĆ <plik>: …`) dla klas komentarze, importy, struktura_nawiasy (ta sama definicja co TRESC_KLASY w ui3). Testy M13 i M14 czerwienią (42/42). Kontrola na 33 plikach ujawniła RZECZYWISTY błąd klasyfikacji w DECYZJA-4: `src/ui/diplomacyAudience.ts`, wpis −„    incoming,” (web :1943) był klasą `importy`, a to argument wywołania `renderNegotiationTableDealSideHtml(…)`, nie import. Poprawione na `wywolanie_logiki_web` (reason.klasy zaktualizowane, suma bez zmian). Luka odnotowana: klasy semantyczne (kod_webu_bez_portu, kod_portu_lokalny, typy, odczyt_pola_dto itd.) nie są sprawdzalne tekstowo; ich treść weryfikuje próba ręczna (zarzut 2).

5. PRZYJMUJĘ — uzasadnienia: dla 7 klas z zarzutu 2 konkretny mechanizm pliku z wynikiem próby (patrz pkt 2). Dla pozostałych wpisów klas komentarze / importy / typy / kod_portu_lokalny szablon zostawiony, ale z prefiksem ścieżki pliku. Zdanie „bo web czerpie je z modułów logiki zakazanych w src/” usunięte we wszystkich 21 wpisach D5-33 i zastąpione stwierdzeniem, że konkretny mechanizm dla pliku nie był sprawdzany (klasa ≤40 linii). Dowód: `grep -o 'zakazanych w src' tools/repin-r4-exclusions.json | wc -l` = 0 w całym ledgerze.

6. PRZYJMUJĘ (testy) / DO DECYZJI CZŁOWIEKA (podpięcie do CI) — trzy testy K3 w `verify-port-completeness.test.mjs` nie zwracają już po cichu: helper `gitWebOrFail()` daje asercję z nazwą brakujących pinów (czerwień), zgodnie z CLI (EXIT 1). Dowód: `node --test tools/verify-port-completeness.test.mjs` → 6/6; ręczny test asercji dla pinu `0123…4567` → „brak obiektów git”. Podpięcie strażnika do CI: sprawdzono wszystkie workflowy na gałęzi claude-wip/d5-pin-reszta — żaden nie uruchamia `npm run check` ani `tools/verify-*` (w frontend-v2.yml `node --test` ma jawną listę plików, bez tools/verify-*.test.mjs). Dodanie do workflowu to zmiana poza allowlistą tematu, więc decyzja dla działu. Stan CI (checkout depth 1, tylko jeden pin) zgłoszony przez Evaluatora nie został zmierzony w tej rundzie.

7. PRZYJMUJĘ — notatka N1 w `repin-ui3-manifest.json` (newGameFlow): „849 → 620” usunięte. Nowa treść: 620 linii netto = 630 wpisów (467 onlyPort + 163 odziedziczone) minus 2×5 par +/− o tej samej treści; metoda: dla każdej treści pary = min(liczba „+”, liczba „−”), netto = wpisy − 2×pary. Dowód: skrypt policzył 630 wpisów, 5 par, 620 netto; `grep -c 849 tools/repin-ui3-manifest.json` = 0; `node tools/verify-repin-ui3-copies.mjs` RC=0; `node --test tools/verify-repin-ui3-copies.test.mjs` 22/22.

## TESTY (dokładnie, worktree obrony, `d3a6c34c9` + zmiany tej rundy)

- `npm run check` (cały łańcuch: check-no-logic-imports self-test i src, verify-pin-copies, verify-repin-ui2-copies, verify-repin-ui3-copies, verify-repin-r4-exclusions, verify-port-completeness): RC=0. Wynik r4: plików=33 wyłączeń=2204 web_sprawdzone=33 niezgodnych=0. Wynik completeness: src=268 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1.
- `node --test tools/verify-repin-r4-exclusions.test.mjs`: 42/42 (w tym nowe M13, M14).
- `node --test tools/verify-repin-ui3-copies.test.mjs`: 22/22.
- `node --test tools/verify-port-completeness.test.mjs`: 6/6.
- Bramki CI bez przeglądarki (zgodnie z `frontend-v2.yml`): `npm run test:i18n` RC=0; `node --test` (languageSetting, main.language, localizedError, i18n-data-coverage, i18n-overlay, i18n-visible-text, viewErrors, i18nValues) 42/42 RC=0; `node --test src/controller/cameraFocus.test.mjs` 16/16; `npm run harness:i18n` RC=0 (WYNIK: PASS); `npm run typecheck:harness` RC=0.
- NIE URUCHOMIONO w tej rundzie: `npm run typecheck`, `harness:i18n:mutate`, `harness:mapa-duza`, `harness:newgame` (Playwright/Chromium). Zmiana dotyczy wyłącznie `tools/` (testy/weryfikatory), JSON-ów ledgera i manifestu (tylko tekst notatki i jedna etykieta klasy) oraz pliku K4; `src/` nie zmieniono, więc wejście tych bramek się nie zmienia. Do potwierdzenia na CI.
- `git diff --check` (worktree vs HEAD obrony): RC=0. Pełny `git diff --check d3a6c34c9..HEAD` po commicie: RC podany w polu `summary`.
- Cargo: nie uruchamiano (brak zmian w Rust); CARGO_TARGET_DIR nie utworzono.

## BLOKADY

- K6 (CI na gałęzi po pushu): NIE WYKONANO, po stronie działu.
- Podpięcie `npm run check` / testów `tools/verify-*.test.mjs` do CI: DO DECYZJI CZŁOWIEKA (zmiana workflowu poza allowlistą). Obecnie żaden workflow nie uruchamia tej bramki.
- Klasy semantyczne (kod_webu_bez_portu, kod_portu_lokalny, typy, odczyt_pola_dto, wywolanie_logiki_web itd.) nie są sprawdzalne tekstowo; ich poprawność opiera się na próbach ręcznych i na K4.
- K4 (dla właściwego działu, bez zmiany kodu): 282 linie KANDYDAT-K4 w k4-kandydaci.txt. Wśród nich szczególnie: `tradeFairnessPreview` (hook AI w DTB, zastąpiony basketSummary; równoważność nie sprawdzona), `tempoGry ?? 'standardowa'` (domyślna wartość przeniesiona do Rust, ZAŁOŻENIE P5.5-Z3), miniatura 3D jednostki (placeholder 80×80 zamiast modelu) oraz w `unitMiniPreview.ts`: gałąź `fallbackText` w `drainQueue` jest nieosiągalna dla pustego placeholdera (`unitThumbElement` zwraca span, nie null), więc tekst zastępczy „⚔” pojawi się tylko przy pustej nazwie jednostki.
- Testy `tools/*.test.mjs` nie są na liście `node --test` w `frontend-v2.yml` (zgodnie z zarzutem 6).

## RUNDY

1/5 (obrona r1, bez zmiany rundy Operatora). Ostatni werdykt Evaluatora: FAIL (ustalenia 1–3 jako naprawiane; 4–7 jako nit, wszystkie odpowiedziane). Następna bramka: Evaluator r2 na tym commicie, potem Final Control.

## NASTĘPNY KROK

Evaluator r2 (przegląd commita: ledger z nowymi uzasadnieniami, KLASA-TREŚĆ i M13/M14, listę K4 po przeklasyfikowaniu, zmianę N1), następnie Final Control. Integracja wyłącznie przez orkiestratora po Final Control. Dział: K6 (CI po pushu) i decyzja o podpięciu strażnika do CI.

DEPLOY/PUSH: NIE WYKONANO
