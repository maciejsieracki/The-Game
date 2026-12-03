STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-MATRIX-Q2
GOAL: runda 3: rozstrzygnac zmierzeniem K1 (rozjazd po wczytaniu, seed 1) i K2 (tura staje w t17-20 przy T25); zmierzyc >=4 komorki T25.
ZMIANY/COMMIT: gra/tools/saveload-matrix-q2-runner.cjs (snapshoty world0/pre/post, diagnostyka blokady + zrzut ekranu, MATRIX_CELLS/BCP/NAFTER/TOPUP, przebiegi control2/save2, log konsoli zwiazany z zapisem). Evidence: evidence-r3-k1/, evidence-r3-k2/, evidence-r3-t25/, evidence-r3-t25-repeat/. Zero zmian gra/src i gra/data, wiec bramki kodu gry (tsc, logic, tech-tree itd.) NIE uruchamiano (nie dotyczy).

== K1: ROZJAZD world0 przy tym samym seedzie i reseedzie (przed zapisem). ZRODLO NIE_USTALONE; hipoteza niedeterminizmu NIE potwierdzona (korekta w 30-obrona-claude.md, zarzut 1). NIE blad zapisu/wczytania (pre == post). ==
Przebieg: rzymianie s1 T3, ustawienia jak w r2 (koszt budynkow niski), 4 przebiegi: control, control2, save, save2 (evidence-r3-k1/). Stan zrzucony: world0 (tuz po zalozeniu stolicy, przed turami i przed zapisem), pre (tuz przed zapisem), post (tuz po wczytaniu).
- world0: control != control2, control != save, control != save2; control2 == save == save2. Rozne swiaty (civTypeId miast AI, pozycje miast i jednostek) przy tym samym seedzie 1 i tym samym reseedzie RNG, zanim cokolwiek zapisano.
- pre == post w KAZDYM z 4 przebiegow (miasta, jednostki, skarb, zapas zywnosci): round-trip zapisu nie zmienia mierzonych pol.
- Potwierdzenie na T25 (evidence-r3-t25/): rzymianie s1 i egipt s1: world0 kontroli != world0 zapisu; rzymianie s4242 i egipt s4242: world0 rowne. Rozjazdy z r2 (rzymianie s1 T3/T10, grecy s1 T10) = porownanie dwoch roznych swiatow. Grecy s1 T10 osobno NIE_ZMIERZONO (zakladam ten sam mechanizm).
- Zrodlo niedeterminizmu NIE ustalone do pliku:linia (kod generatora map i planu klastrow bierze seed z parametrow, a reseed Math.random w harnessie nie wystarcza). Skutek dla gracza: NIE_ZMIERZONO (wycofane jako nieudowodnione). Wniosek metodyczny: komorki s1 nadaja sie tylko do kontroli pre==post, nie do porownania z kontrola.

== K2: WERDYKT = REGULA GRY (nie blad); harness nie prowadzil ekonomii. ==
- rzymianie s4242 T25 control, tura 20 (evidence-r3-k2/): okno "Nie mozna zakonczyc tury. Skarbiec (zloto): po zakonczeniu tury zabraknie 9. Pomoga: podatek zlota +5/ture; rozwiazanie jednostek +16/ture. Nawet maksymalny podatek nie wystarczy - zmniejsz wydatki (rozwiaz jednostki)", konsola "[EndTurn] blocked: prognoza skarbca/spichlerza < 0 (NNS)". Stan: 1 miasto, skarbiec 1, wplywy +6, koszty -16 (utrzymanie jednostek), netto -10, endTurnInProgress=false, bez flag await. Zrzut OBEJRZANY. Zwykly gracz widzi czytelny komunikat i moze rozwiazac jednostki.
- Naprawa harnessu: MATRIX_TOPUP=300 (skarbiec gracza doladowywany do 300 przed kazdym "Zakoncz ture", jednakowo w kontroli i zapisie; hak __ledgerRealPathDebug.setTreasury). Po niej T25 przechodzi do tury 31 we wszystkich 4 komorkach, 0 zatrzyman.

== Komorki T25 (maksymalne ustawienia, topup 300, 6 tur po wczytaniu = tury 26-31) ==
| komorka | zapis | world0 kontrola=zapis | pre==post | tury 25-31 vs kontrola |
| rzymianie s4242 T25 | zapisano (t25) | tak | tak | ZGODNE 7/7 |
| egipt s4242 T25 | zapisano (t25) | tak | tak | ROZNE od t27: skarb AI wlasc. 4 i 7; od t30 jednostki; powtorzone 2x2 |
| rzymianie s1 T25 | zapisano | NIE (K1) | tak | niewazne (rozne swiaty) |
| egipt s1 T25 | NIE zapisano (saved=false, powod nieuchwycony) | NIE (K1) | trywialnie | NIE_ZMIERZONO |
Razem z r2 (12 komorek T3/T10: 9 zgodnych, 3 rozne = artefakt K1 z uwagi powyzej): 16 komorek z JSON w evidence; informacyjne dla zapisu: 9+2 (rzymianie s4242 T25 zgodne, egipt s4242 T25 rozne) plus kontrole pre==post.

== K3 (NOWY kandydat BLAD GRY, powtarzalny 2x2): AI po wczytaniu wydaje zloto inaczej niz w grze bez zapisu ==
Komorka egipt s4242 T25: control i control2 identyczne (7/7 tur), save i save2 identyczne miedzy soba, ale rozne od kontroli: tura 26 zgodna, tura 27 skarb AI wlasciciel 4: 936 (kontrola) vs 1010 (zapis), wlasciciel 7: 260 vs 332; t28: 756 vs 904 / 157 vs 303; t29: 161 vs 396 / 135 vs 286; t30: 168 vs 490 / 137 vs 373 oraz roznice w jednostkach AI (58 jednostek), t31 94 jednostek. Zapis w T25 (saved=true, pre==post w polach mierzonych). Kontrola w T25 rzymianie s4242 zgodna: rozjazd zalezy od sytuacji AI.
Minimalna sciezka: egipt s4242, Trudny, koszty Wysoki, topup 300: dojsc do t25, Menu->Zapisz, wczytaj, 6 tur: AI 4 i 7 maja wiecej zlota niz w partii bez zapisu od 2. tury po wczytaniu (kupuja mniej / inaczej).
Hipoteza (NIE udowodniona mutacja): gra.src main.ts:11220 aiGoldIncomeByOwner i :11223 aiFoodTickNetByOwner - komentarze mowia wprost "Brak wpisu (tura 1, po wczytaniu zapisu) = regula rezerwy nieaktywna ... Nie zapisywana w save" (R-WEB-AI-PURCHASE-MAINTENANCE-RESERVE-Q1, R-WEB-AI-ARMY-UPKEEP-Q2). Po wczytaniu AI przez pierwsza ture dziala bez rezerwy i bramki zapasu zywnosci, wiec kupuje wedlug dawnej bramki. Dodatkowo niezapisywane: aiNnsHoldOwners (main.ts:11213), aiImprovementBudgetByOwner (:11248), aiWonderPracaTickByCity (:6030) - NIE sprawdzano. Naprawa NIE wykonana (poza zakresem; wymaga decyzji, czy pierwsza tura po wczytaniu ma byc identyczna). Skutek dla gracza: po wczytaniu AI zachowuje sie inaczej niz bez zapisu (czesto kupuje wiecej/mniej jednostek), partia nie jest powtarzalna po save/load.

UWAGI-DLA-ORKIESTRATORA:
1. Seed nie determinuje swiata (K1): kandydat na osobny temat "determinizm swiata dla seeda" (nie zwiazany z zapisem). Zrodlo do znalezienia (porownac przebiegi s1 z flaga CIV_RIVER_PROFILE i bez, sprawdzic Worker/asynchroniczne etapy).
2. K3 powyzej: kandydat na naprawe (zapis pol AI lub jawna regula "pierwsza tura po wczytaniu") po decyzji; test: macierz egipt s4242 T25 jako czerwony->zielony.
3. egipt s1 T25: saveRoundTrip zwrocil saved=false (powod nieuchwycony; w tym runie log konsoli zwiazany z zapisem nie byl jeszcze zbierany); NIE_ZMIERZONO.
4. Znane NIE-bledy zgodnie z dispatchem (podzialPracy po wczytaniu, okno przedbitewne) - nie raportowane.
5. Poziom maksymalny uzyty: Trudny, koszt budynkow Wysoki (w r3 domyslnie; K1 powtorzony z niskim, zeby odtworzyc r2), koszt jednostek Wysoki, wzrost ludnosci Wysoki, barbarzyncy Trudny, dyplomacja/wojna Trudna, kultura gracza i AI Trudny, rzeki Duzo, 14 typow cywilizacji, jakosc mapy Wysoka. Nie ustawiano (hak nie pozwala / poza zakresem): wymiar funkcji FAL 947-953, zrzuty ekranu kluczowych komorek poza K2 (NIE_ZMIERZONO).

BLOKADY: brak blokujacych; NIE_ZMIERZONO: grecy s1 T10 (K1 osobno), egipt s1 T25 zapis, wymiar funkcji FAL 947-953, wiele pol (badania, budynki/ulepszenia na mapie, licznik cudu AI, relacje dyplomatyczne) - dumpState ich nie zwraca.
RUNDY: 3/5.
NASTEPNY KROK: Evaluator; potem decyzja orkiestratora o osobnych tematach K1 (determinizm swiata) i K3 (stan AI po wczytaniu).
DEPLOY/PUSH: NIE WYKONANO
