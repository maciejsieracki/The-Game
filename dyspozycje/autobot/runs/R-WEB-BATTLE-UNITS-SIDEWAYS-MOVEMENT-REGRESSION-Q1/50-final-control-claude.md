# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — Final Control (runda 2/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: (1) zmierzyc ruch boczny w bitwie, (2) bisect, (3) przyczyna plik:linia, (4) naprawa z testem czerwony->zielony, (5) bramki. NIEOSIAGNIETY (pkt 2, 3 w pelni, 4, 5).
ZMIANY/COMMIT: kandydat 0885f589c; baza e3463095e jest jego przodkiem (git merge-base --is-ancestor: tak). git diff --stat: 5 plikow, +279: 2 raporty runs/..., gra/tools/battle-sideways-entry.{html,ts}, gra/tools/battle-sideways-probe.cjs. gra/src bez zmian (diff pusty). Allowlista zachowana.
TESTY: tsc --noEmit w gra/: 0 bledow (wlasny przebieg, node_modules z innego worktree tylko do odczytu, dowiazanie usuniete). Pozostale bramki (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-test 297/0, testy bitwy, vite build) NIE URUCHOMIONO przeze mnie: kod gry niezmieniony wzgledem bazy, wiec wynik byłby identyczny z baza i nie dowodzi niczego o GOAL. Pomiaru live nie powtarzalem (NIE ZMIERZONO samodzielnie; liczby z raportu obrony nie sa moim dowodem).

## Ocena zarzutow (bez etykiet rol)
1 (brak bisectu): ZASADNY, obrona przyjela, nienaprawione -> NAPRAW.
2 (brak naprawy i testu): ZASADNY, nienaprawione -> NAPRAW.
3 (brak bramek): w czesci niewazny dla kodu (gra/src bez zmian), ale bramki dla finalnej naprawy beda wymagane -> NAPRAW przy rundzie z naprawa.
4 (przyczyna piechoty): CZESCIOWO naprawione (stosy dla piechoty), wniosek wstepny: objazd _firstStepAlongPathToAttack przy zablokowanym kroku; bez bisectu nie rozstrzyga regresu -> ODDAL jako uwaga, domkniecie w bisectcie.
5 (metryka): NAPRAWIONE w narzedziu (klasyfikacja manhattan); jednak obrona sama przyznaje, ze "do tylu" 31-75% moze byc artefaktem zmiany celu, a boczne 4-8% to dolna granica. Metryka nadal niewiarygodna jako prog testu -> NAPRAW (np. sledzenie ustalonego celu jednostki).
6 (niedeterminizm): NAPRAWIONE co do mechanizmu (seed Math.random, 5/5 powtorzen identycznych); nie zbadano innych zrodel -> ODDAL.
7 (zakres): CZESCIOWO: 3 presety x 5 powtorzen na seedzie 1 (identyczne, wiec efektywnie 1 probka na preset); brak trybu recznego, zasadzki i innych presetow. Wymog >=5 niezaleznych powtorzen x >=3 scenariusze spelniony tylko formalnie -> ODDAL.
8 (numery linii): skorygowane przez obrone (6813); nie weryfikowalem na nowo -> ODDAL.
9 (przedwczesne ABC): WYCOFANE, poprawnie; DECISION_REQUIRED nie wystawiono -> OK.

## Uzasadnienie werdyktu
Kryterium binarne dispatchu wymaga commita granicznego z bisectu, przyczyny z plikiem:linia, poprawki z testem czerwony->zielony i zielonych bramek. Zadne z tego nie istnieje. Obrona uczciwie oznaczyla BLOCK, powod: miejsce na dysku (teraz wolne ok. 4,1 GB, a wymog bisectu to >=3 GB, wiec przeszkoda ustapila). Brak przeszkod technicznych do rundy 3. Nie ma podstaw do integracji ani DECISION_REQUIRED.

BLOKADY: brak bisectu, brak naprawy, brak wiarygodnej metryki ruchu bocznego (artefakt zmiany celu).
RUNDY: 2/5, ostatni werdykt FAIL.
NASTEPNY KROK: runda 3 u Operatora, to samo ID: (a) metryka ze sledzeniem ustalonego celu (rzeczywiste cofanie/boczny wzgledem osi do celu), (b) bisect 76e1c5cfe..e3463095e, jeden worktree naraz, SW_SEED=1, >=5 niezaleznych ziaren, (c) przyczyna plik:linia, (d) naprawa + test czerwony->zielony, (e) komplet bramek. Jesli przyczyna okaze sie celowym objazdem — DECISION_REQUIRED.

## UWAGI-DLA-ORKIESTRATORA
- Obrona wspomina dowiazanie do node_modules cudzego worktree; ja uzylem analogicznego dowiazania tylko do odczytu i usunalem je.
- Przy pomiarach uzywac najwyzszej trudnosci (zasada testowania): obrona uzyla 1.05/1.05; maksimum nie zostalo uzasadnione — poprosic Operatora o wskazanie.

DEPLOY/PUSH: NIE WYKONANO
