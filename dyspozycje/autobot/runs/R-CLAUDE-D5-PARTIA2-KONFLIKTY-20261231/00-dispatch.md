# 00-dispatch — R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231

TEMAT: R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: origin/rust-port-wip/claude-orch-partia2-wip
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-partia2, gałąź claude-wip/d5-partia2

## GOAL
PILNE (orkiestrator, partia 2): jedna gałąź na bazie rust-port-wip/claude-orch-partia2-wip@514eb8103 ze scalonymi czterema -fc D5 i zielonymi testami node tools.

## ZADANIE
1. Scalić (git merge --no-ff) origin/rust-port-wip/claude-d5-{okna-3d,fix-browser,czysc,persist}-fc i rozwiązać konflikty, zachowując zamiar obu stron:
   - okna-3d: src-tauri/src/gpu3d/mod.rs i panel_window.rs; uwaga: claude-p4-3d-domyslnie (już w bazie) też je zmienił — 3D jest domyślne i WYŁĄCZONE na macOS; tego zachowania nie zmieniać.
   - fix-browser: tools/fixtures-generatory.mjs i fixtures-repro.mjs (baza ma inwentarz z nowymi skryptami; żadnego wpisu nie zgubić).
   - czysc: .github/workflows/tools-testy.yml.
   - persist: 9 workflowów (persist-credentials: false wszędzie tam, gdzie żaden krok nie potrzebuje tokenu; strażnik zielony).
2. Naprawić 3 czerwone testy node tools na bazie: rust-testy-po-lint (krok „Slow engine targets” w rust-engine.yml wymaga if zgodnego ze strażnikiem, z always()), workflows-node24 (.github/workflows/dependency-audit.yml:45 actions/checkout@v4 → wersja node24 zgodna z resztą repo) i test mutacji w tym samym pliku. Testów nie osłabiać.

## KRYTERIA KOŃCA
- K1: PRZED: lista czerwonych testów na bazie i po scaleniach; każdy konflikt opisany (co z której strony).
- K2: node --test tools/*.test.mjs tools/i18n/*.test.mjs = 0 fail (także w src-tauri/frontend-v2), actionlint, shellcheck skryptów, check-new-code-en --base 514eb8103, git diff --check, brak znaczników konfliktu.
- K3: src-tauri: cargo check i clippy -D warnings bez cechy i z --features gpu3d (cargo +1.100.1 --locked, CARGO_INCREMENTAL=0), testy gpu3d, które da się uruchomić bez okna; harness natywny i natywnej aplikacji NIE uruchamiać. Prywatny CARGO_TARGET_DIR, usunąć po bramkach; przed budową df (nie schodzić poniżej 3 GB; gdy brak miejsca, BLOCK z liczbami).
- K4: diff własny (poza scalonymi zmianami) tylko tam, gdzie wymagają tego konflikty i 3 testy.

## ALLOWLISTA
Pliki w konflikcie, .github/workflows/**, pliki wymagane przez 3 czerwone testy, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
