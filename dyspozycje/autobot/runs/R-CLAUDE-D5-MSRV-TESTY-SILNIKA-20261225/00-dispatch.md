# 00-dispatch — R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225

TEMAT: R-CLAUDE-D5-MSRV-TESTY-SILNIKA-20261225 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-25
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 0af8922ab2c5ad58c7b0aea86437a0cb5537ecbe
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-msrv-testy, gałąź claude-wip/d5-msrv-testy

## WYZWALACZ
Rejestr D5 poz. 60, odblokowana zleceniem orkiestratora z 2026-12-25 (zgłoszenie D3, „MSRV-TESTY-E0716”): `cargo +1.88.0 check --tests` w rust-port/engine daje E0716 w tests/p6_forced_war_g2.rs:151.

## GOAL
Wszystkie testy silnika kompilują się na wspólnym MSRV 1.88 i pilnuje tego CI.

## STAN (sprawdzony przez dział)
- msrv.yml, job engine: sprawdza tylko bibliotekę i test bridge_contract; komentarz w pliku nazywa właśnie ten błąd i wyłącza resztę testów. Job libs i src-tauri też robią samo `cargo check`.
- Testy silnika są zgrupowane w tests/suites (poz. 24); poz. 51 (na gałęzi -fc, jeszcze nie na wip) zmienia podział grup. Nie zmieniaj plików tests/suites/.

## KRYTERIA
- M1: na bazie `cargo +1.88.0 check --locked --all-targets` w rust-port/engine: pełna lista błędów (nie tylko pierwszy). To samo dla client, view-model, i18n i src-tauri (domyślne cechy i gpu3d), wynik w tabeli.
- M2: każdy błąd E0716 lub podobny naprawiony minimalnie (zmienna pomocnicza), bez zmiany treści asercji i bez zmiany liczby testów. Zmieniony test uruchomiony i zielony na 1.100.1.
- M3: msrv.yml kompiluje testy (`--all-targets`) dla silnika; dla pozostałych crate'ów też, jeśli M1 jest zielone po naprawach i czas mieści się w limicie. Osobny krok bridge_contract usuń tylko, gdy nowy krok go zawiera. Komentarz o wyłączeniu testów poprawiony. Limit czasu wg pomiaru.
- M4: mapa bramek (tools/bramki-przed-push.map.json) i jej test zgodne ze zmianą workflow; tools/msrv-spojnosc.mjs zielony.
- M5: mutacja: przywrócenie starego kodu w p6_forced_war_g2.rs czerwieni polecenie z CI na 1.88 i przechodzi na 1.100.1 (dowód, że krok łapie tę klasę).
- M6: actionlint, `node --test tools/*.test.mjs tools/i18n/*.test.mjs`, rust-testy-po-lint, cargo-locked-check, fmt i clippy zmienionego crate'a na 1.100.1, KOD-EN z `--base <BAZA>`, `git diff --check` zielone.

## ALLOWLISTA
.github/workflows/msrv.yml, tools/bramki-przed-push.map.json i jego test, rust-port/engine/tests/p6_forced_war_g2.rs oraz inne pliki testów, w których M1 pokaże błąd MSRV (tylko naprawa kompilacji), katalog runu. Bez zmian w src/ żadnego crate'a.

## PLAN TESTÓW
M1, M2, M5, M6. Jeden katalog kompilacji naraz (mało miejsca na dysku: sprawdź df).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Kompilator może zatrzymać się na pierwszym etapie błędów. „Brak innych błędów” wolno napisać dopiero po zielonym `--all-targets` na 1.88 po naprawie.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
