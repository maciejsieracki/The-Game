# R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-CITYPANEL-CIV-COMPONENT-Q52-NEUTRAL-Q1 (zadanie #406)
GOAL: składnik „Cywilizacja” w rozbiciu wzrostu panelu miasta zgadza się z silnikiem po neutralizacji Q52 dla (a) miasta gracza, (b) rywala innej cywilizacji, (c) rywala tej samej cywilizacji co gracz (składnik 0, neutralna macierz).
BAZA: d87d33ba3634dad2d6884f4ffc53d28836f52bce (origin/main)

## Ustalenia z kodu
- Silnik (main.ts ~44433): `growthCivMap = growthCivMapForSameTypeRivals(ownerCivMap, humanOwnerIds)`. Wzrost miasta (main.ts ~44625 i ~46179) bierze `civKey = growthCivMap.get(ownerId) ?? null`, macierz z `growthPopulationMatrixByOwnerId`, a premię trudności z nieneutralizowanej `ownerCivMap` (`difficultyCivByOwnerId`).
- Panel (cityPanel.ts ~1469, przed zmianą): `civKey: cfg.getCivKey?.(city.ownerId) ?? null` — surowy klucz. Dla rywala (c) składnik „Cywilizacja” = 3 przy łącznym wzroście 6,5, silnik daje 0 i łącznie 1,5 (zmierzone na tych samych danych wejściowych, parametry: pop 6, epoka 2, trudność hard).

## Zmiany (ZMIANY-COMMIT)
- NOWY `gra/src/game/growth-civ-neutral.ts`: `growthCivKeyForOwner(ownerId, getCivKey, humanOwnerIds)` — ta sama logika co silnik, oparta na `growthCivMapForSameTypeRivals` (bez duplikowania reguły, bez zmiany `population-growth-v85.ts`).
- `gra/src/ui/cityPanel.ts`: rozbicie wzrostu używa `civKey: growthCivKeyForOwner(...)`, a `difficultyCivKey: rawCivKeyForGrowth` (premia trudności zostaje na surowym kluczu, jak w silniku). Macierz populacji wynika z klucza wzrostu (jak w silniku).
- NOWY `gra/tools/city-panel-growth-civ-neutral-test.cjs`.
- Wartości wzrostu w silniku NIE zmienione.

## TESTY
- Nowy test `city-panel-growth-civ-neutral-test.cjs`: 20 passed / 0 failed (kandydat). Przypadki (a), (b), (c): panel = silnik dla składnika „Cywilizacja”, „Zdrowie” (macierz), premii trudności i łącznego wzrostu; dla (c) składnik = 0 i klucz = null; plus asercje okablowania w cityPanel.ts.
- Mutacja (cofnięcie wywołania helpera do `rawCivKeyForGrowth` w cityPanel.ts): test czerwony (`1 failed`, asercja okablowania). Plik przywrócony i zweryfikowany `cmp`.
- Baza: nowy test nie kompiluje się (brak modułu helpera), a przy surowym kluczu składnik dla (c) = 3 zamiast 0 (zmierzone).
- `npx tsc --noEmit`: jedyny błąd to znany przedistniejący `src/ui/eventViewport.ts(38,24)` TS2488.
- Bramki referencyjne (kandydat): logic-test rc=0, tech-tree-test rc=0, research-test 33/0, unit-replace-test rc=0, combat-test rc=0.
- Testy wzrostu/csneutral (kandydat): population-growth-citystate-neutral-test rc=0, population-growth-v85-test 86/0, population-growth-v85-bonus-test rc=0, growth-difficulty-bonus-ai-inverse-test 31/0, city-growth-percent-rounding-parity-test 16/0, city-badge-growth-percent-test 38/0.
- Dwa testy czerwone TAK SAMO na bazie i na kandydacie (przedistniejące, nie wynikają z tej zmiany): `city-panel-growth-pace-reason-test` (esbuild: brak loadera dla .webp, 6 błędów), `city-panel-growth-percent-separator-test` (1 FAIL: „znaleziono blok sekcji WZROST% — składniki w buildRacjeWzrostDetailCard”). Potwierdzone uruchomieniem na pliku bazowym cityPanel.ts.
- Pomiar na żywo / przeglądarka: NIE WYKONANO (test czysto logiczny, bez suwaków; zasada testowania na maksimum nie dotyczy — brak ustawień do przestawiania).

## BLOKADY
- brak

## UWAGI-DLA-ORKIESTRATORA
1. `cfg.humanOwnerIds` NIE jest przekazywane do `configureCityPanel` w main.ts (brak w wywołaniach ~35945 i ~51158). Panel używa więc fallbacku `[0]` (jak już wcześniej dla `isHumanOwner`). Dla pojedynczego gracza to działa; drugi fotel człowieka w hot-seat nie jest tu uwzględniony. Poprawka wymaga zmiany main.ts (poza allowlistą) — do osobnego tematu, jeśli potrzebne.
2. Poza zakresem nie sprawdzono: `turn-economy.ts` (~2482, ~3216) liczy `computeGrowthPercentV85` dla podglądów — NIE ZBADANO, czy te podglądy używają surowego klucza dla rywali tej samej cywilizacji.
3. Dwa przedistniejące czerwone testy paneli miasta (pace-reason: loader webp; percent-separator: sekcja WZROST%) — kandydaty na dług testowy.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) — weryfikacja zmiany i testu na kandydacie, bramki jak wyżej.
DEPLOY/PUSH: NIE WYKONANO
