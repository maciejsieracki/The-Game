# 16 Obrona, runda 2 — R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231
GOAL: Poz. 167: przy czerwonym jobie zapisywać log testów jako artefakt. Obrona r2 naprawia dwa zarzuty Evaluatora r2 (15-evaluator-r2.md): utracone sprawdzenia workflowChecks dla kroków Windows i dla pętli tools-testy.yml.
ZMIANY/COMMIT: baza cb4bedb7901d2d41fc191b49a1e943954b6c86e0 (gałąź claude-wip/d5-logi). Allowlista: tools/bramki-przed-push.test.mjs (jedyny zmieniony plik kodu), dyspozycje/autobot/runs/R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231/16-obrona-r2.md. Workflow yml i run-logged.sh NIE zmienione (poprawka tylko po stronie strażnika). Commit: patrz sekcja końcowa (SHA w summary). gra/ nietknięte.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — prefiks run-logged.sh w strażniku obejmował tylko formę `${{ github.workspace }}/.github/scripts/run-logged.sh NAME`.
   Poprawka: tools/bramki-przed-push.test.mjs:596 — `LOGGED_PREFIX` rozpoznaje teraz opcjonalne `bash ` przed `${{ github.workspace }}` albo `../../` (kroki Windows, rust-engine.yml:253, 260, 269, 287) oraz `"$rl"` (tools-testy.yml:104).
   Dowód: nowy test tools/bramki-przed-push.test.mjs:711 „K2 wrapper (review r2, finding 1)” wymaga dokładnie 7 sprawdzeń joba `windows` w rust-engine.yml: parity_suite, all-targets, suite_slow, clippy (2×), bench --no-run, bench --release (wszystkie w rust-port/engine). Przed poprawką (ten sam test z poprzednim regexem) test pada: `not ok 40`. Po poprawce: pass.

2. PRZYJMUJĘ — pętla tools-testy.yml:104 (`"$rl" "$name" node --test "$file" >/dev/null 2>&1 || rc=$?`) nie była rozpoznawana. Wybrałem rozszerzenie rozpoznawania wrappera (nie raport luki): `"$rl"` jest w LOGGED_PREFIX (tools/bramki-przed-push.test.mjs:596).
   Dowód: test tools/bramki-przed-push.test.mjs:725 „K2 wrapper (review r2, finding 2)” wymaga, żeby workflowChecks dla joba `tools-testy` zawierał polecenie zaczynające się od `node --test "$file"`. Przed poprawką test pada: `not ok 41`. Po poprawce: pass. Job tools-testy ma `lokalne: []` (tools/bramki-przed-push.map.json, wpis „tools-testy.yml”), więc test K2 o lokalnych bramkach go nie obejmuje, a nowe sprawdzenie nie wymaga zmian w mapie.

## TESTY

Po poprawce (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-logi, HEAD cb4bedb7 + zmiana w working tree przed commitem):
- `node --test tools/bramki-przed-push.test.mjs tools/rust-lint-coverage.test.mjs`: tests 300, pass 300, fail 0 (Evaluator r2: 298 przed dodaniem 2 testów).
- Mutacja (kopia testu w tools/ z poprzednim regexem, plik usunięty po teście): 2 nowe asercje padają (`not ok 40`, `not ok 41`), reszta 69 przechodzi.
- `find tools -name '*.test.mjs' | xargs node --test`: tests 886, pass 886, fail 0, skipped 0, cancelled 0 (Evaluator r2: 884).
- `git diff --check`: rc=0.
- Nie uruchamiano actionlint ani shellcheck: żaden plik workflow ani skryptu shell nie został zmieniony.
- Cargo: nie uruchamiano (zmiana dotyczy wyłącznie testu w Node). Katalog .target nie powstał, nic do usunięcia. Aplikacja Tauri nie uruchamiana.
- Nie mierzono ponownie łącznej liczby sprawdzeń wszystkich workflow (84 w bazie wg Evaluatora); zamiast tego każdy utracony wpis jest przypięty asercją z dokładnym tekstem polecenia.

## BLOKADY

Brak. Ryzyko resztkowe bez zmian z rundy 1 (realny artefakt na runnerze GitHub niezweryfikowany lokalnie; ścieżka RUNNER_TEMP pod Git Bash na windows-latest; clean-test-binaries.sh pod sudo). Nie rozstrzygane w tej rundzie, poza zakresem zarzutów.

RUNDY: 2/10 (obrona r2; po ocenie r3 Evaluatora wraca tym samym ID)
NASTĘPNY KROK: Evaluator r3 (zmiana tylko w tools/bramki-przed-push.test.mjs), następnie Final Control. Integracja i READY_FOR_DEPLOY: nie w tej roli.
DEPLOY/PUSH: NIE WYKONANO
