STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1
GOAL: Q98 — strona zastawiająca zasadzkę (gracz i AI) rozstawia się w kształcie C wokół zaskoczonych, z jednym polem odstępu; strona zaskoczona bez zmian.
ZMIANY/COMMIT: Ocena kandydata de301ee19 (baza ebfb05805). Evaluator nie zmienia kodu; ten raport jest jedynym commitem Evaluatora.

ALLOWLISTA (git diff --name-only ebfb05805 de301ee19): runs/<ID>/10-operator-claude.md, runs/<ID>/K1-stan.md, gra/src/battle/ambushDeploy.ts, gra/src/battle/battleScene.ts, gra/tools/battle-ambush-c-shape-deploy-test.cjs. Wszystko w allowliście. Zmiany w battleScene.ts: tylko import, pole `_ambushSurprisedCells`, precompute w `_placeUnits` (gałąź nie-oblężnicza), filtr w `_applyAmbushDeployIdeal` i `_inDeployPlayerZone`, dwie nowe metody prywatne. Brak zmian reguł walki, danych jednostek, tekstów UI, balansu. Brak osłabionych testów (żaden istniejący plik testowy nie zmieniony).

TESTY (własne odtworzenie, node_modules z npm ci --ignore-scripts w moim worktree):
- tsc --noEmit: jedyny błąd to znany eventViewport.ts(38,24) TS2488.
- combat-test 6/6 pass; logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace* (6 plików) exit 0.
- Nowy battle-ambush-c-shape-deploy-test: 20 OK / 0 FAIL na kandydacie. Na bazie (kopia gra/ z git archive ebfb05805 + ten sam test): czerwony — "No matching export ambushCShapeAllowed" (czerwień z braku eksportu, nie z asercji zachowania).
- Testy zasadzki na kandydacie: ambush-core 48/0 (baza 48/0), deploy-geometry 20/0, deploy-scene 26/0 (baza 26/0), deploy-wiring 15/0 (baza 15/0), deploy-zone-visual 11/0 (baza 11/0), line-width PASS, lineside-guard PASS, realstep PASS, save-roundtrip PASS, split-barb PASS, ui-reason exit 0, wiring PASS. ambush-deploy-identity: bez AMBUSH_BASE_GRA robi SKIP z exit 2 (Operator zgłosił "exit 0"); z AMBUSH_BASE_GRA=<kopia bazy ebfb05805> PASS (1776 pozycji identycznych dla zwykłej bitwy). ambush-live-test nie uruchamiany (wymaga Chromium).
- Sonda własna (poza repo): AI-zastawiający, zaskoczony 4/12/30/60 jednostek x zastawiający 4/12/30/60 — filtr C zawsze zastosowany (brak ścieżki null-fallback), 0 naruszeń.
- Własne mutacje:
  - MA: granica tyłu `c >= minC` -> `c > minC` (i `<=`->`<` dla def) w ambushDeploy.ts — test 20/0 ZIELONY (mutant PRZEŻYŁ).
  - MB: wyłączenie precompute `_ambushSurprisedCells` w `_placeUnits` (linia 5718 -> `if (false)`) — nowy test 20/0, ambush-deploy-scene 26/0, ambush-deploy-wiring 15/0, wszystkie ZIELONE (mutant PRZEŻYŁ).
  Źródła przywrócone z kopii; `git status` czysty po mutacjach.
- K5 (zrzut Chromium): NIE ZMIERZONO (nie wykonywano; ani Operator, ani Evaluator).
- Poziom maksymalny: dotyczy brak suwaków/trudności w tym temacie (reguła geometrii rozstawienia); największy zestaw — sonda na 60 jednostek po obu stronach.

ZARZUTY:
1. [test, istotny] gra/tools/battle-ambush-c-shape-deploy-test.cjs: brak testu łączącego `_placeUnits` z filtrem. Sceny testowe ustawiają `_ambushSurprisedCells` ręcznie (linie ~96, ~118, ~126). Dowód: mutacja MB (usunięcie jedynej linii, która w realnej grze wypełnia `_ambushSurprisedCells`, battleScene.ts:5718) nie czerwieni żadnego testu. W produkcji pole zostałoby null i filtr C byłby martwy bez sygnału. Dispatch K3 wymaga testu czerwonego na bazie i zielonego na kandydacie z co najmniej 2 mutacjami czerwieniejącymi — wymagane M1/M2/M3 Operatora faktycznie czerwienieją, ale kluczowe okablowanie nie jest chronione.
2. [test] ten sam plik testu: asercje granicy tyłu nie sprawdzają kolumny równej minC/maxC bloku (brak przypadku c == minC dla atk i c == maxC dla def). Mutacja MA (`>=`->`>`) przeżywa; jest to off-by-one w regule "tył zamknięty".
3. [semantyka reguły Q98, uwaga do rozstrzygnięcia przez FC/orkiestratora] ambushCShapeAllowed (ambushDeploy.ts) zamyka CAŁY tył zaskoczonych (kolumny < minC dla atk, > maxC dla def), także pasy górny/dolny cofające się poza blok. Spec właściciela mówi "cały teren poza polami zajętymi przez jednostkę w zasadzce jest terenem rozstawienia, z jednym polem odstępu" w kształcie C; Operator czyta "C" jako otwartą stronę = tył i udokumentował to założenie. Ramiona C kończą się więc na tylnej krawędzi bloku. To widoczna dla gracza reguła, interpretacja dopuszczalna, ale nie jedyna; nie wymagana poprawka kodu.
4. [założenie udokumentowane, uwaga] Strefa liczona od idealnego bloku (`ambushLineIdeal`), nie od rzeczywistych pozycji po kolizjach/terenie; rozjazd rzędu 1 pola możliwy. Operator ujawnił to w raporcie; brak testu wartości rzeczywistych.
5. [raport Operatora, drobne] 10-operator-claude.md podaje ambush-deploy-identity jako "exit 0", a bez AMBUSH_BASE_GRA test robi SKIP z exit 2; nie jest to dowód braku regresji, dopóki nie podano bazy. Moje uruchomienie z bazą: PASS.
6. [zakres, nit] Oblężenie: `_ambushSurprisedCells = null` w gałęzi siege — poprawne i zgodne z deklarowanym założeniem.

BLOKADY: brak. K5 NIE ZMIERZONO.
RUNDY: ocena Evaluatora dla rundy 1/5.
NASTĘPNY KROK: Obrona Operatora (HAIKU) adresuje zarzuty 1 i 2 (test integracyjny `_placeUnits`-> strefa; asercje c==minC/maxC; mutacje MA/MB czerwone); zarzut 3 do decyzji orkiestratora/FC (interpretacja C), przy czym nie zmienia gry bez potrzeby. Następnie Final Control.
DEPLOY/PUSH: NIE WYKONANO
