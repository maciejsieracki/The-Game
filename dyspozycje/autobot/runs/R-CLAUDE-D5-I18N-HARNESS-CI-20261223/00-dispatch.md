# 00-dispatch — R-CLAUDE-D5-I18N-HARNESS-CI-20261223

TEMAT: R-CLAUDE-D5-I18N-HARNESS-CI-20261223 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 97f674600ed3f8e4b2e2d7d810db1ce5b6e7b1f0
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-harness-ci, gałąź claude-wip/d5-i18n-harness-ci

## WYZWALACZ
Rejestr ZADANIA-DZIALOW.md, D5 poz. 22 (po integracji poz. 9, 544e2203c); miejsce zwolnione po poz. 7. Poz. 23 czeka na poz. 10 (wspólny newGameFlow.ts).

## STAN PRZED
npm run harness:i18n (jsdom, ok. 2 s, 11 scen) i typecheck:harness istnieją, ale .github/workflows/frontend-v2.yml ich nie uruchamia. Workflow ma krok „Testy i18n” przed ciężką instalacją Playwright.

## GOAL
frontend-v2.yml uruchamia harness:i18n i typecheck:harness, więc regresja przełączania języka czerwieni CI.

## KRYTERIA KOŃCA — binarne
K1. Krok(i) w frontend-v2.yml po npm ci, przed instalacją Playwright: npm run harness:i18n oraz npm run typecheck:harness. Bez continue-on-error.
K2. Filtry paths workflow obejmują wszystko, co harness czyta (src-tauri/frontend-v2/**, locales/**, inne pliki — sprawdzić w kodzie harnessu); brak dopisany.
K3. Oba polecenia uruchomione lokalnie na czystym npm ci z package-lock: wynik i czas. Harness nie potrzebuje przeglądarki ani plików spoza checkoutu.
K4. Dowód działania bramki: harness:i18n:mutate — mutacje czerwone; uszkodzony klucz w kopii daje kod ≠ 0 tego samego polecenia, którego używa krok.
K5. Mutacje (harness:i18n:mutate) w CI: zmierzyć czas i zdecydować z uzasadnieniem (osobny krok, gdy do 60 s, w przeciwnym razie kandydat).
K6. actionlint i składnia YAML bez błędów; pozostałe kroki workflow bez zmian.
K7. (dział, po pushu -fc) przebieg frontend-v2 na gałęzi zielony z widocznym krokiem harnessu.

## ALLOWLISTA
.github/workflows/frontend-v2.yml, katalog runs/ tematu.

## BRAMKI
K3, K4, K6, git diff --check, zakres = allowlista.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zielony krok, który niczego nie sprawdza, nie jest dowodem: pokaż czerwony wynik po uszkodzeniu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
