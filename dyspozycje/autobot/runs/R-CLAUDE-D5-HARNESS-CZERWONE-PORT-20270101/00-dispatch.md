# 00-dispatch — R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101

TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2027-01-01
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/medium; od rundy 6 sonnet/medium
BAZA: 2eb058a2ce4a555fb11b36bd77206b93ed2634a3
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz, gałąź claude-wip/d5-hcz

GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
KRYTERIA:
K1. Dla każdego harnessu: stan na obecnym pinie i na 07d2fbd72 (komenda, liczby), różnice pogrupowane w przyczyny; dla każdej przyczyny werdykt PORT / HARNESS / zatwierdzone odstępstwo (tools/i18n-web-divergence.json) z dowodem plik:linia po obu stronach i proponowanym właścicielem. Przyczyna nieustalona = tak oznaczona, nie zgadywana.
K2. Poprawki wyłącznie błędów harnessu (bez osłabiania asercji, z kontrolą negatywną). Portu (src/**, Rust) i gra/ nie zmieniać. Harness, który po tym jest zielony na przypiętym pinie, można wpiąć w CI zgodnie ze strażnikami.
K3. node --test i strażniki zielone; git diff --check czysto; bramka języka 0 trafień.
UWAGA: harnessy są duże (do kilku minut); raport częściowy z jawną listą niezbadanych jest lepszy niż zgadywanie.
ALLOWLISTA: src-tauri/frontend-v2/tools/**, tools/**, .github/** (tylko wpięcie zielonych), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 10 rundach LIMIT.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout. Przed oddaniem uruchom bramkę języka tools/i18n/check-new-code-en.mjs na zakresie swoich zmian (0 trafień; kod, komentarze i komunikaty po angielsku).
