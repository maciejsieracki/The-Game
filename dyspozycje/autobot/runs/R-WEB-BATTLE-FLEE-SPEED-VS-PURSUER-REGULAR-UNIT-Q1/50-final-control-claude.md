# 50-final-control-claude — R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (Final Control, runda 1/5 po obronie)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1
GOAL: niezalezny werdykt dla kandydata 26aeac10839e8f2c844ce94d2c52c577321065c6 (baza e3463095e16619133f7e09ba83816f4103404f39): pomiar na zywo ruchu uciekiniera i wygrywajacego scigajacego (zwykly Wojownik), rozstrzygniecie BLAD vs ROZNICA REGUL; zero zmian gra/src i gra/data.

## Co sprawdzilem (wlasne dowody)
- `git merge-base --is-ancestor e3463095e 26aeac108` -> tak (ANC_OK).
- `git diff --stat e3463095e 26aeac108`: 6 plikow, +458/-0: 2 raporty runs/..., `gra/tools/battle-flee-vs-pursuer-{analyze,measure}.cjs`, `battle-flee-vs-pursuer-browser-entry.{ts,html}`. Zero zmian w gra/src i gra/data (allowlista dla gry zachowana).
- Bramki (worktree detach na 26aeac108, `npm ci --ignore-scripts`): `npx tsc --noEmit` exit 0 (0 bledow); logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0.
- Wlasny pomiar live (Chromium, skip, ziarna 11,12,13 x 6 przypadkow = 18 bitew; poziom maksymalny dostepny w harnessie: preset „maly”, Rownina, FF 9): 0 bledow strony, 0 timeoutow. Uciekinierzy: rozklad krokow na jednostkotura {1: 127, 2: 898}, powyzej 2: 0; Wojownik max 2 (limit z danych 2), Lucznik max 1 (limit 1), `ponad_dane` = 0, `normal_neq_dane` = 0 we wszystkich przypadkach. Zwyciezcy z ruchem: Wojownik srednio 2,79-3,41 (max 4), Konnica 4,32-4,42 (max 7). Rozklad zwyciezcow z ruchem: {1:198, 2:225, 3:225, 4:801, 5:19, 6:24, 7:88} (ok. 21% jednostkotur z ruchem to 1-2 kroki). Liczby obrony zreprodukowane z repo przez `node tools/battle-flee-vs-pursuer-analyze.cjs <raw.json>` (zarzut 1 i niereprodukowalnosc: zalatwione dla analizy; surowe pomiary nadal poza repo).

## Ocena zarzutow (bez etykiet rol)
1. maxPerRound liczony po wszystkich rundach: ZASADNY, NAPRAWIONY (maxRoutedPerRound tylko z routed=true; zreprodukowane max 2). Analizator w repo. OK.
2. Zwyciezcy stojacy poza proba, sufit tempa nie mierzony: ZASADNY, NIENAPRAWIONY. Obrona slusznie cofnela H1 z OBALONA na NIE ROZSTRZYGNIETA. To jest sedno zgloszenia wlasciciela („uciekaja szybciej niz atakujacy, ktory wygrywa”) i pytanie (2) pozostaje bez odpowiedzi. -> NAPRAW (FAIL).
3. fleeCap samoodniesieniowy: ZASADNY, naprawiony czesciowo niezalezna kontrola z danych (limit z units.json x combat-params.json, `ponad_dane` = 0, zreprodukowane). Brak testu mutacyjnego (zakaz zmiany gry w tej rundzie) -> NIE ZMIERZONO; akceptuje jako uwage.
4. Niespelnione kryterium binarne (teren, tabela per tura z pozycja przed/po i punktami, tryb reczny, H4, H7): ZASADNY, NIENAPRAWIONY (obrona sama przyznala). Tylko Rownina; brak tabeli per tura; H4/H5/H7 NIE ZMIERZONO. -> NAPRAW (FAIL).
5. Waskie pokrycie klas: ZASADNY, naprawiony czesciowo (Lucznik jako uciekinier zmierzony: 28 jednostkotur w moich 3 ziarnach, limit 1). Konnica nie uciekla w zadnym przebiegu (rowniez u mnie: 0), wiec Konnica-uciekinier (floor(7x0,5)=3, test minimum 1) NIE ZMIERZONA. Uwaga, nie samodzielna podstawa FAIL.
6. Pliki .ts/.html poza dosłowna allowlista *.cjs: ODDAL (uwaga). Hook w prawdziwej scenie wymaga wejscia przegladarkowego, jest precedens (`battle-flee-move-half-browser-entry`); zero wplywu na gre. Rekomenduje akceptacje i dopisanie do allowlisty w dispatchu rundy 3.
7. H2 „OBALONA” przy niezmierzonym midwave: ZASADNY, naprawiony w obronie (H2 obalona tylko dla skip/watch; midwave NIE ZMIERZONA). OK.

## Werdykt i uzasadnienie
Praca jest uczciwa i poprawna technicznie (0 zmian gry, bramki zielone, pomiar powtarzalny, wycofane zbyt mocne wnioski), ale NIE spelnia kryterium koncowego dispatchu: (a) brak tabeli per tura z pozycja przed/po i punktami, (b) brak zroznicowania terenu, (c) brak trybu recznego i zwyciezcow stojacych w kontakcie, co uniemozliwia odpowiedz na pytanie (2). Zgloszenie wlasciciela NIE zostalo odtworzone w sredniej ani w maksimum, ale tez nie zostalo obalone: ok. 21-26% jednostkotur zwyciezcy z ruchem to 1-2 kroki, przyczyna NIEZMIERZONA, a zwyciezcy w kontakcie nie sa w probie. Brak podstaw do DECISION_REQUIRED (nie wykazano, ze sufit tempa jest przyczyna) i brak podstaw do naprawy kodu (BLAD nie stwierdzony: 0 przekroczen limitu 50% w 18+30+10 bitwach).

Stan wiedzy: BLAD (uciekinier > floor(normal x 0,5)): NIE STWIERDZONY (0 przekroczen). ROZNICA REGUL: NIE ROZSTRZYGNIETA. H1 NIE ROZSTRZYGNIETA; H2 obalona tylko skip/watch; H3 obalona dla `_doMove`; H4 niepotwierdzona na Rownie; H5, H7 NIE ZMIERZONO; H6 floor potwierdzony (4->2, 3->1), minimum 1 i Konnica NIE ZMIERZONO.

## Zakres rundy 3 (ten sam ID, Operator HAIKU; tylko pomiar, zero zmian gra/src i gra/data)
1. Instrumentacja zwyciezcow stojacych: dla KAZDEJ jednostki wygrywajacej strony w kazdej turze zapis (nawet bez ruchu): pozycja przed/po, pula ruchu przyznana/wydana, przyczyna zatrzymania (kontakt z wrogiem / zablokowanie / sufit tempa linii PACE / tryb trzymaj). Rozwiazanie bez zmiany gra/src: hook na planowaniu tury/ `_movementPointsFor`, albo odczyt stanu sceny przed i po turze.
2. Para uciekinier-scigajacy w tej samej turze (kontakt): w ilu turach uciekinier przebywa WIECEJ heksow niz scigajacy go zwyciezca i dlaczego; z wylaczonym i wlaczonym sufitem tempa (przelacznik w harnessie, nie w grze).
3. Teren: co najmniej Rownina + Wzgorze/Las/rzeka-brod (H4), tryb reczny (H5), Konnica jako uciekinier (wymusic rout konnicy), ?inject=midwave (H2).
4. Test mutacyjny narzedzia na kopii (mnoznik_ruchu 1,0 w kopii poza repo) — czy kontrola `ponad_dane` wykrywa regres.
5. Akceptacja allowlisty: `gra/tools/battle-flee-vs-pursuer-*.{cjs,ts,html}`.
Tabela per tura (tura, jednostka, rola, stan, pozycja przed/po, punkty przyznane/wydane, limity) zapisana jako plik wynikowy, nie tylko srednie.

## TESTY
tsc 0 bledow; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; wlasny pomiar live 18 bitew (ziarna 11-13) bez bledow i timeoutow; analiza przez `gra/tools/battle-flee-vs-pursuer-analyze.cjs`.

## BLOKADY
Brak blokad technicznych. Braki merytoryczne: patrz „Zakres rundy 3”.

## RUNDY
1/5 zuzyta (Operator r1 + obrona) -> FAIL -> runda 2 z tym samym ID (numeracja wg orkiestratora; zakres pod nazwa „runda 3” w dokumentach obrony odpowiada kolejnej rundzie Operatora).

## NASTEPNY KROK
Operator (HAIKU) kolejna runda wg „Zakres rundy 3”; potem Evaluator i Final Control. Nie integrowac kandydata 26aeac108 do main jako rozstrzygniecia tematu (mozna zachowac narzedzia pomiarowe jako baze dla nastepnej rundy: refs/keep).

## UWAGI-DLA-ORKIESTRATORA
- Surowe wyniki moich przebiegow: /tmp/claude-0/fc-fvp/ (poza repo, do sprzatniecia).
- Zadne narzedzie tworzace sesje nie bylo uzywane.

DEPLOY/PUSH: NIE WYKONANO
