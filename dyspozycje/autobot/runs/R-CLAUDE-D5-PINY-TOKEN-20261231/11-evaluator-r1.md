STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Poz. 162: job fixtures-generatory pobiera piny z origin bez tokenu (działa tylko, bo repo publiczne). Obsłużyć token z env w CI i dać czytelny błąd, gdy pobranie bez tokenu się nie uda (repo prywatne). Token nigdy w logach, argumentach procesu ani w .git/config.

ZMIANY/COMMIT: ocena commita eec419ef678635d049d57cb7ba67684540bf86e0 (baza ad37b028e5, gałąź claude-wip/d5-piny). Diff względem bazy (bez dyspozycji): 4 pliki, tylko w allowliście: .github/workflows/tools-testy.yml (+3), tools/fixtures-repro.mjs (+40/-3), tools/fixtures-repro.test.mjs (+254). Plik 00-dispatch.md w katalogu runu jest w commicie 93eebbef11 (poza diffem oceny). Brak zmian w gra/, WERSJE.md, parity-v2. Commit nie jest zmieniany przez Evaluatora; worktree oceny usunięty.

KRYTERIA (zmierzone we własnym worktree eec419ef67):
- K1 (repo publiczne bez tokenu bez zmian): PASS. Test "public origin, no token" zielony; seen-headers = puste. Jedyna zmiana zachowania: GIT_TERMINAL_PROMPT=0 (brak pytania o login, błąd od razu).
- K2 (z tokenem używa go): PASS. Test "private origin with a token" zielony; atrapa origin (git http-backend) wymaga dokładnie "Basic base64(x-access-token:TOKEN)" i pobranie się udaje.
- K3 (brak tokenu i odmowa -> czytelny komunikat, kod != 0): PASS. Test "private origin, no token" zielony: komunikat zawiera "cannot fetch pin", "FIXTURES_PIN_TOKEN is not set", "may be private"; fetchPins rzuca wyjątek (fail = kod != 0 w CI).
- K4 (token nie w wyjściu; persist-credentials: false zostaje; strażnik persist zielony): PASS z zastrzeżeniem (ustalenie 1 i 2). Token nie trafia do komunikatu błędu (test "a wrong token is refused", redakcja w pinFetchError), nie ma go w .git/config pin-repo ani konsumenta (testy). persist-credentials: false zostaje na obu checkoutach (tools-testy.yml:60, :200; diff ich nie rusza). node tools/ci-persist-credentials.mjs: 0 violation(s), exit 0; tools/ci-persist-credentials.test.mjs 11/11.
- K5 (tools/*.test.mjs, actionlint, git diff --check, check-new-code-en): PASS. Patrz TESTY.

USTALENIA:
1. .github/workflows/tools-testy.yml:247-248 — komentarz "The token is passed in the environment of the git process only" jest nieprawdziwy. Zmienna FIXTURES_PIN_TOKEN jest w env całego kroku (tools-testy.yml:253) i tools/fixtures-repro.mjs:437 (`env: { ...process.env, NODE_PATH, ...extraEnv }`) przekazuje ją każdemu procesowi-dziecku generatorów (w tym przeglądarkowym, Chromium/Playwright). Tylko nagłówek http.extraheader jest ograniczony do procesu git. Oczekiwana poprawka: (a) poprawić komentarz w tools-testy.yml:247-248 na prawdziwy stan (token w env kroku i procesach potomnych generatorów, nagłówek tylko w git), albo (b) usunąć FIXTURES_PIN_TOKEN z env przekazywanego dzieciom w tools/fixtures-repro.mjs:437 (np. `const { [PIN_TOKEN_ENV]: _t, ...rest } = process.env`) i dopisać test, że dziecko go nie dostaje. Wariant (b) jest zalecany. Dispatch dopuszcza token w env, więc to nie jest FAIL.
2. tools/fixtures-repro.test.mjs (test "public origin..." i "private origin with a token") — K4 mówi, że test sprawdza brak tokenu w wyjściu. Asercja „token nie w wyjściu” jest tylko na ścieżce błędu (wrong token). Na ścieżce sukcesu nie ma asercji, że stderr/stdout fetchPins i zapis tarballa nie zawierają tokenu. Oczekiwana poprawka (nit): w teście z tokenem sprawdzić, że wartość tokenu nie występuje w zwróconych danych ani w przechwyconym stdout/stderr procesu testowego (lub w pliku tar przez grep po bajtach).
3. Raport Operatora 10-operator-r1.md istnieje tylko jako plik nieśledzony w worktree wip (nie w commicie). Treść zgodna z tym, co zmierzyłem (patrz TESTY). Wpis w BLOKADACH „brak permissions: contents: read dla joba” jest błędny: workflow ma już top-level `permissions: contents: read` (tools-testy.yml, sekcja nagłówka). Informacyjnie, bez działania.

TESTY (Evaluator, świeży worktree --detach eec419ef67, usunięty po ocenie; Node v22.24.0):
- node --test tools/fixtures-repro.test.mjs: 24/24 pass, fail 0.
- Wszystkie 22 pliki z `git ls-files 'tools/**/*.test.mjs'`, każdy osobno `node --test`: fail 0 we wszystkich (log wyników w scratchpadzie: /tmp/claude-0/s/978716030049/scratchpad/eval-r1-results.txt).
- tools/fixtures-generatory.test.mjs 18/18; tools/ci-persist-credentials.test.mjs 11/11; tools/workflows-node24.test.mjs 9/9; tools/test-sh-uruchomione.test.mjs 7/7; tools/ignorowane-testy.test.mjs 52/52; tools/i18n/check-new-code-en.test.mjs 122/122.
- node tools/ci-persist-credentials.mjs: 0 violation(s), exit 0.
- actionlint .github/workflows/tools-testy.yml: exit 0.
- git diff --check ad37b028e5 eec419ef67: exit 0 (czysto).
- node tools/i18n/check-new-code-en.mjs --mode error --base ad37b028e5 --own-branch claude-wip/d5-piny: 0 hit(s), 294 linii dodanych w 3 plikach, exit 0. Skan dodanych linii pod kątem polskich znaków: brak.
- Cargo: nie uruchamiano (zmiany tylko w tools/ i workflow); brak CARGO_TARGET_DIR do usunięcia (.target nie powstał).
- Nie uruchamiano prawdziwego pobrania prywatnego pinu z GITHUB_TOKEN (brak runnera GitHub); K2 zweryfikowane atrapą origin.

BLOKADY:
- Brak realnego runu GitHub Actions z prywatnym repo (atrapa origin w testach). Potwierdzi pierwszy run tools-testy.
- Ustalenie 1 (komentarz i ekspozycja tokenu w procesach potomnych) — do decyzji Operatora (wariant b zalecany).
- Nie pushowano, nie mergowano, nie tworzono PR, nie uruchamiano rerunów CI, nie zmieniano gra/.

RUNDY: 1/10
NASTĘPNY KROK: Obrona (defenseNeeded=true) naprawia ustalenia 1 i 2 na gałęzi claude-wip/d5-piny z tym samym ID; potem Evaluator r2 i Final Control. Integracja i push dopiero po READY_FOR_DEPLOY i osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
