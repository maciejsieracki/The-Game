# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — obrona Operatora (odpowiedź na raport Evaluatora r3, commit f1c72b468)

STATUS: FAIL
DOMAIN: GAME (generator rzek)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (RIVBEST)
GOAL: rzeki powstają zawsze w najlepszym osiągalnym wyniku; hierarchia ujść duża→morze, średnia→duża, mała/ciek→średnia; RIVER_MAX_ATTEMPTS = 3; odstępy N/M z tabeli. Wynik tej rundy: zrobione zarzut 6 i ponowna próba ujść failed; regresje 1–3 NIE usunięte; pomiary po r3 NIE wykonane.
BAZA: 917dbc4e2 (kandydat r3, zarzucany). Commit obrony: a9b3baf90 (kod) + commit tego raportu (patrz pole `sha`).

## ZMIANY-COMMIT (a9b3baf90)
- `gra/src/map/gen-helpers.ts`: tabela odstępów ziaren (BASE_N / BASE_M, rozmiar x poziom; typ = puste nadpisania) wbudowana w plik (allowlista). Dodana jedna powtórka z ujść oznaczonych `failed` po wyczerpaniu kandydatów (`failedSweepUsed`, ta sama stała RIVER_MAX_ATTEMPTS na rzekę).
- `gra/src/map/riverSeedSpacing.ts`: USUNIĘTY (był poza allowlistą).
- Nie zmieniono: wartości parametrów, newGameMapDefaults.ts, data/*.json, WERSJE.md, gra-robocza/, rust-port/, test river-best-effort-no-all-or-nothing-test.cjs.

## ODPOWIEDŹ NA ZARZUTY
1. PRZYJMUJĘ. Potwierdzone przebiegiem na a9b3baf90: river-sea-buffer-test 7 pass / 2 fail (kontynenty s42: 17 złych mas, worst 18; ziemia s99: ujścia main co <=42, worst 68). Baza 7b314562a = 9/0. NIE NAPRAWIONE w tej rundzie.
2. PRZYJMUJĘ. river-mouth-gap-enforce-test 3 pass / 1 fail (kontynenty s42: 17 złych mas, worst 18 > 7). Baza 4/0. NIE NAPRAWIONE.
3. PRZYJMUJĘ. river-tree-proportion-test --quick: 50 pass / 6 fail (w tym granica short 8 i 56: zachowany=false). Baza 56/0. Przyczyna krótkich cieków: riverHierarchyPrune wymaga (dla short) styku z rzeką średnią; wynika z reguły właściciela DODATEK R3 („mała i krótki ciek → średnia"), sprzecznej z zasadą r1 „krótkie cieki bez zmian". Patrz BLOKADY pkt 1.
4. PRZYJMUJĘ. Raport Operatora r3 (10-operator-claude.md) podawał 9/0, 4/0, 56/0 — niezgodne z pomiarem (powyżej). Korekta: wyniki 7/2, 3/1, 50/6.
5. PRZYJMUJĘ. Spadek rzek (wg Evaluatora: małe 3790→2575, krótkie 727→77 na 9 mapach Standardowy/DUŻO) NIE został ponownie zmierzony po r3. NIE_ZMIERZONO. Hipoteza mechanizmu (NIE potwierdzona): brak pełnego 1:4:16 nie cofa już głównej, więc licznik `placed` osiąga `want` przy mniejszej liczbie średnich/małych.
6. PRZYJMUJĘ i NAPRAWIONE: riverSeedSpacing.ts przeniesione do gen-helpers.ts, plik usunięty (a9b3baf90). Allowlista zachowana.
7. PRZYJMUJĘ, NIE ZROBIONE w tej rundzie: (a) skracanie od źródła — nie wdrożone; (b) dopływy poniżej celu — niezweryfikowane; (c) ECHO R3e (dystans 2 od cudzej rzeki) — niewdrożone; (d) pomiary przed/po (czas, lądy bez rzeki per klasa, kompletne vs częściowe drzewa, RIVFAIL) — NIE_ZMIERZONO; (e) bramki referencyjne map-gen-regression i river-grid-coverage — NIE_ZMIERZONO.
8. PRZYJMUJĘ. Warunek dla short w riverHierarchyPrune („którykolwiek hex sąsiaduje ze średnią") jest słabszy niż reguła „ujście w średniej" (p[0] = złącze). NIE zmieniony w tej rundzie — zmiana zależy od decyzji z pkt 1 w BLOKADACH.
9. PRZYJMUJĘ. Brak sekwencyjnego pomiaru czasu przed/po w tej rundzie. Ostatni pomiar Evaluatora: ok. 66–70 s na mapę Standardowy/DUŻO; baza 44–131 s zależnie od obciążenia. NIE_ZMIERZONO.
10. PRZYJMUJĘ jako zmianę wymagającą decyzji. Medium: sameGap i oppGap oba = N (wcześniej 5/2); small oba = M (wcześniej 1/1). Dispatch R3f podaje jedno N i jedno M; nie ma zgody na zachowanie oppGap=2. Wpływ na liczbę rzek nie zmierzony (pkt 5). Patrz BLOKADY pkt 2.

## TESTY (commit a9b3baf90, surowe wyniki; katalog gra/)
- `node_modules/.bin/tsc --noEmit`: 0 błędów (exit 0).
- river-best-effort-no-all-or-nothing-test.cjs: 17 pass / 0 fail (hierarchia: 0 naruszeń na 9 mapach; determinizm: 0 różnic).
- river-sea-buffer-test.cjs: 7 pass / 2 fail (baza 9/0).
- river-mouth-gap-enforce-test.cjs: 3 pass / 1 fail (baza 4/0).
- river-tree-proportion-test.cjs --quick: 50 pass / 6 fail (baza 56/0).
- NIE_ZMIERZONO w tej rundzie: river-grid-coverage-test, map-gen-regression-test, rv-measure2 (przed/po), czasy generowania, lądy bez rzeki per klasa.

## BLOKADY
1. DECISION_REQUIRED (krótkie cieki): reguła hierarchii z DODATKU R3 usuwa krótkie cieki mas 8–56 bez średniej (wg Evaluatora na mapach Standardowy/DUŻO 727→77). Zasada r1 „krótkie cieki bez zmian" jest z nią sprzeczna. Warianty dla właściciela: A) nie usuwać krótkich cieków bez średniej — łamie hierarchię ujść; B) hierarchia ściśle (obecny stan) — mniej krótkich cieków, wymaga zmiany generowania tak, by kończyły się w średniej. Konsekwencje testowe: A — asercja short z r1 wraca; B — asercja granicy 8/56 w river-tree-proportion do przepisania.
2. DECISION_REQUIRED (oppGap średniej, pkt 10): N dla obu odstępów średniej (jak teraz) czy zachować 2 dla strony przeciwnej.
3. BLOK REGRESJI (pkt 1–3): nie naprawione w tej rundzie. Wymaga diagnozy licznika `placed` / rezygnacji z rollbacku głównej (pkt 5) i pomiaru; nie zgaduję.
4. Brak pomiarów po r3 i bramek referencyjnych (pkt 5, 7, 9).

## RUNDY
RUNDY: 4/5 (obrona r3). Ostatni werdykt: Evaluator r3 = FAIL (10 zarzutów).

## NASTĘPNY KROK
Orkiestrator: (1) zadać właścicielowi DECISION_REQUIRED z pkt 1 i 2 (ABC z konsekwencjami dla gry i testów); (2) po decyzji — kolejna runda Operatora: diagnoza regresji sea-buffer/mouth-gap/proportion (pkt 1–3), pomiary przed/po z sekwencyjnym czasem (pkt 5, 9), skracanie od źródła i ECHO R3e (pkt 7), bramki referencyjne. Nie uznawać tematu za PASS bez tych wyników.

DEPLOY/PUSH: NIE WYKONANO
