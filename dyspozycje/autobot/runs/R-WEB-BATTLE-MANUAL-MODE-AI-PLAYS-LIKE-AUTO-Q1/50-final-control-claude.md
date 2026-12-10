STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1
GOAL: w bitwie recznej AI gra jak w AUTO (Q71=B); jednostki gracza wykonuja tylko swoje rozkazy (Q90); zblokowana jednostka gracza nie przesuwa sie recznie ani nie zmienia celu (Z6/Q99=A).
ZMIANY/COMMIT: kandydat 5c924c699 (potomek bazy 83efa86d3: merge-base --is-ancestor = tak). Diff 83efa86d3..5c924c699: gra/src/battle/battleScene.ts (+10/-3: doktryna AI w recznej; brak doktryny jednostki gracza bez rozkazu w _performPlayerOrder i _performSiegeManualOrder), nowy gra/tools/battle-manual-q90-player-no-doctrine-test.cjs, raporty runs/<ID>. Allowlista zachowana (gra/data, balans, mapa nietkniete).

TESTY (wlasne uruchomienie na 5c924c699, po npm ci --ignore-scripts):
- tsc --noEmit rc=0
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; unit-power 6/0
- battle-manual-q90-player-no-doctrine PASS; mutanty --mutate i --mutate-q71 rc=1 (AssertionError); NA BAZIE (odwrocony diff gra/src) test CZERWONY rc=1 na asercji Q90 (red-on-base potwierdzone); na bazie zielone: orders-full-move, flee-manual, choice-contract
- na kandydacie zielone (rc=0): manual-orders-full-move, manual-orders-routing, manual-choice-contract 12/0, collision-manual-unselected, flee-manual 16/0, siege-machines-walls 13 scen., engagement-lock 12 scen., hybrid-salvo, cavalry-melee-exception, skip-equals-auto-resolve 42 ok/0 fail
- NIE URUCHOMIONO: natural-chariot-*, mutacje engagement-lock/hybrid/cavalry/siege, sweep battle-* baza vs kandydat (live/browser)

OCENA ZARZUTOW:
1 (K2 brak testu czerwonego): CZESCIOWO ODDAL. Test Q90/Q71/Z6 jest czerwony na bazie i na mutantach. Porownania sladow ruchow AI reczna vs AUTO na tym samym ziarnie nadal brak -> NOTA.
2 (K5 pomiar przed/po): TRAFNY, NIE ZMIERZONO. NOTA/follow-up.
3 (Q90): ODDAL - naprawione w r2 (galaz none bez doktryny w recznej; siege doctrineAuto wylaczone dla gracza), test + mutant czerwony.
4 (Z6 komunikat): ODDAL - komunikat 'ZBLOKOWANA: walczy tylko z wiazacym' istnieje w bazie (battleScene.ts ~l.19930), test asercja odrzucenia rozkazu ataku na innego (q90-test l.103).
5 (Q71 pelnosc): CZESCIOWO TRAFNY. Zmiana wlacza doktryne AI w recznej (potwierdzone testem); pozostale zachowania sa wspolne ze sciezka AUTO i pokryte zielonymi testami istniejacymi, lecz brak testu sladow reczna vs AUTO; roznica brak fali batch w recznej tylko udokumentowana (K1). NOTA.
6 (sweep battle-*): TRAFNY, NIE ZMIERZONO; zielone tylko wybrane bramki. NOTA.
7 (status niezgodny z kontraktem): ODRZUCONY - PASS-WITH-NOTES dopuszczony przy jawnych NIE ZMIERZONO.

BLOKADY: brak technicznych. Luki (NIE ZMIERZONO): K5 pomiar dlugosci/wynikow bitew recznych (speedIdx 9, speedMul 8, >=4 ziarna); test sladow ruchow AI reczna vs AUTO; sweep battle-* baza vs kandydat.
RUNDY: FC po 2/5 rundach.
NASTEPNY KROK: integracja moze isc w pakiecie bitewnym B7; K5 + sweep battle-* wykonac w pomiarze B7 (#449) na poziomie maksymalnym przed deployem.
UWAGI-DLA-ORKIESTRATORA: zmiana minimalna, warunkowana _manualMode (sciezka AUTO nietknieta); ryzyko dotyczy tylko bitew recznych z AI (nowe zachowanie doktryny) - zmierzyc w B7.
DEPLOY/PUSH: NIE WYKONANO
