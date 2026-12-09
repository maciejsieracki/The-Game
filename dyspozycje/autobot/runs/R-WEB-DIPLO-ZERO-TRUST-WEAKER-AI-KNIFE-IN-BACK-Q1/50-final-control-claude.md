STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1
GOAL: Słabsza AI (Normalny/Trudny, od Epoki Brązu) z zerowym Zaufaniem wypowiada wojnę graczowi, gdy gracz walczy z inną cywilizacją; reszta bez zmian.
ZMIANY/COMMIT: kandydat 8e640ec6d7a40a633e3085be8b06e7321ff9ef09; baza 208e3dc387505ff1fc4bd6477eb29a2f3e23d030 jest przodkiem (merge-base --is-ancestor: tak). diff --stat: 10 plików, +319/-15, wszystko w allowliście (nowy diplomacy-knife-in-back.ts, parametry JSON, main.ts tylko processDiploCrisisQueue + pomocnicze, wikiBundle.json, encyklopedia, testy, raporty). Brak zmian w bitwie, limitach R1/R2 ani AI↔AI.

OCENA ZARZUTÓW (bez etykiet ról):
1. Regresja main-guard (asercja D7): rozwiązane (ODDAL). Własny przebieg: 41 pass / 0 fail.
2. Brak testu wykonawczego wpięcia: ODDAL (uwaga). Domknięcie main.ts nie jest wywoływalne jednostkowo; kontrakty źródłowe + mutacje to konwencja projektu. Własna mutacja: playerWarsWithOthers: countKnifeWarsForPlayer(...) -> 1 w main.ts czerwieni main-guard (39/2) i tick-brake (50/1); po przywróceniu zielone. counterMature=true uzasadnione (wywołanie wyłącznie z pętli po dojrzałych parach).
3. Asercja źródłowa tick-brake: rozwiązane (ODDAL); wymaga napisów wpięcia, potwierdzone mutacją wyżej.
4. Rebelianci: założenie obalone i naprawione (countKnifeWarsForPlayer wyklucza AI, barbarzyńców -1 i REBEL_FACTION_OWNER_ID -99). Ostrzeżenie Z6 niewdrożone — dopuszczone dispatchem.

TESTY (własne, surowe wyniki, kandydat 8e640ec6d):
tsc --noEmit: tylko znany błąd eventViewport.ts:38.
main-guard 41/0; tick-brake 51/0; tick-brake-mutation 17/0; knife-in-back 119/0; war-declare-zero-trust 45/0; zero-trust-unit 44/0; diplomacy-test 149/0; ai-test 297/0; save-zero-trust-roundtrip 11/0; wiki-rules-text-guard 18 PASS/0 FAIL.
5 bramek referencyjnych: logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6.
Przejrzany diff main.ts: kolejność bramek zachowana (isPeaceLockedBetween, R1/R2 diploCrisisWarGateBlocked po wyborze deklarującego), tekst zdarzenia i komunikat „Nóż w plecy”, licznik kryzysu czyszczony jak dotąd.

BLOKADY: brak.
NOTATKI: NIE ZMIERZONO na żywo: pełny przebieg deklaracji AI (karta zdarzeń, komunikat), zapis/wczytanie licznika w scenariuszu noża, wykonanie domknięcia main.ts. Ostrzeżenie dla gracza (Z6) niewdrożone. ZAŁOŻENIA właściciela (wojna gracza z inną cywilizacją bez barbarzyńców/rebeliantów/tej AI; Brąz = epoka AI >= 2) do korekty. Poziom maksymalny: Trudny, najwyższa epoka w macierzy; brak dodatkowych suwaków tej reguły.
UWAGI-DLA-ORKIESTRATORA: dysk spadł do 0 MB wolnego w trakcie pracy (usunąłem tylko własny gra/node_modules w worktree).
RUNDY: 2/5 (FC po obronie r2)
NASTĘPNY KROK: integracja orkiestratora (sprawdzić merge-base i diff --stat), potem READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
