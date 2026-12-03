STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-MATRIX-Q2
GOAL: niezalezny werdykt rundy 3 dla kandydata 4c472af3f (baza cbeccb60d97b5280af323a238ff2e72847ed46b6): K1 werdykt ze zrodlem i dowodem; K2 przyczyna ustalona + >=4 komorki T25.
ZMIANY/COMMIT: kandydat 4c472af3f (potomek 07c1ae0bf, potomek bazy; `git merge-base --is-ancestor cbeccb60d 4c472af3f` = tak). `git diff --stat` baza..kandydat: 22 plikow, 387355+/91-; poza runs/R-WEB-SAVELOAD-MATRIX-Q2/** jedynie gra/tools/saveload-matrix-q2-runner.cjs (allowlista OK). gra/src, gra/data, WERSJE.md, rust-port, gra-robocza: ZERO zmian (diff pusty). `git diff --check` czysty. Brak nowych zakazanych operacji w zmianach.
TESTY (wlasne, w swiezym worktree na 4c472af3f, npm ci --ignore-scripts; gra/src identyczne z baza, wiec wyniki = wyniki bazy):
- tsc --noEmit: exit 0
- logic-test: 213/213 OK
- tech-tree-test: 20 pass, 0 fail
- research-test: 33/33 ALL GREEN
- combat-test: 6/6 pass
- save-block-pre-capital-test: PASS=26 FAIL=0
- battle-save-disabled-test: 8 PASS / 0 FAIL
- unit-replace, unit-power: NIE URUCHOMIONO (brak zmian kodu gry; reszta bramek potwierdza baze).
- Niezalezna weryfikacja dowodow z surowych JSON (evidence-r3-k1/rzymianie-s1-T3-wwysoki-{control,control2,save,save2}.json): macierz rownosci perTurn.world0 = TFFF/FTTT/FTTT/FTTT (control rozny od pozostalych trzech, ktore sa wzajemnie rowne); pre==post w kazdym z 4 przebiegow (true x4); pozycje miast z world0 poczatkowo takie same w prefiksie, rozne dalej. evidence-r3-t25/egipt-s1-T25-wwysoki-save.json: saveInfo = {saved:false, turnAtSave:25}. Cytaty kodu: main.ts:51471-51472 (clear aiGoldIncomeByOwner/aiFoodTickNetByOwner przy wczytaniu), main.ts:11220-11223 ("Nie zapisywana w save") potwierdzone. Zarzuty Evaluatora 1-7 i odpowiedzi obrony zgodne z surowymi danymi.
OCENA ZARZUTOW (bez etykiet rol):
1 (K1 bez zrodla): SLUSZNY. Dane pokazuja tylko, ze world0 rozni sie miedzy przebiegami przed zapisem, a round-trip jest bezstratny w mierzonych polach (pre==post). Zrodlo rozjazdu nieustalone; scene.ts:1459 to poszlaka bez dowodu. Wzorzec control != reszta nie zostal zbadany (test 3x control od zimnego startu nie wykonany). NAPRAW.
2 (grecy s1 T10 niezmierzone): SLUSZNY, obrona przyjela; NIE_ZMIERZONO. ODDAJ (uwaga).
3 (T25: 2 uzyteczne z 4): SLUSZNY; formalnie 4 komorki, merytorycznie 2 (rzymianie s4242 zgodne 7/7; egipt s4242 rozne od t27). Brak Grekow T25. ODDAJ.
4 (TOPUP=300): SLUSZNY jako ograniczenie zakresu; werdykt K2 "regula gry" jest poparty zrzutem i konsola ([EndTurn] blocked, prognoza < 0), wiec K2 jako przyczyna uznany. ODDAJ.
5 (K3 hipoteza nie pasuje do danych): SLUSZNY; przewidywanie t26 sprzeczne z danymi (t26 rowne, rozjazd od t27); obrona slusznie wycofala wyjasnienie. Sam rozjazd (egipt s4242 T25, 2x2 powtarzalny, control==control2, save==save2, control!=save) jest REALNYM, powtarzalnym znaleziskiem. ODDAJ jako osobny temat (mutacja zapisu map / reguly pierwszej tury).
6 (macierz < 24 komorek, brak wymiaru FAL 947-953 itd.): SLUSZNY jako stan tematu (16 komorek z JSON, 11 uzytecznych do porownania); nie wina rundy 3.
7 (egipt s1 T25 saved=false): SLUSZNY; nierozstrzygniete, NIE_ZMIERZONO. NAPRAW w kolejnej rundzie (powtorzyc z logiem konsoli zapisu).
WYNIK WZGLEDEM KRYTERIUM BINARNEGO RUNDY 3:
- K1: NIE SPELNIONE (brak zrodla; werdykt "niedeterminizm" wycofany przez obrone, pozostaje "artefakt/rozne swiaty ze zrodlem NIE_USTALONYM"). Zmierzone i uczciwie opisane: round-trip nie zmienia pol (pre==post), co wyklucza blad zapisu w tych komorkach, ale kryterium wymagalo zrodla.
- K2: SPELNIONE merytorycznie (przyczyna = regula gry, dowod: okno + konsola + zrzut OBEJRZANY przez Operatora; harness naprawiony MATRIX_TOPUP); T25: 4 komorki formalnie, 2 uzyteczne.
- Wniosek: kryterium jako calosc niespelnione (K1) -> FAIL. Brak regresji, brak naruszen granic, raport uczciwy (NIE_ZMIERZONO jawne).
POZIOM MAKSYMALNY: zgodnie z raportem Operatora (Trudny, koszty Wysoki, rzeki Duzo, 14 typow, kultura/dyplomacja/barbarzyncy Trudni); K1 powtorzony z niskim kosztem budynkow dla odtworzenia r2 - to nie maksimum, zauwazone.
BLOKADY: brak technicznych. Otwarte: (a) zrodlo rozjazdu world0 przy seedzie 1; (b) rozjazd AI po wczytaniu od t27; (c) grecy s1 T10, egipt s1 T25 zapis, grecy T25; (d) wymiar FAL 947-953 i pola badan/budynkow/cudu AI/dyplomacji.
RUNDY: 3/5 zuzyte; werdykt FC: FAIL. Dwie rundy pozostaly.
NASTEPNY KROK: runda 4 TEGO SAMEGO ID, zawezona: (1) 3x control rzymianie s1 T3 od zimnego startu + przeglad Math.random/asynchronicznych etapow w sciezce generowania swiata -> zrodlo K1 z plik:linia ALBO werdykt "artefakt zimnego startu harnessu" z dowodem; (2) egipt s1 T25 powtorzony z logiem zapisu, Grecy T25; (3) K3: mutacja (zapis/ustawienie aiGoldIncomeByOwner i aiFoodTickNetByOwner po wczytaniu, main.ts:51471) z testem czerwony->zielony na egipt s4242 T25 - ewentualnie wydzielic jako osobny temat naprawczy (priorytet gry nad testami) i zamknac macierz z NIE_ZMIERZONO dla reszty.
UWAGI-DLA-ORKIESTRATORA:
- K3 jest kandydatem BLAD GRY o realnym skutku (partia po wczytaniu rozni sie od partii bez zapisu: AI ma po t27 inny skarb i armie); wg priorytetu "naprawy gry > pomiary" warto wydzielic jako osobny temat; decyzja, czy pierwsza tura po wczytaniu ma byc identyczna, jest techniczna (nie pytanie ABC), chyba ze zmienia format zapisu widocznie dla gracza.
- Uwaga proceduralna: 4c472af3f nie wystepuje w zadnej galezi zdalnej widocznej po fetchu (obiekt jest lokalnie); przed integracja/refs/keep upewnij sie, ze jest wypchniety.
DEPLOY/PUSH: NIE WYKONANO
