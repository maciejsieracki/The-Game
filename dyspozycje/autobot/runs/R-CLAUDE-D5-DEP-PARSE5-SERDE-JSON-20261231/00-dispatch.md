# 00-dispatch — R-CLAUDE-D5-DEP-PARSE5-SERDE-JSON-20261231

TEMAT: R-CLAUDE-D5-DEP-PARSE5-SERDE-JSON-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 9cab19ed6b28d5d7e58f8947fa32c7cc28d34539
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-deps-patch, gałąź claude-wip/d5-deps-patch

## GOAL
Usunąć podatności z poz. 134 (parse5 high, pośrednia przez jsdom w src-tauri/frontend-v2) i 135 (serde_json, RUSTSEC-2026-0649/0650/0659) podbiciem WYŁĄCZNIE w zgodnym zakresie.

## KRYTERIA KOŃCA
- K1: PRZED: npm audit i cargo audit (lista Cargo.lock z .github/workflows/dependency-audit.yml lub git ls-files; gdy brak narzędzia, instalacja lokalna) dla tych dwóch zależności.
- K2: tylko zmiany w plikach lock (cargo update -p serde_json --precise <naprawiona>; npm update parse5) bez major i bez zmian zakresów w manifestach; inne pakiety w lockach nie zmieniają się ponad to, czego wymaga podbicie. Gdy wymagany major albo zmiana manifestu: zostawić i zgłosić.
- K3: PO: audyt bez tych zgłoszeń.
- K4: pełne bramki: npm run check i node --test tools/*.test.mjs tools/i18n/*.test.mjs; dla każdego zmienionego Cargo.lock cargo test --locked i clippy (CARGO_INCREMENTAL=0, toolchain +1.100.1, prywatny CARGO_TARGET_DIR usuwany po każdym crate, sprawdzaj df), tools/cargo-locked-check.mjs, git diff --check. Zmiana zachowania gry (wyniki testów parytetu, format zapisu) → zostawić i zgłosić.

## ALLOWLISTA
**/Cargo.lock poza gra*, src-tauri/frontend-v2/package-lock.json, katalog runu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## Dopisek D5 (po r1)
Poz. 134 (parse5): zostaje bez zmian zgodnie z K2 (poprawka wymaga major entities 8->9, łańcuch dev-only); zgłaszane orkiestratorowi, poza zakresem tej rundy. Ocena obejmuje poz. 135 (serde_json) i poprawność uzasadnienia dla 134. Brak parse5 w diffie nie jest wadą.
