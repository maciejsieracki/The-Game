# R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1 — Final Control (runda 1/5)

STATUS: PASS-WITH-NOTES (pomiar live NIE_ZMIERZONO; kwalifikowane NIE_ZMIERZONO przyjete z zastrzezeniami)
DOMAIN: GAME
TEMAT: R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1
GOAL: zmierzyc na zywo (A) licznik cudu AI po wczytaniu, (B) wznowienie tury AI po zapisie z okna przedbitewnego; albo kwalifikowane NIE_ZMIERZONO z realnym powodem.
ZMIANY/COMMIT: kandydat 43874a73633756e6272cd6b54fe3dfeab3292f92. `git merge-base --is-ancestor 554a62e45 43874a736` = TAK. `git diff --stat` baza..kandydat: 2 pliki, 81 wstawien (10-operator-claude.md, 30-obrona-claude.md), tylko runs/R-WEB-SAVESTATEFIX-LIVE-MEASURE-Q1/. Allowlista zachowana; zero zmian w gra/src, gra/data, gra/tools.
TESTY: tsc i 5 bramek referencyjnych NIE uruchamiane — kandydat nie zmienia zadnego kodu wzgledem bazy (diff wylacznie dokumentacyjny), wiec wynik bramek jest identyczny jak dla bazy 554a62e45. Pomiar A i B: NIE_ZMIERZONO (nikt nie uruchamial Chromium/vite; brak JSON-ow, zrzutow).
Weryfikacja statyczna wlasna (odczyt gra/src/main.ts w kandydacie):
- `__aiBuildingsTestDebug.startNewGame` (main.ts ~35347): na sztywno difficulty 'Normalny', kosztJednostekPace 'niski', barbariansLevel 'normalny'; parametry tylko rivals/cityStates/civTypes/seed. Maksimum z dispatchu (Trudny, koszty x4, barbarzyncy Trudny) nie do ustawienia tym hakiem — potwierdzone.
- `aiTurnAwaitingBattle` JEST odczytywalny: `__truceTestDebug.wearDiagForTest(a,b).awaiting` (main.ts ~32501, tylko ?civTest=1). Twierdzenie obrony „brak eksportu aiTurnAwaitingBattle" jest wiec nieprecyzyjne; `aiCmdResume` rzeczywiscie nie jest eksponowany.
- `civSeed` (civ-test-hooks.ts:119) istnieje; obrona przyznala to w czesci.
Ocena zarzutow Evaluatora: 1 (brak proby) — trafny, obrona go przyjela; powod blokady jest jednak czesciowo realny (hak nie ustawia maksimum), czesciowo nie zbadany (start przez UI formularza z ustawieniami maksymalnymi i Playwright nie rozwazone). 2 — czesciowo trafny (seed), czesciowo obalony (seed startu haka sztywny). 3, 4, 5, 6, 7 — trafne, przyjete i skorygowane w obronie. Po obronie w raportach nie zostaje twierdzenie nieprawdziwe poza w/w nieprecyzyjnoscia.
BLOKADY: (1) hak startu nie ustawia poziomu maksymalnego (zweryfikowane); (2) `aiCmdResume` nieeksponowany, `aiTurnAwaitingBattle` tylko przez wearDiagForTest; (3) osiagalnosc okna przedbitewnego w turze AI i zapisu w nim — niezbadana; (4) nie sprawdzono sciezki UI jako alternatywy dla haka.
RUNDY: 1/5. Ostatni werdykt Evaluatora: FAIL (obrona przyjela wiekszosc zarzutow). Final Control: PASS-WITH-NOTES. Decyzja wymagana: nie od wlasciciela (sprawa inzynierska); do orkiestratora.
NASTEPNY KROK: orkiestrator zleca temat pomiarowy z: (a) startem przez UI formularza lub rozszerzonym hakiem ?civTest=1 (difficulty, kosztJednostekPace, barbariansLevel, seed) oraz odczytem aiCmdResume; (b) pomiarem A (dwa przebiegi, ten sam seed, 6 tur, wczytanie vs kontrola) i B (zapis w oknie przedbitewnym tury AI); (c) wszystko na poziomie maksymalnym. Brak potwierdzonego bledu gry; hipoteza (B) pozostaje niezbadana na zywo. Nie wdrazac poprawki zapisu na podstawie tej rundy.
DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA
- Runda nie dostarcza pomiaru; to uczciwe NIE_ZMIERZONO. Rozwaz zlecenie harnessu `gra/tools/savestate-live-*.cjs` ze startem przez UI (bez zmian gra/src) zanim zlecisz zmiane haka.
- Tematy po wyniku pomiaru, nie przed.
