STATUS: BLOCK
DOMAIN: GAME (pomiar, gra/ bez zmian)
TEMAT: R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1
GOAL: dowody P1–P3 dla FC tematów TERRLABEL, TERRNAMES, RUDASPLIT, SALTFIX (baza 12af28608 vs kandydat a761524e7).
ZMIANY/COMMIT: tylko ten raport; brak zmian w gra/. Brak nowego harnessu (użyto istniejącego gra/tools/measure-ai-trade-offer-frequency.cjs, bez modyfikacji).
TESTY (surowe wyniki, MEAS_TURNS=60, MEAS_SEED=4242, natural, MEAS_FAST=1 domyślnie; bundle: baza /home/user/vb-base, kandydat /home/user/vb-cand, oba zbudowane vite poza repo):
  - baza 12af28608, ziarno 4242: turnsRun=40, offers=0, activePrzyjmij=0, cyclicDealsMax=0, tableGrowth=0, stoppedBy="page.waitForFunction: Timeout 90000ms exceeded" (zawieszenie końca tury w turze 40).
  - kandydat a761524e7, ziarno 4242: turnsRun=40, offers=0, activePrzyjmij=0, cyclicDealsMax=0, tableGrowth=0, stoppedBy to samo zawieszenie w turze 40.
  - Wynik identyczny w obu wariantach; NIE oznacza to braku regresji, bo próba jest zerowa (0 ofert handlowych w 40 turach) i żaden przebieg nie doszedł do 60 tur.
  - ziarno 7: NIE ZMIERZONO (nie uruchomiono).
  - transakcje per surowiec (Sól/Koń/Żelazo/Ruda miedzi/Ruda żelaza/Ruda cyny), umowy AI↔AI, wojny, sojusze, mediana tury: NIE ZMIERZONO (istniejący harness nie zlicza ich per surowiec).
  - P2 (render na żywo panelu negocjacji, zrzuty PNG): NIE ZMIERZONO.
  - P3 (zapis/wczytanie z ofertą rudy żelaza): NIE ZMIERZONO.
USTAWIENIA MAKSYMALNE: NIE ZMIERZONO jako maksimum — harness nie ustawia trudności AI, dyplomacji, kosztu jednostek ani suwaka Pracy; użyto domyślnych ustawień harnessu (?playtest=mapa&civTest=1, ziarno 4242).
BLOKADY: (1) przebieg zatrzymuje się w turze 40 na timeoucie 90 s końca tury; powtarza się identycznie w bazie i kandydacie (przyczyny nie badałem); (2) zliczanie per surowiec wymaga nowego haka pomiarowego; (3) limit czasu i dysku w tej rundzie.
RUNDY: 2/5 (ta runda: P1 częściowo, ziarno 4242, 40 tur).
NASTĘPNY KROK: orkiestrator decyduje: (a) poprawić harness, żeby przechodził koniec tury 40, i powtórzyć P1 na 60 turach dla ziarna 4242 i 7; (b) dopisać zliczanie transakcji per surowiec, następnie P2/P3.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: wymóg „maksymalnych ustawień” nie został spełniony istniejącym harnessem; wskazać parametry haka, jeśli mają być ustawiane.
