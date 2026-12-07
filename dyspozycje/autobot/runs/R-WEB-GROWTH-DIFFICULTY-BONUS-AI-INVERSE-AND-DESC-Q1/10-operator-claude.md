STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-GROWTH-DIFFICULTY-BONUS-AI-INVERSE-AND-DESC-Q1
GOAL: runda 2/5 (dopisek DECYZJA Q103=B, 2026-12-07): premia trudności wzrostu dla WSZYSTKICH cywilizacji AI (także rywal tej samej cywilizacji co gracz i miasto-państwo tego samego typu), AI Łatwy 0 / Normalny +1 / Trudny +2 p.p., gracz bez zmian; panel miasta nie nazywa premii AI „Trudność gracza”.
BAZA: 7231e192aa4dab4baa84c9611f167ac9ea172c6d (origin/main r1 FC PASS-WITH-NOTES, GROWTHAI-r1-fc 6760902f6), worktree --detach.
UWAGA O DISPATCHU: dispatch wskazuje plik 00-dispatch-DODATEK-claude.md; NIE istnieje w gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (git ls-tree: tylko 00-dispatch.md, 10/30/50). Pracowałem wg DOPISKU RUNDA 2 w 00-dispatch.md. Brak pliku nie zablokował pracy.

ZMIANY-COMMIT:
- gra/src/game/population-growth-v85.ts: nowe pole GrowthPercentInput.difficultyCivKey (klucz cywilizacji tylko do premii trudności AI; brak = civKey). computeGrowthPercentV85 liczy trudnoscGracza z difficultyCivKey. applyPostCentralPopulationGrowth dostaje opcjonalne difficultyCivByOwnerId (mapa NIEzneutralizowana), a gdy brak -- ownerCivByOwnerId. Zmiana dotyczy tylko składnika trudności; civKey/cywilizacja/epoka i neutralizacja Q52 bez zmian.
- gra/src/game/turn-economy.ts (dwa miejsca: podgląd i wynik tury): difficultyCivKey = ownerCivByOwnerId.get(owner) (surowa mapa wejściowa; growthCivByOwner zostaje dla civKey).
- gra/src/main.ts (applyPostCentralPopulationGrowth, realna ścieżka wzrostu): difficultyCivByOwnerId: ownerCivMap (surowa), obok ownerCivByOwnerId: growthCivMap (zneutralizowana). Bez tej zmiany rywal tej samej cywilizacji i miasto-państwo tego samego typu dostawałyby 0 (klucz zdejmowany przez growthCivMapForSameTypeRivals).
- gra/src/ui/cityPanel.ts: nowa funkcja trudnoscRowLabel(city): dla właściciela człowieka „Trudność gracza”, dla AI „Premia trudności (AI)”; użyta w panelu WZROST (renderMagazyn) i w karcie składników (buildRacjeWzrostDetailCard). Allowlista r2 (cityPanel.ts) zgodna z dispatchem.
- gra/tools/growth-difficulty-bonus-ai-inverse-test.cjs: +10 asercji (rywal tej samej cywilizacji Hard +2 / Normal +1 / Easy 0; miasto-państwo tego samego typu +2; inna cywilizacja +2; gracz 0; barbarzyńca bez wpisu 0; wsteczna zgodność bez difficultyCivKey = 0). Asercje ścieżki produkcyjnej rywala realizowane przez growthCivMapForSameTypeRivals + computeGrowthPercentV85 z parą (civKey zneutralizowany, difficultyCivKey surowy) -- dokładnie wzorzec z main.ts.
- gra/tools/population-growth-citystate-neutral-test.cjs: 2 asercje zmienione z „równe” na „różnica = +2 p.p.” (podgląd i wynik tury, silnik prawdziwy, Trudny, tempo wysokie). Powód: miasto-państwo tego samego typu dostaje teraz premię trudności AI (Q103=B); neutralność premii cywilizacji/epoki zachowana (asercja „pForeign !== pNeutral” nietknięta). Osłabienia NIE ma: test nadal sprawdza, że różnica to dokładnie premia trudności.
- Opisy w kreatorze (ui-params.json descs, newGameFlow.ts) NIE zmienione: sprawdzone, już zgodne z regułą Q103 (Łatwy: gracz +2%, AI bez premii; Normalny: gracz i AI +1%; Trudny: gracz bez premii, AI +2%) i bez zastrzeżenia o wyjątkach. Wiki/poradnik: grep po frazach premii nie znalazł tekstów do zmiany (wikiBundle nie zawiera tych zdań).

TESTY (katalog gra/, Node, bez npm run build/dev):
- npm ci --ignore-scripts: EXIT 0
- npx tsc --noEmit: EXIT 0, 0 linii wyjścia
- growth-difficulty-bonus-ai-inverse-test.cjs: 31 passed, 0 failed (r1: 21/0)
- MUTACJA (kopia logiki z difficultyCivKey = civKey, czyli stara ścieżka neutralna): 28 passed, 3 failed -> test wykrywa regresję; przywrócono plik, 31/0.
- population-growth-citystate-neutral-test.cjs: EXIT 0 (po korekcie 2 oczekiwań, patrz ZMIANY)
- population-growth-v85-bonus-test.cjs: 72 pass, 0 fail
- difficulty-desc-no-unit-cost-test.cjs: 14 ok, 0 FAIL
- wiki-rules-text-guard-test.cjs: 18 PASS, 3 PASS, 0 FAIL
- logic-test.cjs: LOGIC OK (213/213)
- tech-tree-test.cjs: 20 pass, 0 fail
- research-test.cjs: 33/33
- unit-replace-test.cjs: 21/21
- combat-test.cjs: 6/6
- civ-matrix-difficulty-test.cjs: 64 passed, 6 failed -- TE SAME 6 przedistniejących asercji co w r1 (production Easy/Normal/Hard, production Normal total = pure consumer, hotseat human owner 7, AI owner outside human seats; przyczyna: tempo x1,5 vs oczekiwania x1,0). Nie pogorszono, nie naprawiano (dług testowy poza zakresem).
- git diff --check: czysto.
- Maksimum testów: difficulty Trudny (test rywali/miast-państw) i tempo wysokie (silnik prawdziwy); dla testów czystej funkcji poziom ustawiony per asercja (easy/normal/hard), więc wszystkie trzy poziomy pokryte.

POMIARY:
- Pomiar skutku 2 ziarna x 40 tur AI Łatwy/Normalny/Trudny: NIE ZMIERZONO. Brak gotowego headless runnera pod ten pomiar w tej rundzie; mechanizm pokryty testami produkcyjnymi (silnik prawdziwy, previewCityEconomy/advanceCityEconomy).
- Etykieta w panelu miasta dla AI: zmiana kodu zrobiona, ale wizualnie w przeglądarce NIE ZMIERZONO.

BLOKADY:
- Brak pliku 00-dispatch-DODATEK-claude.md (patrz UWAGA O DISPATCHU) -- nie blokuje.
- Założenie (do weryfikacji FC): barbarzyńcy i nieznane typy nie mają wpisu w ownerCivMap (main.ts ~44349), więc difficultyCivKey = null -> 0. Nie sprawdzono każdego miejsca wpisu do aiOwnerCivMap; test barbarzyńcy opiera się na braku wpisu.
- Otwarte pytanie do właściciela (nie rozstrzygam): czy premia trudności ma dotyczyć także innych nieznanych typów (poza listą civilizations w population-growth-civ-bonuses.json) -- obecnie 0.

RUNDY: 2/5
NASTĘPNY KROK: Evaluator (SONNET) -> Obrona/FC; integracja dopiero po FC (nie integrować tu).
DEPLOY/PUSH: NIE WYKONANO
