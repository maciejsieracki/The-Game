STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1
GOAL: test kontroli zbiórki (Q57=C) ma domykać każdy zarzut Evaluatora; kod gry bez zmian (ai.ts zostaje z kandydata 35f7dba34).
ZMIANY/COMMIT: gra/tools/ai-gathering-empty-city-capture-test.cjs (jedyny zmieniony plik). Kod gry NIE zmieniany. SHA: czubek tego commitu (pole sha w odpowiedzi).

ODPOWIEDZI NA ZARZUTY
- Zarzut 1 (kontrola 6 pusta, mutant przeżył): PRZYJĘTE i naprawione. Druga jednostka stoi teraz na (18,3), czyli sąsiad miasta (18,4), dystans 1 (było (17,3), dystans 2). Kontrola 6 sprawdza dokładnie jedno przejęcie i że druga jednostka (nieprzejmująca) dalej idzie do wodza. DOWÓD mutanta: w ai.ts zamieniono `!claimedCityIds.has(c.id)` na `true` -> 2 FAIL (dwa rozkazy przejęcia na enemy-empty; druga jednostka bez marszu do wodza). Mutant wykryty. ai.ts przywrócony (git diff ai.ts pusty).
- Zarzut 2 (luka pokrycia: widoczność, budynki obronne, druga jednostka): PRZYJĘTE częściowo, dodano:
  * kontrola 7: palisada w cityBuildings blokuje przejęcie w zbiórce (PASS),
  * kontrola 8: miasto poza visibleHexes nie jest przejmowane (PASS),
  * druga jednostka nieprzejmująca dalej zbiera się do wodza (w kontroli 6, PASS).
  Mury, fort i baszta nie są testowane osobno; reguła to jedna lista w canAiEnterEmptyEnemyCity (city-hex-movement.ts), więc kontrola palisady pokrywa mechanizm.
- Zarzut 3 (brak pomiaru skutku, dispatch pkt 5): PRZYJĘTE jako NIE ZMIERZONO w tej rundzie. Nie uruchamiałem live (Chromium/vite), pomiaru partii 4242/1337 przed/po, scenariusza FAKTY na żywo ani ai-general-war-campaign-live. Kryterium (c) z dispatchu NIESPEŁNIONE. Pomiar wymaga osobnego przebiegu live po zgodzie orkiestratora; nie podaję liczb z pamięci.
- Zarzut 4 (uwaga projektowa: przejmowanie każdego pustego miasta w wojnie, nie tylko celu kampanii): ODRZUCAM z dowodem. Bramka to aiCanEngageOwner -> canEngageOwner w src/main.ts ok. l.47204-47208: barbarzyńca lub getDiploRelation(...).status === 'wojna'. Zakres = właściciele w wojnie, zgodnie z Q57=C ("przejmować puste miasto ... wroga w stanie wojny"). Nie zmieniam bramki wojny. Nie dodaję ruchLeft: przejęcie to ruch o jeden heks, tak jak gałąź 4b (ten sam rozkaz move z targetCityId).

TESTY (uruchomione w tej rundzie, liczby z surowego wyjścia)
- node tools/ai-gathering-empty-city-capture-test.cjs: 11 passed, 0 failed (wcześniej 8/0).
- Mutacja !claimedCityIds.has -> true: 9 passed, 2 failed (wykryta).
- node tools/ai-test.cjs: 297 passed, 0 failed (zgodne z dispatchem 297/0).
- node tools/diplomacy-zero-trust-unit-test.cjs: PASS=44 FAIL=0 (dispatch: 44/0).
- node tools/diplo-war-declare-zero-trust-test.cjs: 45 OK, 0 FAIL (dispatch: 45/0).
- npx tsc --noEmit -p gra: exit 0.
- NIE ZMIERZONO w tej rundzie: logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-general-* (live, wymaga Chromium), pomiar live w partiach 4242/1337 i scenariusza FAKTY przed/po (pkt 5 dispatchu).

BLOKADY
- Pomiar skutku live (dispatch pkt 5) NIE wykonany: brak Chromium/vite w sesji operatora. Kryterium (c) otwarte.
- Bramki logic/tech-tree/research/unit-replace/combat/unit-power nie uruchomione w tej rundzie.
- npm ci --ignore-scripts wykonany w worktree (node_modules nieśledzone, nie commitowane).

RUNDY: 1/5 (obrona tej samej rundy operatora)
NASTĘPNY KROK: Evaluator ponownie sprawdza gra/tools/ai-gathering-empty-city-capture-test.cjs (mutant wykryty, 11/0); pomiar live (pkt 3 zarzutów / pkt 5 dispatchu) przed READY_FOR_DEPLOY, po zgodzie orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: barbarzyńcy w canEngageOwner są zawsze celem przejęcia (istniejące zachowanie); warto rozważyć przy pytaniu o zakres (poza tym tematem).
