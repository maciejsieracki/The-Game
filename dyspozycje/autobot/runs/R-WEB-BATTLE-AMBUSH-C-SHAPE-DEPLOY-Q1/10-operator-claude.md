STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1
GOAL: Q98 — strona zastawiająca zasadzkę dostaje obszar rozstawienia w kształcie C wokół zaskoczonych (gracz i AI symetrycznie), z jednym polem odstępu; strona zaskoczona rozstawia się jak dziś.
ZMIANY/COMMIT: f9bac29d9 (baza ebfb05805). Allowlista: gra/src/battle/ambushDeploy.ts (nowa `ambushCShapeAllowed`), gra/src/battle/battleScene.ts (`_ambushSurprisedCells`, `_ambushIdealCells`, `_ambushCShapeOk`, filtr w `_applyAmbushDeployIdeal` i `_inDeployPlayerZone`, precompute w `_placeUnits`), gra/tools/battle-ambush-c-shape-deploy-test.cjs (nowy), runs/R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1/K1-stan.md. Zaskoczeni, reguły walki, dane jednostek i teksty UI bez zmian.
TESTY:
- Nowy test battle-ambush-c-shape-deploy-test.cjs: 20 OK / 0 FAIL na kandydacie. Na bazie czerwony z założenia: eksport `ambushCShapeAllowed` nie istnieje w ebfb05805.
- Mutacje (każda czerwieni test, przywrócono źródło, `diff -q` z kopią zgodny): M1 brak odstępu 1 pola (`<= 1` → `<= 0`) — FAIL; M2 brak zamknięcia tyłu (`return true`) — FAIL; M3 strefa gracza-zastawiającego bez filtra C — FAIL.
- Istniejące testy zasadzki (baza vs kandydat, wyniki identyczne): ambush-core 48/0; deploy-geometry 20/0; deploy-scene 26/0; deploy-wiring 15/0; deploy-zone-visual 11/0; realstep 16/0; save-roundtrip 7/0; ui-reason 10/0; wiring 28/0. Pozostałe (identity, line-width, lineside-guard, live, split-barb) bez linii wyniku w obu wersjach — brak regresji wykrytej w ich wyjściu (exit 0).
- Bramki: `tsc --noEmit` — jedyny błąd to znany eventViewport.ts:38 TS2488. combat-test (sanity OK), logic-test, tech-tree-test, research-test 33/0, unit-replace (9 plików) — exit 0.
- Strefa gracza-zastawiającego (test globalny): 2847 pól, 0 naruszeń reguły C.
BLOKADY: brak. K5 (zrzut ekranu rozstawienia w Chromium) NIE ZMIERZONO — nie uruchamiano przeglądarki w tej rundzie.
ZAŁOŻENIA (rozstrzygnięte przez Operatora, bo nie zmieniają gry widocznie poza samą strefą):
- Blok zaskoczonych = idealny szyk `ambushLineIdeal` (3 w szeregu, przycięty do pola), znany przed rozstawieniem obu stron (`_ambushSurprisedCells` liczone w `_placeUnits`). Rzeczywiste pozycje po kolizjach mogą różnić się o 1 pole — strefa liczona od idealnego bloku.
- „Tył” zaskoczonych = strona własnej krawędzi (atk: kolumny < najmniejszej kolumny bloku; def: kolumny > największej). Otwarta strona C = tył; zastawiający nie stoi za zaskoczonymi.
- Oblężenie (`siegeMode`): bez strefy C (`_ambushSurprisedCells = null`), zachowanie jak dotąd.
- Odstęp: pole zajęte przez zastawiającego musi mieć Chebyshev ≥ 2 od każdego pola bloku (jedno wolne pole między).
- Wcześniej zastawiający-gracz mógł stać na całym polu, w tym na polowie wroga; po zmianie nadal może stać na polowie wroga (czoło bloku), ale nie za tyłem zaskoczonych ani obok nich.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator — Evaluator (SONNET) i Final Control (SONNET) na kandydacie f9bac29d9; K5 (zrzut Chromium) do wykonania przez Evaluatora lub w osobnej rundzie, jeśli wymagane przez FC.
DEPLOY/PUSH: NIE WYKONANO
