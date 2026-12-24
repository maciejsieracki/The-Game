# 00-dispatch — R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224

TEMAT: R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: a622add18bbcbc5e5ff925ee5d8f6b949bfe4869
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-raport-ci, gałąź claude-wip/d5-raport-ci

## WYZWALACZ
Rejestr D5 poz. 20. Po kilkunastu zmianach CI (poz. 2–5, 15–17, 21, 24, 35, 37, 49) nikt nie ma jednego obrazu: co sprawdza każdy workflow, ile trwa, co bywa czerwone i dlaczego.

## GOAL
Jeden dokument stanu CI portu Rust, w którym każda liczba pochodzi z odczytanego przebiegu, oraz narzędzie, które odświeża liczby jednym poleceniem.

## KRYTERIA KOŃCA (binarne)
- K1: `tools/ci-raport.mjs` czyta przez `gh api` (REST, tylko odczyt) ostatnie przebiegi gałęzi podanej w argumencie i wypisuje tabelę Markdown: workflow, job, liczba przebiegów, zielone/czerwone/anulowane, mediana i rozrzut czasu joba, najdłuższy krok, SHA i numer ostatniego przebiegu. Paginacja przez per_page=100&page=N. Bez zależności npm.
- K2: test `node --test` narzędzia na zapisanych odpowiedziach API (bez sieci): mediana, przebieg w toku pominięty z liczbą pominiętych, brak danych opisany słowami, nie zerem.
- K3: `dyspozycje/autobot/workflow/STAN-CI.md`: (a) tabela z K1 dla gałęzi rust-port-wip/civ3-claude-20261220 z datą odczytu; (b) dla każdego workflow jedno zdanie, co sprawdza i kiedy się uruchamia (z pliku yml: paths); (c) lista czerwonych przebiegów z ostatnich 7 dni: numer, krok, przyczyna z logu jednym zdaniem, czy naprawiona i czym; przyczyna nieustalona = napisz „nieustalona”; (d) koszt: suma minut maszyn na jeden pełny push, osobno Linux i Windows; (e) co zajmuje najwięcej czasu i co można skrócić, jako propozycje bez wdrażania.
- K4: każda liczba w dokumencie ma numer przebiegu albo pochodzi z wyniku narzędzia zapisanego w runs/<ID>/.
- K5: jak odświeżyć: jedno polecenie na górze dokumentu.
- K6: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie podawaj szacunku jako pomiaru. Nie pisz „wszystko zielone”, jeśli część przebiegów jest w toku. Czasów z maszyn CI nie mieszaj z lokalnymi. Porównanie „przed/po” tylko z numerami obu przebiegów i zastrzeżeniem, ile ich było.

## ALLOWLISTA
tools/ci-raport.mjs, tools/ci-raport.test.mjs, pliki danych testowych obok (małe, bez danych osobowych: usuń z odpowiedzi API autorów i adresy e-mail), dyspozycje/autobot/workflow/STAN-CI.md, raporty w runs/<ID>/. Bez zmian w workflow, kodzie, rejestrze i gra/.

## BRAMKI
node --test nowego testu, tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Kod i komentarze po angielsku, dokument po polsku, prostymi zdaniami. Tylko odczyt GitHuba: bez rerunów, komentarzy i zapisu. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
