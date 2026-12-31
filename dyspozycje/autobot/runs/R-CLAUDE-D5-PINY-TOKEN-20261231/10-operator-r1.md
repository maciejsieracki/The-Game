STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Poz. 162: job fixtures-generatory pobiera piny z origin bez tokenu (działa tylko, bo repo publiczne). Obsłużyć token z env w CI i dać czytelny błąd, gdy pobranie bez tokenu się nie uda (repo prywatne). Token nigdy w logach, argumentach procesu ani w .git/config.

ZMIANY/COMMIT: commit eec419ef678635d049d57cb7ba67684540bf86e0 (gałąź claude-wip/d5-piny, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-piny, baza ad37b028e5). Allowlista zachowana: tylko
- tools/fixtures-repro.mjs: nowe PIN_TOKEN_ENV = 'FIXTURES_PIN_TOKEN', pinFetchEnv(token, baseEnv) (token w env procesu git jako GIT_CONFIG_KEY_n/VALUE_n = http.extraheader, dopisany za istniejącymi wpisami GIT_CONFIG_*; GIT_TERMINAL_PROMPT=0), pinFetchError(sha, err, token) (komunikat bez wartości tokenu, z podpowiedzią o FIXTURES_PIN_TOKEN gdy brak tokenu); fetchPins używa obu.
- tools/fixtures-repro.test.mjs: 7 nowych testów (fake origin = git http-backend za lokalnym HTTP, wymaga nagłówka Authorization).
- .github/workflows/tools-testy.yml: job fixtures-generatory, step "Reproduce every fixture generator" dostaje FIXTURES_PIN_TOKEN: ${{ secrets.GITHUB_TOKEN }}. Checkout bez zmian (persist-credentials: false).
Brak zmian w gra/, WERSJE.md, parity-v2 ani w katalogu runu (plik raportu zapisany w worktree, bez commita). Brak git add -A (pliki dodane jawnie).

KRYTERIA:
- K1 (repo publiczne bez tokenu bez zmian): PASS. Test "public origin, no token" pobiera pin, żaden nagłówek Authorization nie jest wysyłany. Jedyna zmiana zachowania: GIT_TERMINAL_PROMPT=0 (git nie pyta o login, tylko kończy błędem).
- K2 (z tokenem używa go): PASS. Test "private origin with a token" — atrapa origin wymaga dokładnie Basic base64(x-access-token:TOKEN); pobranie się udaje, nagłówek jest wysłany.
- K3 (brak tokenu i odmowa -> czytelny komunikat, kod != 0): PASS. Test "private origin, no token": komunikat "cannot fetch pin <sha> from origin (FIXTURES_PIN_TOKEN is not set; the repository may be private, ...)". runGuard zwraca 2 (NOT CHECKED), job pada.
- K4 (token nie w wyjściu; persist-credentials: false; strażnik persist zielony): PASS. Test "a wrong token is refused": komunikat nie zawiera tokenu (także redakcja w pinFetchError), .git/config pins i konsumenta nie zawierają tokenu; ci-persist-credentials.mjs exit 0, 11/11 testów.
- K5 (tools/*.test.mjs, actionlint, git diff --check, check-new-code-en): PASS. Patrz TESTY.

USTALENIE PODCZAS PRACY (naprawione przed commitem): sandbox ma już GIT_CONFIG_COUNT=3 (url.insteadOf, credential.interactive). Pierwsza wersja nadpisywała COUNT=1 i KEY_0, co kasowało te wpisy i nagłówek był wysyłany jako "basic" (małą literą). Poprawka: dopisanie za istniejącymi wpisami i scheme "Basic". Testy 18, 19, 22 były czerwone przed poprawką, zielone po.

TESTY:
- PRZED (ad37b028e5), node --test:
  - tools/fixtures-repro.test.mjs: 17/17 pass, real 1.09 s, user 0.43 s
  - tools/fixtures-generatory.test.mjs: 18/18 pass, real 37.3 s, user 15.3 s
  - tools/ci-persist-credentials.test.mjs: 11/11 pass, real 0.24 s, user 0.12 s
  - tools/workflows-node24.test.mjs: 9/9 pass, real 0.18 s, user 0.08 s
- PO (eec419ef67):
  - tools/fixtures-repro.test.mjs: 24/24 pass (17 starych + 7 nowych), real 1.12 s, user 0.58 s
  - tools/fixtures-generatory.test.mjs: 18/18 pass, real 31.1 s, user 13.5 s (różnica to szum: równoległe tematy na 4 rdzeniach)
  - tools/ci-persist-credentials.test.mjs: 11/11 pass, real 0.10 s, user 0.09 s
  - tools/workflows-node24.test.mjs: 9/9 pass, real 0.08 s, user 0.06 s
- Pełny zestaw: wszystkie 22 pliki tools/**/*.test.mjs (git ls-files): 0 nieudanych.
- node tools/ci-persist-credentials.mjs: exit 0.
- actionlint .github/workflows/tools-testy.yml: OK.
- git diff --check: OK.
- node tools/i18n/check-new-code-en.mjs --push --base ad37b028e5 --head eec419ef67: 0 trafień, 294 linii dodanych w 3 plikach sprawdzonych, exit 0. Dodatkowo skan dodanych linii pod kątem polskich znaków diakrytycznych: brak.
- Cargo: nie uruchamiano (zmiany tylko w tools/ i workflow), katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia.
- Pomiar wejściowy i końcowy wykonano w tych samych warunkach (wspólna maszyna, równoległe tematy).

BLOKADY:
- Brak runnera GitHub: prawdziwe pobranie prywatnego pinu z GITHUB_TOKEN w CI nie zostało uruchomione. Potwierdzi to pierwszy run tools-testy na GitHubie. Test K2 używa atrapy origin (git http-backend), nie GitHuba.
- Nie dodano permissions: contents: read do joba fixtures-generatory (poza zakresem dispatchu, allowlista nie obejmuje tej zmiany jako wymaganej). Do rozważenia przez orkiestratora, nie blokuje K1-K5.
- Nie pushowano, nie tworzono PR, nie uruchamiano rerunów CI (zgodnie z granicami).

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (kryteria K1-K5, diff eec419ef67 względem ad37b028e5, logi w /tmp/claude-0/s/978716030049/scratchpad/piny-r1-tests2.log i piny-po.log), następnie Final Control. Integracja i push tylko po READY_FOR_DEPLOY i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
