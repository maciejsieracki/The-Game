STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-CITYSTATE-NEUTRAL-GROWTH-PREVIEW-Q1
GOAL: po FALI 956 podglad wzrostu (prognoza AI i podglady ekonomii miast) dla miast-panstw tego samego typu co gracz liczyc tak jak realny wzrost (growthCivMapForSameTypeRivals), a nie z ownerCivMap.
BAZA: 63eb95cce910b7fe304a3b366c0d98d4d0d3a789 (origin/main)

ZMIERZONO (rozjazd istnieje):
| miejsce | sciezka | civKey wzrostu przed zmiana | ta sama cywilizacja wzrostu jak realna? |
|---|---|---|---|
| gra/src/game/turn-economy.ts:2478 (previewCityEconomy, computeGrowthPercentV85) | prognoza/podglad | ownerCivByOwnerId (ownerCivMap) | NIE (przed) -> TAK (po zmianie, linia 2493) |
| gra/src/game/turn-economy.ts:3207 (advanceCityEconomy, perCity.wzrostProcent) | wynik tury, pole podgladu | ownerCivKey | NIE (przed) -> TAK (po zmianie, linia 3225) |
| gra/src/main.ts:46021 (naliczenie wzrostu, computeGrowth) | rzeczywisty wzrost | growthCivMap | TAK (wzorzec) |
| gra/src/main.ts:7915, 23477, 23697, 23912, 24019, 24131 (wywolania previewCityEconomy: AI NNS, bramka, panele) | przez previewCityEconomy | dziedziczy poprawke turn-economy.ts | po zmianie TAK |

Uwaga: wiekszosc wywolan previewCityEconomy przekazuje humanOwnerIds (humanSeats.humanOwnerIds); w 23697 i 23912 nie zweryfikowano tego recznie (w oknie 22 linii brak), domyslnie [0].

ZMIANA (minimalny diff, bez zmiany wartosci balansu w gra/data):
- gra/src/game/turn-economy.ts: import growthCivMapForSameTypeRivals; w previewCityEconomy (linia 2211) i advanceCityEconomy (linia 2704) jedna mapa growthCivByOwner; civKey obu computeGrowthPercentV85 czyta z niej (linie 2493, 3225). Wlasne miasta gracza, szczescie i pozostale uzycia ownerCivMap bez zmian.
- gra/tools/population-growth-citystate-neutral-test.cjs: nowa sekcja okablowania (4 asercje) dla turn-economy.ts. Te asercje nie istnieja w bazie 63eb95cce (grep: 0 trafien), wiec na bazie sa czerwone.

TESTY (surowe wyniki):
- tsc --noEmit (gra/): exit 0, 0 linii bledow
- population-growth-citystate-neutral-test.cjs: 20 pass, 0 fail (exit 0)
- population-growth-v85-test.cjs: 86 passed, 0 failed
- population-growth-v85-bonus-test.cjs: 71 pass, 0 fail
- civ-bonusy-test.cjs: 56 passed, 0 failed
- logic-test.cjs: LOGIC OK (213/213)
- tech-tree-test.cjs: 20 pass, 0 fail
- research-test.cjs: PASSED 33 / FAILED 0
- unit-replace-test.cjs: 21/21; unit-replace-full-cost 40/0; unit-replace-archer-slinger 51/0; unit-replace-multitype-walk 25/0; unit-replace-promotion-table PASS; ai-unit-replace-same-rules 45/0
- combat-test: All sanity checks passed; army-hunger-combat 13/0; pr141-combat-offense 75/0; pr141-combat-defense-behavior 59 pass; pr141-matrix-only 36/0; pr141-g1 PASS
- unit-power-test 6/0; unit-power-sort 13/0
- unit-replace-army-multi-select: test uruchomiony, Chromium/live NIE_ZMIERZONO (brak playwright/jsdom)

NIE_ZMIERZONO / BRAKI:
- Test NIE jest behawioralnym dowodem, ze prognoza = realny wzrost: bundlowanie turn-economy wymaga pelnego zestawu danych gry. Dowod tylko okablowania zrodla. Dowod mutacyjny (prognoza vs realny wzrost, gracz-Egipcjanin) NIE wykonany.
- Pomiar zywy (ziarno, tury, poziom Trudny / koszty Wysoki / civTypesCount=14) NIE wykonany.
- Test czerwony na osobnym checkoutcie bazy NIE uruchomiony; czerwonosc stwierdzona przez grep (0 trafien asercji w 63eb95cce).

BLOKADY: brak poza powyzszym NIE_ZMIERZONO.
RUNDY: 1/5 (ostatni werdykt: brak; Operator)
NASTEPNY KROK: Evaluator: sprawdzic diff turn-economy.ts (import, 2 mapy, 2 miejsca civKey) oraz decyzje o behawioralnym tescie previewCityEconomy na danych gry; Final Control po PASS.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- gra/node_modules zainstalowany lokalnie w worktree (npm ci --ignore-scripts); nie wchodzi do repo (ignorowany).
- Pliki generowane przez test okablowania (gra/tools/.population-growth-citystate-neutral-*) - orkiestrator/FC powinien sprawdzic, czy sa ignorowane przez .gitignore.
