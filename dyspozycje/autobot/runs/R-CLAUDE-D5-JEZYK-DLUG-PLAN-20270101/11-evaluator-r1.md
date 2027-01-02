STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101
GOAL: Poz. 243: plan spłaty długu językowego D5 — podział trafień D5 (tryb --report strażnika języka) na katalogi i partie, z priorytetem. Tylko raport.
ZMIANY/COMMIT: ocenione 85dea19c4cfbc76fb4061ac591bf131daeea993b (baza ac5363bd7b). Diff: 3 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, d5-partie.sh). Allowlista zachowana. `git diff --check` czysty (exit 0). Ten raport zapisano jako untracked w głównym checkoucie: dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/11-evaluator-r1.md (nie commitowany).
TESTY:
- Polecenie `node tools/i18n/check-new-code-en.mjs --report` w świeżym worktree na 85dea19c4c: kod 0, 2509 plików, 974781 linii, D5 trafienia 21897, ostrzeżenia 6996 — zgodnie z raportem operatora (sekcja 1–2).
- `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/d5-partie.sh` w moim worktree: exit 0, suma partii B01..B13 = 21897 (1367, 948, 3857, 5334, 1027, 2012, 1990, 3375, 1415, 253, 137, 69, 113), pliki rozłączne (1227 plików łącznie, zgodnie z niezależnym zliczeniem z raportu). Tabela rodzaj × partia: kolumny sumują się do kod 422, komentarz 16668, komunikat 1012, literał 3557, nazwa testu 238 — zgodnie z sekcją 6 raportu.
- Niezależne sprawdzenie liczby linii D5 z trafieniem (grep na sekcji „== D5”): 21897 trafień, 6996 ostrzeżeń.
- Spot-check referencji plik:linia z sekcji 5 (leaderPortraits.ts:81, k08d-religia.ts:179, actionlint.yml:1 i :60, cityPick.test.mjs:252, png-diff-map.test.mjs:110, saveLoad.test.mjs:91, cargo-lock-wersje.test.mjs:116, verify-k07b-copies.mjs:46): wszystkie zgodne z treścią plików.
- Bramka języka w trybie blokującym na zakresie zmian (`--base ac5363bd7b --head 85dea19c4c`): 0 trafień, 0 ostrzeżeń, 0 plików w zakresie (pliki w dyspozycje/ są poza SCOPE_DIRS).
- Rozkład po działach D1–D6 zgodny z raportem; reguły DEPARTMENT_RULES (tools/i18n/check-new-code-en.mjs:1490–1504) zgodne z opisem w sekcji 1.
BLOKADY: brak blokad technicznych. Ustalenia merytoryczne poniżej (K2 niespełnione).
RUNDY: 1/10
NASTĘPNY KROK: Operator, runda 2: naprawić pozycje 1–3 z findings (to samo ID, ta sama gałąź claude-wip/d5-jdlp), potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 1. Kryteria końca z dispatchu

- K1 (polecenie i liczby odtwarzalne; suma partii = suma trafień D5; opisane przypisanie do D5): SPEŁNIONE. Polecenie, liczby i skrypt zweryfikowane niezależnie na świeżym worktree. Przypisanie do D5 opisane zgodnie z DEPARTMENT_RULES (reguła testów silnika i reguła domyślna).
- K2 (tabela partii, priorytet z uzasadnieniem, partie rozłączne i MAŁE na jeden temat, oznaczenie tekstu zależnego od zachowania): NIESPEŁNIONE w części „małe na jeden temat” (pozycja 1). Rozłączność i tabela są poprawne; oznaczenie tekstu zależnego od zachowania jest (sekcja 5).
- K3 (brak zmian poza katalogiem runu; git diff --check czysty): SPEŁNIONE.

## 2. Ustalenia

1. [important] Partie B01–B09 nie są „małe na jeden temat”, wbrew K2 i wbrew własnej zasadzie operatora (sekcja 4, „około 400 trafień lub mniej, jeden temat”). Liczby z d5-partie.sh: B03 3857 trafień / 591 plików (`rust-port/engine/tests/**` pozostałe, kilka tematów), B04 5334 / 187 (dom-harness, cała rodzina), B08 3375 / 128 (`src-tauri/frontend-v2/src/ui/**` pozostałe), B09 1415 / 79, B06 2012 / 78, B07 1990 / 12, B01 1367 / 30, B05 1027 / 35, B02 948 / 39. Tylko B10–B13 mieszczą się w ~400. Sekcja 4 odsyła podział „dzielić po rodzinie/tematach” do przyszłości, więc plan nie spełnia K2 w obecnej postaci. Oczekiwana poprawka: w 10-operator-r1.md i w d5-partie.sh rozbić każdą partię > ~400 trafień na podpartie jednego tematu (np. B03 po rodzinie: `p6_*` bez k5loop, `r3d`, `data`, `view`, `assets`, `derived`; B04 po `run-repin-*`, `run-k*`, `verify-*`/`mutate-*`, `i18n-panels*`, reszta), każda z liczbą trafień i nazwą, a suma podpartii = 21897. Skrypt `batch_of` (d5-partie.sh:22–38) ma to odzwierciedlać, żeby suma nadal była odtwarzalna.
2. [important] Bramka języka i pomiar PO są zapowiedziane, ale nie zarejestrowane. Sekcja 6 raportu (10-operator-r1.md:98 i :100) odsyła do „sekcji PO” z wynikiem po commicie, a takiej sekcji w pliku nie ma. Dispatch wymaga uruchomienia bramki przed oddaniem z wynikiem 0 trafień. Oczekiwana poprawka: w sekcji 6 wpisać faktyczny wynik bramki na zakresie zmian (dla 85dea19c4c: „0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)”, polecenie `node tools/i18n/check-new-code-en.mjs --base ac5363bd7b --head 85dea19c4c`) oraz pomiar PO z tabelą, albo usunąć zapowiedź „sekcji PO”. Jeśli pomiar PO ma być po commicie, zapisać go w następnej rundzie.
3. [nit-wymagany przez dispatch] d5-partie.sh zawiera polskie komentarze i komunikaty, a dispatch wymaga kodu, komentarzy i komunikatów po angielsku. Miejsca: komentarze d5-partie.sh:2, :3, :5, :13, :17; komunikaty wyjścia :43 („Trafienia D5 razem”), :45 („Partia trafienia pliki”), :51 („Rodzaj trafienia …”), :54 (nagłówek „rodzaj”). Bramka języka nie wykrywa tego, bo katalog dyspozycje/ jest poza zakresem (tools/i18n/check-new-code-en.mjs:168). Oczekiwana poprawka: przetłumaczyć komentarze i komunikaty na angielski (nazwy katalogów i pliki źródłowe mogą zostać po polsku), albo wyraźnie w raporcie uzasadnić wyjątek dla skryptu dokumentacyjnego w runie.

Wada w zakresie tematu: tak (pozycje 1–3). defenseNeeded = true.

## 3. Uwagi bez wpływu na werdykt

- Sekcja 4 i sekcja 7 pkt 1: przypisanie `rust-port/view-model/**` do D5 jest regułą domyślną (brak wpisu w DZIALY.md). Operator sam prosi o potwierdzenie przez orkiestratora. Bez zmian w tej rundzie.
- Sekcja 7 pkt 4: trafienia w `src-tauri/frontend-v2/src/ui/**` są w D5 z reguły domyślnej, nie z DZIALY.md. Ryzyko konfliktów z D2 zasygnalizowane słusznie.
- Sekcja 5 klasyfikuje tekst zależny od zachowania na poziomie rodzajów i przykładów, a nie per trafienie. To wystarcza dla K2, bo sekcja 5 pkt 5 wymaga przeglądu per plik przed tłumaczeniem.

## 4. Sprzątanie

Worktree ewaluacji (scratchpad/eval-JEZYK-DLUG-PLAN-20270101-r1) usunięto po sprawdzeniach. Worktree tematu (wt-jdlp) nie był dotykany.
