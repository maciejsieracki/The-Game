STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FIRST-STRIKE-STOP-HINT-Q1
GOAL: oznaczenie „Cios w następnej turze” przy jednostce zatrzymanej przez regułę pierwszego zbliżenia; zero zmiany wyników bitew (Q113=B)
ZMIANY/COMMIT: runda 2/5, baza 08d15066b. Zmieniono gra/src/battle/battleScene.ts (hook _noteStrikeNextTurn dostaje pick(): oznaczenie tylko gdy jest cel do ciosu, jednostka żywa i nierozbita; 4 miejsca wywołania przekazują pick) oraz gra/tools/battle-first-strike-stop-hint-test.cjs (regex zaktualizowane; nowe H2c: straż pick(); mutacja usuwa straż -> FAIL). Brak zmian w logice walki, kolejności, MP, ciosach.
TESTY:
- battle-first-strike-stop-hint-test.cjs: 9 pass / 0 fail; mutacja (bez !pick()) -> FAIL
- tsc --noEmit: tylko przedistniejący błąd eventViewport.ts:38
- logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test passed
- battle-skip-equals-auto-resolve-test: 42 ok, 0 fail
- Pick-helpery (_cavAdjacentNonSpear, _pickAdjacentTargetByPriority, _priorityScore, _cavPriority) przeczytane: brak przypisań do stanu. Nie zmierzono dynamicznie.
- NIE ZMIERZONO: tabela IDENTYCZNE wyników (AUTO/instant/ręczny, >=20 ziaren, 12 testów battle-* baza vs kandydat).
- NIE ZMIERZONO: dowód wizualny KROK 5 (zrzuty Chromium 1920x1080 dpr 2 PRZED/PO zatrzymaniu i PO ciosie). Bez tego temat wizualny NIE jest zamknięty.
BLOKADY: (1) brak zrzutów z żywej przeglądarki (KROK 5, twardy); (2) brak tabeli IDENTYCZNE (KROK 3); (3) symetria i tryb ręczny (KROK 4) tylko strukturalnie. Log bitwy: wpis log.push pozostał (battle-skip-equals-auto-resolve przechodzi); nie zbadano, czy inne bramki hashują log.
RUNDY: 2/5
NASTĘPNY KROK: runda 3 - zrzuty Chromium (scena 1 na 1, PRZED/PO/PO ciosie), tabela IDENTYCZNE przed/po, 12 testów battle-*.
DEPLOY/PUSH: NIE WYKONANO
