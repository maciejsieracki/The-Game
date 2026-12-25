# 00-dispatch — R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225

TEMAT: R-CLAUDE-D5-WEB-COMPARE-CHECKOUT-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: ac536f8498e83dfe26360c29c6e808e864c026cc
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-wc-checkout, gałąź claude-wip/d5-wc-checkout

## WYZWALACZ
Rejestr D5 poz. 79. Job web-compare w rust-renderer.yml pobiera pełną historię repo (`fetch-depth: 0`), co zajęło 97 s z ok. 12 min (przebieg 51670077299). Potrzebny jest jeden commit weba, 07d2fbd72.

## GOAL
Job web-compare pobiera tylko commit gałęzi i pin weba z listy .github/scripts/web-pins.tsv, a wynik porównania jest taki sam.

## STAN (sprawdzony przez dział)
- rust-port/renderer/tools/web_compare/build-web.sh robi `git archive <PIN> gra/src gra/data gra/package.json gra/package-lock.json`.
- Skrypt .github/scripts/web-pins.sh (poz. 53) pobiera piny danego zadania z `--depth=1`; kolumna „jobs” w web-pins.tsv ma dziś frontend-v2 i rust-engine.
- Baza tematu zawiera poz. 76 i 77.

## KRYTERIA
- H1: sprawdź wszystkie użycia Git w tym jobie (build-web.sh, run.sh, check-reference.sh, entry.ts, engine_inputs i jego build.rs, testy renderera uruchamiane przez run.sh): czy coś czyta historię lub inny commit. Lista z plik:linia.
- H2: płytki checkout i krok `web-pins.sh fetch <zadanie>`; pin dopisany do web-pins.tsv dla tego zadania (istniejący wiersz 07d2fbd72). PIN w build-web.sh zgodny z listą pilnowany testem (istniejącym lub nowym w tools/), żeby zmiana pinu w jednym miejscu czerwieniła.
- H3: dowód na prawdziwym płytkim klonie w katalogu tymczasowym (źródło origin, --depth=1): web-pins.sh fetch, potem ta sama komenda `git archive` co w build-web.sh; drzewo plików identyczne z archiwum z pełnego repo (suma kontrolna). Bez pobrania pinu komenda kończy się błędem, nie pustym katalogiem.
- H4: paths workflow obejmują web-pins.sh i web-pins.tsv; komentarz i nazwa kroku checkout poprawione; mapa bramek i strażnik pinów (check-web-pins-ci, test B4) zgodne i zielone.
- H5: przewidywany zysk czasu oznaczony jako przewidywany; liczby z prawdziwych przebiegów innych jobów z płytkim checkoutem (gh api, tylko odczyt).
- H6: actionlint, `bash .github/scripts/web-pins.test.sh`, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, rust-testy-po-lint, check-web-compare-high, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/rust-renderer.yml, .github/scripts/web-pins.tsv, .github/scripts/web-pins.test.sh (tylko gdy trzeba), tools/ (test zgodności pinu), tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w build-web.sh i kodzie renderera (D1). Komentarze po angielsku.

## PLAN TESTÓW
H3, H6. web_compare nie uruchamiaj; potwierdzi go CI działu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Lokalne repo ma pełną historię i ukrywa brak obiektu: dowód H3 tylko w osobnym płytkim klonie, bez alternates do repo głównego.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
