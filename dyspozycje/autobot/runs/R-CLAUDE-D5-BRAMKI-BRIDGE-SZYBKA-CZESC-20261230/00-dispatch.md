# 00-dispatch — R-CLAUDE-D5-BRAMKI-BRIDGE-SZYBKA-CZESC-20261230

TEMAT: R-CLAUDE-D5-BRAMKI-BRIDGE-SZYBKA-CZESC-20261230 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-30
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 93776379e6f9ff72b3e2e347309f4222c4333a54
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bridge-szybka, gałąź claude-wip/d5-bridge-szybka

## WYZWALACZ
Rejestr D5 poz. 87. 24.12 osiem przebiegów CI było czerwonych na liście komend w tests/bridge_contract.cjs (51525086460–51609055487), a lokalnie bramka jest „długa” i pomijana (tools/bramki-przed-push.map.json).

## GOAL
Brakująca komenda Tauri na którejkolwiek liście czerwieni lokalnie w domyślnym przebiegu bramek, w kilka sekund.

## KRYTERIA
- V1: wydzielona krótka kontrola listy komend (bez cargo), używana i przez lokalną bramkę szybką, i przez pełny test; jedna definicja listy, nie kopia.
- V2: bramka szybka w mapie dla plików, które listy zmieniają (src-tauri/src/lib.rs, tests/bridge_contract.cjs, rust-port/engine/tests/bridge_contract.rs); czas zmierzony.
- V3: mutacje (dodana komenda tylko w lib.rs; brak w .rs; brak w .cjs) czerwienią w szybkiej bramce; pełny bridge_contract.cjs zachowuje się jak przed.
- V4: node --test tools/*.test.mjs tools/i18n/*.test.mjs (w tym test mapy K2), strażniki workflow, actionlint, KOD-EN z --base <BAZA>, git diff --check zielone.

## ALLOWLISTA
tests/bridge_contract.cjs i ewentualny nowy plik obok niego lub w tools/ z testem, tools/bramki-przed-push.map.json i jego test, katalog runu. Bez zmian w src-tauri i rust-port. Komentarze po angielsku.

## PLAN TESTÓW
V2–V4; pełny bridge_contract.cjs uruchom raz (długi, z cargo; sprawdź df, przy mniej niż 8 GB zgłoś).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Szybka kontrola, która nie czyta tych samych plików co pełny test, może być zielona przy czerwonym CI. Pokaż obie na tej samej mutacji.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
