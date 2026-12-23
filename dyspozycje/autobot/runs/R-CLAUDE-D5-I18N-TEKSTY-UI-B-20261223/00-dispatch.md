# 00-dispatch — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 5c99618085850e45c80cb586928b6dd54aaa44e0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b, gałąź claude-wip/d5-teksty-ui-b

## WYZWALACZ
Rejestr D5 poz. 12: dokończenie wyciągania tekstów UI po R-CLAUDE-I18N-TEKSTY-UI-A-20261222. Zostały jawne wyjątki w src-tauri/frontend-v2/tools/i18n-visible-text.allow.json (ok. 45 plików) i pliki, których skaner nie obejmuje, bo nie mają znacznika nakładki.

## NAJPIERW — stan PRZED
1. Raporty tematów UI-A, TEST-PL-EN i EN-PRZEGLAD (runs/), README harnessu i18n, tools/i18n-overlay.mjs.
2. Inwentaryzacja: polskie teksty WIDOCZNE w trybie EN. Dwa niezależne źródła: (a) każdy wpis allow.json sklasyfikowany: a = identyfikator lub wartość wewnętrzna, b = tłumaczony w chwili rysowania (wskaż gdzie), c = widoczny po polsku w EN; (b) pliki src/** z literałami tekstowymi UI bez t(), w tym bez znacznika nakładki, oraz teksty przychodzące z silnika (kody i komunikaty DTO pokazywane wprost). Dla newGameFlow.ts klasyfikacja już jest (poz. 10: grupa c pusta), nie powtarzaj jej.
Wynik: tabela plik:linia, tekst, klasa, gdzie widoczne.

## GOAL
W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą, a w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.

## KRYTERIA KOŃCA (binarne)
- K1: tabela inwentaryzacji kompletna dla obu źródeł, z liczbami per klasa.
- K2: wszystkie teksty klasy c będące tekstem interfejsu przeniesione do Fluent (PL dokładnie jak dotąd, EN dodane, brytyjska pisownia), mechanizmem nakładki istniejącym w repo. Wpisy klasy c usunięte z allow.json; pozostałe wpisy mają powód a albo b.
- K3: teksty pochodzące z silnika: jeśli jest już kod lub klucz, tłumacz po stronie UI; jeśli wymaga zmiany DTO lub silnika, NIE zmieniaj, wypisz do osobnej pozycji. Nazwy i wartości-klucze danych bez zmian.
- K4: teksty zostające po polsku tylko do odświeżenia widoku (43 wyjątki „stale” harnessu) to osobna pozycja 23: nie naprawiać, wymienić.
- K5: bramki bajtowe i liczniki wyłączeń (manifesty i repin-r4-exclusions.json) zielone bez podnoszenia liczb ponad to, co wynika z importu t/tryT; każde podniesienie z klasą i uzasadnieniem.
- K6: dowód w działaniu: harness i18n rozszerzony o co najmniej po jednym przypadku dla każdego ekranu, w którym coś przeniesiono (EN bez polskiego tekstu, PL bez zmian), oraz mutacja (cofnięte tłumaczenie → czerwony).
- K7: przebieg CI na gałęzi — po pushu przez dział; w raporcie NIE WYKONANO.
Jeżeli tekstów klasy c jest więcej niż ok. 80, przenieś najczęściej widoczne ekrany w całości, a resztę podaj jako listę z liczbami; nie zostawiaj ekranu przetłumaczonego częściowo.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz klasyfikacji „a” lub „b” bez wskazania miejsca użycia (plik:linia). Zakaz pisania „EN bez polskich tekstów” poza ekranami faktycznie sprawdzonymi w harnessie; wymień ekrany niesprawdzone.

## ALLOWLISTA
locales/pl/**, locales/en/**, src-tauri/frontend-v2/src/** (tylko podmiana literałów na t()/tryT i import), src-tauri/frontend-v2/tools/i18n-*, tools/repin-*.json, tools/pin-manifest.json (tylko sha wynikające ze zmian), tools/dom-harness/** (harness i18n i jego lista wyjątków; baza newgame tylko przy wykazanej konieczności), raporty w runs/<ID>/. Bez gra/, Rust, workflow i src/ dotyczącego okna 3D.
Nie ruszaj: odmiany polskiej (poz. 25), pisowni brytyjskiej istniejących tekstów (26), numeru zgłoszenia (27), cudzysłowów (29).

## BRAMKI
npm run typecheck, check, test:i18n, harness:i18n, harness:newgame, node --test (src i tools), git diff --check. Niezależne bramki uruchamiaj równolegle.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK 2026-12-23 14:15 UTC — runda 2 (rozstrzygnięcie działu, R-PROC §10)

BLOCK z rundy 1 nie wskazuje żadnej przeszkody zewnętrznej: zakres był duży, ale wykonalny. Podziału na osobne tematy nie ma. Kolejność pracy w rundzie 2:
1. Skaner: skrypt (poza repo albo jako rozszerzenie tools/i18n-visible-text*) wypisujący wszystkie literały tekstowe z src/** (AST przez typescript z node_modules, nie grep), z plik:linia i kontekstem użycia. Kandydaci: literały z polskimi znakami, literały równe wartościom z locales/pl oraz literały w pozycjach renderowanych (textContent, innerHTML, title, aria-label, el(...), szablony HTML), także bez polskich znaków (np. „Hunowie”).
2. Klasyfikacja a/b/c każdego kandydata po deduplikacji, w pliku TSV w runs/<ID>/ (plik, linia, tekst, klasa, miejsce użycia). Liczby per klasa z tego pliku. Reguły zbiorcze są dozwolone, jeśli reguła jest zapisana i sprawdzona próbą 20 wierszy.
3. Klasa c → Fluent PL i EN. Znane na pewno: diplomacyPanel.ts:207–210 (Hunowie, Chińczycy, Grecy, Egipcjanie; wzorzec Sparty z linii 206). Najpierw sprawdź, czy te nazwy nie mają już kluczy w data.ftl.
4. Bramka i18n-visible-text rozszerzona tak, żeby łapała kandydatów bez polskich znaków w pozycjach renderowanych; fałszywe trafienia jako jawne wyjątki a albo b z miejscem użycia.
5. K3, K4, K5, K6 jak w dispatchu.
Status BLOCK tylko przy przeszkodzie, której nie da się usunąć w allowliście, z jej nazwą. Duży zakres nie jest blokadą. Jeśli klasa c przekroczy ok. 80 tekstów, obowiązuje reguła całych ekranów z dispatchu.

## DOPISEK 2026-12-23 17:00 UTC — rozstrzygnięcia działu po Obronie r4 (R-PROC §10)

DECYZJA-1 (zarzut 1, K1): inwentaryzacja tego tematu obejmuje allow.json i literały w src/** (kompletne) oraz teksty silnika już sprawdzone w plikach TSV. Pełny przegląd pozostałych pól DTO (ok. 191 z 203) przechodzi do osobnej pozycji rejestru I18N-TEKSTY-SILNIK. K1 w tym zawężeniu jest spełnione, jeśli raport wprost wymienia niezbadane pola; „EN bez polskich tekstów” wolno pisać tylko o sprawdzonych ekranach.
DECYZJA-2 (zarzut 6, K4): teksty zostające po polsku do odświeżenia widoku od początku należą do pozycji 23 (dispatch, K4). 83 wyjątki „stale” zaakceptowane, bo są jawne i mają powód. Bez zmian w main.ts.
DECYZJA-3 (zarzuty 3 i 4): helper stockResourceText i przekierowanie trzech modułów zaakceptowane jako rozszerzenie zakresu: w PL zwraca etykietę z DTO, więc nie zmienia tekstu polskiego. Zmiana licznika wyłączeń 946→948 zaakceptowana (dwa importy, z uzasadnieniem).
Nie są podstawą do FAIL: brak przeglądu pozostałych DTO, liczba wyjątków „stale”, trailer commitów.

## DOPISEK 2026-12-23 17:07 UTC — rozstrzygnięcia działu po Operatorze r5 (R-PROC §10)

DECYZJA-4 (D2): allowlista obejmuje tools/verify-repin-r4-exclusions.test.mjs (jedna asercja liczby 946→948).
DECYZJA-5 (K4): 86 wyjątków „stale” (83 + 3 nowe sceny) zaakceptowane na zasadach DECYZJI-2.
DECYZJA-6 (D1, §9 poz. 6a): wymóg dowodu z przeglądarki stosujemy, nie zmieniamy klasyfikacji. Evaluator r5 renderuje w prawdziwym Chromium przez Playwright (/opt/node-tools, przeglądarka z /opt/pw-browsers, nic nie instalować) sceny harnessu i18n ze zmienionymi tekstami, w EN i PL, deviceScaleFactor 2, i zapisuje PNG w /tmp/claude-0/s/978716030049/scratchpad/teksty-ui-b-zrzuty/ (nazwa: scena-język.png). Na obrazach sprawdza brak polskich tekstów w EN i brak uciętych lub nachodzących napisów. Final Control ogląda te PNG i powtarza co najmniej dwie sceny samodzielnie. Dowód nietautologiczności: mutacje harnessu 20/20 oraz jedna mutacja pokazana na zrzucie. Dział dołącza PNG do runs/. Moduły nieosiągalne z main.ts opisać jako niewidoczne dziś w aplikacji.
To jest runda 5, ostatnia: Evaluator i Final Control oceniają stan kodu; uwagi wyłącznie do tekstu raportów podają jako noty, bez FAIL.
