# 00-dispatch — R-CLAUDE-D5-CI-RENDERER-SCIEZKI-SILNIK-20261224

TEMAT: R-CLAUDE-D5-CI-RENDERER-SCIEZKI-SILNIK-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 2c643c0753a36967f7da0c0c787621e01c505e53
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-renderer-silnik, gałąź claude-wip/d5-renderer-silnik

## WYZWALACZ
Rejestr D5 poz. 49 (decyzja techniczna orkiestratora 2026-12-23) i czerwony Rust lint na wip c621cd825 (przebieg 51459139336): z D1-5 doszedł crate rust-port/renderer/tools/web_compare/engine_inputs, który buduje wejścia scen borders_multi, unit_moved i unit_march przez civ-engine. Zmiana API silnika może go zepsuć bez czerwonego CI, a strażnik tools/rust-lint-coverage.mjs zgłasza BRAK zadania z fmt + clippy. Poprawkę przygotował dział; ocenia ją Evaluator i Final Control.

## GOAL
Rust lint na wip jest zielony, a zmiana w silniku uruchamia testy renderera, które z niego korzystają.

## KRYTERIA KOŃCA (binarne)
- K1: rust-renderer.yml ma `rust-port/engine/**` oraz wszystkie inne lokalne zależności engine_inputs (pełny graf `path =`) i pliki, które crate czyta, w `paths` dla push i pull_request.
- K2: fmt + clippy --locked -D warnings dla engine_inputs w jednym zadaniu; strażnik pokrycia brak=0; `paths` workflow z tym zadaniem obejmują crate i jego zależności.
- K3: dopasowanie ścieżek pokazane na liście plików z ostatnich 20 commitów wip zmieniających silnik.
- K4: mutacja: zmiana sygnatury funkcji silnika używanej przez engine_inputs (na kopii) czerwieni komendę z CI.
- K5: pozostałe strażniki (cargo-locked-check, cargo-lock-wersje, testy) zielone z nowym crate'em.
- K6: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie wnioskuj o działaniu wyzwalacza z samego YAML; pokaż dopasowanie na prawdziwych plikach. Podaj, które pliki przeczytano.

## ALLOWLISTA
.github/workflows/rust-renderer.yml, .github/workflows/rust-lint.yml, pliki engine_inputs tylko w zakresie wymaganym przez fmt/clippy (bez zmiany zachowania), raporty w runs/<ID>/. Nie osłabiaj strażnika i nie dodawaj wyjątku.

## BRAMKI
actionlint, tools/rust-lint-coverage.mjs i test, tools/cargo-locked-check.mjs i test, tools/cargo-lock-wersje.mjs i test, fmt i clippy engine_inputs, git diff --check. Trailer commitu wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Raport etapu zapisz jako plik .md w runs/<ID>/.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
