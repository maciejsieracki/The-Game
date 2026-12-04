# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Operator, runda 4/5 (Sonnet)

STATUS: PASS-WITH-NOTES (przyczyna ustalona i zmierzona; werdykt: ZAMIERZONE z kandydatem ABC; zero zmian w grze)
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: wskazać, która gałąź planisty AI sprawia, że w ziarnie 4242 T5 jednostka AI przy pustej stolicy gracza (dystans 1, wojna) nie dostaje rozkazu przejęcia, i rozstrzygnąć błąd/zamierzone.
BAZA: 0381db0230ab62d559a94945d6c97ee549f9a51d

## ZMIANY/COMMIT
- 2a6f0137c: `gra/tools/ai-war-noattack-r4-patch-bundle.cjs` (nowy; nakładka na r3-patch-bundle; haki TYLKO ODCZYTOWE w KOPII bundla poza repo: `__dbgPhaseLog` = rozkazy jednostek `civtest*` po każdej fazie decideAITurn [core, applyHomeWarPriorities, applyArmySeeksEnemyArmy, applySiegeRelief] + stan bramki 4b i kampanii wodza; `__dbgPushLog` = numery linii bundla każdego `commands.push` rozkazu move/attack dla `civtest*` — stos wywołań), `ai-war-noattack-diag-live.cjs` (zapis phaseLog/pushLog), dane `data/r4-scen-4242.json`, `data/r4-scen-777.json`.
- Raport: ten plik. Zero zmian `gra/src`, `gra/data`, WERSJE.md, gra-robocza. Bundle: `test-hook-setcitylimit-live-bundle.cjs` (esbuild z repo) do `/tmp/ainoatk-r4` (poza repo), potem patch r4. Zero `npm run build`.
- Poziom maksymalny jak w r2/r3 (harness: Trudny, koszty jednostek Wysoki, kultura/dyplomacja/barbarzyńcy trudni, rzeki Dużo, 14 typów cywilizacji); mapa „Mała”/9 rywali — jak w r2 (maksimum wg harnessu).

## (1) GAŁĄŹ PLANISTY (plik:linia, baza 0381db023) — ZMIERZONE
Ziarno 4242, T3–T8: WSZYSTKIE rozkazy jednostek `civtest-*` pochodzą z jednej linii: `appendAiGeneralCampaignOrders` -> pętla `recruiting/gathering` (`gra/src/game/ai.ts:5617-5631`, `commands.push` ruchu ku wodzowi/punktowi zbiórki, bundle linia 202589). Wywołanie: `ai.ts:4258-4261` — `if (appendAiGeneralCampaignOrders(...)) return commands;` (komentarz „Active leader campaign owns this turn's military orders”) kończy `decideAITurnCore` PRZED krokiem 4 (pętla jednostek z gałęziami 4b: atak na sąsiedniego wroga ai.ts:4697-4705 i wejście w sąsiednie miasto `targetCityId` ai.ts:4736-4750). Stan kampanii z logu: T3–T4 `stage=recruiting` (wódz brak, rally (47,41)), T5–T8 `stage=gathering` (wódz `rec_6_city3_…`, rally (47,41)), `tgtOwner=0` (cel = gracz), więc `aiCanEngageOwner` przepuszcza (ai.ts:5600) i kampania przejmuje rozkazy.
Efekt (4242): T4 core: 2x move ku wodzowi (59,37)/(62,35); T5 core: move (59,38)/(62,35) BEZ `targetCityId` — dokładnie obserwacja r3. Jednostka przy dystansie 1 od pustej stolicy (bramka 4b: miasto widoczne, `canEngage=true`, dystans 1) nigdy nie dociera do gałęzi 4b, bo pętli nie ma. T6–T8 jednostki odchodzą na północ ku wodzowi (dist 3, 5).
Wyjątek T4: w fazie `applyArmySeeksEnemyArmy` (po core) AI dostaje rozkaz `attack` na sąsiednią jednostkę gracza (final T4: attack) — to jedyny rozkaz ofensywny w trakcie zbiórki; przejęcia PUSTEGO miasta ta nakładka nie obejmuje.

## (2) KONTROLA — ten sam scenariusz, ziarno 777 (zmierzone; `r4-scen-777.json`)
`camp=null` (brak kampanii wodza) -> pętla 4b działa: T3 move `targetCityId=city0` (stos 202147 = ścieżka warAllIn/4b), T4 2x `attack` (202021), T5 2x `move` na (83,18) z `targetCityId=city0` (202034) -> `capOwner=1`, `meCities=0`, T6 gameOver (harness zatrzymał tury: „endTurn zawieszony” = koniec gry, jak w r3). Ścieżka przejęcia przez AI DZIAŁA, gdy kampania wodza nie przejmuje rozkazów.
Kontrola „gracz wchodzi w puste miasto AI”: NIE ZMIERZONO na żywo (wymaga haka w `main.ts`; poza zakresem zmian, bo werdykt nie wymaga naprawy). Z kodu (r3): wejście ruchem przejmuje (`tryAutoCaptureEmptyCityAt`, main.ts:16572/50128/50644) — parytet reguły silnika istnieje; różnica dotyczy WYŁĄCZNIE planisty AI w trakcie kampanii.
Uzupełnienie tur: 4242 T3–T8 (tabela wyżej), 777 T3–T5 (potem koniec gry). 4242 T10–T12 NIE ZMIERZONO (po T8 jednostki scenariusza poza zasięgiem, cel = brak; w r3 T6–T10: 0 ataków). Oferty handlowe: odrzucanie automatyczne w harnessie (r3), w tych przebiegach nie blokowały tury.

## (3) WERDYKT: ZAMIERZONE (projekt kampanii wodza), nie błąd „AI przestaje atakować po T3”
- Hipoteza z dispatchu „AI atakuje tylko w T3 i potem przestaje mimo wojny” NIE potwierdzona w żadnym ziarnie: 777 — ataki T4, przejęcie T5; 4242 — atak T4 (zabój obrońcy), potem brak celu w zasięgu.
- Brak przejęcia pustej stolicy w 4242 T5 = skutek kampanii wodza w etapie zbiórki (komentarz projektowy ai.ts:4258: kampania „owns this turn's military orders”), wzmocniony ARTEFAKTEM SCENOGRAFII: `addUnit` stawia jednostki AI na sztucznie bliskim dystansie od stolicy gracza w T3, gdy kampania właśnie się zbiera; w grze naturalnej kampania zbiera się przy wodzu/rally w domu, a jednostki AI nie stoją przy stolicy gracza w etapie zbiórki. Naturalnej wojny AI↔gracz nie zaobserwowano do T17–T21 (r1–r3), więc częstość tej sytuacji w grze NIE ZMIERZONA.
- Dlatego bez naprawy: zmiana (np. „jednostka przy pustym wrogim mieście przejmuje je także podczas zbiórki”) to zmiana zachowania AI/balansu wymagająca decyzji właściciela, a nie udowodniony błąd.
- UWAGA-DLA-ORKIESTRATORA: kandydat pytania ABC (po turnieju C-018, język skutków dla gry): „W trakcie zbierania armii wokół wodza AI ignoruje puste miasto wroga, obok którego stoi (przejmuje je dopiero w marszu). Czy AI ma przejmować takie miasto od razu?” Szacunek pracy: minimalna zmiana w gałęzi zbiórki (ai.ts ~5617: pominąć jednostkę, jeśli sąsiaduje z pustym miastem wroga dostępnym do wejścia, i wydać `move` z `targetCityId`) + test jednostkowy decideAITurn (stan 4242 T5). Nie rozpoczynam bez decyzji.

## TESTY (surowe wyjście, baza = tip kodu gry, zero zmian gra/src)
`tsc --noEmit` exit 0; `ai-test` 297 passed, 0 failed; `logic-test` LOGIC OK (213/213); `tech-tree-test` 20 pass, 0 fail; `research-test` PASSED 33 / FAILED 0; `unit-replace-test` 21/21; `combat-test` 6/6 pass; `unit-power-test` 6 pass, 0 fail.

## BLOKADY
Brak. NIE ZMIERZONO: kontrola „gracz w puste miasto AI” na żywo; częstość zbiórki kampanii przy wrogim mieście w grze naturalnej; 4242 T10–T12.

## RUNDY
4/5.

## NASTĘPNY KROK
Evaluator/FC: ocena werdyktu ZAMIERZONE + dowód (phaseLog/pushLog w `data/r4-scen-*.json`). Jeśli właściciel zechce zmiany zachowania — osobne pytanie ABC (kandydat wyżej) i osobny temat.

DEPLOY/PUSH: NIE WYKONANO
