# 00-dispatch — R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224

TEMAT: R-CLAUDE-D5-HARNESS-RUST-PATH-CI-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 49fc0717b101907ce1da19bdd1dda68e85c0384b
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-rust-path-ci, gałąź claude-wip/d5-rust-path-ci

## WYZWALACZ
Rejestr D5 poz. 56. Harness src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs (23 przypadki kreatora nowej gry na danych z silnika) nie jest w package.json ani w CI. W poz. 44 okazało się, że od kilku zmian tekstów miał nieaktualne oczekiwania i nikt tego nie zauważył.

## GOAL
Harness biegnie w CI przy każdej zmianie frontendu i czerwieni się po zepsuciu kreatora lub zmianie tekstu.

## KRYTERIA KOŃCA (binarne)
- H1: skrypt npm (np. `harness:newgame-rust-path`) i krok w .github/workflows/frontend-v2.yml, w istniejącym jobie, z powodem w komentarzu. Wejścia (pin weba, `--pin-dir`, Playwright lub jsdom) dostępne w CI przy płytkim klonie; pin dopisany do listy pobieranych, jeśli go tam nie ma.
- H2: teksty oczekiwane czytane z locales/pl, a nie przepisane na stałe, tam gdzie przypadek sprawdza zachowanie, a nie brzmienie; przypadki sprawdzające brzmienie zostają dosłowne, z powodem. Podaj liczbę jednych i drugich.
- H3: 23 przypadki zielone (lub nowa liczba z uzasadnieniem); trzy przebiegi pod rząd zgodne; czas z pomiaru.
- H4: mutacje: usunięty klucz tekstu, zablokowany przycisk tworzenia gry, zmieniona kolejność kroków; każda daje kod różny od 0.
- H5: brak wejścia (pin, przeglądarka) = błąd z jasnym komunikatem, nie pominięcie ani zielony wynik.
- H6: strażnik: każdy plik tools/dom-harness/run-*.mjs jest uruchamiany przez CI albo ma jawny wpis z powodem na liście; test w `node --test`. Dziś nieuruchamiane wypisz, nie podłączaj ich w tym temacie.
- H7: node --test, npm run check, typecheck, typecheck:harness, test:i18n, harness:newgame bez pogorszenia.
- H8: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Krok w CI jest dowodem dopiero, gdy jego polecenie wykonano lokalnie w świeżym płytkim klonie. Nie osłabiaj przypadku, żeby przeszedł.

## ALLOWLISTA
src-tauri/frontend-v2/package.json (skrypty), src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs, nowy strażnik z testem i listą w src-tauri/frontend-v2/tools/, .github/workflows/frontend-v2.yml, raporty w runs/<ID>/. Bez zmian w src/, locales, Rust i gra/.

## BRAMKI
H7 oraz actionlint, tools/cargo-locked-check.mjs, tools/i18n/check-new-code-en.mjs --base <BAZA>, git diff --check. Zmienne: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright. Komentarze w nowym kodzie po angielsku. Linia Claude-Session w commicie jest dozwolona. Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
