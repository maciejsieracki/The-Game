STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-MATRIX-Q2
GOAL: macierz zapisu/wczytania >=18 komorek z JSON w evidence/, >=12 zmierzonych, plan przed uruchomieniem, pokrycie kazdej wartosci >=2 (dispatch R2: kazda cywilizacja i kazdy punkt zapisu co najmniej raz).
ZMIANY/COMMIT: kandydat cbeccb60d97b5280af323a238ff2e72847ed46b6; baza 4aadd3f019be81610f315391e6a8477006969167 jest jego przodkiem (git merge-base --is-ancestor: tak). git diff --name-only baza..kandydat poza runs/R-WEB-SAVELOAD-MATRIX-Q2/ = tylko gra/tools/saveload-matrix-q2-runner.cjs (allowlista OK). Zero zmian w gra/src i gra/data.
TESTY (wlasne, na kandydacie, npm ci --ignore-scripts w worktree):
  - tsc --noEmit (bin z node_modules): exit 0, 0 bledow.
  - logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6 pass 0 fail (wszystkie exit 0). Kandydat nie zmienia gra/src, wiec to potwierdzenie braku regresji, nie dowod tematu.
  - node --check runnera: OK.
  - Evidence: 38 JSON; SUMMARY.json = 18 komorek. Komorki T25 (6): pliki 13-liniowe z polem error "tura nie przechodzi" (np. rzymianie-s4242-T25 control: turn0=20, turn1=20), perTurn puste. SUMMARY.json dla nich podaje zgodne:true/tury:0 - to wartosc domyslna, NIE wynik; trzeba czytac jako NIE_ZMIERZONO (zgodnie z raportem Operatora).
  - Pozostale 12 komorek maja pelne JSON z 7 turami (3 odczyty).
  - Nie powtarzano pomiarow Chromium (~100 min na pelny przebieg; poza budzetem FC) - wyniki zmierzone przyjete z surowych JSON, nie z pamieci; NIE_ZMIERZONO samodzielnie.
OCENA ZARZUTOW EVALUATORA (kandydat 4aadd3f0 = baza, nie cbeccb60d):
  1. Kandydat identyczny z baza / brak runnera: ODDAL (naprawione) - cbeccb60d zawiera runner i evidence.
  2. Brak tabeli >=12 i JSON: CZESCIOWO NAPRAWIONE - 12/18 zmierzone z JSON, ale T25 = 0 zmierzonych.
  3. Brak raportu Operatora: ODDAL (naprawione) - 10-operator-claude.md jest w commicie. Uwaga: plan macierzy zyl w tablicy CELLS runnera, nie jako dokument przed uruchomieniem (Operator przyznaje).
UZASADNIENIE FAIL:
  - Kryterium R2 "pokrycie kazdego punktu zapisu co najmniej raz" NIESPELNIONE: T25 = 0 zmierzonych komorek (6 z 18). GOAL zadania wymaga ponadto pokrycia >=2; T3 i T10 maja po 6, T25 ma 0.
  - Wymiar funkcji FAL 947-953 NIE_ZMIERZONO (poza zakresem R2, zgodnie z dispatchem - to nie jest powod FAIL, ale temat w calosci nie jest zamkniety).
  - Zrzuty ekranu NIE_ZMIERZONO; maksimum kosztu budynkow nie ustawione (runner Niski) - naruszenie zasady testowania na maksimum dla tego pola, jawnie zgloszone.
  - Pozytyw: 12 komorek uczciwie zmierzonych, 9 zgodnych, kontrola determinizmu control2 identyczna.
KANDYDACI BLEDU GRY (nie diagnozowane przez FC):
  K1: rzymianie s1 T3/T10 i grecy s1 T10 - rozjazd juz w pierwszym odczycie po wczytaniu (miasta, jednostki, skarb, zywnosc). NIEROZSTRZYGNIETE czy gra czy harness: runner nie zapisuje stanu przed zapisem. Waga: wysoka, bo dotyczy zapisu/wczytania; wymaga diagnozy (stan przed zapisem vs po wczytaniu).
  K2: zatrzymanie tury 17-20 w przebiegach T25 (endTurn status done, tura bez zmiany po 40 probach). Gra lub harness, nieustalone.
BLOKADY: T25 NIE_ZMIERZONO (K2); K1 bez diagnozy; wymiar funkcji, zrzuty NIE_ZMIERZONO.
RUNDY: FC dla rundy 2/5 tego samego ID; zostaje 3 rundy.
NASTEPNY KROK: runda 3 tego samego ID (Operator): (1) w runnerze zapisac dump stanu PRZED zapisem i porownac z pierwszym odczytem po wczytaniu dla 3 komorek K1; (2) zdiagnozowac K2 (log ostatniej tury/blokad, czy to ten sam kod blokady co BATTLEFLAG #275) i zmierzyc T25 lub, jesli K2 jest bledem gry, zglosic go osobno i przesunac punkt zapisu na zmierzalny; (3) opcjonalnie koszt budynkow = Wysoki. Integracja kandydata cbeccb60d jako dokumentacji/runnera jest mozliwa niezaleznie (brak zmian gra/src) - decyzja orkiestratora.
UWAGI-DLA-ORKIESTRATORA: SUMMARY.json oznacza T25 jako zgodne:true - nie cytowac jako wynik. K1 i K2 kandydaci na osobne tematy diagnostyczne.
DEPLOY/PUSH: NIE WYKONANO
