# 00-dispatch — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 8db48a40c5a2de63f953cc5d46dc8e952f5bee38
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-silnik, gałąź claude-wip/d5-teksty-silnik

## WYZWALACZ
Rejestr D5 poz. 43. Poz. 12 zostawiła 191 z 203 pól tekstowych DTO silnika jako „nie zbadane” (runs/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/15-przeglad-dto-r3.tsv, blok A). Nie wiadomo, które z nich pokazują po polsku w angielskiej wersji gry. BAZA = poz. 44; integracja po niej.

## NAJPIERW — pomiar zamiast czytania pole po polu
Metoda znacznika: w harnessie jsdom z językiem EN (`npm run harness:i18n` i jego sceny; bez zmian w src/ produkcyjnym) podstaw do KAŻDEGO pola tekstowego DTO wartość z unikalnym znacznikiem (np. `⟦Dto.pole⟧wartość`), narysuj panele i zbierz znaczniki, które doszły do widocznego tekstu, title, aria-label i placeholder. Pola używane jako klucz lub identyfikator (porównania, słowniki, data-*) mogą przez znacznik zepsuć rysowanie: dla nich podstaw znacznik osobno, po jednym polu, i zapisz skutek.
Wynik: tabela 203 pól z klasą dokładnie jedną z:
 a) nie dochodzi do widocznego tekstu;
 b) dochodzi, ale jest tłumaczone po drodze (dowód: miejsce tłumaczenia);
 c) dochodzi bez tłumaczenia i niesie nazwę własną, liczbę albo tekst wpisany przez gracza — zostaje;
 d) dochodzi bez tłumaczenia i niesie polski tekst z danych lub silnika;
 e) panel rysujący pole nie ma sceny w harnessie — pole NIEZBADANE, z nazwą brakującej sceny.

## GOAL
Wiadomo na podstawie pomiaru, które teksty silnika pokazują się po polsku w wersji angielskiej, a te, które da się przetłumaczyć po stronie UI, są przetłumaczone.

## KRYTERIA KOŃCA (binarne)
- K1: tabela wszystkich 203 pól (TSV) z klasą a–e, wartością przykładową i dowodem; narzędzie pomiaru w tools/ do ponownego uruchomienia; zero pól bez klasy. Klasa e jest dopuszczalna, ale jawnie policzona.
- K2: klasa d, skończony zbiór wartości (nazwy z danych gry, etykiety): tłumaczenie po stronie UI istniejącym mechanizmem (locales/en, dataText/valueLabel itp.); PL wynik znak w znak bez zmian.
- K3: klasa d, teksty składane w silniku (zdania ze zmiennymi): lista dla działów D3/D6 (pole, przykład, plik Rust, proponowana zmiana DTO). Bez zmian w Rust.
- K4: wartość bez tłumaczenia (nieznany klucz) pokazuje tekst z danych, nie pusty napis ani błąd; test.
- K5: test regresji: pola klasy b i naprawione d czerwienią się, gdy tłumaczenie zniknie (pokaż mutację).
- K6: istniejące testy zielone: node --test, npm run check, test:i18n, typecheck, typecheck:harness, harness:i18n, harness:newgame, harness:mapa-duza, repin-ui2c/ui3b/ui3c/ui3d bez różnic względem bazy.
- K7: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Grep nie dowodzi, że pole jest tłumaczone; dowodem jest wynik znacznika. Nie zmieniaj klasy e na a tylko dlatego, że nic się nie narysowało. Podaj liczby każdej klasy z pliku TSV, nie z pamięci.

## ALLOWLISTA
locales/{pl,en}/*.ftl, src-tauri/frontend-v2/src/** (tylko miejsca pokazujące pola klasy d) i testy obok, src-tauri/frontend-v2/tools/** (narzędzie pomiaru, test, listy i manifesty zmienione tym tekstem), raporty w runs/<ID>/. Bez Rust, workflow i gra/.

## BRAMKI
K6 oraz tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Zmienne: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Komentarze w nowym kodzie po angielsku. Linia Claude-Session w commicie jest dozwolona. Równolegle poz. 29 zmienia klucze sld-overwrite-1 i bmhd-technologia: nie ruszaj ich. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU — zakres rundy 2 (2026-12-24)
Rozstrzygnięcie pytań z 10-operator-r1.md (techniczne, właściciel niepotrzebny):
1. Zakres: ani A w całości, ani B. Mierzymy panele, które gracz dziś naprawdę widzi, czyli moduły ui/ i rendering/ osiągalne z src/main.ts po importach (bez `import type`). Dział policzył: 71 plików, w ui/ m.in. newGameFlow, aiCivPicker, rivalsPanel, saveLoadPanel, hexInfoPanel, hexTileYieldSection, foundFirstCityPanel, armyListHud, minimapHud, mapToolbarHud. Pozostałe panele (empireDetailPanel, cityPanel/*, diplomacy*, sciencePicker itd.) nie są podłączone do gry.
2. Definicja inwentarza: 246 wystąpień z AST types.ts. Dodaj pola tekstowe DTO spoza types.ts, których używają moduły osiągalne (np. controller/newGameCatalog.ts, unitCard.ts, bridgeTypes.ts, renderPayload.ts).

Nowa klasa:
 f) żaden moduł osiągalny z main.ts nie czyta pola — panel niepodłączony; do pomiaru po montażu. Wyznacza ją narzędzie (graf importów + odczyt pola), nie ręka.

Kryteria rundy 2 (zastępują K1–K3 i K5; K4, K6, K7 bez zmian):
- L1: narzędzie liczy osiągalność z main.ts i samo przypisuje klasę f; mutacja (dołożony import panelu w main.ts na kopii) zmienia klasę.
- L2: każde pole czytane przez moduł osiągalny ma klasę a–d z pomiaru znacznikiem i wartość przykładową. Klasa e dopuszczalna tylko z konkretną przyczyną przy polu; cel: zero.
- L3: źródłem wartości są prawdziwe dane gry (katalog z silnika albo gra/data, jak w harness:newgame), nie wymyślone literały.
- L4: klasa d ze skończonym zbiorem wartości przetłumaczona po stronie UI; PL znak w znak bez zmian. Klasa d składana w silniku: lista dla D3/D6 (pole, przykład, plik Rust, propozycja).
- L5: test w CI-owym zestawie (`node --test` albo harness:i18n) czerwieni się, gdy pole klasy b lub naprawione d straci tłumaczenie; pokaż mutację dla co najmniej 3 pól z różnych paneli.
repin-ui3b 37 różnic = baza, nie blokuje. Linia trailera z atrybucji systemowej nie blokuje.

## DOPISEK DZIAŁU — runda 3 (2026-12-24)
Kierunek rundy 2 przyjęty, 45 tłumaczeń przeczytanych, bez uwag. Do domknięcia:
- P1 (8 otwartych pól klasy d): prawdziwe wartości weź z silnika. Wolno czytać rust-port/engine/src i rust-port/view-model/src oraz uruchomić na kopii w scratchpadzie jednorazowy test/przykład Rust wypisujący odpowiedź katalogu nowej gry (macierz cywilizacji, podgląd startu, menu) do JSON; do repo wchodzi tylko plik danych testowych dla harnessu, bez zmian w Rust. Dla każdego pola wypisz zbiór wartości.
- P2: paramLabel (ok. 93), intensityLabel, statusLabelPl, descs oraz statusReasonPl, blockedReasonPl, modelLine, o ile są stałymi zdaniami ze skończonego zbioru: tłumaczenie po stronie UI tym samym mechanizmem (dataText, klucze data-…). Zdania składane ze zmiennymi: lista dla D3/D6 (pole, przykład, plik:linia Rust, propozycja: kod + argumenty w DTO); w EN pokazują nadal tekst z silnika. To rozstrzyga pytanie o miejsce tłumaczenia; właściciel niepotrzebny.
- P3: test zupełności: każda wartość z pliku danych (P1) ma klucz w locales/en/data.ftl; brak = czerwony.
- P4: 13 pól klasy e: pola zapytań wysyłanych do silnika (…Input, …QueryDto, …Request) nie są tekstem dla gracza; klasa a z dowodem kierunku (UI → silnik). Pozostałe zmierz przez createRustNewGameQueriesProvider z odpowiedzią z P1.
- P5: znaleziska spoza inwentarza wchodzą w zakres: CivOption.religia (15 wartości) przetłumacz; brak nazwy surowca „zywnosc” w panelu pola: sprawdź, czy ten klucz naprawdę może przyjść z silnika, i dodaj nazwę PL i EN tylko wtedy.
- P6: L5 uznane za spełnione dwoma panelami, jeśli trzeci panel z tekstem z silnika nie jest osiągalny; zapisz wynik narzędzia jako dowód. Sprawdź też rivalsPanel i armyListHud.
- P7: klasa f a dostępy przez `any` (5%): wypisz te miejsca w plikach osiągalnych i potwierdź, że nie czytają pól klasy f.
- repin-ui3b: porównaj zbiór 37 różnic z bazą, nie tylko liczbę.
Pisownia EN brytyjska w nowych tekstach (Labour, Defence).

## DOPISEK DZIAŁU — runda 4 (2026-12-24)
Runda 3 przyjęta. Dział przeczytał 137 tłumaczeń. Zostaje tylko:
- Q1 (błędy tłumaczenia): „obleczenie” to literówka w danych (oblężenie), nie „encirclement”: `data-matrix-param-walka_atak_obleczenie` = „Combat · attack · siege”, `…walka_obrona_obleczenie` = „Combat · defence · siege”. `kult_slonca_inti` = „Cult of the Sun (Inti)”. Literówki w danych PL nie poprawiaj (zgodność z webem); wpisz ją na listę K3 dla D3/D6.
- Q2 (rivalsPanel, trzeci panel): w EN przetłumacz etykietę bez zmian w Rust. Etykieta to części rozdzielone „ · ” (display-names-params.json): część równa nazwie cywilizacji z civs.json → `data-civ-name-*` (ten sam klucz co kreator); ostatnia część równa „miasto-państwo”, tylko gdy isCityState → nowy klucz w locales/en/data.ftl („city-state”); nazwa miasta i każda nieznana część bez zmian. To samo dla `startPlan.aiOwners[].displayName`. PL znak w znak bez zmian; wielkość i kolejność części bez zmian. Popraw opis na górze pliku („front używa label 1:1”). Helper cywilizacji wspólny z kreatorem, bez kopiowania.
- Q3: test w zestawie `node --test`: EN „Sparta · Greeks · city-state”, PL „Sparta · Grecy · miasto-państwo”, nieznana cywilizacja i etykieta bez separatora pokazują tekst z silnika; po przełączeniu języka panel się przerysowuje. Mutacja czerwieni.
- Q4: rivalsPanel i CivOption.religia dopisz do tabeli jako pozycje spoza inwentarza, z klasą.
Bramki K6 jak dotąd. Nic nie wymaga decyzji właściciela; po Q1–Q4 status PASS lub PASS-WITH-NOTES.

## DOPISEK DZIAŁU — po rundzie 5 (2026-12-24), LIMIT-5-EXCEEDED
Final Control r5 = FAIL. Nie ma regresji: wszystkie bramki zielone, tłumaczenia i testy sprawdzone. Powód: (F1) lista armii pokazuje surowe typy jednostek („wojownik”), brak znany sprzed tematu i dotąd niezauważony; (F2) opis wykluczenia 96 pól w nagłówku narzędzia brzmiał jak dowód.
Dział: F1 → nowa pozycja 68 I18N-LISTA-ARMII w rejestrze; F2 → zdanie w nagłówku narzędzia poprawione (tylko komentarz, po Final Control). F3–F5 → do poz. 68 jako drobne. O przyjęciu decyduje orkiestrator.
Po dołączeniu wip (konflikt w src/main.ts: odświeżanie listy rywali z wip, tłumaczenia z tematu) test narzędzia zaczerwienił się: przypięta liczba 96 pól zmieniła się na 106 przez cudzy kod. Dział zdjął to przypięcie i oparł test osiągalności na stałym main.ts w kopii, bo oba pękałyby przy każdym nowym panelu innych działów. Zmiana testu po Final Control. Orkiestrator przyjął temat (wariant A).
