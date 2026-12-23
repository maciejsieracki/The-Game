# 00-dispatch — R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223

TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: be1bb4e2bf6bb74f1d3b839a29855c5ce957e5c9
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-harness-newgame-ci, gałąź claude-wip/d5-harness-newgame-ci

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 19; miejsce zwolnione po poz. 2, frontend-v2.yml wolny po integracji poz. 22 (e6bc726a2).

## STAN PRZED
npm run harness:newgame (tools/dom-harness/run-newgame-current.mjs) porównuje kreator nowej gry z webem: „oczekiwane=124 known_bug=6 nieoczekiwane=0”, ok. 120 s lokalnie na obciążonej maszynie. Nie biegnie w CI. Rejestr: „jako krok CI (jeśli stabilny)”.

## GOAL
harness:newgame działa jako krok frontend-v2.yml, albo jest dowiedzione, dlaczego jeszcze nie może.

## KRYTERIA KOŃCA — binarne
K1. Wymagania: czego harness potrzebuje (przeglądarka, obiekt pinu weba w git, sieć, pliki spoza src-tauri/frontend-v2). Checkout w CI jest płytki: sprawdzić na płytkim klonie w katalogu tymczasowym, czy działa bez pełnej historii; jeśli potrzebuje pinu, wzór pobrania jest w rust-engine.yml („Fetch web pin object”).
K2. Stabilność: 10 kolejnych uruchomień (można 2 równolegle), ten sam wynik i liczby w każdym; czas min/mediana/max i obciążenie. Każda różnica → status „niestabilny”, bez wpinania, z przyczyną.
K3. Gdy stabilny: krok w frontend-v2.yml w miejscu wynikającym z wymagań, filtry paths uzupełnione o czytane pliki, limit joba (15 min) sprawdzony z zapasem co najmniej 5 min albo zmieniony z uzasadnieniem.
K4. Czerwień: harness:newgame:mutate lub uszkodzona kopia daje kod ≠ 0 dla polecenia z kroku; known_bug nie maskuje nowych różnic (dowód na kopii).
K5. actionlint bez błędów, pozostałe kroki bez zmian.
K6. (dział, po pushu -fc) przebieg frontend-v2 zielony z krokiem harnessu; czas joba.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, katalog runs/ tematu. Zmian w harnessie nie robić; potrzebna → kandydat.

## BRAMKI
K2, K4, K5, git diff --check, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Jeden zielony bieg nie dowodzi stabilności. Zakaz continue-on-error i ponawiania.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
