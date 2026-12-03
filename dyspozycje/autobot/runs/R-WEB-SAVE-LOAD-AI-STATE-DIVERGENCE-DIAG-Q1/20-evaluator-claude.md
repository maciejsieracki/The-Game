STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalic przyczyne rozjazdu AI po wczytaniu zapisu (K3, egipt s4242 T25, od t27) potwierdzona mutacja; naprawa z testem czerwony->zielony albo dowod artefaktu.
ZMIANY-COMMIT: oceniany kandydat 01b571c76 (baza dc4149b70). Allowlista: 15 plikow, wszystkie dozwolone (runs/<ID>/**, gra/tools/ai-save-diff-*.cjs, gra/tools/saveload-matrix-q2-runner.cjs). gra/src BEZ zmian (diff stat pusty). Brak zmian gra/data, WERSJE.md. Raport oceny: ten plik.
TESTY (odtworzone przeze mnie na detached 01b571c76, npm ci --ignore-scripts): tsc --noEmit exit 0; logic 213/213; tech-tree 20/0; research 33/33; combat 6/6; unit-replace 21/21; unit-power 6/0; save-block-pre-capital PASS=26 FAIL=0 (w tym mutant czerwieni); battle-save-disabled 8 PASS/0 FAIL. Runner: node --check OK. Zywy przebieg Chromium (reprodukcja K3, mutacje) NIE odtworzony przez Evaluatora (NIE_ZMIERZONO; ocena evidence z plikow).
ZARZUTY:
1. Kryterium binarne niespelnione: przyczyna rozjazdu t27 NIEPOTWIERDZONA mutacja (operator sam: FAIL). Brak naprawy i brak dowodu artefaktu; brak testu czerwony->zielony. Miejsce: 10-operator-claude.md "WERDYKT PRZYCZYNY".
2. Evidence nie dowodzi deklarowanych liczb: skarb-out-m3..m6.txt i skarb-out-diag2.txt zawieraja t27 tylko z wartosciami 936/260 (wartosci kontroli wg dispatchu); wartosci zapisu 1010/332 nie wystepuja w zadnym pliku evidence (grep 1010 = 0). Raport twierdzi "936 vs 1010" - nie weryfikowalne z artefaktow; linie skarb sa ponadto uciete. Surowe JSON-y przebiegow (~8 MB) nie sa w repo.
3. Mutacja M6 (maps-out-m6.txt, skarb-out-m6.txt) jest w evidence, ale raport opisuje tylko M1-M5; M6 bez opisu i bez wyniku w raporcie. Zrzut M6 pokazuje inne klucze roznic (cities, cityProd, scal, cityOrderState PRE!=POST) niz diag2.
4. Wskazowka nie sciagnieta: w maps-out-m6 pole "cities" roznie sie kontrola vs zapis juz w t25/t26 (przed pierwszym rozjazdem skarbu w t27), a w diag2 aiGoldIncomeByOwner/aiFoodTickNetByOwner roznie sie juz w t25/t26 przy rownych skarbach. Pierwszy rozni sie skladnik (dochod/wydatek/zakup AI w T26) nie zostal wyizolowany; krok 2 z dispatchu (rozbicie sumEconomyForOwner per owner 4,7) niewykonany.
5. Mutacje niewyczerpujace: cityOrderState, kolejnosc iteracji map/tablic, diplomacyRelations/playerStateByHuman, RNG strumieni AI - nietestowane (przyznane przez operatora). Dispatch wymagal pelnej tabeli pol AI "zapisywane/niezapisywane, rowne/rozne" - raport podaje liste opisowa, nie tabele.
6. Diagnostyczny hook zrzutu map AI istnieje tylko jako patch (evidence/diag-hook-AISTATE.patch), nie w kodzie; akceptowalne wg allowlisty (gra/src nietkniete), ale mutacje M1-M5 nie sa utrwalone jako patche - brak odtwarzalnosci mutacji.
UWAGA pozytywna: zakres i allowlista czyste, gra nietknieta, bramki zielone, brak oslabionych testow, runner kompiluje sie.
BLOKADY: zywy przebieg nie powtorzony przez Evaluatora.
RUNDY: ocena rundy 1/5.
NASTEPNY KROK: FAIL -> runda 2 tego samego ID wg krokow 1-3 z 10-operator-claude.md, z dolaczeniem surowych wynikow obu stron (kontrola i zapis) per owner 4 i 7 oraz patchy mutacji.
DEPLOY-PUSH: NIE WYKONANO
