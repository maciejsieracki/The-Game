# 14-operator-r2 — R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-POKRYCIA-LUKI-20261230
GOAL: Krok, którego porażka nie czerwieni CI, nie liczy się jako pokrycie fmt, Clippy ani testów.
ZMIANY/COMMIT: commit 10fec2b72b1fa1cf45742885f77f1a049fbbfe5e na gałęzi claude-wip/d5-straznik-luki (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-straznik-luki), baza 57157e176f7af333d45f2812c66a6dd808360f3a. Allowlista zachowana: tools/rust-lint-coverage.mjs i tools/rust-lint-coverage.test.mjs (+265/-21). Workflow, gra/ i inne pliki nietknięte. Ten raport jest niezacommitowany (jak raport R1, bo zawiera SHA commita).

## Ustalenia Final Control z rundy 1 — poprawka

1. [ważne] errexit osobno od pipefail. Strażnik ustala errexit z powłoki kroku: `shell:` kroku, potem `defaults.run.shell` zadania, potem domyślna powłoka runnera (`bash -e {0}` na Linux/macOS, pwsh na Windows). Plain `bash` i `sh` mają errexit, szablon ma errexit tylko przy e we flagach przed `{0}`. Bez errexit cargo, po którym stoi inne polecenie w kroku (np. `echo done`, `; echo`), to BYPASS. Pomiar PRZED (656adb827b): bypass 0. PO: bypass 1 (test:view-model-tests).
2. [ważne] cargo w tle. Pojedyncze `&` za cargo to BYPASS. `&&`, `2>&1`, `>&`, `&>` nie są tłem. Pomiar PRZED: bypass 0 (liczyło się jako tested: rust-port/view-model). PO: `&` → bypass 1; `2>&1` i `&> log` → bypass 0 (przechodzą).
3. [ważne] `||`, `&&`, `if`. Cargo po `||` lub `&&` w tej samej linii logicznej to BYPASS (`true || cargo test`: PRZED 0, PO 1). Cargo w warunku if/elif/while/until to BYPASS (`if cargo fmt ...; then echo ok; fi`: PRZED 0, PO 1 dla fmt). Warunek liczony także przy warunku rozbitym na kilka linii; ciało `if ...; then cargo ...; fi` przy errexit zostaje pokryciem.
4. [drobne] `! ( cargo test --locked )`: PRZED 0, PO 1. Negacja wykrywana dla `! cargo` i `! ( ... cargo ... )`.
5. [nit, nieporawiane] `if: 1 == 2` nie jest wykrywane. Odnotowane jako znana granica parsera tekstowego w komentarzu nad `analyzeJob` (lista sposobów 1–11 i znanych granic). Bez testu, zgodnie z dispatchem.

Poza listą Final Control, znalezione przy tej rundzie: `cargo` w `name:`, `with:` lub `env:` kroku liczyło się jako pokrycie (PRZED: krok z `name: cargo fmt ...` i `run: echo` dawał pokrycie fmt). Naprawione: liczą się tylko linie skryptu `run:` (pojedyncza linia i blok `run: |`). Pokryte testem `names: ...`.

## Pomiar PRZED / PO (ten sam plik rust-lint.yml, ta sama próbka)

Skrypt pomiaru: /tmp/claude-0/s/978716030049/scratchpad/straznik-r2-pomiar/probe.mjs (kopie modułów: .../straznik-r2-pomiar/old/ i .../new/).

| Próbka | PRZED (656adb827b) | PO (10fec2b72b) |
|---|---|---|
| shell: bash {0} + echo done (view-model-tests) | bypass 0 | bypass 1 test |
| cargo test &  | bypass 0 | bypass 1 test |
| cargo test 2>&1 (kontrola) | bypass 0 | bypass 0 |
| cargo test &> log.txt (kontrola) | bypass 0 | bypass 0 |
| true \|\| cargo test | bypass 0 | bypass 1 test |
| if cargo fmt ...; then echo ok; fi | bypass 0 | bypass 1 fmt |
| ! ( cargo test --locked ) | bypass 0 | bypass 1 test |

## Próbki i testy (P3)

- Każda forma z listy P1 ma próbkę w BYPASS_FORMS (dla fmt, clippy i test): errexit (shell: bash {0}, sh {0}, pwsh, echo done, ; echo), `&`, `& wait`, `|| true`, `true || cargo`, `true && cargo`, `if ...; then`, if w wielu liniach, `! ( ... )`, plus wcześniejsze formy z rundy 1.
- Kontrole bez fałszywych alarmów w CONTROL_FORMS: `2>&1`, `&> out.log`, `>& out.log`, `&& echo ok`, shell: bash {0} jako ostatnie polecenie, `set -e` z echo done, shell: bash plain, shell: bash -e {0}, shell: sh, ciało if.
- Mutacje prawdziwego rust-lint.yml: shell: bash {0} + echo done dla view-model-tests (kind test, job view-model-tests, zasięg view-model nie pokryty); shell: bash {0} + echo done dla każdego cargo fmt (liczba BYPASS = liczba kroków fmt, wszystkie kind fmt); `&` za cargo test view-model (1 BYPASS, powód background).
- Nowe testy: names (cargo w name:/with:/env: nie pokrywa), Windows runner (pwsh domyślna, cargo test przed echo nie pokrywa; cargo test jako ostatnie polecenie pokrywa).

## TESTY (dokładne wyniki)

- node --test tools/rust-lint-coverage.test.mjs: 214/214 zielone (runda 1: 93/93).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 663/663 zielone, exit 0 (log: /tmp/claude-0/s/978716030049/scratchpad/straznik-r2-node-test.log). Różnica 542 → 663 = 121 nowych testów strażnika.
- node tools/rust-lint-coverage.mjs --root . : exit 0. Zadania i kryteria: OK dla 7 crate, WYJATEK dla spike-gpu-embed (istniejący wyjątek z powodem), bypass total: 0. Prawdziwe workflow nie mają fałszywych alarmów.
- actionlint .github/workflows/*.yml: exit 0 (workflow bez zmian).
- KOD-EN: node tools/i18n/check-new-code-en.mjs --base 57157e176f7af333d45f2812c66a6dd808360f3a: 0 hit(s), 0 warning(s), 436 dodanych linii w zakresie, mode=error.
- git diff --check (względem bazy i w worktree): zielone.
- Cargo: nie uruchamiano (zgodnie z dispatchem, „Cargo niepotrzebne”). Prywatny CARGO_TARGET_DIR nie powstał, nic do usunięcia. Worktree tematu nie usunięto.
- Git: git status czysty po commicie; git add wyłącznie konkretnych plików.

## Odchylenie do decyzji orkiestratora (nie blokuje)

Stopka commita: dispatch żądał dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>`. Commit ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i linię `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, bo systemowa reguła atrybucji tej sesji wymaga Claude Haiku 5.5. Jeśli wymagany jest dokładnie tekst z dispatchu, trzeba go poprawić przy integracji (orkiestrator).

## Decyzje i granice

- `&&` przed cargo traktowane jest jako BYPASS zgodnie z wymogiem dispatchu. To ostrożna reguła: samo `x && cargo` nie ukrywa porażki, ale żadne prawdziwe workflow jej nie używa (bypass 0).
- Granice znane (nie zamykane w tej rundzie, opisane w komentarzu analyzeJob): `if:` z wyrażeniami innymi niż dosłowne formy (np. `if: 1 == 2`), reusable workflow, kotwice YAML, `$(cargo ...)`, eval, polecenia budowane ze zmiennych, shell: pwsh oceniany tylko regułą errexit.

BLOKADY: brak.

RUNDY: 2/5 (runda 1 FAIL z ustaleniami Final Control; runda 2 = poprawka i ten raport).

NASTĘPNY KROK: Evaluator (runda 2) na commicie 10fec2b72b, potem Final Control. Integracja i merge wyłącznie po Final Control; orkiestrator wystawia READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO.
