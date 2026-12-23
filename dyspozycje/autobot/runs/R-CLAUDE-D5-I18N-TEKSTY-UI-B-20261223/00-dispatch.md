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
