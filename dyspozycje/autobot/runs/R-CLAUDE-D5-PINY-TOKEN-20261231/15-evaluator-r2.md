STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Poz. 162: job fixtures-generatory pobiera piny z origin z tokenem z env (FIXTURES_PIN_TOKEN); token nigdy w logach, argumentach procesu ani .git/config; brak tokenu i odmowa daje czytelny komunikat i kod != 0.
ZMIANY/COMMIT: ocena cf858d7e56 (baza ad37b028e5, gałąź claude-wip/d5-piny). Zakres diffu względem bazy = allowlista: tools/fixtures-generatory.mjs, tools/fixtures-generatory.test.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, .github/workflows/tools-testy.yml, katalog runu (00-dispatch.md, 12-obrona-r1.md). Poza allowlistą: brak. git diff --check: czysto. Nie zmieniono gra/. Nie poprawiano kodu, nie commitowano.
TESTY:
- node --test tools/fixtures-repro.test.mjs (Node v22.24.0, świeży worktree cf858d7e56): tests 26, pass 26, fail 0, rc=0.
- node --test tools/fixtures-generatory.test.mjs: tests 19, pass 19, fail 0, rc=0.
- node --test tools/ci-persist-credentials.test.mjs (strażnik persist-credentials): pass 11, fail 0.
- actionlint na .github/workflows/tools-testy.yml z cf858d7e56: rc=0.
- Mutacja w worktree oceniającego: w tools/fixtures-generatory.mjs:342 zamiana `env: withoutPinToken(process.env)` na `env: process.env` daje not ok na teście "CI generator child process gets no pin token, even when the parent process has one" (fail 1). Plik przywrócony z kopii, git diff czysty. Test ma moc wykrywania.
- Worktree oceniającego (eval-E-D5-PINY-TOKEN-20261231-r2) usunięty. Nie uruchamiano cargo ani natywnej aplikacji Tauri (zmiany tylko w tools/ i workflow). Brak CARGO_TARGET_DIR do usunięcia.
- Weryfikacja kryteriów: K1 (bez tokenu bez zmian) - test "public origin, no token" zielony. K2 (token używany przy pobraniu) - test "private origin with a token" zielony, asercja seen.includes(basic). K3 (czytelny komunikat, brak tokenu) - test "private origin, no token" zielony; pinFetchError (fixtures-repro.mjs:371-378) nazywa zmienną. K4 (token nie w wyjściu, .git/config, persist-credentials: false) - testy zielone, persist-credentials: false w workflow:200 i :60 nietknięte. K5 - bramki wyżej.

BLOKADY: brak blokad środowiskowych. Wada w kodzie, patrz ustalenia.

USTALENIA (pliki pod ocenę; poprawka w zakresie tematu):
1. tools/fixtures-repro.mjs:610 - `execFileP('tar', ['-xf', tars.get(recipe.pin), '-C', websrc], { timeout: 600000 })` nie dostaje `env`, więc dziedziczy process.env z FIXTURES_PIN_TOKEN. To proces potomny poza pobraniem pinów, którego runda 2 nie objęła, mimo że komentarz w .github/workflows/tools-testy.yml:249 ("no other child process does either (generators, npm, tar, git archive...)") i komentarz withoutPinToken (fixtures-repro.mjs:344-345: "Used for every child process except the pin fetch") twierdzą, że żaden taki proces tokenu nie dostaje. Oczekiwana poprawka: dodać `env: withoutPinToken(process.env)` do tego wywołania tar (i dodać test wzorowany na "generator env", np. sprawdzający, że env przekazany do tar nie ma FIXTURES_PIN_TOKEN), albo zawęzić komentarze do faktycznego zakresu.
2. tools/fixtures-repro.mjs:332 - `resolvePin` wywołuje `execFileP('bash', ['.github/scripts/web-pins.sh', 'sha', name], { cwd, timeout })` bez `env`, więc skrypt dostaje token. Ten sam defekt co pkt 1 (sprzeczność z komentarzem w workflow :249). Oczekiwana poprawka: `env: withoutPinToken(process.env)` lub zawężenie komentarza. Uwaga: web-pins.sh sha rzeczywiście nie robi fetcha (potwierdzone w .github/scripts/web-pins.sh:39-65 - fetch tylko w gałęzi `fetch`), więc to defense-in-depth, nie wyciek do git.
3. tools/fixtures-repro.mjs:327 - helper `git()` używa domyślnego env (process.env) dla wywołań bez fetch (git init, remote get-url, cat-file -e). Token nie jest tu używany przez git, ale proces potomny go dostaje. Oczekiwana poprawka: albo domyślne `env: withoutPinToken(process.env)` dla helpera, z wyjątkiem fetcha (który już przekazuje pinFetchEnv), albo zawężenie komentarza w workflow :249 do "procesów generatorów i narzędzi budujących".
4. Luka w testach: żaden test nie pokrywa ustaleń 1-3 (test "generator env" sprawdza tylko generatorEnv; test runGenerator sprawdza tylko generator CI). Oczekiwana poprawka: test sprawdzający środowisko procesów tar/npm/git w ścieżce fetchPins/prepareRef albo jawne udokumentowanie, że te wywołania są poza zakresem scrubbingu.
5. Opis commita cf858d7e56 ("token nie trafia do żadnego procesu potomnego poza pobraniem pinów") jest nieprawdziwy w stanie kodu z pkt 1-3; po poprawce opis lub komentarz musi być zgodny z kodem.

Uwagi nie-blokujące (bez działania wymaganego): ustalenia z r1 (zarzuty 1-3 Evaluatora r1) są zamknięte w kodzie i testach; nie weryfikowano pliku 11-evaluator-r1.md (nieśledzony w gałęzi, poza commitem). Tematy równoległe nie były dotykane.

NASTĘPNY KROK: Obrona r2 usuwa ustalenia 1-5 (ta sama gałąź claude-wip/d5-piny, to samo ID), potem Evaluator r3 i Final Control. Bez integracji, bez push.
RUNDY: 2/10
DEPLOY/PUSH: NIE WYKONANO
