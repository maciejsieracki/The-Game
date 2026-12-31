# 16-obrona-r2 — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: commit 7236c8890ad3f5911fb922f93193d55088dd43cc na gałęzi claude-wip/d5-straznik-luki (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-straznik-luki), na 10fec2b72b (runda 2 Operatora). Allowlista zachowana: tools/rust-lint-coverage.mjs (+18/-4) i tools/rust-lint-coverage.test.mjs (+90). Workflow, gra/ i inne pliki nietknięte. Ten raport jest niezacommitowany (zawiera SHA commita, jak raport Operatora 14-operator-r2.md).

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — `cargo test && echo ok` + `echo done` przechodziło z errexit (bash -e). Poprawka: nowa stała `AND_AFTER = /&&/` (tools/rust-lint-coverage.mjs:77) i nowy powód w łańcuchu reason przed sprawdzeniem PIPE (:316-317): `AND_AFTER.test(afterCargo) && laterCommand` → „chained with && after the command and a later command follows”. Powód stoi przed `!errexit && laterCommand`, więc działa niezależnie od errexit. Dowód (probe na 10fec2b72b PRZED, na 7236c8890a PO; ta sama próbka, runs-on ubuntu-latest, bez jawnego shell): `cargo test --locked && echo ok` + `echo done` — PRZED tested=rust-port/foo, bypass 0; PO tested=(brak), bypass 1. Próbka sama `cargo test && echo ok` (ostatnie polecenie) — PO bypass 0 (kontrola, bez fałszywego alarmu; w bash ostatni status listy to status cargo, więc krok czerwieni CI). Testy: BYPASS_FORMS `run followed by && echo ok, then a later command` (tools/rust-lint-coverage.test.mjs:477; wszystkie trzy rodzaje fmt/clippy/test); CONTROL `run followed by && echo ok` już istniał i zostaje zielony; test `&& after cargo: ...` (:827-838); mutacja `&& echo ok plus echo done` na prawdziwym rust-lint.yml, view-model-tests (test „mutation: && echo ok plus echo done…”, czerwień z powodem „chained with &&”).

2. PRZYJMUJĘ — `runs-on: ${{ matrix.os }}` nie było traktowane jak Windows. Poprawka: tools/rust-lint-coverage.mjs:250-251 — `windowsRunner = /windows/i.test(runsOn) || runsOn.includes('${{')` (wyrażenie w runs-on jest traktowane jak możliwy Windows, domyślna powłoka pwsh bez errexit). Jawny shell nadal decyduje (shellValue ma pierwszeństwo przed windowsRunner, bo shellHasErrexit dostaje shell). Opis w nagłówku punkt 11 zaktualizowany (:225-227) i dodany punkt 12 dla && (:228-229). Dowód (probe): `runs-on: ${{ matrix.os }}` + `cargo test --locked` + `echo done`, bez shell — PRZED tested=rust-port/foo, bypass 0; PO tested=(brak), bypass 1 („no errexit in this shell and a later command follows”). Kontrola `shell: bash -e {0}` przy tym samym runs-on — PO bypass 0, tested=rust-port/foo (bez fałszywego alarmu). Testy: „no errexit: cargo test before echo done on a runs-on matrix expression does not cover” (test :801), kontrola z jawnym shell (:811), kontrola cargo jako ostatnie polecenie (:820), mutacja na prawdziwym workflow: runs-on view-model-tests → `${{ matrix.os }}` bez echo — zielono (bypass 0), z echo done po cargo test — jedno BYPASS, job view-model-tests, kind test, „no errexit” (test „mutation: runs-on ${{ matrix.os }} plus echo done…”, :840). Dla literalnego `windows-latest` zachowanie bez zmian (test z windowsWorkflow).

3. PRZYJMUJĘ — znak `|` w cudzysłowie nie jest potokiem. Poprawka: `QUOTED = /"[^"]*"|'[^']*'/g` (tools/rust-lint-coverage.mjs:79) i PIPE sprawdzany na `l.replace(QUOTED, '""')` (:318). Dowód (probe): `cargo test --locked -- --skip "a|b"` — PRZED bypass 1 („piped with | and no pipefail”, fałszywy alarm), PO bypass 0. Prawdziwy potok nadal wykrywany: istniejący test „piped to tee without pipefail” (`2>&1 | tee out.log`) i kontrole „piped with set -eo pipefail” są zielone. Testy: CONTROL_FORMS `pipe character inside double quotes is not a pipe` i `… single quotes …` (tools/rust-lint-coverage.test.mjs:520-521), 6 przypadków z fmt/clippy/test. Uwaga: ta sama konserwatywna zasada dla `||`, `&&` i `;` w cudzysłowie nie została zmieniona (zarzut dotyczył tylko PIPE; ewentualny fałszywy alarm przy `"a||b"` jest świadomie zachowany jako ostrożność).

4. PRZYJMUJĘ — zarzut informacyjny, bez zmiany kodu. Limit „if: expressions other than the literal forms” jest udokumentowany w nagłówku tools/rust-lint-coverage.mjs:231-232 (cytat: „Known limits of this text-based check (no shell parser): if: expressions other than the literal forms above (e.g. if: 1 == 2)”). Zgodnie z dispatchem bez testu i bez zmiany.

## Pomiar PRZED (10fec2b72b) / PO (7236c8890a)

| Próbka | PRZED | PO |
|---|---|---|
| runs-on ubuntu, `cargo test --locked && echo ok` + `echo done` | tested, bypass 0 | bypass 1 (&&) |
| runs-on ubuntu, `cargo test --locked && echo ok` jako ostatnie | tested, bypass 0 | tested, bypass 0 |
| runs-on `${{ matrix.os }}`, `cargo test` + `echo done`, bez shell | tested, bypass 0 | bypass 1 (no errexit) |
| runs-on `${{ matrix.os }}`, `shell: bash -e {0}`, `cargo test` + `echo done` | tested, bypass 0 | tested, bypass 0 |
| `cargo test --locked -- --skip "a|b"` | bypass 1 (fałszywy alarm) | bypass 0 |

Skrypt pomiaru: /tmp/claude-0/s/978716030049/scratchpad/straznik-r2-obrona/probe.mjs.

## Próbki i testy (P3)

- Nowe formy w BYPASS_FORMS i CONTROL_FORMS (fmt, clippy i test każda): `&& echo ok` + późniejsze polecenie; cudzysłowy z `|` (kontrola).
- Nowe testy: matrix bez shell (czerwień), matrix z jawnym `shell: bash -e {0}` (zielono), matrix z cargo jako ostatnim poleceniem (zielono), && jako ostatnie (zielono) i && z późniejszym poleceniem (czerwień), dwie mutacje prawdziwego rust-lint.yml (matrix + echo done; && echo ok + echo done).
- Test przeciwko poprzedniej wersji strażnika (ten sam plik testów, stary tools/rust-lint-coverage.mjs z 10fec2b72b w katalogu tymczasowym): 14 niezielonych, z czego 13 to nowe testy łapiące defekty; 1 (`CLI na prawdziwym repo`) pada wyłącznie dlatego, że katalog tymczasowy nie jest repo git. Nowe testy są więc realnie czerwone na starym kodzie.

## TESTY (dokładne wyniki)

- node --test tools/rust-lint-coverage.test.mjs: 229/229 zielone, exit 0 (runda 2 Operatora: 214/214).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 678/678 zielone, exit 0.
- node tools/rust-lint-coverage.mjs --root . : exit 0. fmt/clippy: pokryte 7 + wyjątek spike-gpu-embed (istniejący, z powodem), brak 0. Testy: covered 6, wyjątek 1, brak 0, nieaktualne 0. bypass total: 0. Prawdziwe workflow bez fałszywych alarmów.
- actionlint .github/workflows/*.yml: exit 0 (workflow bez zmian).
- KOD-EN: node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a: 0 hit(s), 0 warning(s), mode=error, exit 0.
- git diff --check (względem bazy 57157e i w worktree): zielone.
- Cargo: nie uruchamiano (dispatch: „Cargo niepotrzebne”). Prywatny CARGO_TARGET_DIR nie powstał, nic do usunięcia. Worktree tematu nie usunięto.
- Git: commit wyłącznie dwóch plików (git add konkretnych ścieżek; bez git add -A). Plik 14-operator-r2.md pozostał niezacommitowany (jak w rundzie 2 Operatora).

## Odchylenie do decyzji orkiestratora (nie blokuje)

Stopka commita: dispatch żądał dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit 7236c8890a ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, bo reguła atrybucji sesji (system) wymaga Claude Haiku 5.5. Jeśli wymagany jest dokładnie tekst z dispatchu, poprawić przy integracji (orkiestrator). Tak samo odnotowano to w 14-operator-r2.md.

BLOKADY: brak.

RUNDY: 2/5 (runda 2 Operatora: 10fec2b72b; obrona runda 2: 7236c8890a).

NASTĘPNY KROK: Evaluator (runda 3) na commicie 7236c8890a, potem Final Control. Integracja i merge wyłącznie po Final Control; orkiestrator wystawia READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO.
