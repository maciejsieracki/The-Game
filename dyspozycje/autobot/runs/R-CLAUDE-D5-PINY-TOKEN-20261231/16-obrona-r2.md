# 16-obrona-r2 — R-CLAUDE-D5-PINY-TOKEN-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Token FIXTURES_PIN_TOKEN tylko w pobraniu pinów (git fetch); żaden inny proces potomny go nie dziedziczy; test pokrywa całą ścieżkę; komentarz i kod są zgodne.
ZMIANY/COMMIT: e63b3a59c31083cce964cca63c3ec57528ae395b (baza cf858d7e56), gałąź claude-wip/d5-piny, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-piny. Allowlista: tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, .github/workflows/tools-testy.yml. Brak zmian w gra/. Pliki katalogu runu (10, 11, 14, 16) pozostają nieprzyjęte do commita, jak w rundach 1-2.
TESTY:
- node --test tools/fixtures-repro.test.mjs: przed zmianami 26/26 zielone; po zmianach 27/27 (nowy test "pin path children").
- node --test tools/fixtures-repro.test.mjs tools/fixtures-generatory.test.mjs: 46/46 zielone.
- Test "pin path children" obserwuje procesy git, bash i tar przez skrypty-podkładki na PATH; każdy loguje, czy FIXTURES_PIN_TOKEN jest w jego env. Tylko git fetch pinów widzi token. Linia `git 1 -C ... http-backend` pochodzi z serwera-fixtury tego testu (startOrigin), nie ze ścieżki pinów, i jest wyłączona z asercji wprost w kodzie testu.
- Mutacja 1: usunięcie env z wywołania tar w extractPin -> test czerwony: `token reached a child: tar 1 -xf ...`. Plik przywrócony (cmp OK).
- Mutacja 2: usunięcie env z helpera git() -> test czerwony: `token reached a child: git 1 init --quiet ...`. Plik przywrócony (cmp OK).
- node --check tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs: OK.
- actionlint .github/workflows/tools-testy.yml: rc=0.
- node tools/ci-persist-credentials.mjs: 0 violation(s); node --test tools/ci-persist-credentials.test.mjs: 11/11.
- git diff --check: rc=0.
- Cargo nie był uruchamiany w tej rundzie, więc nie było katalogu CARGO_TARGET_DIR do usunięcia.
BLOKADY: brak. Nie pushowano, nie mergowano, nie tworzono PR, nie uruchamiano natywnej aplikacji Tauri, gra/ nietknięte.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator, runda 2 (weryfikacja poprawek e63b3a59c3 względem zarzutów 1-5), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — tar rozpakowujący pin nie dostawał env. Poprawka: tools/fixtures-repro.mjs:332-334 nowa funkcja `extractPin(tarPath, dir)` z `env: withoutPinToken(process.env)`; wywołanie w runRecipe, tools/fixtures-repro.mjs:616: `if (recipe.pin) await extractPin(tars.get(recipe.pinSha), websrc);`. Uwaga: cytat w zarzucie (`tars.get(recipe.pin)`) nie zgadza się z kodem; kod używa `recipe.pinSha`, co jest poprawne, bo mapa `tars` jest kluczowana SHA. Zarzut dotyczył braku env i ten brak został usunięty.
2. PRZYJMUJĘ — resolvePin dziedziczył token. Poprawka: tools/fixtures-repro.mjs:338, `execFileP('bash', ['.github/scripts/web-pins.sh', 'sha', name], { cwd: repoRoot, timeout: 60000, env: withoutPinToken(process.env) })`. Zgodnie z zarzutem to defense-in-depth, bo `web-pins.sh sha` nie robi fetcha. Pokryte testem "pin path children" (asercja `bash 0 .github/scripts/web-pins.sh sha`).
3. PRZYJMUJĘ — helper git() używał domyślnego env. Poprawka: tools/fixtures-repro.mjs:327, `execFileP('git', args, { maxBuffer, timeout, env: withoutPinToken(process.env), ...opts })`. Opcje wywołania z pinFetchEnv (linia fetch w fetchPins) nadpisują ten domyślny env, więc fetch dalej dostaje token. Dowód: test "pin path children" (git 0 init, git 0 -C ... remote get-url, git 1 ... fetch) oraz mutacja z pkt 3.
4. PRZYJMUJĘ — brak testu. Dodano test "pin path children" w tools/fixtures-repro.test.mjs (ok. linia 389) z PATH-podkładkami git/bash/tar, sprawdzający każdy proces ścieżki pinów. Dowód: wynik 27/27, oraz dwie mutacje (tar i git()) łapane przez test, z przywróceniem plików. Eksport `extractPin` dodany wyłącznie po to, by test mógł objąć wywołanie tar.
5. PRZYJMUJĘ — komentarz był zgodny z kodem tylko po części. Poprawka: .github/workflows/tools-testy.yml:249 wylicza teraz wszystkie procesy potomne (generatory, npm, tar, git init/remote/cat-file/archive, web-pins.sh; generatorEnv, withoutPinToken, domyślny env git(), extractPin, resolvePin), a jedynym wyjątkiem pozostaje git fetch pinów (pinFetchEnv). Opis commita cf858d7e56 jest skorygowany w wiadomości commita e63b3a59c3 (historii nie przepisywano). actionlint rc=0.
