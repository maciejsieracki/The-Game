# 14-operator-r2 — R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223
GOAL: harness:newgame działa jako krok frontend-v2.yml, albo jest dowiedzione, dlaczego jeszcze nie może.
ZMIANY/COMMIT: poprawka R2-1 w jednej linii: `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2f.mjs:70`. Przed: `const PW_DIR = argOf('--playwright') ?? '/opt/node-tools/node_modules/playwright';`. Po: `const PW_DIR = argOf('--playwright') ?? process.env.PLAYWRIGHT_DIR ?? '/opt/node-tools/node_modules/playwright';`. Ten sam wzorzec co `run-mapa-duza.mjs:28` i `run-tile-yield.mjs:23`. Baza commita: `96a177476`. Commit na gałęzi `claude-wip/d5-harness-newgame-ci`: `1c2af4905d72cfa5409cb69a959be6349c994867`. Zakres commita: `run-repin-ui2f.mjs` (1 linia) oraz `runs/R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223/14-operator-r2.md`. Nie zmieniono `frontend-v2.yml`, harnessu poza tą linią, `gra/`, `WERSJE.md` ani bazy `expected-newgame-diffs.json`. Worktree tematu nie usunięto.
TESTY: R2-2 PRZED poprawką (układ bez `/opt/node-tools` i `/opt/pw-browsers`, ten sam błąd co CI 51329574868): rc=2, `BŁĄD harnessu: Error: Cannot find module '/opt/node-tools/node_modules/playwright'` (`r2-ci/repro-r1-prefix.log`). PO poprawce (ten sam układ): rc=0, `scenariuszy=35 pageerror+console.error=0`, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0` (`r2-ci/run-r2-postfix.log`). Bramki: `actionlint` rc=0, `git diff --check` rc=0, `node --check run-repin-ui2f.mjs` rc=0.

## Przyczyna (R2-1)

- Krok CI „Harness nowej gry (newgame, Chromium)” ustawia `PLAYWRIGHT_DIR` (`frontend-v2.yml:122-124`). `run-repin-ui2f.mjs:70` tej zmiennej nie czyta, więc pada na domyślnej ścieżce kontenera `/opt/node-tools/...`.
- Łańcuch wywołań: `run-newgame-current.mjs` przekazuje `process.env` (spawnSync bez `env`), `mutate-repin-ui2f.mjs:91` również dziedziczy środowisko. `build.mjs`, `newgame-diff.mjs` i `chromium-path.mjs` nie mają ścieżek `/opt` poza fallbackiem `/opt/pw-browsers` w `chromium-path.mjs:24`. Fallback jest nieaktywny w CI, bo krok ustawia `PLAYWRIGHT_BROWSERS_PATH`. Zmiana filtrów `paths:` nie jest potrzebna (plik leży w `src-tauri/frontend-v2/**`).
- Poza łańcuchem newgame, bez wpływu na ten krok i na CI: `run-repin-ui2a…3e.mjs`, `run-repin-ui2b…` i pokrewne nadal mają twardą ścieżkę `/opt/node-tools`. Kandydat na osobny temat, nie w tym zakresie.

## R2-2: odtworzenie błędu CI i weryfikacja poprawki

Układ CI-like:
- Płytki klon: `git clone --depth=1 --no-local` gałęzi tematu (HEAD `96a17747`, `rev-list --count` = 1), `origin` ustawiony na github, `git fetch --no-tags --depth=1 origin 86d510c667268880414d693532ca012c9310589e` (OK), `git cat-file -e …:gra/src/ui/newGameFlow.ts` (OK).
- `npm ci` w `src-tauri/frontend-v2` klonu: 53 pakiety, OK.
- Playwright `1.63.0` (= `PLAYWRIGHT_VERSION`) zainstalowany w `<scratchpad>/r2-ci/pw-tool`.
- Przeglądarka: `playwright install chromium` nie działa, bo proxy zwraca 403 dla `cdn.playwright.dev`. Skopiowano `chromium-1243` i `chromium_headless_shell-1243` z lokalnego `/opt/pw-browsers` do `<scratchpad>/r2-ci/pw-browsers`. Rewizja 1243 zgadza się z `browsers.json` Playwright 1.63.0. W kopii wrapper `chrome-linux64/chrome` (który wywołuje `/opt/pw-browsers/keep-sandbox-on`, niewidoczny w układzie) zastąpiono symlinkiem do binarki `real/chrome-linux64/chrome`. Pierwsza próba z wrapperem dała `keep-sandbox-on: not found`. To artefakt kopii przeglądarki, nie repo.
- Ukrycie katalogów: `unshare -m --propagation private`, tmpfs na `/opt/node-tools` i `/opt/pw-browsers` (tylko w przestrzeni nazw procesu).
- Środowisko jak w workflow: `CI=true`, `TMPDIR=<pusty katalog>` (bez cache `/tmp/civ-newgame-pin-…`), `PLAYWRIGHT_BROWSERS_PATH=<kopia>`, `PLAYWRIGHT_DIR=<pw-tool>/node_modules/playwright`, `npm run harness:newgame`.

Wyniki:
- PRZED poprawką (kod z tipu gałęzi): EXIT 2, `BŁĄD harnessu: Error: Cannot find module '/opt/node-tools/node_modules/playwright'`, stos wskazuje `run-repin-ui2f.mjs:353` (`require(PW_DIR)`). Ten sam komunikat i kod co w CI 51329574868. Log: `<scratchpad>/r2-ci/repro-r1-prefix.log`. Błąd odtworzony.
- PO poprawce (ta sama przestrzeń nazw): EXIT 0, real 1 m 48 s, user 26,9 s, sys 10,1 s. `scenariuszy=35 pageerror+console.error=0`, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`, `Chromium: HeadlessChrome/159.0.0.0`. Log: `<scratchpad>/r2-ci/run-r2-postfix.log`.
- Diagnostyka (poza przestrzenią nazw, przeglądarka z `/opt/pw-browsers` wrapperem, `PLAYWRIGHT_DIR=/opt/node-tools/...`, po poprawce): EXIT 0, `oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0`, `webVectorsSha256=1ac076ca…dbf4` (ten sam hash co 11 przebiegów FC w rundzie 1). Log: `<scratchpad>/r2-ci/diag-host-browser.log`.

## R2-3: różnice względem bazy

- Liczby (oczekiwane, KNOWN_BUG, nieoczekiwane, nieaktualne) są identyczne w obu układach i z bazą. Baza nie była odświeżana.
- Informacyjnie: `webVectorsSha256` różni się między układem CI-like (`47dafc79c394a95f…`) a hostowym (`1ac076ca6598ab82…`). Hash liczony jest z `JSON.stringify(fixture)`, czyli z hashów DOM, PNG i logów, więc różnica dotyczy zawartości zrzutów lub DOM. Przyczyna różnicy jest NIEUSTALONA i zależy od środowiska lub uruchomienia; hipoteza ścieżki wrappera przeglądarki nie jest potwierdzona. Dowody z logów: `1ac076ca…` w biegu hostowym operatora (`r2-ci/diag-host-browser.log`, `PLAYWRIGHT_DIR` z `/opt/node-tools`, przeglądarka przez wrapper w `/opt/pw-browsers`); `47dafc79…` w biegu hostowym Ewaluatora na tym samym commicie (`eval-r2-ci/run-host.log`, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`), w jego biegu po poprawce (`eval-r2-ci/run-post.log`) i w układzie CI-like bez `/opt` (`r2-ci/run-r2-postfix.log`). Hash nie jest w `expected-newgame-diffs.json` (0 trafień), a bramka opiera się na liczbach. Dla CI wartość hashu będzie taka, jaka wyjdzie na runnerze. Do decyzji działu, czy hash ma być bramką; obecnie nie jest.
- Proxy zgłosiło 20 odrzuconych połączeń do `www.google.com` podczas przebiegu. To ruch tła Chromium, nie harnessu. Przebieg zakończył się poprawnie.

## Bramki i kontrole

- `actionlint .github/workflows/frontend-v2.yml`: rc 0 (actionlint 1.7.12).
- `git diff --check`: rc 0.
- `node --check run-repin-ui2f.mjs`: rc 0.
- Zakres diffu: 1 plik kodu (1 linia zmieniona), plus raport w `runs/`. Zgodne z rozszerzoną allowlistą R2-1.
- K1–K5 z rundy 1 nie powtarzano zgodnie z dispatchem. Poprawka nie zmienia kroku CI ani środowiska, więc K2/K3/K4 pozostają jak w rundzie 1.

## Uwagi

- Trailery commita: commit `1c2af4905` ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`, zgodnie z regułą atrybucji sesji i z trailerami commitów rundy 1. Plik `00-dispatch.md` nie zawiera linii `Co-Authored-By` (grep: 0 trafień w worktree i w `1c2af4905`; w `be1bb4e2b` pliku nie ma). Dopisek rundy podaje wariant `Co-Authored-By: Claude <noreply@anthropic.com>`; rozbieżność wymaga decyzji właściciela (patrz raport Obrony r2).
- K6 (przebieg `frontend-v2` na GitHub po pushu, czas joba) nadal niemierzalny przed pushem. Push nie został wykonany.
- Limit joba 15 min: margines nie jest potwierdzony na runnerze (N3 z rundy 1). Pomiar lokalny kroku newgame po poprawce: 1 m 48 s real.
- Sprzątanie: katalog `<scratchpad>/r2-ci` (klon z `node_modules`, kopia przeglądarki ok. 680 MB) usunięto po bramkach. Logi zostawiono w `<scratchpad>/r2-ci/*.log`.

## Nie wykonano

- Brak pushu, merge'a, PR, deployu, zmian w `gra/`, rerunów CI.

BLOKADY: brak blokad dla rundy 2. Poza zakresem: K6 wymaga pushu (osobna autoryzacja), a przeglądarka w układzie CI-like pochodzi z lokalnej kopii, bo CDN Playwright jest niedostępny z sesji.

RUNDY: 2/5. Poprzedni werdykt Final Control r1: PASS-WITH-NOTES, defenseNeeded=false. Decyzja wymagana: nie.

NASTĘPNY KROK: Evaluator r2 i Final Control r2 z tym samym ID, na commicie rundy 2. Potem integracja przez orkiestratora. Po integracji pomiar K6 po pushu, po osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
