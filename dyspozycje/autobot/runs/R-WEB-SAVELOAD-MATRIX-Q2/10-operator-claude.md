STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-MATRIX-Q2
GOAL: macierz zapisu/wczytania >=18 komorek (runda 2) z JSON w evidence/, plan przed uruchomieniem, pokrycie kazdej wartosci wymiaru >=2, kryterium binarne: >=12 z 18 zmierzonych.
ZMIANY/COMMIT: runner gra/tools/saveload-matrix-q2-runner.cjs (wznawialny, checkpoint per przebieg, try/catch per przebieg, opcje MATRIX_CELL i MATRIX_RUNS do diagnostyki); evidence: runs/R-WEB-SAVELOAD-MATRIX-Q2/evidence/*.json (38 plikow, 3,5 MB); log: runs/R-WEB-SAVELOAD-MATRIX-Q2/run-log-chunk3.txt. Zero zmian w gra/src i gra/data. Baza: 4aadd3f01.
TESTY:
  - Build do Chromium: node ./node_modules/vite/bin/vite.js build --outDir /tmp/sq2-dist --emptyOutDir, exit 0, "built in 24.27s". Wczesniej npm ci --ignore-scripts w worktree (71 pakietow, exit 0).
  - Realny Chromium headless (/usr/bin/google-chrome), jedna przegladarka naraz, bundle serwowany pod http://measure.local.
  - Plan (zapisany w tablicy CELLS runnera, przeniesiony z gałęzi dispatchow bez zmian; 18 komorek bazowych, 6 dodatkowych wolnych NIE uruchomiono): cywilizacja {rzymianie, egipt, grecy} x seed {4242, 1} x punkt zapisu T {3, 10, 25}, tempo wzrostu ludnosci wysoki.
  - Porownanie: kontrola (start, tura T, reseed RNG, 6 tur) vs zapis (start, tura T, saveRoundTrip = persistSaveToSlot + loadGameFromSlot, reseed RNG, 6 tur). Pola: miasta (id, wlasciciel, polozenie), jednostki, skarb kazdego wlasciciela, zapas zywnosci kazdego wlasciciela.
  WYNIKI (z surowych JSON, SUMMARY w evidence/):
  | komorka | wynik | pierwsza roznica | pola rozne |
  | rzymianie s4242 T3 | ZGODNE | - | - |
  | rzymianie s4242 T10 | ZGODNE | - | - |
  | rzymianie s4242 T25 | NIE_ZMIERZONO | przebieg zatrzymany w turze 20 (control i save) | - |
  | rzymianie s1 T3 | ROZNE | tura 3 (pierwszy odczyt po wczytaniu) | miasta, jednostki, skarb, zywnosc |
  | rzymianie s1 T10 | ROZNE | tura 10 | miasta, jednostki, skarb, zywnosc |
  | rzymianie s1 T25 | NIE_ZMIERZONO | przebieg zatrzymany w turze 19 (control), 19 (save) | - |
  | egipt s4242 T3 | ZGODNE | - | - |
  | egipt s4242 T10 | ZGODNE | - | - |
  | egipt s4242 T25 | NIE_ZMIERZONO | zatrzymany w turze 20 (control), 20 (save) | - |
  | egipt s1 T3 | ZGODNE | - | - |
  | egipt s1 T10 | ZGODNE | - | - |
  | egipt s1 T25 | NIE_ZMIERZONO | zatrzymany w turze 19 (control), 17 (save) | - |
  | grecy s4242 T3 | ZGODNE | - | - |
  | grecy s4242 T10 | ZGODNE | - | - |
  | grecy s4242 T25 | NIE_ZMIERZONO | zatrzymany w turze 20 (control), 20 (save) | - |
  | grecy s1 T3 | ZGODNE | - | - |
  | grecy s1 T10 | ROZNE | tura 10 | miasta, jednostki, skarb, zywnosc |
  | grecy s1 T25 | NIE_ZMIERZONO | zatrzymany w turze 20 (control), 17 (save) | - |
  Zmierzone: 12 z 18 (kryterium binarne >=12 spelnione). ZGODNE: 9 (rzymianie s4242 T3, T10; egipt s4242 T3, T10; egipt s1 T3, T10; grecy s4242 T3, T10; grecy s1 T3). ROZNE: 3 (rzymianie s1 T3, rzymianie s1 T10, grecy s1 T10). NIE_ZMIERZONO: 6 (wszystkie T25).
  Kontrola determinizmu: rzymianie s1 T3, kontrola (control) vs powtorzona kontrola (control2, ten sam seed, bez zapisu): IDENTYCZNE w turach 3-9 (miasta, jednostki, skarb). Wiec rozjazd zapisu nie jest niedeterminizmem przebiegu kontrolnego.
  Rozjazd zapis vs kontrola wystepuje juz w pierwszym odczycie po wczytaniu (tura T), zanim minela jakakolwiek tura. Runner nie zapisuje stanu przed zapisem, wiec NIE jest rozstrzygniete, czy saveRoundTrip gubi stan, czy stan jest rozny juz przed zapisem (przy identycznej kontroli jest to mniej prawdopodobne, ale nie wykluczone).
  Ustawienia (hak __settingsLive.startNewGame, ?civTest=1): poziom Trudny (AI i gracz), kosztJednostekPace Wysoki, wzrostLudnosciPace Wysoki, barbariansLevel Trudny, diplomacyWarLevel Trudna, kulturaReligiaLevel Trudny i kulturaReligiaLevelAI Trudny, mapa i render Wysoka, rzeki Dużo. NIE ustawiono buildingCostPace = wysoki (runner ma niski, jak w savestate-live-r3) -> NIE_ZMIERZONO dla maksimum kosztu budynkow. Maksimum rzek: Dużo (najwyzszy dostepny poziom w runnerze).
BLOKADY:
  - Wszystkie 6 komorek T25 (12 przebiegow control i save): NIE_ZMIERZONO. Przebieg zatrzymuje sie przed tura 25 z bledem "tura nie przechodzi" (endTurn: status done, tura bez zmiany po 40 probach obslugi blokad). Zatrzymanie w turze 17-20 (control: 19 lub 20; save: 17, 19 lub 20). Przyczyna NIE ZDIAGNOZOWANA (gra lub harness). Pokrycie punktu zapisu T25 = 0 zmierzonych.
  - Chromium "Target closed" przy rzymianie s1 T3 save w pierwszym podejsciu = zabicie procesu przez limit czasu wywolania narzedzia, nie blad gry. Przebieg powtorzony (plik zastapiony), wynik z powtorki.
  - Runner w tej rundzie dostal try/catch per przebieg (pierwsze przebiegi, w tym rzymianie s4242 T25, bez try/catch; blad konczyl caly przebieg). Zmiana nie wplywa na wyniki zgodnosci.
  - Wymiar funkcji FAL 947-953 (zapasy, droga, wojna epoki, podzial Pracy, general, po porazce): NIE_ZMIERZONO (poza zakresem rundy 2, wymaga hakow).
  - Zrzuty ekranu kluczowych komorek: NIE wykonano (runner nie robi zrzutow) -> NIE_ZMIERZONO.
  - Pokrycie: kazda cywilizacja >=2 zmierzone komorki (po 4 zmierzone), kazdy seed >=2 zmierzone, punkt zapisu T3 = 6 zmierzonych, T10 = 6, T25 = 0.
  Znane NIE-bledy (nie raportowane jako nowe): podzialPracy po wczytaniu; zapis w oknie przedbitewnym ataku AI (nie testowany w tej rundzie).
RUNDY: 2/5 (ten sam ID). Runda 1 bez commita (FAIL). Runda 2: ten raport.
KANDYDACI BLEDU GRY (nie naprawiane, nie diagnozowane):
  K1 (rozjazd po wczytaniu, SAVESTATE): rzymianie seed 1 T3 i T10, grecy seed 1 T10. Minimalna sciezka: zapis w turze T (saveRoundTrip = persistSaveToSlot + loadGameFromSlot) -> pierwszy odczyt po wczytaniu rozni sie od kontroli w miastach (pozycje i id), jednostkach, skarbie i zapasie zywnosci. Plik:linia: NIE ustalono. Kontrola kontrola2 identyczna.
  K2 (zatrzymanie tury 17-20 w przebiegach T25): gra lub harness. Plik:linia: NIE ustalono.
NASTEPNY KROK: (1) diagnoza K1: zapisac stan przed zapisem w runnerze i porownac z pierwszym odczytem po wczytaniu (osobny temat); (2) diagnoza K2 i dopiero potem pomiar T25; (3) wymiar funkcji po dodaniu hakow.
DEPLOY/PUSH: NIE WYKONANO
