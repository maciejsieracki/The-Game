# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — raport Final Control (runda 1/5)

STATUS: FAIL
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: rozstrzygnac zmierzeniem, czy AI przestaje atakowac po T3 mimo wojny (blad AI) czy to artefakt scenografii.
ZMIANY/COMMIT: kandydat af5a259028940fe63dfd60af5dbef1820ae5428a; baza dc4149b7037d5f6e1d639f82aeb4b228c5def46c jest jego przodkiem (git merge-base --is-ancestor: tak). Diff: 8 plikow, +12412 (raporty 10/30, 4 JSON w data/, 2 narzedzia gra/tools/*.cjs). Zero zmian w gra/src, gra/data, WERSJE.md - allowlista zachowana. Niezacommitowana zmiana filtra hp>0 z working tree Operatora nie wchodzi do kandydata.
TESTY: bramki (tsc, 5 referencyjnych) NIE URUCHAMIANE - brak zmian kodu gry (potwierdzone diffem). Dane przeliczone z JSON: scen-777-t12 = 6 wierszy (T1-T6), stall T6 inProg=false, para 1 wojna turnsAtWar=2 awaiting=false, ostatnieRozkazy=[]; scen-777-t8 = 6 wierszy; ctrl-777-t30 = 17 wierszy, wszystkie pary neutralni, stall T17. Pomiar tematu: brak werdyktu. Poziom maksymalny: MAX_PARAMS harnessu, niepotwierdzony wzgledem generals-max-level.cjs.
BLOKADY: zawieszenie endTurn (T6 scen, T17 ctrl) bez przyczyny; brak werdyktu blad/artefakt; T6-T12 niezmierzone; brak kontroli naturalnej wojny >=20 tur; brak ziarna 4242; wpisy hp=0 w zrzutach nierozstrzygniete; bundle esbuild+patch niewersjonowany (nieodtwarzalny).
RUNDY: 1/5 (po obronie); werdykt tematu nieosiagniety.

## Ocena zarzutow (po tresci)
1 (brak werdyktu): zasadny; kryterium binarne niespelnione. NAPRAW.
2 (tylko T1-T6): zasadny, potwierdzone liczba wierszy. NAPRAW.
3 (brak kontroli naturalnej): zasadny, ctrl 777 bez wojen do T17. NAPRAW.
4 (brak 4242): zasadny. NAPRAW.
5 (przyczyna nieustalona): zasadny; "brak celu w T6+" to ekstrapolacja. NAPRAW.
6 (obserwacja 1 przedwczesna): zasadny; wycofana. NAPRAW.
7 (hp=0 w zrzutach): zasadny. NAPRAW.
8 (zawieszenie endTurn): zasadny jako blokada pomiaru. NAPRAW.
9 (bundle poza repo): zasadny; wymagany skrypt budujacy w repo. NAPRAW.
10 (poziom max): zasadny. NAPRAW.
11 (brak mutacji): wariant "zero zmian" dopuszczalny dopiero po dowodzie artefaktu. ODDAL (zalezny od 1-5).
Obrona przyjela wszystkie zarzuty; FC zgadza sie.

## NASTEPNY KROK
Powrot do Operatora, to samo ID, runda 2: (a) zdiagnozowac endTurn (canPlayerInitiateEndTurn / okno podsumowania) albo zamykac okna w harnessie; (b) skrypt budujacy bundle w repo; (c) potwierdzic poziom maksymalny i filtr hp>0; (d) tabela tur 3-12 dla scen 777 i 4242 oraz kontrola naturalna >=20 tur z diagnostyka planu wojny i garnizonu; (e) jawny werdykt blad/artefakt.
DEPLOY/PUSH: NIE WYKONANO
