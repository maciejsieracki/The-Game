# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Evaluator · runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: ocenany commit 7e800645be5ddcf63e567fb69a1832d5bf607008 (gałąź claude-wip/d5-parity-ci), baza a997a2781edc4f75f7cd9690d0d1dc2433c6a618. Diff względem bazy: 5 plików. Kod: `.github/workflows/frontend-v2.yml` (+69/−29 wg diff --stat, tylko ten plik poza runs/). Raporty: `runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`. Allowlista zachowana: brak zmian w src/, tools/, locales/, package.json, gra/. Ewaluator nie zmieniał kodu i nie commitował. Ewaluacja w świeżym worktree `eval--I18N-PARITY-CI-20261223-r2` (detached 7e800645b), usuniętym po pracy; dodatkowo płytki klon z pinami jak w kroku CI.

TESTY:
Środowisko: Node v22.24.0 (jak w CI), `npm ci` rc=0 (53 pakiety). Płytki klon: `git init` + `fetch --depth=1` commita 7e800645b, origin = GitHub, pobranie czterech pinów `git fetch --no-tags --depth=1 origin <pin>` + `cat-file -e`. Brak /opt/node-tools i /opt/pw-browsers w tym klonie. Pomiary czasu na współdzielonej maszynie (cztery rdzenie, inne tematy działają równolegle).

- Krok „Testy frontend-v2" (find `src tools -name '*.test.mjs'` + `node --test`, bash -eo pipefail, jak w CI): znaleziono 38 plików, `tests 280, pass 280, fail 0, skipped 0, todo 0`, rc=0. Wall 49,7 s, user 55,5 s.
- `npm run check` z czterema pinami (86d510c, 9b019a7d, dde5e903, edb8fb56): rc=0. Wszystkie podkroki zielone: verify-pin-copies (426 plików, niezgodnych=0), verify-repin-ui2-copies (niezgodnych=0), verify-repin-ui3-copies (kopii=12, DELTA portDomUI3B 5/5, niezgodnych=0), verify-repin-r4-exclusions (12 plików, 946 wyłączeń, niezgodnych=0). Wall 18,4 s, user 15,2 s.
- `npm run check` bez pina dde5e903 (3 piny): rc=1. Jawny błąd: `GIT NIE_ZMIERZONO dde5e903…:src-tauri/frontend-v2/src/ui/…` dla 5 plików DELTA, `delta_sprawdzone=0/5`. Czerwień, nie cichy pass.
- `npm run check` bez żadnego pinu: rc=1. Jawny błąd: `GIT NIE_ZMIERZONO 86d510c…:gra/… (brak obiektu)`, `niezgodnych=2` dla verify-repin-ui2-copies. Czerwień, nie cichy pass.
- `npm run typecheck` (tsc --noEmit): rc=0.
- `actionlint .github/workflows/frontend-v2.yml` (/usr/local/bin/actionlint): rc=0.
- `git diff --check a997a2781..HEAD`: rc=0.
- `node tools/cargo-locked-check.mjs` (root): rc=0, `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`.
- Zbiór testów z dawnego workflow (10 plików: i18n.test.mjs, languageSetting, main.language, localizedError, i18n-data-coverage, i18n-overlay, i18n-visible-text, viewErrors, i18nValues, cameraFocus): `tests 64, pass 64, fail 0, skipped 0`, rc=0. Wszystkie 10 plików są w zbiorze find.
- `tools/native-harness/gpu3d-proba-lib.test.mjs` (uruchamia `bash run-gpu3d-proba.sh --dry-run`) przechodzi w płytkim klonie bez kontenerowych ścieżek.
- Self-testy spoza glob (nie biegną w żadnym workflow): `node tools/verify-repin-render3-scope.mjs --self-test` rc=0, 20/20, 3,3 s. `node tools/selftest-verify-repin-ui3d.mjs` bez `--web-dir` rc=2 (wymaga argumentu, zgodnie z opisem operatora).

BLOKADY: brak blokad technicznych. Ograniczenia tej oceny: (a) nie uruchomiłem prawdziwego joba na runnerze GitHub (K6 po stronie działu); (b) czas całego joba jest estymacją (patrz K5); (c) piny pobierane z origin GitHub w sesji ewaluatora, nie z runnera.

RUNDY: 2/5
NASTĘPNY KROK: Final Control r2 (ten sam ID, nowy commit). Brak wad blokujących. Wpisy poniżej są nieblokujące. Potem integracja orkiestratora. Push i rerun CI wyłącznie przez dział (K6).
DEPLOY/PUSH: NIE WYKONANO

## Kryteria końca (K1–K6)

**K1 — PASS.** `i18n-parity.test.mjs` jest w kroku find (glob obejmuje `tools/`). Mutacje we własnym worktree (usunięty jednowierszowy klucz `val-chief` z `ui-values.ftl`, osobno z en i z pl, przywracane kopią):
- usunięcie z en: `node --test tools/i18n-parity.test.mjs` rc=1, `not ok 1 - real locales keep parity…`, komunikat `K1 val-chief: tylko w pl (ui-values.ftl:2)`;
- usunięcie z pl: rc=1, komunikat `K1 val-chief: tylko w en (ui-values.ftl:2)`.
Pliki przywrócone (cmp ok), `git status` czysty.

**K2 — PASS.** Krok find-based: pusty wynik = `::error::` + exit 1 (`frontend-v2.yml:82–85`). Zbiór 38 plików + ręczna lista z bazy: 10 plików z bazy zawiera się w find, 64 testy przechodzą. Usunięte kroki z bazy: `npm run test:i18n` (base yml:56–57), ręczna lista `node --test` (base yml:61–69), „Fokus kamery" (base yml:72–73), „Fetch web pin object (newgame)" (zastąpiony przez wspólny krok pinów). Żaden inny krok nie uruchamia `*.test.mjs`: skrypty `check`, `harness:*` i `verify:*` z `package.json` wywołują `tools/*` lub `tools/dom-harness/*`, nie pliki node:test. Brak duplikacji. Testy wymagające pinów dostają je w jobie (krok pinów przed testami, `:64–75`).

**K3 — PASS.** Krok `Fetch web pin objects (testy i check)` (`:64–75`) przed testami i `npm run check` (`:90–91`). Piny: 86d510c (newgame, ui2), 9b019a7d (ui3, r4, kblocks revFull), dde5e903 (DELTA portDomUI3B), edb8fb56 (pin-manifest, r4 pin). Wszystkie piny użyte w łańcuchu check i w testach są w liście. Domyślny NEWGAME_PIN w `tools/dom-harness/run-newgame-current.mjs:23` = 86d510c66, zgodny z komentarzem. Na płytkim klonie: bez pinów i bez dde5e903 czerwono z jawnymi komunikatami, z pinami zielono (szczegóły w TESTY).

**K4 — PASS (z uwagą, patrz finding 2).** Testy w root `tools/`: `tools/cargo-locked-check.test.mjs` (uruchamiany przez `.github/workflows/cargo-locked.yml:45`, więc nie kandydat) i `tools/clean-test-binaries.test.sh` (brak odwołań w `.github/` i `package.json`, kandydat). Oba pliki są w liście operatora. Kod bez zmian.

**K5 — PASS (estymacja).** Pliki, które testy i `check` czytają spoza `src-tauri/frontend-v2/`, są objęte filtrami paths:
- `locales/**` (i18n-parity, languageSetting, localizedError, hexTileYield, i18n-overlay, i18n.test.mjs);
- `rust-port/engine/data/ui-params.json` (`tools/i18n-data-coverage.test.mjs:10`);
- `rust-port/engine/data/terrain-improvements.json` (`src/ui/hexTileYield.test.mjs:191`);
- `src-tauri/src/gpu3d/testdata/ui-focus.json` (`cameraFocus.test.mjs:263`), `main-keys.json` (`main.cameraKeys.test.mjs:35`), `map3d-input.json` (`map3dInput.test.mjs:16`).
Pliki `gra/` są czytane wyłącznie przez obiekty pinów (niezmienne), więc nie wymagają filtru. Szacunek czasu: poprzedni przebieg 3,5 min (wg dispatchu) + dodany krok testów ok. 50 s + check ok. 18 s + pobranie pinów (nie mierzone) ≈ 5–6 min, poniżej `timeout-minutes: 15`. Estymacja, nie pomiar na runnerze.

**K6 — NIE WYKONANO** (po stronie działu, zgodnie z dispatchem).

## Ustalenia

1. [nit, nieblokujące] `.github/workflows/frontend-v2.yml:61–62`: komentarz „bramka DELTA portDomUI3B wymaga historii" jest nieścisły. Płytki klon z samym obiektem dde5e903 (depth 1) daje `delta_sprawdzone=5/5`, więc wymagany jest obiekt pinu, a nie historia. Oczekiwana poprawka: „wymaga obiektu pinu dde5e903 (depth 1 wystarcza)".
2. [nit, nieblokujące] `14-operator-r2.md`, sekcja „Kandydaci poza workflow": brakuje `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs --self-test` (npm `verify:repin-render3:mutate`, `package.json:49`). Nie biegnie w żadnym workflow, lokalnie 20/20 rc=0 w 3,3 s. Czyta `rust-port/renderer/`, poza filtrem paths, więc przy dopisaniu do CI trzeba dodać `rust-port/renderer/**`. Operator wpisał analogiczny `selftest-verify-repin-ui3d`, a tego pominął. Oczekiwana poprawka: dopisać kandydata z tą uwagą.
3. [nit, nieblokujące] `14-operator-r2.md`, linia „Suma testów: 298 przed i po": liczba oznacza istniejące testy (280 + 18), a nie uruchamiane. Przed zmianą CI uruchamiał 64 (frontend) + 18 (root, `cargo-locked.yml:45`). Oczekiwana poprawka: doprecyzować.
4. [nit, nieblokujące] K5, czas joba: raport podaje go jako fakt, a jest szacunkiem. Oczekiwana poprawka: oznaczyć jako szacunek i podać zmierzone wartości lokalne (testy 49,7 s wall, check 18,4 s wall, pobranie pinów nie mierzone).

## Notatki (bez wpływu na werdykt)

- Poza literalnym zakresem K4 (root `tools/`), ale pasujące do definicji `*.test.mjs` i niepodpięte do żadnego workflow: `rust-port/renderer/tools/web_compare/reference.test.mjs` i `dyspozycje/autobot/workflow/autobot-temat-wf.test.mjs`. Warto wymienić jako kandydatów w raporcie, bez zmian kodu.
- `tools/verify-repin-ui3-copies.mjs` (poza allowlistą tego tematu, nie ruszać tutaj): komunikat `NIE_ZMIERZONO … (brak historii git …)` przy brakującym obiekcie pinu jest mylący. Lepszy byłby „brak obiektu pinu". Do osobnego follow-upu.
- Trailery commita 7e800645b (`Co-Authored-By: Claude Haiku 5.5`, `Claude-Session`) są zgodne z regułą atrybucji sesji. Nie są ustaleniem.
