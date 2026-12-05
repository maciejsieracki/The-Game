STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: niezalezny werdykt FC dla kandydata 9ac30fe4c (baza 4ef11507a582228b4647c4c8cffaf0da064be98e); r4 = rozstrzygniecie F1-F4 po FC r3 FAIL
ZMIANY/COMMIT: kandydat 9ac30fe4c; `git merge-base --is-ancestor 4ef11507a 9ac30fe4c` = TAK; `git diff --stat 4ef11507a 9ac30fe4c` = 10 plikow (+584/-52): 2 raporty runs/<ID>/ + 8 plikow gra/tools/battle-flee-vs-pursuer-* i battle-sideways-*; ZERO zmian gra/src i gra/data (0 trafien w diffie); w allowliscie r4. Poprawka pogoni (PURSUIT_REPLAN, battleScene.ts:5928) jest juz w bazie 4ef11507a (z r3), nie w diffie r4. Raport FC: commit wprowadzajacy ten plik (report_sha w odpowiedzi).
TESTY (wlasne przebiegi na 9ac30fe4c, Chromium /usr/bin/google-chrome, poziom: harness bez suwakow, preset maly, tempo 9 = maks.):
- tsc --noEmit: exit 0. logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- battle-pursuit-ally-claim-test: PASS; kod holds=6 (prog <=25) vs mutacja PURSUIT_REPLAN=false holds=194; fleeBreaches 0 w 3881 (kod) i 4193 (mutacja) jednostkotur uciekinierow, fleeMax 2 (regula 50% z danych); boczne kroki 49,7% vs 46,7% (+3,0 pp, tylko raport).
- battle-flee-move-half-test: 34 PASS/0 FAIL (2 przebiegi osobno); 31 PASS/0 FAIL w przebiegu rownoleglym z 2 innymi testami (liczba asercji zalezy od obciazenia; 0 FAIL stabilnie).
- battle-neverrout-hold-test: kandydat 56 PASS/2 FAIL ("Chaska trzyma, reszta ucieka (seed 2)" fled 0 killed 10; "Chaska po stronie obrony (seed 1)" fled 0 killed 10). Wlasna mutacja PURSUIT_REPLAN->false (baza r3): 57 PASS/1 FAIL (tylko "Chaska po stronie obrony (seed 1)") = potwierdza, ze NOWY FAIL to skutek poprawki pogoni, a drugi FAIL jest przedistniejacy. Zmiana cofnieta (git checkout), drzewo czyste.
- ai-test: 297 passed, 0 failed.
- battle-collision-arbitration-test: 29 ok / 1 FAIL ("live z odwroconym priorytetem: piechota ustepuje lucznikowi (0 > 0)") = przedistniejacy (zgodny z raportem Operatora; pierwszy przebieg padl na wyjatku harnessu podczas mojej mutacji src, powtorzony osobno).
BLOKADY: DECISION_REQUIRED F1 (neverrout-hold: czy uciekajaca armia ma byc dobijana w calosci) - wymaga odpowiedzi wlasciciela; czerwony test zostaje czerwony do decyzji (asercji nie zmieniano). Otwarta luka F3 (kroki po ciosie, ziarno 5, obszar Q64). Przedistniejace czerwone: collision-arbitration, neverrout-hold "Chaska po stronie obrony".
RUNDY: 4/5 (FC po obronie r4). Nastepna = 5/5 ostatnia.
NASTEPNY KROK: pytanie ABC do wlasciciela o F1 (turniej C-018, jezykiem skutku dla gracza); po odpowiedzi: A = dostosowanie asercji testu + integracja/FALA; B = cofniecie poprawki pogoni (wraca zgloszony blad).
DEPLOY/PUSH: NIE WYKONANO

# Ocena zarzutow Evaluatora (po obronie)
1. Liczba flee-move-half (31 vs 34): obrona POPRAWILA raport (34). Moj pomiar: 34/0 osobno, 31/0 przy rownoleglym obciazeniu - liczba asercji nie jest stala, ale 0 FAIL tak. ZALATWIONY (nie cytowac liczby PASS jako stalej).
2. Wzrost krokow po ciosie na ziarnie 5 (199->283): obrona wycofala twierdzenie o szumie; stan NIE ROZSTRZYGNIETY. r4 nie zmienia gra/src; poprawka pogoni z r3 jest w bazie, wiec to uwaga dla Q64/BATTLEREG, nie powod FAIL. ODDAL jako UWAGA: wymog "kroki po ciosie nie rosna" NIE jest dowiedziony na 5 ziarnach; potrzebny pomiar na wiekszej liczbie ziaren przed wdrozeniem FALI z pogonia.
3. Warianty DECISION_REQUIRED: obrona usunela duplikat C; zostaja A (zostawic pogon: uciekajacy gina zamiast uciec; 8 ziaren: dotarlo do krawedzi 5->3, bitwy srednio 13,1->10,5 tury) i B (cofnac: wraca zgloszony blad). Rozne skutki dla gracza. ZALATWIONY; pytanie ma jawnie napisac, ze B przywraca blad zgloszony przez wlasciciela.
4. Placeholder SHA: obrona zastapila opisem. ZALATWIONY.
5. Mutacja danych 0,5->1,0 (overLimit=548): NIEZWERYFIKOWANA przez Operatora, Evaluatora i obrone; ja jej nie powtarzalem (NIE ZMIERZONO). Niezalezne dowody reguly 50% w moich przebiegach: 0 przekroczen w 3881 jednostkotur z DANYCH (ally-claim-test) i mutacja kontrolna PURSUIT_REPLAN wykrywana (holds 6 vs 194). ODDAL jako UWAGA.

# UWAGI-DLA-ORKIESTRATORA
- Kandydat NIE nadaje sie do deployu przed odpowiedzia wlasciciela na F1; kod pogoni (z r3) jest juz w 4ef11507a, a FALA na ROBOCZA wymaga zgody.
- 10-operator-claude.md ma sekcje "ARCHIWUM r3" z nieaktualnymi liczbami (31/0) - nie traktowac jako aktualnych.
- Surowe logi FC: /tmp/fcq1 (poza repo; do sprzatniecia). gra/node_modules (npm ci --ignore-scripts) nietrackowane.
