# R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1
GOAL: gdy hamulec zerowego Zaufania dojrzał, silniejszy jest gracz i słabsza AI (Normalny/Trudny, Epoka Brązu+) — gracz walczy z inną cywilizacją → słabsza AI wypowiada wojnę graczowi („nóż w plecy”), z powodem w karcie zdarzeń; poza tym zachowanie bez zmian.
BAZA: 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 (origin/main)
ZMIANY/COMMIT: patrz sekcja „Pliki” (commit po tym raporcie, SHA w polu sha wyniku)

## Pliki
- gra/src/game/diplomacy-knife-in-back.ts (nowy): czysta funkcja `decideKnifeInBack` (kody powodu: off, not-player-stronger, counter-immature, difficulty, era, no-player-war, ok).
- gra/data/diplomacy-knife-in-back-params.json (nowy): wlaczone=true, poziomyTrudnosciAi=["normal","hard"], epokaMinimalnaAi=2.
- gra/src/main.ts: import; nowa funkcja `diploKnifeInBackAllowed` (difficulty = effectiveGameDifficultyForOwner(AI), epoka = empireEpochForOwner(AI), wojny gracza z innymi = countActiveWarsForOwnerExcludingBarbarians(gracz), counterMature = true po przejściu przez `counter >= nPair`); w processDiploCrisisQueue zamiast `if (!outcome.mayDeclare) continue;` gałąź „nóż w plecy" (declarer = słabsza AI, victim = gracz) przechodzi dalej przez te same skutki co wojna z progu i bramki R1/R2 (diploCrisisWarGateBlocked); powód w karcie zdarzeń „Nóż w plecy: zerowe Zaufanie, wojna na innym froncie"; komunikat dla gracza przy wypowiedzeniu.
- gra/tools/diplo-knife-in-back-test.cjs (nowy): macierz 108 komórek (trudność × epoka × wojny gracza × silniejszy × dojrzały) + powody + parametry z JSON — 119 pass / 0 fail.
- gra/tools/diplo-tick-war-brake-test.cjs: jeden asercja źródłowa zaktualizowana do nowej struktury (`if (!outcome.mayDeclare) continue;` zastąpione gałęzią knife) — 51/0.
- docs/encyklopedia/pojecia/wypowiedzenie-wojny.md: punkt „Nóż w plecy" w sekcji hamulca.
- gra/src/data/wikiBundle.json: regenerowany `node tools/bundle-wiki-for-game.cjs` (22 rozdz., 185 haseł).

## Założenia (do korekty właściciela)
- Z1 „gracz prowadzi wojnę z kimś innym" = aktywna wojna gracza z inną niż AI cywilizacją, bez barbarzyńców (countActiveWarsForOwnerExcludingBarbarians); para AI–gracz nie jest w wojnie w tym miejscu kolejki.
- Z2 epoka AI ≥ 2 (WAR_ERA_BRONZE, wartość w JSON).
- Z3 poziom = trudność tej AI (effectiveGameDifficultyForOwner); Łatwy bez zmian.
- Z4 warunki zerowego Zaufania i licznik N bez zmian (istniejący warunek counter ≥ nPair).
- Z5 AI↔AI i przypadki bez wojny gracza: bez zmian (kolejka pomija parę).
- Z6 ostrzeżenie dla gracza (opcjonalne) NIE wdrożone w tej rundzie — poza zakresem minimum; do decyzji.
- Z7 po wypowiedzeniu przez AI zarejestrowane jak wojna z progu (zarejestrujWypowiedzenie 'hamulec', bez flagi agresora, bez kary Wiarygodności).

## Testy
- node tools/diplo-knife-in-back-test.cjs → 119 pass / 0 fail (ZMIERZONE).
- node tools/diplo-war-declare-zero-trust-test.cjs → 45 OK / 0 FAIL (ZMIERZONE).
- node tools/diplo-tick-war-brake-test.cjs → 51 pass / 0 fail (po aktualizacji jednej asercji źródłowej; przed aktualizacją 50/1 — jedyna czerwona asercja to ta sama zmiana kodu).
- node tools/diplomacy-zero-trust-unit-test.cjs → PASS=44 FAIL=0 (ZMIERZONE).
- node tools/wiki-rules-text-guard-test.cjs → GREEN 18 PASS / 0 FAIL (ZMIERZONE, po regeneracji wikiBundle).
- Bramki referencyjne: logic-test LOGIC OK 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test „All sanity checks passed" (ZMIERZONE).
- tsc --noEmit: tylko znany przedistniejący błąd src/ui/eventViewport.ts:38 (ZMIERZONE).
- NIE_ZMIERZONO: diplomacy 148/0, ai-test 296/0 (nie uruchomione w tej rundzie); test mutacji (usunięcie warunku wojny gracza) NIE wykonany jako mutacja na kodzie — macierz sama zawiera przypadek „brak wojny gracza" (oczekiwane false), więc taka mutacja powinna czerwienić test; NIE potwierdzone uruchomieniem.
- NIE_ZMIERZONO: test end-to-end w harnessie gry (processDiploCrisisQueue z prawdziwym stanem) — wpięcie sprawdzone wyłącznie testem źródłowym i typami; zalecane harness po stronie FC.

## Granice
- Nie użyto npm run build/dev; `npm ci --ignore-scripts` w worktree; brak git add -A; brak push; podpis commitu nie zmieniany.
- Dane dla testów zapisywane nie były (brak PNG/evidence).

## BLOKADY
- brak (poza NIE_ZMIERZONO powyżej).

RUNDY: 1/5
NASTĘPNY KROK: FC (Sonnet) — przegląd diffu gałęzi knife w processDiploCrisisQueue, wykonanie testów harnessu gry, decyzja o ostrzeżeniu (Z6).
DEPLOY/PUSH: NIE WYKONANO
