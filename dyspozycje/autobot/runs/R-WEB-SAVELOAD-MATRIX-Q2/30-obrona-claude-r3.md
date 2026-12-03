STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-MATRIX-Q2
GOAL: obrona rundy 3 wobec zarzutow Evaluatora (2b2a5aebc): odpowiedz na kazdy zarzut, PRZYJMUJE albo ODRZUCA z dowodem. Kryterium binarne rundy 3: K1 werdykt ze zrodlem i dowodem albo niedeterminizm ze zrodlem; K2 przyczyna ustalona + >=4 komorki T25.
ZMIANY/COMMIT: tylko ten raport (30-obrona-claude.md). Kandydat bazowy 07c1ae0bf: zero zmian w gra/src, gra/data, gra/tools (runner bez zmian). Bez builda i bez Chromium w tej rundzie (koszt: build + ok. 2,5 min na przebieg; decyzja swiadoma, opisana ponizej).
TESTY: NIE_WYKONANO w tej rundzie. Bramki kodu gry nie dotycza (brak zmian w gra/src). Wszystkie liczby ponizej pochodza z odczytu surowych JSON i kodu, nie z pamieci.

ODPOWIEDZI NA ZARZUTY EVALUATORA

Zarzut 1 (K1: werdykt niedeterminizmu bez zrodla; wzorzec control != reszta, control2 == save == save2):
  PRZYJMUJE w czesci dotyczacej zrodla i sformulowania. Korekta: w 10-operator-claude.md slowa "niedeterminizm tworzenia swiata" i "skutek dla gracza: ten sam seed nie zawsze odtwarza uklad" sa ZA MOCNE i WYCOFUJE je. Stan poprawny: rozjazd world0 miedzy przebiegami przy tym samym seedzie i tym samym reseedzie (rzymianie s1 T3: control != control2 = save = save2; pre == post w kazdym przebiegu) — ZRODLO NIE_USTALONE.
  Poszlaka kodowa (NIE dowod, bez mutacji): gra/src/render/scene.ts:1459 const C3_CHUNK_TIME_BUDGET_MS = 14 oraz podzialy czasowe w scene.ts:2699, :2998 (budowa sceny oddaje sterowanie wg zegara performance.now). Budowa sceny jest awaitowana z sekwencji startu swiata (main.ts:51199). Jesli dowolny z 84 wywolan Math.random w gra/src (zob. grep) lezy w sciezce, ktora przeplata sie z tymi partiami, kolejnosc losowan zalezy od czasu. NIE sprawdzono, ktore z 84 wywolan leza w generowaniu swiata; to jest hipoteza do zbadania.
  Wzorzec control2 == save == save2 vs control: NIE przeanalizowany. Proponowany test (nastepna runda, nie wykonany): trzy kolejne przebiegi control rzymianie s1 T3 od zimnego startu przegladarki (MATRIX_CELL=rzymianie:1:3:wysoki MATRIX_RUNS=control, JEDEN Chromium naraz). Jesli world0 pierwszego przebiegu rozni sie od kolejnych dwoch, to artefakt zimnego startu harnessu; jesli nie, zrodlo jest w grze.

Zarzut 2 (grecy s1 T10 nie zmierzona osobno; przypisanie mechanizmu to zalozenie):
  PRZYJMUJE. Grecy s1 T10 pozostaje NIE_ZMIERZONO. Usuwam z wnioskow zdanie, ze ma "ten sam mechanizm". Z 3 komorek "roznych" z rundy 2 tylko rzymianie s1 T3 maja pelny dowod (4 przebiegi); rzymianie s1 T10 i grecy s1 T10 maja tylko wynik rundy 2.

Zarzut 3 (T25: formalnie 4 komorki, uzytecznych 2; brak Grekow T25; drugie ziarno bez porownania):
  PRZYJMUJE. Potwierdzam z JSON: rzymianie s4242 T25 — world0 kontroli = zapis, zgodne 7/7 tur (evidence-r3-t25/rzymianie-s4242-T25-wwysoki-*.json). Egipt s4242 T25 — world0 rowne, rozne od tury 27. Rzymianie s1 T25 — world0 rozne (K1, nieuzyteczne do porownania). Egipt s1 T25 — saveInfo.saved=false (evidence-r3-t25/egipt-s1-T25-wwysoki-save.json), brak porownania. Grecy T25: 0 komorek. Uzyteczne porownania zapis vs kontrola T25: 2. Kryterium "4 komorki" spelnione formalnie, merytorycznie nie.

Zarzut 4 (MATRIX_TOPUP=300 zmienia ekonomie gracza; wyniki T25 dotycza gry z doladowanym skarbcem):
  PRZYJMUJE jako ograniczenie zakresu. Wyniki T25 (w tym werdykt K2) dotycza gry z doladowaniem skarbca gracza do 300 przed kazdym "Zakoncz ture", jednakowo w kontroli i zapisie. Werdykt K2 "regula gry, nie blad" opiera sie na dowodzie z zrzutu okna i konsoli (rzymianie s4242 T25 control, tura 20: "Nie mozna zakonczyc tury. Skarbiec (zloto): po zakonczeniu tury zabraknie 9", konsola "[EndTurn] blocked: prognoza skarbca/spichlerza < 0 (NNS)"; zrzut evidence-r3-k2/diag-rzymianie-s4242-T25-wwysoki-control-20.png) — to dowod, ze gra blokuje ture przy ujemnej prognozie. Nie dowodzi jednak, ze bez doladowania przebieg tury 17-20 jest identyczny w sensie "gracz moze grac dalej": tego nie zmierzono.

Zarzut 5 (K3: hipoteza o niezapisywanych mapach AI nie przewiduje danych; tura 26 rowna, rozjazd od 27):
  PRZYJMUJE. Hipoteza K3 w obecnej formie NIE jest potwierdzona i jej przewidywanie czasowe NIE zgadza sie z danymi. Wycofuje ja jako "wyjasnienie" i zostawiam jako kandydat do badania.
  Co potwierdza kod (fakty, nie mechanizm):
  - gra/src/main.ts:51471-51472 — sciezka wczytania czysci aiGoldIncomeByOwner i aiFoodTickNetByOwner (te same mapy czyszczone sa tez w resecie w main.ts:11918-11919).
  - gra/src/main.ts:44924-44925 — mapy sa ustawiane w przebiegu ekonomii AI (per wlasciciel AI), wiec po wczytaniu sa puste do pierwszego przebiegu ekonomii.
  - Komentarze w main.ts:11220/11223 mowia "Nie zapisywana w save"; grep w gra/src/game/save.ts nie zwraca tych nazw (potwierdzone w tej rundzie).
  Czego NIE zrobiono: mutacji (zapis map lub jawna regula pierwszej tury), wiec nie wiadomo, czy to przyczyna rozjazdu od tury 27. Pozostale mapy: aiNnsHoldOwners (main.ts:11213, czyszczona co turę w :7877), aiImprovementBudgetByOwner (:11248, czyszczona w :46073), aiWonderPracaTickByCity (:6030, czyszczona w :44357) — NIE_ZMIERZONO, czy wplywaja na wynik po wczytaniu.
  Dane stabilne: egipt s4242 T25 — control == control2 (7/7), save == save2, ale control != save od tury 27 (skarb AI wlasc. 4: 936 vs 1010, wlasc. 7: 260 vs 332; evidence-r3-t25 i evidence-r3-t25-repeat). Rozjazd jest powtarzalny 2x2. Mechanizm NIE ustalony.

Zarzut 6 (macierz jako calosc nie spelnia pierwotnego kryterium: >=24 komorek, wymiar FAL 947-953, zrzuty, pola badan/budynkow/cudu/dyplomacji):
  PRZYJMUJE jako stan tematu. Rund 3 jawnie wylaczyla te wymiary (dodatek DODATEK-claude, runda 3, pkt ZADANIE). Macierz ma 16 komorek z JSON (12 z rundy 2 + 4 z T25). Do porownania zapis/kontrola uzyteczne: 9 zgodnych z rundy 2 (T3/T10) oraz 2 z T25 (rzymianie s4242, egipt s4242); reszta to rozjazdy K1 lub brak zapisu. Pola badan, budynkow/ulepszen, licznika cudu AI i dyplomacji NIE_ZMIERZONO (dumpState ich nie zwraca).

Zarzut 7 (egipt s1 T25 saved=false z powodem "nieuchwycony"; mozliwy kolejny przypadek):
  PRZYJMUJE. Nierozstrzygniete. W evidence-r3-t25 (przebieg bez consoleSave) brak logu konsoli zwiazanego z zapisem; consoleSave zebrano dopiero w evidence-r3-t25-repeat, dla egipt s4242. Nie ponowiono przebiegu egipt s1 T25 z logiem zapisu. Czy to znane okno przedbitewne, czy nowy przypadek: NIE_ZMIERZONO.

WYNIK WZGLEDEM KRYTERIUM BINARNEGO RUNDY 3
- K1 (werdykt ze zrodlem i dowodem): NIE SPELNIONE. Zrodlo nieustalone; hipoteza czasowej budowy sceny (scene.ts:1459) i hipoteza K3 (main.ts:51471) wymagaja mutacji lub powtorzen.
- K2 (przyczyna ustalona z dowodem; >=4 komorki T25): CZESCIOWO. Przyczyna ustalona jako regula gry z dowodem (okno + konsola + zrzut) i obejscie harnessu (TOPUP=300, zakres ograniczony wg zarzutu 4). Komorki T25: 4 zmierzone formalnie, 2 uzyteczne.

BLOKADY: brak blokad technicznych. Dwa tematy otwarte bez mutacji: (a) zrodlo rozjazdu world0 przy tym samym seedzie (zob. zarzut 1; test: 3x control rzymianie s1 T3 od zimnego startu); (b) rozjazd AI po wczytaniu od tury 27 (zob. zarzut 5; test: mutacja zapisu map lub jawna regula pierwszej tury, czerwony->zielony na egipt s4242 T25).
NIE_ZMIERZONO: grecy s1 T10 osobno; egipt s1 T25 ponownie z logiem zapisu; grecy T25; wymiar FAL 947-953; pola badan, budynkow, cudu AI, dyplomacji; zrzuty kluczowych komorek poza K2.
Poziom maksymalny (zasada testowania 2026-11-26): Trudny, koszt jednostek Wysoki, wzrost ludnosci Wysoki (przebiegi wysoki), barbarzyncy Trudny, dyplomacja Trudna, kultura/religia Trudny (gracz i AI), rzeki Dużo, 14 typow cywilizacji, jakosc mapy Wysoka. Koszt budynkow w runnerze = Wysoki (MATRIX_BCP domyslnie 'wysoki'; przebiegi K1 w rundzie 3 uzywaly niskiego jako odtworzenie rundy 2 — to pole NIE jest maksimum dla tych porownan). Maksimum uznane za Wysoki, bo to najwyzszy poziom w liscie runnera.
RUNDY: 3/5 (ta runda = obrona rundy 3; bez zmian kodu).
NASTEPNY KROK: Final Control. Orkiestrator decyduje o osobnych tematach: (a) K1 zrodlo: 3x control od zimnego startu + przeglad Math.random w sciezce generowania swiata; (b) K3: mutacja zapisu aiGoldIncomeByOwner/aiFoodTickNetByOwner; (c) T25 Grecy i egipt s1 z logiem zapisu.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA
- Obrona nie dodaje dowodu do K1 ani K3; dodaje tylko poprawne cytaty kodu i wycofuje dwa za mocne sformulowania z 10-operator-claude.md (niedeterminizm jako fakt; "skutek dla gracza").
- Kandydat na naprawe, nie wykonany: ustawienie aiGoldIncomeByOwner/aiFoodTickNetByOwner po wczytaniu (sciezka main.ts:51471), wymaga pomiaru po mutacji.
