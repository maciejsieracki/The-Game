# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Evaluator · runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: oceniany commit `c987a895c6edfbab99ecc63868a9061122ebfb17` (gałąź `claude-wip/d5-parity-ci`, baza `a997a2781`). Diff względem r3 (`e56d10cba`): tylko `.github/workflows/frontend-v2.yml` (+2/−1: `shell: bash` w kroku „Testy frontend-v2" i poprawiony komentarz) oraz `runs/.../22-operator-r4.md`. Diff względem bazy: workflow plus raporty `00`–`22`. Allowlista zachowana: brak zmian w testach, `package.json`, `tools/`, `locales/`, `gra/`, Rust. Nieśledzone `11-`, `13-`, `15-`, `19-`, `21-` nie wchodzą do commita. `git diff --check` (baza..HEAD): rc=0.
TESTY (pomiar Evaluatora we własnym worktree `eval--I18N-PARITY-CI-20261223-r4` na `c987a895`, potem płytki klon gałęzi, ten sam commit, bez `/opt`):
- `npm ci` w `src-tauri/frontend-v2` płytkiego klonu: rc=0.
- K3, bez pinów (płytki klon, bez obiektów `86d510c`, `9b019a7d`, `dde5e903`, `edb8fb56`): `npm run check` rc=1 z jawnymi `GIT NIE_ZMIERZONO` i `fatal: ... not a tree object`. Czerwono z jawnym błędem, zgodnie z K3.
- K3, cztery pin fetch z kroku (`git fetch --depth=1 origin <pin>`): obiekty obecne, `git cat-file -e 86d510c…:gra/src/ui/newGameFlow.ts` ok. Wszystkie cztery piny są osiągalne z gałęzi zdalnych `origin/*` (`git branch -r --contains`), więc fetch po SHA na GitHubie nie jest zagrożony.
- K3, `npm run check` z pinami na płytkim klonie: rc=0. Wyniki: `check-no-logic-imports` 300 plików, 0 trafień; `verify-pin-copies` 426 plików, 0 niezgodnych; `verify-repin-ui2-copies` 0 niezgodnych; `verify-repin-ui3-copies` DELTA portDomUI3B 5/5, 0 niezgodnych; `verify-repin-r4-exclusions` 12 plików, 946 wyłączeń, 0 niezgodnych.
- K2, krok testów (skrypt wyciągnięty z yml, `bash --noprofile --norc -eo pipefail`, cwd `src-tauri/frontend-v2`, płytki klon z pinami): rc=0, `Testy: 38 plików`, `# tests 280`, `# pass 280`, `# fail 0`, `# skipped 0`, `# todo 0`. Czas: 73 s wall, 71 s user, 18 s sys (maszyna współdzielona).
- K2, lista przed/po: 10 dotychczasowych plików (`src/i18n/i18n.test.mjs`, 8 plików z dawnego `node --test`, `src/controller/cameraFocus.test.mjs`) jest w liście 38 plików. Dawne kroki z tymi plikami są usunięte z workflow, więc nic nie biegnie dwa razy. Liczenie `find src tools -name '*.test.mjs'` = 38.
- K2, zależności testów od plików spoza `src-tauri/frontend-v2`: skan importów i odczytów (domknięcie importów wszystkich 38 testów, 123 pliki) nie wychodzi poza frontend-v2, poza: `locales/**`, `rust-port/engine/data/ui-params.json`, `rust-port/engine/data/terrain-improvements.json`, `src-tauri/src/gpu3d/testdata/{ui-focus,main-keys,map3d-input}.json`. Wszystkie te ścieżki są w `paths:` (push i pull_request).
- K1, mutacja (kopia płytkiego klonu, przywrócone `git checkout`/`cp`): usunięcie `menu-play` z `locales/en/menu.ftl` → `tools/i18n-parity.test.mjs` rc=1, `K1 menu-play: tylko w pl (menu.ftl:2)`. Usunięcie z `locales/pl/menu.ftl` → rc=1, `K1 menu-play: tylko w en (menu.ftl:2)`. Po przywróceniu: 9/9 pass.
- Shell (poprawka z FC r3): bez `src/` pod `bash -eo pipefail` → `find: 'src': No such file or directory`, rc=1. Pod domyślnym `bash -e` (stare zachowanie) → rc=0 i `Testy: 1 plikow`. Pusty wynik (`src/` i `tools/` bez testów) → `::error::`, rc=1. Poprawka działa.
- K4: `tools/cargo-locked-check.test.mjs` jest uruchamiany przez `.github/workflows/cargo-locked.yml:45`, więc nie jest kandydatem. Kandydat: `tools/clean-test-binaries.test.sh` (brak odwołań w `.github/` i w `package.json`), zgodnie z raportem operatora r2.
- Bramki: `actionlint .github/workflows/frontend-v2.yml` (`/usr/local/bin/actionlint`) rc=0. `git diff --check` rc=0.
- Nie uruchamiano: Cargo (brak zmian w Rust, nie utworzono `CARGO_TARGET_DIR`), aplikacji Tauri, Playwright, pushu i rerunu CI (K6).

BLOKADY: brak blokad technicznych. K6 (przebieg CI na gałęzi po pushu) NIE WYKONANO; wykonuje dział po pushu, poza zakresem agentów.

Ocena kryteriów końca:
- K1: spełnione. `i18n-parity.test.mjs` jest w `find`, czerwieni przy brakującym kluczu w en i w pl.
- K2: spełnione. 38 plików przez wyszukanie, pusty wynik = błąd, błąd find = błąd (`shell: bash`), zero pominiętych, dawne kroki usunięte.
- K3: spełnione. `npm run check` w CI, piny dociągane płytko; bez pinów czerwono z jawnym błędem, z pinami zielono.
- K4: spełnione (kandydat wypisany, bez zmian).
- K5: spełnione co do filtrów paths (pokrycie zależności potwierdzone). Czas: testy 73 s na współdzielonej maszynie; szacunek joba 6–7 min nie jest zmierzony na runnerze GitHub, ale mieści się w limicie 15 min.
- K6: NIE WYKONANO (po stronie działu, po pushu).

NOTES (nieblokujące, `defenseNeeded` = false):
1. Numeracja linii: komentarz `shell: bash = bash --noprofile --norc -eo pipefail {0}` jest w `.github/workflows/frontend-v2.yml:82`, nie w linii 81 (jak piszą komunikat commita i `22-operator-r4.md`). Linia 80 (`shell: bash`) jest poprawna. Kod jest poprawny; to tylko błąd numeracji w opisie.
2. Pre-existing, poza allowlistą tematu: `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs` przechodzi 21/21 (rc=0, `# skipped 0`) także bez obiektu pinu `dde5e903`. Nagłówek pliku (linia 12) mówi, że brak obiektu nie pomija testu, a test i tak daje zielony wynik bez weryfikacji. W CI problem nie występuje, bo krok „Fetch web pin objects" dociąga `dde5e903`. Ryzyko dotyczy usunięcia tego kroku w przyszłości. Zmiana treści testu jest poza allowlistą tematu, więc decyzja właściciela (nie blokuje tej rundy).

DEFENSE NEEDED: nie.

NASTĘPNY KROK: Final Control r4 (ten sam ID, ten sam commit `c987a895`): potwierdzić bramki i notes 1–2, potem integracja orkiestratora po PASS. Push i rerun CI wyłącznie przez dział (K6).
RUNDY: 4/5 (ewaluacja r4). Po tej rundzie pozostaje 5/5.
DEPLOY/PUSH: NIE WYKONANO
