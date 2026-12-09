# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 - Obrona r5 (Operator, odpowiedz na zarzuty FC/Evaluatora r4)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: odpowiedziec na 5 zarzutow Evaluatora (raport 0c670dcbf7c85e11cabc1c0a99e48d695f796a5e) z dowodem.
ZMIANY/COMMIT: tylko gra/tools/battle-collision-arbitration-test.cjs (2 linie komentarza: luka pokrycia hybryd) oraz ten raport. Kod gry bez zmian.
TESTY: battle-pursuit-move-behavior-test (gra/tools/) na kandydacie: 15/15 pass, mutacje wykryte 6/6, rc=0 (surowe wyjscie: "=== battle-pursuit-move-behavior-test: 15/15 pass, mutacje wykryte 6/6 ==="). Pozostale zarzuty: patrz odpowiedzi nizej (bez nowych przebiegow).
BLOKADY: brak blokad technicznych. Luka pokrycia (zarzut 1) NIEROZSTRZYGNIETA w tej rundzie.
RUNDY: 5/5 (ostatnia runda Operatora wg dispatchu). Ostatni werdykt FC: FAIL (r4). Decyzja wymagana: patrz UWAGI.
NASTEPNY KROK: Evaluator/Final Control r5 na commicie raportu; orkiestrator decyduje o luce hybrydowej (zarzut 1) i o tabeli pelnego zestawu (zarzut 3).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJE (luka pokrycia). Evaluator ma racje: po przepieciu fixtury z Hastati na Triari test collision-arbitration nie sprawdza juz arbitrazu z udzialem hybryd. Przypadek r4 (Hastati vs lucznik, ziarno 1) nie jest objety zadnym testem. Nie zbudowalem w tej rundzie wiarygodnej fixtury hybrydowej: wymagaloby to nowego trace i nowej asercji, a dispatch r5 zakazuje nowych funkcji i zostaje 0 rund. Dodano w naglowku testu jawna notke o luce (bez zmiany asercji). Decyzja: osobny temat z testem hybrydowym albo swiadome przyjecie luki przez orkiestratora. Nie twierdze, ze arbitraz hybryd jest pokryty.
   Dodatkowy fakt z pomiaru r5 (zrodlo: raport operatora sekcja 1): dla skladow bez hybryd (Wojownik, Triari) skrot zdarzen kandydat == baza na ziarnach 1-3. To dowodzi, ze kod salwy nie zmienia arbitrazu niehybryd, ale NIE dowodzi nic o arbitrazu hybryd.

2. PRZYJMUJE (mutRev na innym ziarnie). Zmiana z commitu 35537938d jest jawna w komentarzu testu i w kodzie petli (break po pierwszym ziarnie z infVsRng > 0). Wymog infVsRng > 0 nie zostal oslabiony, ale wykrycie dotyczy 1 z 3 ziaren (ziarno 3 w raporcie r5). Nie obalam. Uznaje to za osłabienie łagodne, ujawnione.

3. PRZYJMUJE (brak tabeli 84 plikow). Pelna tabela plik | baza | kandydat | rc byla w katalogu tymczasowym i zostala usunieta; nie da sie jej zweryfikowac z repo. Ponowny przebieg 84 plikow sekwencyjnie (cztery testy live w timeoucie 300 s, collision ok. 8 min) nie miescil sie w tej rundzie. Liczby z raportu operatora (PP 74, FP 2, FF 4, TT 4) traktuje jako NIEZWERYFIKOWANE. Nazwy testow czerwonych/timeout z raportu sa jedynym przekazywanym dowodem.

4. ZWERYFIKOWANE (T5 wastedInf). Evaluator nie uruchamial testu; uruchomiono go na kandydacie: battle-pursuit-move-behavior-test 15/15 pass, mutacje 6/6, rc=0. Dwa przypadki z r4 (lucznik bez pociskow TRZYMAJ, Hastati z planem uciętym przez arbitraz) opisane w raporcie r5 sekcja 4 nie zostaly przeze mnie odtworzone trace'em, wiec ich wiarygodnosc pozostaje na poziomie raportu. Limit 3% zostaje jako decyzja orkiestratora (zgodnie z dispatchem); test przechodzi.

5. PRZYJMUJE (informacyjne). Test battle-routed-pursued-destroyed-test 48/0 po zmianie fixtury na piechote bez salwy: hybrydy w scenariuszu pościgu nie sa objete. Bez dzialania w tej rundzie; odnotowane.

## Pozostale fakty tej rundy
- collision-arbitration: wykonano tylko poprawke komentarza; asercje i fixtura z commitu 35537938d bez zmian, wiec wynik 30/0 z raportu r5 nie byl ponownie mierzony.
- npm ci --ignore-scripts wykonano w worktree gra/ (tylko do uruchomienia testu T5); node_modules nie jest w commicie.

## UWAGI-DLA-ORKIESTRATORA
1. Luka pokrycia arbitrazu hybryd (zarzut 1) jest realna i nierozstrzygnieta. Kandydat na osobny temat: test hybrydowy z trace per aktywacja dla ziarna 1 (baza 17743c20e vs kandydat).
2. Tabela 84 plikow wymaga ponownego przebiegu, jesli ma byc dowodem; obecnie NIEZWERYFIKOWANE.
3. Wedlug zasad 5/5 runda jest ostatnia: decyzja o przyjeciu luki albo o kolejnym temacie nalezy do orkiestratora.
