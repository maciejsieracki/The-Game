STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-MATRIX-Q2
GOAL: niezalezna ocena kandydata 07c1ae0bf (runda 3: diagnoza K1/K2, >=4 komorki T25) wzgledem bazy cbeccb60d97b5280af323a238ff2e72847ed46b6.
ZMIANY/COMMIT: tylko ten raport (Evaluator). Kandydat oceniany: 07c1ae0bf.

METODA I DOWODY (z surowych JSON, nie z raportu Operatora)
- Allowlista: git diff --name-only cbeccb60..07c1ae0bf = 10-operator-claude.md, evidence-r3-*/**, gra/tools/saveload-matrix-q2-runner.cjs. Zero zmian gra/src, gra/data, testow. Brak oslabionych testow, brak zmian logiki gry. ZGODNE z allowlista.
- Bramki kodu gry (tsc, logic 213, tech-tree, research, unit-replace, combat, unit-power, save-block-pre-capital, battle-save-disabled): NIE uruchamiano; kod gry identyczny z baza (diff -- gra/src pusty), wiec wynik bramek musi byc taki jak na bazie. Tak samo ocenil Operator.
- Chromium / mutacja wlasna: NIE uruchamiano (przebieg jednej komorki T25 = ok. 6-10 min + build). Zamiast tego przeanalizowalem JSON-y programowo (skrypt w scratchpadzie) i sprawdzilem kod zrodlowy.
- K1 potwierdzone z JSON (rzymianie s1 T3): world0 control != control2/save/save2, a control2 == save == save2; pre == post w kazdym z 4 przebiegow; saveInfo.saved=true w save/save2. Zgodne z opisem Operatora.
- T25 potwierdzone z JSON: rzymianie s4242 zgodne 7/7 tur; egipt s4242 world0 rowne, tury 25-26 rowne, od 27 rozne (skarb AI wlasc. 4: 936 vs 1010, wlasc. 7: 260 vs 332; t28: 756/157 vs 904/303) - liczby zgodne z raportem; rzymianie s1: world0 rozne; egipt s1: saved=false.
- K3 kod: aiGoldIncomeByOwner (main.ts:11220) i aiFoodTickNetByOwner (:11223) maja w komentarzu "Nie zapisywana w save"; grep po game/save.ts: brak odwolan. Cytaty plik:linia Operatora PRAWDZIWE.

ZARZUTY (numerowane)
1. [K1, kryterium niespelnione w czesci "zrodlo"] Werdykt "niedeterminizm tworzenia swiata dla seeda 1" bez zrodla (plik:linia) - Operator sam to przyznaje. Dispatch dopuszcza werdykt "niedeterminizm/artefakt" "ze zrodlem i dowodem"; dowod powtarzalnosci jest, zrodla brak. Dodatkowo wzorzec w danych (control rozny, a control2 == save == save2) wskazuje raczej na efekt "pierwszy przebieg po starcie/zbudowaniu" (zimny start, stan procesu/cache) niz na losowosc - raport tego wzorca nie analizuje i nie testuje (np. 3. kontrola po restarcie). Teza "ten sam seed w kreatorze nie zawsze odtwarza uklad AI" jako skutek dla gracza jest wiec NIEPOTWIERDZONA dla zwyklej gry (harness: reseed Math.random + hook, moze byc artefakt harnessu). Dowod: evidence-r3-k1 (world0 macierz rownosci: control vs reszta False, reszta True).
2. [K1, pokrycie] grecy s1 T10 (jedna z 3 komorek "roznych" z r2) NIE zmierzono osobno; przypisanie jej tego samego mechanizmu to zalozenie. Raport to jawnie podaje - uczciwe, ale kryterium K1 dla 3 komorek r2 pokryte tylko dla rzymian s1 T3 (4 przebiegi) i T25 s1 (po jednym).
3. [K2/T25, kryterium "zmierzyc >=4 komorki T25" spelnione formalnie, merytorycznie tylko 2 uzyteczne] Z 4 komorek T25 uzyteczne do porownania zapis vs kontrola sa 2 (rzymianie s4242, egipt s4242); rzymianie s1 = rozne swiaty (K1), egipt s1 = saved=false (powod "nieuchwycony"). Nie zmierzono zadnej komorki T25 dla grekow. Dispatch zadal "2 ziarna x 2 cywilizacje"; efektywnie 1 ziarno x 2 cywilizacje.
4. [K2, harness] Naprawa MATRIX_TOPUP=300 (doladowanie skarbca przed kazdym Zakoncz ture) zmienia ekonomie gracza w kontroli i zapisie jednakowo, ale ucina scenariusz, w ktorym utrzymanie jednostek decyduje o grze; werdykt "regula gry, nie blad" jest dobrze udokumentowany (komunikat okna i konsola EndTurn, zrzut diag-...-control-20.png), wiec zarzut dotyczy tylko zakresu: wyniki T25 odnosza sie do gry z sztucznie podladowanym skarbem.
5. [K3, hipoteza o czasie] Hipoteza Operatora (brak map aiGoldIncomeByOwner/aiFoodTickNetByOwner po wczytaniu => pierwsza tura AI po wczytaniu bez rezerwy) przewiduje rozjazd juz w migawce tury 26 (AI dziala raz tuz po wczytaniu), a dane pokazuja 26 ROWNE i rozjazd od 27 (egipt s4242: t26 wszystkie pola rowne). Hipoteza nie jest wiec dopasowana do danych bez dodatkowego wyjasnienia i NIE zostala potwierdzona mutacja (Operator to zaznacza; ja rowniez nie uruchamialem mutacji). Sam fakt rozjazdu (powtarzalny 2x2, control==control2, save==save2) jest solidnie udowodniony w JSON. Pozostale niezapisywane mapy (aiNnsHoldOwners, aiImprovementBudgetByOwner, aiWonderPracaTickByCity) NIE zbadane - jawnie podane.
6. [Zakres calej macierzy] Kryterium pierwotne (>=24 komorek, wymiar funkcji FAL 947-953, zrzuty kluczowych komorek, pola: badania, budynki/ulepszenia, licznik cudu AI, dyplomacja) nadal NIE spelnione; dumpState nie zwraca tych pol. Runda 3 jawnie je wylaczyla (dodatek), raport oznacza NIE_ZMIERZONO. Wiec nie jest to zarzut do rundy 3, lecz stan tematu: macierz nadal niepelna (16 komorek z JSON, w tym 2 uzyteczne T25).
7. [Proces, drobne] egipt s1 T25 zapis saved=false z powodem "nieuchwycony" - runner w tamtym runie nie zbieral logu konsoli zwiazanego z zapisem (wlaczone dopiero w evidence-r3-t25-repeat dla egipt s4242). Mozliwy kolejny kandydat (zapis odrzucony w egipt s1 T25 - znane okno przedbitewne czy nowy przypadek?) pozostaje bez rozstrzygniecia.

Brak zarzutow o: allowliste, zmiany gry, oslabione testy, falszywe cytaty. Liczby z raportu zgadzaja sie z JSON.

BLOKADY: brak. NIE_ZMIERZONO przez Evaluatora: wlasny przebieg Chromium i mutacja (powod: koszt czasu, kod gry bez zmian, dowod w JSON spojny).
RUNDY: ocena rundy 3/5.
NASTEPNY KROK: Obrona -> Final Control; po FC decyzja orkiestratora o osobnych tematach: K3 (stan AI po wczytaniu, z mutacja/zapisem map), K1 (zrodlo niedeterminizmu / efekt zimnego startu).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA
- K1 wymaga rozroznienia "niedeterminizm gry" od "artefakt harnessu (zimny start)": 3 kolejne przebiegi kontrolne po swiezym restarcie Chromium + porownanie world0.
- K3 do osobnego tematu; sprawdzic dlaczego rozjazd pojawia sie dopiero w t27 (a nie t26).
