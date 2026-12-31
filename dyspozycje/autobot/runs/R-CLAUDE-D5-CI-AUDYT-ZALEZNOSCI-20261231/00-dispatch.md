# 00-dispatch — R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231

TEMAT: R-CLAUDE-D5-CI-AUDYT-ZALEZNOSCI-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: b373280944977615510d181ab7dfb3dac7bdc8d9
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-audyt, gałąź claude-wip/d5-audyt

## GOAL
CI pokazuje znane podatności zależności Rust (cargo audit) i npm (npm audit) w osobnym jobie, który tylko raportuje i nie czerwieni PR ani wip.

## KRYTERIA KOŃCA
- K1: spis śledzonych Cargo.lock i package-lock.json (poza gra/, gra-robocza/, gra-kanon/) oraz lokalny wynik audytu PRZED (liczby wg wagi; gdy narzędzia nie da się uruchomić, powód i BLOCK tylko dla tej części).
- K2: job raportujący (nowy workflow albo nowy job), wynik w GITHUB_STEP_SUMMARY; znalezione podatności nie dają czerwonego joba, ale awaria samego narzędzia jest widoczna.
- K3: wersja cargo-audit i akcje przypięte; uprawnienia contents: read; bez sekretów; paths obejmują pliki lock.
- K4: actionlint, shellcheck, node --test tools/*.test.mjs tools/i18n/*.test.mjs, tools/i18n/check-new-code-en.mjs --base <BAZA> (rc 0: komentarze i nazwy kroków po angielsku), git diff --check.
- Zależności i pliki lock bez zmian; naprawa podatności to osobne pozycje (tylko spisać).

## ALLOWLISTA
.github/workflows/**, .github/scripts/**, tools/bramki-przed-push.map.json, tools/*.test.mjs (tylko jeśli test mapy tego wymaga), katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
