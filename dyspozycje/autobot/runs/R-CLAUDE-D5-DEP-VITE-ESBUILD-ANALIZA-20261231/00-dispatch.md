# 00-dispatch — R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231

TEMAT: R-CLAUDE-D5-DEP-VITE-ESBUILD-ANALIZA-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: ae7cf251dcc915704d5b2cd005c0d35697b85b19
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-vite-analiza, gałąź claude-wip/d5-vite-analiza

## GOAL
Analiza (bez zmiany zależności na wip) dla poz. 133 (vite, critical) i 139 (esbuild, moderate), na zlecenie orkiestratora: właściciel/orkiestrator zdecyduje po analizie.

## KRYTERIA KOŃCA (odpowiedź w raporcie, każda z dowodem)
- K1: które package.json / lock mają te zależności (też gra/ — tylko odczyt).
- K2: dla każdego zgłoszenia npm audit: czy dotyczy serwera deweloperskiego, budowania, czy wydawanej aplikacji; sprawdzić, czy wydawane pliki zawierają kod vite/esbuild; numery i opisy zgłoszeń z audytu.
- K3: próba na gałęzi roboczej (bez scalania): vite 8 (i esbuild >0.24.2) w src-tauri/frontend-v2; co pęka: npm ci, npm run check, typecheck, node --test tools/*.test.mjs, harnessy, vite build do katalogu POZA repo (bez npm run build/dev); wymagany Node i MSRV przeglądarek/webview. Sprawdzić też wariant najmniejszy (vite 6.4.6+).
- K4: rekomendacja i warianty A/B/C z kosztem.
- Zmiany package.json/lock z próby NIE trafiają do commita; commit zawiera tylko katalog runu.

## ALLOWLISTA
katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
