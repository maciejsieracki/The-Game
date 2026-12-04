# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — Final Control (runda 2/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: (1) zmierzyc ruch boczny/oscylacje na zywo, (2) bisect, (3) przyczyna plik:linia, (4) naprawa z testem czerwony->zielony, (5) bramki.
ZMIANY/COMMIT: kandydat 9664cb17f; `git merge-base --is-ancestor 0885f589c 9664cb17f` = TAK. `git diff --stat 0885f589c..9664cb17f`: 3 pliki (30-obrona-claude.md, gra/tools/battle-sideways-entry.ts +52, gra/tools/battle-sideways-probe.cjs). Zmian w gra/src: 0 plikow (zmierzone). Allowlista: zgodna (nowe gra/tools/battle-sideways-*).

## Ocena zarzutow Evaluatora i odpowiedzi obrony
1. Kandydat rundy 2 pusty wzgledem bazy: dla 9664cb17f nieaktualne (dostarcza narzedzie i raport), ale praca nie domyka celu. ODDAL (uwaga).
2. Metryka (cel staly, oscylacje A-B-A, kontakt, zmiany celu): WDROZONA w 851893d13. ODDAL.
3. Bisect: tylko 7 commitow; brak commitow sprzed 2026-11-15; wynik niemonotoniczny (od_celu 64,5 -> 66,3 -> 57,7%); brak pierwszego zlego commita. NAPRAW.
4. Log decyzji piechoty atakujacej: NIE wykonany. NAPRAW.
5. Zakres: tylko AUTO; brak trybu recznego, rozdzielenia ucieczki, zasadzki i pozostalych presetow. NAPRAW.
6. Brak wiarygodnej liczby ruchu bocznego; 55-69% "od celu" nie jest wynikiem (przeliczanie celu, ucieczka). NAPRAW.
7. Brak testu czerwony->zielony i bramek (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, ai-test, testy bitwy, vite build): NIE URUCHOMIONE przez FC (brak gra/node_modules w worktree; kod gry bez zmian wzgledem bazy, wiec wynik = baza, nieweryfikowane). NAPRAW.
8. Brak wniosku "stare, nie regres" ani DECISION_REQUIRED: slusznie nie wystawiono bez faktow; NAPRAW przez dokonczenie bisectu.

Obrona sama deklaruje BLOCK; kryterium binarne dispatchu (bisect z commitem granicznym, przyczyna plik:linia, poprawka z testem, bramki) NIESPELNIONE.

TESTY: wlasne bramki NIE URUCHOMIONE (powod jw.). Liczby pomiarowe z raportu obrony (AUTO, seed 1, 5 powt.: od_celu 54,8-57,7%, osc 15,8-20,8%) NIE zweryfikowane niezaleznie.
BLOKADY: brak pierwszego zlego commita; brak przyczyny; brak naprawy; brak trybu recznego; brak bramek.
RUNDY: 2/5; werdykt FAIL; wraca do Operatora tego samego ID.
NASTEPNY KROK (runda 3): bisect wstecz od 7ac79dafb (2026-11-05..15) w nowych katalogach wynikow; log decyzji piechoty atakujacej (preset konnica); tryb reczny + flaga ucieczki; potem przyczyna plik:linia i naprawa z testem; bramki po instalacji node_modules. Jesli bisect nie wykaze pogorszenia - DECISION_REQUIRED (zachowanie zamierzone czy nie).
UWAGI-DLA-ORKIESTRATORA: runda 3 potrzebuje gra/node_modules (obrona uzywala dowiazania do innego worktree); stare wyniki w scratchpad/sw-r3 pominac.
DEPLOY/PUSH: NIE WYKONANO
