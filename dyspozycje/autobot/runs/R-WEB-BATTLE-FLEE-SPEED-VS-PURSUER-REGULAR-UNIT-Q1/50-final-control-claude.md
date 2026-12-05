STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (Final Control, runda 3/5)
GOAL: niezalezny werdykt dla kandydata 4ef11507a (baza d69ddf975eda14422d5ee0a82ea7c27197168476): zwyciezca nie traci poscigu za zywym rozbitym wrogiem przez kolizje rezerwacji pola; regula 50% ruchu uciekiniera bez zmian.

ZMIANY/COMMIT:
- Kandydat 4ef11507a jest potomkiem bazy (git merge-base --is-ancestor d69ddf975 4ef11507a = TAK).
- git diff --stat d69ddf975..4ef11507a: 4 pliki, +194/-174: gra/src/battle/battleScene.ts (+9/-2 w _beginAutoBatchPhase, filtr `truncated`, marker PURSUIT_REPLAN), gra/tools/battle-pursuit-ally-claim-test.cjs (nowy, 96 linii), runs/<ID>/10-operator-claude.md i 30-obrona-claude.md.
- Allowlista r3 (runs/<ID>/**, gra/tools/battle-pursuit-*-test.cjs, minimalnie gra/src/battle/**): ZGODNA. Zero zmian gra/data, WERSJE.md, gra-robocza, rust-port.
- Zmiana kodu jest minimalna i adresuje wskazana przyczyne (pieszy zwyciezca z celem routed===true przeplanowuje sie zamiast stac). Nie dotyka _continueAfterStrike ani _doAttack (Q64).

TESTY (wlasne przebiegi FC, gra/, npm ci --ignore-scripts, bez build/dev):
- tsc --noEmit: 0 bledow.
- logic 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0 (wszystkie exit 0) = piec bramek referencyjnych + tsc ZIELONE.
- battle-pursuit-ally-claim-test (kandydat): PASS exit 0. KOD holds=6, fleeBreaches=0 (4042 jednostkotur, max 2), lateralPct 47,3%; MUTACJA PURSUIT_REPLAN=false holds=184, lateralPct 46,6% (raport, +0,7 pp; szum, asercja (d) zamieniona na raport).
- battle-pursuit-move-behavior 13/13 (mutacje 6/6); battle-flee-move-half 34/0; battle-flee-speed-parity 52/0; battle-line-advance-uniform exit 0; battle-pace-latch 5/5; battle-flee-manual 16/0 — wszystko exit 0.
- battle-collision-arbitration: moj przebieg przerwany limitem 280 s (EXIT=124) w sekcji determinizmu; NIE potwierdzone niezaleznie ani na kandydacie, ani na bazie (obrona deklaruje 29 ok/1 FAIL na obu). ai-test NIE URUCHAMIANY (wolny, zmiana jest w scenie bitwy).
- **battle-neverrout-hold-test: REGRESJA wprowadzona przez kandydata.** Baza d69ddf975: 57 PASS / 1 FAIL w 3 z 3 przebiegow (jedyny FAIL: "Chaska po stronie obrony (seed 1) kr.1 przegrani uciekinierzy widocznie uciekaja (fledAtEdge > 0)", total 10 killed 10 fled 0). Kandydat 4ef11507a: 56 PASS / 2 FAIL w 3 z 3 przebiegow; dodatkowy NOWY FAIL "Chaska trzyma, reszta ucieka (seed 2) kr.1 ... fledAtEdge > 0" (total 10, killed 10, fled 0, hpEnd 0). Powtarzalne, nie szum.

OCENA ZARZUTOW (bez etykiet rol):
1. Niestabilna asercja (d): obrona przerobila ja na raport. ZASADNE i NAPRAWIONE; po zmianie test nie zalezy od szumu. Przyjete (os labienie asercji (d) jest uczciwe: raport, nie dowod).
2. Brak dowodu braku regresu BATTLEREG: ZASADNE, NIEUSUNIETE. Raport +0,7 pp w moim przebiegu (+0,8 operatora, +1,6/+3,7 u Evaluatora) — miara bocznych krokow (~47-50%) nie rozroznia regresu; sondy battle-sideways-* brak. Nierozstrzygniete, BATTLEREG #331 otwarty. ODDAL jako uwaga (poza zakresem tego tematu), ale uniemozliwia deklaracje „bez regresu".
3. Niespelnione wymagania dispatchu r3 pkt 1 (tryb reczny z poleceniami gracza >=2 scenariusze, rzeka/brod osobno, naturalna Konnica-uciekinier): ZASADNE, NIEWYKONANE (obrona przyznaje NIE ZMIERZONO). NAPRAW.
4. Pozostalosc 6-8 holdow zajetych przez sojusznika przy 15 bitwach (prog <=25): ODDAL, w limicie; zachowanie przy zywym celu poza zakresem (szyk W19).
5. Przedistniejacy FAIL battle-collision-arbitration: ODDAL, ale moj niezalezny pomiar nie potwierdza go (timeout) — NIE ZMIERZONO przeze mnie.
6. Niedeterminizm tego samego ziarna: ODDAL; zrodlo NIE ZMIERZONO (hipoteza wspolnego Math.random niepotwierdzona).

NOWY ZARZUT FC (NAPRAW, powod FAIL):
7. battle-neverrout-hold-test: kandydat zamienia 1 przedistniejacy FAIL w 2 FAIL (nowy: seed 2 "Chaska trzyma, reszta ucieka", wszyscy 10 przegranych ginie, 0 dociera do krawedzi). Przyczyna prawdopodobna: poscig po poprawce dobija uciekinierow, zanim dobiegna do krawedzi — czyli zamierzony skutek zmiany w kolizji z asercja, ktora wymaga, by przegrani widocznie uciekali. Albo to (a) zmiana pozadana i asercja wymaga swiadomej decyzji (kwestia gry: czy uciekinierzy maja sie zdazyc wycofac — pytanie ABC wlasciciela, nie rozstrzygane tu), albo (b) nadmierny poscig. Operator/obrona tego testu nie uruchomili ani nie opisali. Zadne z dwoch nie zostalo zbadane.

WERDYKT: FAIL.
Uzasadnienie: (i) kandydat wprowadza powtarzalna nowa czerwona asercje w istniejacym tescie bitwy, niezgloszona w raportach; (ii) wymog dispatchu r3 pkt 1 (tryb reczny, rzeka/brod) niespelniony; (iii) brak dowodu braku regresu BATTLEREG. Same bramki referencyjne, tsc i test tematu sa zielone, a poprawka kodu jest minimalna i dziala na zmierzonej przyczynie (holds 184 -> 6 przy 15 bitwach, 0 przekroczen reguly 50%).

BLOKADY:
- Nowy FAIL battle-neverrout-hold-test (seed 2) na kandydacie vs baza.
- Tryb reczny/rzeka-brod/naturalna Konnica NIE ZMIERZONO.
- BATTLEREG nierozstrzygniety (brak sondy battle-sideways-*).
- battle-collision-arbitration i ai-test nieweryfikowane przeze mnie.

RUNDY: 3/5 (zuzyte 3; ostatni werdykt FAIL); do wykorzystania: r4.

NASTEPNY KROK: r4 tego samego ID: (1) zbadac nowy FAIL neverrout-hold seed 2 (kto dobija uciekinierow i czy to zamierzony skutek poscigu); jesli skutek zamierzony i dyskusyjny dla gry -> DECISION_REQUIRED z jednym zdaniem skutku dla gracza per wariant (bez proponowania), jesli nadmierny -> poprawka; (2) pomiar trybu recznego i rzeki/brodu; (3) sonda bocznych krokow z wieksza liczba ziaren; (4) uruchomic battle-collision-arbitration z wiekszym limitem i ai-test na bazie i kandydacie.

UWAGI-DLA-ORKIESTRATORA: temat pokazuje, ze test battle-neverrout-hold powinien wejsc do listy bramek tematow zmieniajacych _beginAutoBatchPhase. Przebiegi FC w /tmp/fcfp/ (logi claim1.log, rel.log).

DEPLOY/PUSH: NIE WYKONANO
