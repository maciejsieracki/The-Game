STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PINY-TOKEN-20261231
GOAL: Poz. 162: fixtures-generatory pobiera piny z origin z tokenem z env w CI; brak tokenu przy prywatnym repo daje czytelny błąd; token nie trafia do logów, argumentów procesu ani .git/config; persist-credentials: false zostaje.
ZMIANY/COMMIT: Stan badany: e63b3a59c31083cce964cca63c3ec57528ae395b (gałąź claude-wip/d5-piny). Baza: ad37b028e5 (ancestor OK). Zakres zmian (7 plików, +514/-12): .github/workflows/tools-testy.yml, tools/fixtures-generatory.mjs, tools/fixtures-generatory.test.mjs, tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, katalog runu (00-dispatch.md, 12-obrona-r1.md). Allowlista (tools/**, tools-testy.yml, katalog runu) dotrzymana. gra/ nietknięte. Final Control nie zmienił kodu i nie commitował. Worktree tymczasowy usunięty.
TESTY: (wszystkie na świeżym worktree e63b3a59, Node v22.24.0)
- node --test tools/fixtures-repro.test.mjs: 27/27 pass (w tym: pin fetch env, generator env, "pin path children" z shimami git/bash/tar, public origin bez tokenu, private z tokenem, private bez tokenu, zły token)
- node --test tools/fixtures-generatory.test.mjs: 19/19 pass (w tym "CI generator child process gets no pin token")
- node --test tools/ci-persist-credentials.test.mjs: 11/11 pass; node tools/ci-persist-credentials.mjs: 0 violation(s), rc 0
- actionlint .github/workflows/tools-testy.yml: rc 0
- git diff --check ad37b028e5 HEAD -- tools .github: czysto
- node tools/i18n/check-new-code-en.mjs --base ad37b028e5 --head HEAD --push: 0 hit(s), 464 linii w zakresie, mode=error, rc 0
- node --test tools/i18n/check-new-code-en.test.mjs tools/bramki-przed-push.test.mjs: 191/191 pass
BLOKADY: brak. Cargo i natywna aplikacja Tauri nie są bramką tego tematu (dispatch K5 nie wymienia ich); nie uruchamiane. CARGO_TARGET_DIR nie był użyty, nic do usunięcia.
RUNDY: 2/10

## Tabela kryteriów końca (K1-K5, dispatch 00-dispatch.md; brak dopisków rund poza zarzutami)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 bez tokenu w repo publicznym zachowanie bez zmian | fixtures-repro.test.mjs "public origin, no token: the pin is fetched as before and no authorization header is sent" — pass | spełnione |
| K2 z tokenem pobranie go używa (test z atrapą remote) | fixtures-repro.test.mjs "private origin with a token: the token is sent and the pin is fetched" — pass; "pin fetch env: with a token ..." — pass | spełnione |
| K3 brak tokenu i odmowa -> czytelny komunikat, kod != 0 | fixtures-repro.test.mjs "private origin, no token: a clear error that names the variable; the fetch fails (no prompt)" — pass (komunikat zawiera nazwę FIXTURES_PIN_TOKEN). Kod != 0: runGuard (fixtures-generatory.mjs:434+) nie łapie wyjątku z runReproduction, więc niepowodzenie fetchu kończy proces nieobsłużonym odrzuceniem (exit 1 w Node 22). Nie zmierzono to bezpośrednim uruchomieniem CLI (wymagałoby dostępu do sieci/prywatnego origin) | spełnione (exit code wynika z semantyki Node, nie z bezpośredniego pomiaru CLI) |
| K4 test sprawdza, że token nie trafia do wyjścia | fixtures-repro.test.mjs "a wrong token is refused, the error does not contain the token, and no config holds it" — pass; "pin fetch error: the token value never appears in the message" — pass | spełnione |
| K4 persist-credentials: false zostaje | grep: tools-testy.yml linie 60 i 200 `persist-credentials: false`; ci-persist-credentials.mjs: 0 violation(s) | spełnione |
| K4 strażnik persist zielony | ci-persist-credentials.test.mjs 11/11 pass; ci-persist-credentials.mjs rc 0 | spełnione |
| K5 tools/*.test.mjs | fixtures-repro 27/27, fixtures-generatory 19/19, ci-persist-credentials 11/11, check-new-code-en + bramki-przed-push 191/191 | spełnione |
| K5 actionlint | actionlint tools-testy.yml rc 0 | spełnione |
| K5 git diff --check | git diff --check ad37b028e5 HEAD -- tools .github: bez wyjścia, rc 0 | spełnione |
| K5 check-new-code-en | node tools/i18n/check-new-code-en.mjs --base ad37b028e5 --head HEAD --push: 0 hit(s) | spełnione |
| Allowlista / gra/ nietknięte | git diff --name-only ad37b028e5 HEAD: tylko tools/**, .github/workflows/tools-testy.yml, katalog runu; brak gra/ | spełnione |

Kryteria niemierzalne osobno: brak. (K3 "kod != 0" zmierzony pośrednio, jak w tabeli.)

## Werdykty per zarzut

1. NAPRAW (zrealizowane w e63b3a59). Zarzut trafny dla cf858d7e56: tar w ścieżce pinów (wtedy tools/fixtures-repro.mjs:610, `recipe.pinSha`, nie `recipe.pin` jak w zarzucie) dziedziczył FIXTURES_PIN_TOKEN. W e63b3a59 extractPin (fixtures-repro.mjs:333) ma `env: withoutPinToken(process.env)`, a runReproduction wywołuje extractPin (fixtures-repro.mjs:616). Test "pin path children" (shim tar) potwierdza, że tar nie widzi tokenu.
2. NAPRAW (zrealizowane w e63b3a59). resolvePin (fixtures-repro.mjs:338) ma `env: withoutPinToken(process.env)`. Shim bash w teście "pin path children" potwierdza brak tokenu u web-pins.sh sha.
3. NAPRAW (zrealizowane w e63b3a59). git() (fixtures-repro.mjs:327-328) ma domyślnie `env: withoutPinToken(process.env)`; fetch dostaje `{ env: pinFetchEnv() }` przez `...opts` (fixtures-repro.mjs:397). Test shim potwierdza: `git 0 init`, `git 0 -C ... remote get-url`, `git 0 ... cat-file`, tylko `git 1 ... fetch` ma token.
4. NAPRAW (zrealizowane częściowo, pozostała luka niekrytyczna). Test "pin path children" (fixtures-repro.test.mjs:389) obejmuje git (init/remote/fetch/cat-file), bash (web-pins, git archive) i tar w ścieżce fetchPins/extractPin/resolvePin. Test "CI generator child process gets no pin token" (fixtures-generatory.test.mjs:110) obejmuje generatory CI. Nie są pokryte shimami: npm w prepareRef (fixtures-repro.mjs:427) i npm pack/tar w fetchThree (fixtures-generatory.mjs:307, 315). Kod ma tam env withoutPinToken, więc to luka testowa, nie defekt. Nie blokuje integracji (nit).
5. ODDAL. Teza o opisie commita cf858d7e56 była fałszywa w chwili tego commita (tar, resolvePin i git() nie miały env bez tokenu), ale w obecnym kodzie jest prawdziwa: jedynym procesem z tokenem jest git fetch pinów (pinFetchEnv, fixtures-repro.mjs:397) i jego potomkowie (git-remote-https, git-index-pack), a komentarz workflow tools-testy.yml:247-249 zgadza się z kodem. Commit e63b3a59 opisuje już stan poprawny. Historii nie przepisujemy.

## Uwagi bez wymogu poprawki przed integracją
- pinFetchError (fixtures-repro.mjs:~375) redaguje surowy token w komunikacie, ale nie jego postać base64 z nagłówka AUTHORIZATION. Git nie wypisuje nagłówka w stderr, więc to tylko zapas defensywny (nit).
- Luka testowa npm w prepareRef i fetchThree (pkt 4), jak wyżej.

## Ocena
Kod e63b3a59 realizuje GOAL i K1-K5 w zakresie allowlisty. Zarzuty 1-3 dotyczyły stanu sprzed rundy 2 i są zamknięte. Wada z pkt 4 jest luką testową bez wpływu na poprawność. Brak ustaleń wymagających kolejnej rundy obrony.

defenseNeeded: false
NASTĘPNY KROK: integracja orkiestratora po przeglądzie tej rundy (bez deployu i push; deploy/push wymaga osobnej autoryzacji).
DEPLOY/PUSH: NIE WYKONANO
