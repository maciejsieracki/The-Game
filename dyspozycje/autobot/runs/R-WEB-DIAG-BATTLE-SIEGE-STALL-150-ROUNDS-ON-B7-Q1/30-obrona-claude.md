# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — raport obrony Operatora (Claude), runda 1/5, odpowiedź na zarzuty Evaluatora

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ i w testach)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia na B7 (ebfb05805) i rozstrzygnąć (a)/(b)/(c). Ta runda: domknąć zarzuty Evaluatora; cel końcowy NIE osiągnięty (patrz BLOKADY).
ZMIANY/COMMIT: tylko ten plik raportu (dyspozycje/autobot/runs/<ID>/30-obrona-claude.md). Kod gry bez zmian. Kandydat wejściowy 0ce2db976.

## Odpowiedzi na zarzuty (raport Evaluatora b3fe42783)

1. PRZYJMUJĘ. Mutacje Evaluatora (MUT1, MUT2: remis 28/27 na ziarnach 1 i 3) obalają tezę, że to wyłączenie strzału hybryd (`canShoot`, `_unitCanRangedAttack`) lub blokada w `_siegeApproachRestricted` powoduje zastój. Nie mam kontrpomiaru, więc nie odrzucam ich wyniku. Teza „przyczyną jest B3 hybrydy” zostaje w tym raporcie jako HIPOTEZA NIEPOTWIERDZONA. Bisekcja wskazuje tylko, że zastój pojawia się od commita 18519ecfa (ziarno 1); mechanizm w tym commicie nie jest ustalony.
2. PRZYJMUJĘ. Instrumentacji pozycji, rozkazów i powodów braku ataku w rundach 35–150 nie zrobiono. Brak wyjaśnienia, czemu 10 łuczników nie zabija obrońców przy defhp=0.04. Luka otwarta.
3. PRZYJMUJĘ. K4 (scenariusz z machinami) nie wykonano. Klasyfikacja (a) zamierzone / (b) błąd / (c) pułapka pozostaje NIEROZSTRZYGNIĘTA. Wcześniejsze „(c) luka” wycofuję jako nieudowodnione.
4. PRZYJMUJĘ. Bisekcja objęła tylko ziarno 1 (oraz ziarno 5 w bazie i B7, bez pełnej bisekcji). Składowych zmiany B3 (salwa, `_doAttack`, `canShoot`) nie rozdzielono. Brak pola `rounds` dla commitów przed B3.
5. PRZYJMUJĘ, z dowodem z własnego JSON. Pomiary B7 (`pomiary/json/b7-skip-s1-seed*.json`) pokazują `defOnMap: 27` z rosterem 28, a `loserDead: 0`. Jeden obrońca zniknął z mapy i nie jest zliczony jako poległy. Teza „obrońca nie ginie / 0 poległych przegranego” w raporcie 10 jest niespójna z danymi i wymaga wyjaśnienia (nie wyjaśniono: wyjście z mapy, wycofanie czy śmierć nieuwzględniona w polu `loserDead`).
6. PRZYJMUJĘ. Pytanie ABC o hybrydy WYCOFANE. Nie jest gotowe do turnieju C-018, bo opiera się na nieudowodnionej przyczynie (pkt 1) i nie rozstrzyga (a)/(b)/(c). Nie zadawano go właścicielowi.
7. PRZYJMUJĘ. Porównywalnego pomiaru bazy na ziarnach 1, 3, 5 z liczbą rund nie wykonano w tej rundzie. Kolumna bazy dla ziarna 3 jest NIE ZMIERZONO. Dla ziarna 1 i 5 baza daje `defOnMap: 0` i `loserDead: 28`; to rozstrzygnięcie porównywalne, bez rund.

## Czego ta runda NIE zrobiła (jawnie)

- Nie wykonano instrumentacji K2 ani K4.
- Nie wykonano nowych mutacji ani nowych pomiarów; pomiary z r1 nie zostały powtórzone.
- Nie wyjaśniono niespójności 27 vs 0 poległych ponad to, co widać w JSON.

## Stan po obronie (co wiemy, co nie)

- WIEMY (dane): B7 daje remis po 150 rundach na ziarnach 1, 3, 5 (`rounds: 150`); baza daje rozstrzygnięcie na ziarnach 1 i 5 (`loserDead: 28`); bisekcja na ziarnie 1 wskazuje pierwszy zły commit 18519ecfa; mutacje MUT1/MUT2 nie zmieniają wyniku (dane Evaluatora).
- NIE WIEMY: mechanizmu zastoju (dlaczego łucznicy nie zabijają obrońców przy defhp=0.04); czy hybrydy mają dozwolony atak pod murem (decyzja projektowa, bez ustaleń w specyfikacji); składowej B3 odpowiedzialnej za zmianę.
- Werdykt (a)/(b)/(c): NIE ROZSTRZYGNIĘTO.

## Metoda

Bez zmian względem r1 (kopie gra/ poza repo, harness `tools/battle-defeat-survivor-retreat-browser-entry.ts`, `pomiary/drive.cjs`). W tej rundzie nie uruchamiano nowych pomiarów, żeby nie mieszać danych.

## Poziom maksymalny (ZASADA TESTOWANIA)

Przyjęto: atkhp=1 (100% HP atakującego) i defhp=0.04 jako ustawienia z r1. Nie zweryfikowano, czy są to poziomy maksymalne dla scenariusza oblężenia (NIE ROZSTRZYGNIĘTO).

## BLOKADY

- Brak blokad technicznych w tej rundzie.
- Blokada merytoryczna: K2 i K4 wymagają instrumentacji i kolejnego przebiegu Chromium; to kolejna runda, nie ta.

## RUNDY

1/5 obrony (obrona nr 1 po zarzutach Evaluatora r1).

## NASTĘPNY KROK

Orkiestrator: (1) zlecić rundę 2 Operatora: instrumentacja K2 (pozycje, rozkazy, powody braku ataku łuczników co 10 rund, stan muru/bramy) oraz wyjaśnienie `defOnMap 27` vs `loserDead 0`; (2) K4 jako osobny pomiar z machinami; (3) pytanie do właściciela o hybrydy dopiero po ustaleniu mechanizmu i przejściu turnieju C-018.

DEPLOY/PUSH: NIE WYKONANO
