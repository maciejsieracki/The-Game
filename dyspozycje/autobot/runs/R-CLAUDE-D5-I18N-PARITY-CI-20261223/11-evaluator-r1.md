# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Evaluator · runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: oceniany commit `3454f60efea21689eea6de9dcdcd040866d8f7d9` (gałąź claude-wip/d5-parity-ci, parent 7f9244c16). Diff względem bazy a997a2781: `.github/workflows/frontend-v2.yml` (+40/−29 względem 7f9244c16) oraz dispatch `runs/…/00-dispatch.md` (A). Allowlista zachowana: `package.json`, `locales/`, `tools/i18n-*`, `gra/`, treści testów bez zmian. Evaluator nie zmieniał kodu i nie commitował. Worktree ewaluacji usunięty; klony scratch usunięte.

## Kryteria końca (zmierzone świeżym klonem płytkim CI-sim na 3454f60e, nie na worktree operatora)

- K1 (i18n-parity czerwieni przy brakującym kluczu): ZGODNE.
  - Baza `node --test tools/i18n-parity.test.mjs`: exit 0, 9/9 pass.
  - Usunięty `turn-counter` z `locales/en/common.ftl`: exit 1, 3 fail, komunikat `K1 turn-counter: tylko w pl (common.ftl:2)`.
  - Usunięty `map-view-switch-to-2d` z `locales/pl/common.ftl`: exit 1, 1 fail, komunikat `K1 map-view-switch-to-2d: tylko w en (common.ftl:9)`.
  - Mutacje cofnięte przez `git checkout` w klonie scratch; klon czysty.
- K2 (wyszukiwanie plików, brak ręcznej listy, pusty wynik = błąd, bez utraty testów): ZGODNE.
  - `find src tools -name '*.test.mjs' | sort` w `src-tauri/frontend-v2` zwraca 38 plików; krok z YAML (skopiowany 1:1 do skryptu scratch, `bash -eo pipefail`) daje „Testy: 38 plików”, TAP: 280 tests, 280 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo, exit 0.
  - Stare 10 plików (`src/i18n/i18n.test.mjs` przez `npm run test:i18n` z yml:57, 8 plików z yml:61–69, `cameraFocus.test.mjs` z yml:73) uruchomione razem: 64 tests, 64 pass, 0 fail, 0 skipped. Wszystkie 10 jest w nowej liście, więc nic nie wypadło.
  - Stare kroki usunięte z YAML, brak podwójnego uruchomienia. Skrypt `test:i18n` w package.json zostaje (nie jest już wołany z CI).
  - Żaden z 38 plików nie wymaga Playwright, cargo, `/opt/*` ani wyłączenia (grep po `src/` i `tools/` frontend-v2: `skip`, `todo`, `.only`, `playwright`, `cargo`, `/opt` bez trafień w kodzie testów). Jedyne `child_process` to `gpu3d-proba-lib.test.mjs` (`--dry-run`, bash) oraz `verify-repin-ui3-copies.test.mjs` i `verify-repin-r4-exclusions.test.mjs` (`git show <pin>`), a te zależą od pinów z kroku wyżej.
  - Pusty wynik: guard `if [ "${#files[@]}" -eq 0 ]` z `::error::` i exit 1 obecny w YAML.
- K3 (`npm run check` w CI z pinami, bez pinów czerwono): ZGODNE.
  - Płytki klon `--branch claude-wip/d5-parity-ci` z `file://`, `origin` ustawiony na GitHub, `git fetch --depth=1 origin <pin>` dla 86d510c, 9b019a7d, dde5e903, edb8fb56: wszystkie 4 pobrane z GitHuba, `cat-file -e` OK, `86d510c…:gra/src/ui/newGameFlow.ts` obecny.
  - Z 4 pinami: `npm run check` exit 0 (25,8 s wall, 15,4 s user); wszystkie 6 sub-skryptów zielone.
  - Tylko pin newgame (jak stary workflow): exit 1, `KBLOK CONTENT git archive 9b019a7d8: Command failed`, `…edb8fb56: Command failed`.
  - Bez dde5e903 (3 pozostałe): exit 1, `GIT NIE_ZMIERZONO dde5e903…:src-tauri/frontend-v2/src/ui/{armyStackHud,siegeMapPanel,unitRecruitCard,newGameFlow}.ts`. Komentarz w YAML (linie 60–63) o roli dde5e903 jest zgodny z tym zachowaniem.
  - Pin newgame zgodny z domyślnym `NEWGAME_PIN` (`86d510c66`, `tools/dom-harness/run-newgame-current.mjs:23`).
- K4 (kandydaci z root `tools/`, bez zmian): ZGODNE. `tools/cargo-locked-check.test.mjs` jest wołany w `.github/workflows/cargo-locked.yml:45` (nie jest kandydatem). Kandydat: `tools/clean-test-binaries.test.sh` (brak odwołań w `.github/` i package.json).
- K5 (filtry paths obejmują zależności, czas joba < 15 min): ZGODNE.
  - Zależności odczytywane przez testy z zasobów poza `src-tauri/frontend-v2/**`: `locales/**` (i18n, languageSetting, hexTileYield, i18n-parity, verify-repin-r4), `rust-port/engine/data/ui-params.json` (i18n-data-coverage, już był), `rust-port/engine/data/terrain-improvements.json` (hexTileYield, dodany), `src-tauri/src/gpu3d/testdata/ui-focus.json` (już był), `…/main-keys.json` (main.cameraKeys, dodany), `…/map3d-input.json` (map3dInput, dodany). Komentarz `src-tauri/src/render_payload.rs` w renderPayload.test.mjs jest tylko komentarzem.
  - Testy nie czytają drzewa `gra/` (tylko przez `git show <pin>`), więc brak `gra/**` w filtrze jest poprawny.
  - Czas: test-step 53 s wall / 52,7 s user, check 26 s wall / 15 s user (maszyna współdzielona z innymi tematami, więc to górna granica). Job daleko poniżej limitu 15 min. Szacunek operatora 5–6 min jest wiarygodny; nie jest to pomiar na runnerze GitHub.
- K6 (przebieg CI po pushu): NIE WYKONANO (zgodnie z dispatchem, agenci nie pushują).

## Bramki
- `actionlint` 1.7.12 (`/usr/local/bin/actionlint`) na wszystkich `.github/workflows/*.yml`: exit 0.
- `git diff --check 7f9244c16 3454f60e`: exit 0.
- `npm run check` i testy frontend: jak wyżej.
- `typecheck`, `typecheck:harness`, `harness:*`: nie uruchamiane przez Evaluatora (zmiana dotyczy tylko kroków testów i check; harnessy nie zmieniły się poza przeniesieniem kroku pinów; operator raportuje typecheck exit 0).
- Cargo: nie używany, brak `CARGO_TARGET_DIR` do usunięcia.

## Weryfikacja raportu operatora (10-operator-r1.md)
- Liczby zgodne z moim pomiarem: 38 plików, 280 testów, 0 skipped; stare 10 plików = 64 testy; check z 4 pinami exit 0, bez dde5e903 exit 1.
- Tabela PRZED/PO per plik: nie weryfikowana punkt po punkcie (zgodność sum potwierdzona przez subset 64/64 i totals 280/280).
- Zastrzeżenia do raportu: patrz findings 1 i 2.

## Ustalenia (poza blokującymi kryteriami)
1. Raport operatora, sekcja „Pomiar PRZED”: dispatch wymaga przy każdym pliku „wymagania (obiekty pinów git, Playwright, cargo, sieć)” oraz „czy uruchamia je jakiś workflow (plik:linia)”. Operator podał to tylko zbiorczo (plik:linia tylko dla 10 plików w akapicie) i bez kolumny wymagań per plik. Poprawka w raporcie: dodać do tabeli kolumnę „wymagania” (dla 38 plików: pin git dla `verify-repin-ui3-copies` i `verify-repin-r4-exclusions`; `git`/bash dla `gpu3d-proba-lib`; reszta: tylko node_modules i pliki w repo) oraz kolumnę „workflow plik:linia” (dla 10 plików: yml:57, 61–69, 73; dla pozostałych: brak).
2. Raport operatora, sekcja „BLOKADY” punkt 1 cytuje wymóg dispatchu `Co-Authored-By: Claude <noreply@anthropic.com>`. W `00-dispatch.md` (commit 7f9244c16) takiego wymogu nie ma. Poprawka w raporcie: usunąć przypisanie wymogu do dispatchu; trailer w commicie (`Co-Authored-By: Claude Haiku 5.5` + `Claude-Session`) zgodny z regułą atrybucji sesji zostaje bez zmiany.
3. Nit, poza zakresem zmiany (utrzymanie): cztery SHA pinów są na sztywno w `.github/workflows/frontend-v2.yml` (linie 68–71). Nowy pin w manifestach `tools/repin-*` wymaga ręcznego dopisania. Brak dopisania daje czerwień z `NIE_ZMIERZONO` (nie cichy pass), więc nie jest to blokada. Kandydat na follow-up (np. wyliczanie pinów z manifestów).
4. Pre-existing, poza zakresem (treść testu zamrożona): `tools/verify-repin-ui3-copies.test.mjs` przechodzi 21/21 także bez obiektu `dde5e903` (zmierzone na klonie bez tego pina). Bramka DELTA portDomUI3B jest więc pokryta tylko przez `npm run check`, a nie przez test. Kandydat na osobny temat.
5. Kandydat (K4-podobny, nie w tym temacie): `src-tauri/frontend-v2/tools/selftest-verify-repin-ui3d.mjs` nie pasuje do globu `*.test.mjs`, więc nie wchodzi do nowego kroku find, a nie wywołuje go żaden workflow (tylko `package.json` script `verify:repin-ui3d:self-test`). Do wypisania jako kandydat, bez zmian.
6. Dispatch podawał „39 plików” dla frontend-v2 i tools. Poprawnie: 38 w frontend-v2 + 1 w root `tools/` (`cargo-locked-check.test.mjs`). Operator to wyjaśnił; bez działania.

## Ograniczenia tej oceny
- CI-sim działał na tej maszynie (Linux, Node 22.24, npm ci w klonie płytkim), nie na runnerze GitHub. Warunki „bez /opt” sprawdzone przez brak referencji w kodzie testów, nie przez izolację środowiska.
- Nie sprawdzałem stabilności (flaky) przez wielokrotne przebiegi; jeden przebieg pełny i jeden przebieg operatora dały identyczny wynik 280/280.

BLOKADY: brak blokad technicznych dla oceny. Ustalenia 1–2 to poprawki raportu operatora (nie kodu).
RUNDY: 1/5
NASTĘPNY KROK: Obrona (korekta raportu operatora wg ustaleń 1–2; bez zmian kodu i bez zmian w workflow) → Final Control → integracja orkiestratora. Push i rerun CI wyłącznie przez dział (K6).
DEPLOY/PUSH: NIE WYKONANO
