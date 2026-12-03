STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-BITWA-DEAD-UNIT-DISAPPEARS-Q2
GOAL: zabita jednostka znika z grafu sceny i stanu gry po bitwie; odtworzyc ducha albo uczciwie zglosic NIE_ODTWORZONO.
ZMIANY-COMMIT: kandydat 0fa17a8d1c0f9af099cc62d2f5fafd3589d720a4; baza d6752ee5c jest przodkiem (git merge-base --is-ancestor = tak). git diff --stat: 14 plikow, wylacznie gra/tools/battle-dead-unit-* oraz runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/** (allowlista OK; zero zmian gra/src, gra/data, WERSJE.md, gra-robocza, rust-port).
TESTY (wlasny przebieg FC, node_modules z npm ci, Chromium headless):
- tsc --noEmit: exit 0.
- battle-dead-unit-disappearance-browser-test.cjs: exit 0 (pole i oblezenie; damage>0, dead/removed true, model i pasek odpiete, pole zwolnione, errors []). Zarzut 3 potwierdzony i rozstrzygniety: _singleBlow losuje trafienie przez this._combatRng, wiec Math.random=0 nie wymuszal trafienia; naprawa to przypiecie _combatRng w harnessie, bez zmiany gry. Uznane.
- battle-dead-unit-e2e-browser-test.cjs (5 trybow domyslnych, trudnosc Trudny x1.05 obie strony = maksimum poziomu trudnosci w scenie bitwy): auto 48 zabojstw / 0 naruszen / obronca; skip 36/0 / atakujacy; manualskip 35/0 / atakujacy; midskip 42/0 / obronca; skip:siege 8/0 / remis. orphanMax 0, hp0Alive 0, deadVisible 0, deadAttached 0, errors [] w kazdym. Exit 0.
- Liczby zabojstw roznia sie miedzy przebiegami (nieczterminizm, potwierdza zarzut 5), ale inwariant 0 naruszen trzyma w kazdym. Wartosci liczbowe z tabeli Operatora to nie kryterium; kryterium to 0 naruszen.
- Nie powtarzano auto:siege i manualnoskip (JSON-y Obrony: evidence/e2e-ghost-audit-r2-siege.json 8 zabojstw/0 naruszen; r2-manualnoskip.json 29/0, bez werdyktu - zob. BLOKADY).
- 5 bramek referencyjnych z R-PROC-AUTOBOT: nie uruchamiane; zmiany nie dotykaja gra/src ani gra/data (tylko narzedzia testowe), wiec nie moga ich zmienic. Ogolnie NIE_ZMIERZONO.
OCENA ZARZUTOW:
1 (kryterium binarne): CZESCIOWO OBRONIONY. Dla auto, skip, manualskip, midskip, skip:siege, auto:siege wynik zywy 0 naruszen. manualnoskip: 0 naruszen, brak werdyktu (zbyt wolna petla rund) - NIE_ZMIERZONO uczciwie. _skipInstantFallback, etykiety DOM/roster w pelnej grze, duch szyku: NIE_ZMIERZONO. Brak naprawialnego w tej rundzie (wymaga osobnego sterownika/pelnej gry) - ODDAL jako uwaga.
2 (maksymalny poziom): ODDAL czesciowo. Trudnosc Trudny zastosowana w scenie bitwy. Koszty x4, rzeki=9, civTypesCount=14 nie wchodza do BattleScene (uzasadnione), nie zmierzone.
3: NAPRAWIONE (patrz wyzej).
4 (zrzuty): wycofane slowo OBEJRZANE w obronie; zrzuty nieoceniane wizualnie; inwariant opiera sie na grafie sceny (liczniki), nie na pikselach. Uwaga.
5: potwierdzone nieczterminizm; nie wplywa na werdykt. Uwaga.
6: bez znaczenia dla werdyktu.
WNIOSEK: brak naruszenia inwariantu "zabity znika z grafu sceny" w zadnym zmierzonym trybie, na maksymalnym poziomie trudnosci sceny. Ducha NIE ODTWORZONO w zmierzonym zakresie. Gra nie wymaga zmian; naprawa dotyczy harnessu.
BLOKADY: (1) werdykt recznej bitwy bez skip NIE_ZMIERZONO; (2) _skipInstantFallback, etykiety DOM/roster w pelnej grze, duch szyku NIE_ZMIERZONO; (3) koszty x4, rzeki=9, civTypesCount=14 NIE_ZMIERZONO; (4) 5 bramek referencyjnych nieuruchamiane (brak zmian w kodzie gry).
RUNDY: FC po rundzie 2/5.
NASTEPNY KROK: integracja allowlisty (tylko gra/tools + runs) przez orkiestratora; warunek wznowienia NIE_ODTWORZONO: sterownik rund recznej bitwy w pelnej grze albo zapis/kroki wlasciciela z widocznym duchem.
UWAGI-DLA-ORKIESTRATORA: osobny temat na sterownik recznej bitwy z werdyktem i pomiar etykiet DOM/roster w pelnej grze; dyspozycja nie nakazuje poprawek gry.
DEPLOY/PUSH: NIE WYKONANO
