# 00-dispatch — R-CLAUDE-D5-CI-PINY-LISTA-20261224

TEMAT: R-CLAUDE-D5-CI-PINY-LISTA-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: a8924158bcede5d277e2f651522daba4de1399c3
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-piny-lista, gałąź claude-wip/d5-piny-lista

## WYZWALACZ
Rejestr D5 poz. 53. W poz. 33 test zaczął czytać pin weba, którego CI nie pobierało: lokalnie zielono (pełna historia), w CI czerwono.

## GOAL
Piny weba pobierane w CI mają jedno źródło, a użycie przez test lub narzędzie uruchamiane w CI pinu spoza listy czerwieni się lokalnie i w CI z czytelnym komunikatem.

## STAN (sprawdzony przez dział)
- frontend-v2.yml, krok „Fetch web pin objects”: 5 pełnych SHA; krok „Harness Start Rust…” używa edb8fb56 w `git archive`.
- rust-engine.yml: dwa kroki (Linux i Windows, oba `shell: bash`) pobierają 07d2fbd72.
- rust-renderer.yml ma pełną historię: bez zmian.
- W komentarzach kodu (zwłaszcza rust-port/) są setki wzmianek o pinach. Komentarz NIE jest użyciem pinu.

## KRYTERIA
- P1: jeden plik z listą pinów (pełne SHA, do czego służą, które zadanie CI ich potrzebuje) i jeden skrypt w .github/scripts/ pobierający je z `--depth=1` i sprawdzający obecność. Oba workflow go używają; w `.github/workflows/` nie ma ręcznie wpisanych pętli z SHA pobieranych pinów. Skrypt działa w bash na Windows (uwaga na CRLF). Zestawy pobieranych pinów na zadanie bez zmian.
- P2: strażnik (Node, bez nowych zależności) wykrywa, że test lub narzędzie uruchamiane w CI przekazuje do git (show, cat-file, archive, ls-tree, rev-parse) pin spoza listy tego zadania. Najpierw zmierz, jak kod faktycznie podaje piny (literał, stała, JSON), potem wybierz najprostszą metodę. Lekcja z poz. 69: strażnik statyczny z długą listą wyjątków został odrzucony. Lista wyjątków najwyżej kilka wpisów, każdy z powodem; jeśli wychodzi więcej, zmień metodę (np. pomiar wywołań git w czasie działania).
- P3: strażnik i test skryptu są podpięte w CI (istniejący krok testów narzędzi, jeśli je wyszukuje) i w tools/bramki-przed-push.map.json, jeśli dochodzi krok workflow. `paths` obu workflow obejmują listę i skrypt.
- P4: dowody. Mutacja usuwająca pin z listy i mutacja dodająca użycie nieznanego pinu czerwienią się; komentarz z obcym SHA nie czerwieni. Skrypt sprawdzony na prawdziwym płytkim klonie w katalogu tymczasowym (źródło: lokalne repo albo origin). Test skryptu: brak pinu na serwerze = błąd, nie pominięcie.
- P5: 0 fałszywych trafień na bazie oraz na aktualnym wip (rust-port-wip/civ3-claude-20261220); pomiar w raporcie.
- P6: actionlint, `bash .github/scripts/apt-install.test.sh`, `node --test tools/*.test.mjs`, test frontend-ci-paths, `node tools/i18n/check-new-code-en.mjs --mode error`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, .github/workflows/rust-engine.yml, .github/scripts/** (nowe pliki), tools/** (nowe pliki strażnika i testów), tools/bramki-przed-push.map.json, src-tauri/frontend-v2/tools/ (tylko gdy strażnik musi tam być), katalog runu.
Bez zmian w testach i kodzie innych działów. Nowe komentarze i nazwy testów po angielsku (blokada KOD-EN).

## PLAN TESTÓW
P4–P6. Cargo niepotrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz twierdzenia „działa w płytkim klonie” bez uruchomienia w płytkim klonie. Pełna historia lokalnego repo ukrywa brak pinu: to jest właśnie ta awaria.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU PO FINAL CONTROL (2026-12-24)
Dołączono wip z poz. 70, która dodała do mapy bramek kopię listy pinów i test B4 czytający pętlę z frontend-v2.yml (pętli już nie ma). Zmiana techniczna działu, poza oceną FC: B4 czyta .github/scripts/web-pins.tsv; zmiana listy uruchamia bramkę bramki-testy (code-language.yml obejmuje już cały .github). Sprawdzone: usunięcie pinu z listy czerwieni B4.
