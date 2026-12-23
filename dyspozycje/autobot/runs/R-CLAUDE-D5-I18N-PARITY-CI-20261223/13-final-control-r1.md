# 13-final-control-r1 — R-CLAUDE-D5-I18N-PARITY-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo (w tym i18n-parity) i `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: stan oceniany 54c05e9293e630dd554ee2a2c0646bec591fc7e2 (gałąź claude-wip/d5-parity-ci). Baza a997a2781 jest przodkiem (merge-base zgodny). Zakres diff a997a2781..54c05e929: `.github/workflows/frontend-v2.yml` (+69/−29) oraz trzy pliki w `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/` (00-dispatch, 10-operator-r1, 12-obrona-r1). Allowlista zachowana: `src-tauri/frontend-v2/package.json` nietknięty, brak zmian w `gra/`, `locales/`, `tools/i18n-*`. `git diff --check` rc=0. Commity: 7f9244c16 (dispatch), 3454f60ef (wdrożenie), 54c05e929 (obrona r1).
TESTY: patrz tabela K1–K6 i bramki poniżej.
BLOKADY: K6 nie da się zmierzyć w tej rundzie (wymaga pushu; push zakazany). Kryterium czasu K5 oparte na szacunku, nie na przebiegu na runnerze GitHub.
RUNDY: 1/5
NASTĘPNY KROK: Obrona r2 uzupełnia raport wg punktów 1–2 z sekcji ustaleń (bez zmian kodu); następnie FC r2 tylko na zmienionym raporcie. Push i przebieg CI po osobnej autoryzacji właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Zakres oceny i metoda

- Świeży worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc--I18N-PARITY-CI-20261223-r1 (detached 54c05e929), usuwany na końcu.
- Katalogu raportów nie czytano. Oceniano zarzuty, odpowiedzi, stan repo i wytwór (workflow). Twierdzenia z raportu (tabele, liczby wierszy) nie zostały zweryfikowane w pliku; zweryfikowano je w repo.
- Kopia płytka bez pinów: `git clone --depth 1 --branch claude-wip/d5-parity-ci file:///home/user/The-Game` (bez obiektów 86d510c, 9b019a7d, dde5e903, edb8fb56 poza tipem). Kopia z pinami: te same cztery `git fetch --no-tags --depth=1 origin <pin>` jak w yml:68–75.
- Node v22.24.0 (zgodny z `node-version: 22` w yml), npm ci w src-tauri/frontend-v2 każdej kopii.

## Tabela K1–K6 (pomiar na 54c05e929)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: i18n-parity.test.mjs w CI; czerwień przy braku klucza w en albo pl | (a) `find src tools -name '*.test.mjs'` zawiera `tools/i18n-parity.test.mjs`; krok yml:79–87 uruchamia go (w wyjściu node --test testy „real locales keep parity” i „mutation: a key removed from en…”). (b) Mutacja: usunięto klucz `turn-counter` z `locales/en/common.ftl`, `node --test tools/i18n-parity.test.mjs` rc=1, 3 fail. (c) Ten sam klucz usunięty z `locales/pl/common.ftl`: rc=1, 3 fail. (d) Pliki przywrócone kopią, ponowny przebieg rc=0, 9/9; `git status` czysty. | spełnione |
| K2: krok szuka plików, pusty wynik = błąd; brak dublowania; lista przed/po; testy wymagające czegoś dostają to w jobie | (a) Krok yml:81–87: `find src tools -name '*.test.mjs' \| sort`, 38 plików. Przebieg jak w CI (kopia lokalna): 38 plików, **280 testów, 280 pass, 0 fail, 0 skipped** (czas ścienny 71,2 s, user 57,2 s, sys 15,1 s). (b) Pusty wynik: symulacja w katalogu bez testów daje `::error::…` i rc=1. (c) Lista przed/po: przed = 10 plików jawnie (yml:57, 61–69, 73 w 7f9244c16); po = 38; wszystkie 10 obecne w liście (sprawdzone pętlą). Usunięte: krok `test:i18n`, krok `node --test` z 8 plikami, krok cameraFocus. Grep po `--test` i `.test.mjs` w `.github/` i `package.json`: jedyny `node --test` w frontend-v2.yml to yml:87; `npm run check` i `harness:*` nie uruchamiają `*.test.mjs`. (d) Wymagania grafu 38 plików: pin git (4 obiekty, yml:68–75; bez nich 25 testów pada w kopii płytkiej), bash/git/node 22 (ubuntu-latest). Brak Playwright, cargo, sieci i ścieżek kontenera (grep po `/opt`, `pw-browsers`, `node-tools`, `/root`, `.ccr` = 0 trafień). `gpu3d-proba-lib.test.mjs` używa bash w trybie `--dry-run` bez Xvfb. Wyjątków nie ma. | spełnione |
| K3: `npm run check` w CI z pinami; bez pinów czerwono lub jawny błąd, z pinami zielono | (a) Krok `npm run check` yml:90–91, po kroku pinów yml:64–75. (b) Kopia płytka bez pinów: `npm run check` rc=1 z komunikatami `GIT NIE_ZMIERZONO … (brak obiektu …)`; testy 255/280 pass, 25 fail (verify-repin-r4-exclusions i verify-repin-ui3-copies). (c) Kopia z czterema pinami: `npm run check` rc=0 (17,7 s wall, 16,4 s user; m.in. `verify-repin-r4-exclusions: plików=12 wyłączeń=946 niezgodnych=0`, `DELTA portDomUI3B` w ui3 sprawdzone 5/5); testy 280/280. (d) Samo dociągnięcie czterech pinów: 504 s wall w tej sandboxie (proxy). | spełnione |
| K4: testy w tools/ w korzeniu repo, których nie uruchamia żaden workflow: tylko wypisać | Korzeń `tools/*.test.*`: `cargo-locked-check.test.mjs` uruchamia `.github/workflows/cargo-locked.yml:45` (kandydatem nie jest); `clean-test-binaries.test.sh` nie ma ani jednej wzmianki w `.github/` (kandydat). Poza K4, w `src-tauri/frontend-v2/tools`: `selftest-verify-repin-ui3d.mjs` nie pasuje do `*.test.mjs`, wołany tylko z package.json:62. Kod bez zmian. | niespełnione w raporcie (brak wpisu `tools/clean-test-binaries.test.sh`); repo bez zmian |
| K5: filtry paths obejmują pliki, od których testy zależą; czas joba w szacunku poniżej 15 min | (a) Pliki czytane spoza `src-tauri/frontend-v2/**` (grep ścieżek w grafie testów): `locales/**` (yml:10, 20), `rust-port/engine/data/ui-params.json` (yml:11, 21), `rust-port/engine/data/terrain-improvements.json` (yml:12, 22), `src-tauri/src/gpu3d/testdata/ui-focus.json` (yml:7, 17), `main-keys.json` (yml:8, 18), `map3d-input.json` (yml:9, 19). Pozostałe odczyty mieszczą się w `src-tauri/frontend-v2/**`. Pinów nie dotyczy filtr, bo są stałe. (b) Czas: testy 71 s wall, check 18 s wall, pin-fetch 504 s w sandboxie. Poprzedni przebieg joba 3,5 min (z dispatchu, nie mierzony tutaj). Najgorszy szacunek: 3,5 + 1,2 + 0,3 + 8,4 ≈ 13,4 min < 15 min (`timeout-minutes: 15`, yml:42). Na runnerze GitHub fetch powinien być krótszy, ale nie zmierzono. | spełnione z zastrzeżeniem (szacunek) |
| K6: przebieg CI na gałęzi po pushu, w raporcie NIE WYKONANO | Push zakazany w tej rundzie. | nie da się zmierzyć w tej rundzie (wymaga pushu) |

## Bramki

- `npm run check` z pinami: rc=0 (kopia płytka i lokalna).
- `npm run typecheck` (tsc --noEmit): rc=0.
- `npm run typecheck:harness`: rc=0.
- `actionlint .github/workflows/frontend-v2.yml` (/usr/local/bin/actionlint): rc=0.
- `node tools/cargo-locked-check.mjs`: rc=0, `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`. Test `node --test tools/cargo-locked-check.test.mjs`: 18/18 pass.
- `git diff --check a997a2781 54c05e929` i `git diff --check HEAD` w worktree: rc=0.
- Harness i18n, mapa-duza i newgame: poza listą bramek z dispatchu, nie uruchamiane. Diff nie zmienia ich kroków, poza komentarzem przy kroku newgame, który wskazuje na pin dociągnięty wyżej.
- Cargo: CARGO_INCREMENTAL=0, CARGO_TARGET_DIR w worktree; katalog nieobecny po bramce.

## Ocena zarzutów (numer = numer zarzutu)

1. NAPRAW. Fakty potwierdzone: w 7f9244c16 `cameraFocus` (yml:73) i pozostałe 9 wpisów są na liniach 57, 61–69, 73 (zgodnie z odpowiedzią). Wymagania per plik zgodne z odpowiedzią: pin git w `tools/verify-repin-ui3-copies.test.mjs:46` i w `tools/verify-repin-r4-exclusions.mjs:72` (test importuje `webSource`); bash w `tools/native-harness/gpu3d-proba-lib.test.mjs:117`; cargo tylko w `tools/cargo-locked-check.test.mjs:137, :150`; Playwright i sieć: brak. Odpowiedź pomija jedno: `tools/cargo-locked-check.test.mjs` jest uruchamiany przez `.github/workflows/cargo-locked.yml:45`, a nie przez frontend-v2.yml. Wiersz tego pliku musi mieć tę referencję. Dla 28 plików spoza bazy kolumna „uruchamia workflow” musi wskazywać krok w 54c05e929 (frontend-v2.yml:81 find, :87 node --test). Liczby 39 wierszy nie zweryfikowano w pliku (raport nieczytany).
2. NAPRAW (zarzut trafny). `git show 7f9244c16:…/00-dispatch.md | grep -c Co-Authored` = 0, więc dispatch nie zawiera wymogu. Trailer w 3454f60ef (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`) zgodny z regułą atrybucji sesji; bez zmiany. Poprawka w raporcie nieweryfikowana w pliku (raport nieczytany).
3. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony: yml:68–71 mają cztery piny na sztywno. Manifesty `tools/repin-*` i `tools/repin-ui2-overlay-ports/ui2c.json` używają dokładnie tych czterech (86d510c: 24 wystąpienia; 9b019a7d: 8; dde5e903: 5; edb8fb56 w krótkiej formie w `repin-ui2g-kblocks-manifest.json`). Brak nowego pina daje czerwień z `NIE_ZMIERZONO` (potwierdzone w kopii płytkiej: rc=1), nie cichy pass. Automatyzacja listy pinów to zmiana zakresu i allowlisty, więc decyzja właściciela (ten temat czy follow-up).
4. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony: `verify-repin-ui3-copies.test.mjs` przechodzi 21/21 w kopii bez dde5e903. Plik nie sprawdza obecności pina DELTA (słowo DELTA tylko w komentarzach). Bramkę chroni `npm run check`: bez dde5e903 `node tools/verify-repin-ui3-copies.mjs` rc=1 z `DELTA portDomUI3B sprawdzone 0/5 (brak historii git)` i `niezgodnych=1`. Krok `npm run check` jest w CI, więc luka nie jest cicha. Naprawa zmienia treść testu zamrożonego w dispatchu, a plik jest poza allowlistą. Decyzja właściciela.
5. NAPRAW (zarzut trafny, bez zmiany kodu). `selftest-verify-repin-ui3d.mjs` nie pasuje do `*.test.mjs` (find: 38 wyników, brak tego pliku); zero trafień w `.github/`; jedyne odwołanie to package.json:62. Wpis kandydata zgodny ze stanem repo.

## Ustalenia do naprawy przed integracją (defenseNeeded=true)

1. Raport, K4: lista kandydatów z korzenia `tools/` jest niepełna. Dopisać `tools/clean-test-binaries.test.sh` (plik `.test.sh`, poza globem, brak odwołań w `.github/`). Bez zmian w kodzie. `tools/cargo-locked-check.test.mjs` nie jest kandydatem, bo działa w cargo-locked.yml:45.
2. Raport, odpowiedź na zarzut 1: wiersz `tools/cargo-locked-check.test.mjs` ma w kolumnie „uruchamia workflow” wskazanie `.github/workflows/cargo-locked.yml:45` (strażnik :48). Dla 28 plików spoza bazy wskazać `.github/workflows/frontend-v2.yml:81` (find) i `:87` (node --test) w 54c05e929.

## Uwagi (bez wymogu poprawki przed integracją)

- Czas joba (K5): pobranie czterech pinów zajęło 504 s w tej sandboxie, przez proxy. Najgorszy szacunek to ok. 13,4 min przy limicie 15 min. Realny czas na runnerze poznać dopiero w przebiegu po pushu (K6). Warto obserwować.
- Dispatch wymaga też w „stanie PRZED” wyniku lokalnego i czasu ściennego/CPU per plik oraz dla `npm run check`. Zarzuty tego nie poruszają, a raport nieczytany, więc nie oceniono.
- Brak zmian w `src-tauri/frontend-v2/package.json` jest zgodny z allowlistą (zmiana opcjonalna).

## Sprzątanie

Po zapisie raportu usunięto worktree `fc--I18N-PARITY-CI-20261223-r1`, kopie płytkie w scratchpadzie oraz katalogi pomocnicze. Worktree operatora `wt-parity-ci` pozostał nietknięty poza tym raportem.
