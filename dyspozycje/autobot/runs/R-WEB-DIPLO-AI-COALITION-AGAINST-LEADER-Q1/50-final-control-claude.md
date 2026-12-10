STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: AI tworzy koalicje przeciw graczowi-liderowi (ALLY3, Q116=B): tick, sojusz koalicyjny, ostrzezenie, wypowiedzenie wojny, rozpad, zapis.
ZMIANY/COMMIT: kandydat ca94c35bfc71e3292b5acaac97c114e889f217d6; `git merge-base --is-ancestor 9643c6ee7 ca94c35bf` = TAK. diff --stat vs baza: 11 plikow, +464/-45 (gra/src/game/diplomacy-coalition.ts, main.ts +117, save.ts +3, params JSON, tools/diplomacy-coalition-test.cjs, wiki-rules-text-guard-test, wikiBundle.json, 2 dokumenty docs, raporty runs/<ID>). Wszystko w allowliscie; zero zmian ALLYCAP/ALLYLIMIT/ALLY2/progow sojuszu zwyklego.
TESTY (wlasne, na ca94c35bf, npm ci --ignore-scripts w worktree):
- tsc --noEmit: jedyny blad eventViewport.ts:38 (dozwolony).
- 5 bramek referencyjnych: logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6.
- diplomacy-coalition-test 28 PASS/0 FAIL; diplomacy-test 149/0; ai-test 297/0; diplo-shared-war-cap 24/0; diplo-shared-war-limit-exempt 26/0; diplomacy-war-limit-unit 57/0; alliance-war-call-saveload 7/0; shared-war-memory 674/0; wiki-rules-text-guard 23 fraz PASS, 0 FAIL.
- Wlasne mutanty: oknoWojenTur-1 (wojna w t39) -> 26 PASS/2 FAIL (wykryty); usuniecie sprawdzenia (a) lidera w trwajacej koalicji -> 27/1 FAIL (wykryty). Pliki przywrocone, 28/0.
OCENA ZARZUTOW (bez etykiet rol):
1 granica R1: NAPRAWIONY (mutant wykryty).
2 brak testu zachowania glue tickDiploCoalition w main.ts: ODDAL jako uwage. Logika planu ticka (planCoalitionTick: tworzenie, ostrzezenie, wypowiedzenie, rozpad, sojusze, round-trip stanu) jest testowana zachowaniowo na module czystym; glue main.ts (budowa kandydatow, mapowanie epoki/trudnosci, wykonanie skutkow) pokryty tylko strazą wiringu i tsc. main.ts nie jest ladowalny w node. Pomiar live K6 NIE ZMIERZONO (zgodnie z dispatchem: osobny temat).
3 "zerowe stosunki" = brak aktywnych umow z graczem: ODDAL jako uwage/zalozenie inzynierskie (typ Relation nie ma pola liczbowego; zaufanie>0 i tak wyklucza uczestnika, wojna/pokoj/sojusz sa osobnymi warunkami).
4 trwajaca koalicja bez ponownej oceny (a)/(c): NAPRAWIONY (kod + test + mutant).
5 ALLYCAP pominiety (G.4, zgodnie z dispatchem) - odrzucone; pamiec ALLY2 po wojnie koalicyjnej NIE ZMIERZONO - uwaga.
6 hot-seat (ME() i globalny stan): ODDAL jako uwage. Istniejacy kod kryzysu (processDiploCrisisQueue -> diploBrakeCrisisStep(ME(), oid), main.ts ~27707) uzywa tego samego wzorca ME(), wiec nie jest to regresja; zachowanie koalicji w hot-seat NIE ZMIERZONO.
BLOKADY: brak blokujacych. Nie zmierzono: live K6, hot-seat, zapis pamieci ALLY2 po wojnie koalicyjnej, test zachowania glue main.ts.
RUNDY: FC po 3/5 rundach Operatora + 1 obronie.
NASTEPNY KROK: integracja orkiestratora (ca94c35bf -> main), potem osobny temat pomiaru K6 (maks. trudnosc Trudny, epoka Zelazo, hot-seat, pamiec ALLY2); opcjonalnie test integracyjny glue.
UWAGI-DLA-ORKIESTRATORA: kandydaci tematow pomiarowych: K6 live, hot-seat koalicji, pamiec wspolnej wojny po koalicji.
DEPLOY/PUSH: NIE WYKONANO
