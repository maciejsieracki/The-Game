# R-CLAUDE-D5-I18N-PARITY-CI-20261223 · Final Control · runda 3/5

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-PARITY-CI-20261223
GOAL: każdy test frontendu z repo, w tym i18n-parity, oraz `npm run check` działają w CI; nowy plik testu wchodzi do CI bez ręcznego dopisywania.
ZMIANY/COMMIT: stan `e56d10cbac4bab9f5f8d4fb3f3e104baf1faf202` (gałąź `claude-wip/d5-parity-ci`). Merge-base z bazą dispatchu `a997a2781edc4f75f7cd9690d0d1dc2433c6a618` = ta baza. Diff bazy: `.github/workflows/frontend-v2.yml` oraz 7 plików `runs/R-CLAUDE-D5-I18N-PARITY-CI-20261223/` (00, 10, 12, 14, 16, 18, 20). Poza `runs/` zmieniony jest wyłącznie workflow: `gra/`, `package.json`, testy, `tools/`, `locales/`, Rust bez zmian. `git diff --check` baza..cel: rc=0. FC nie zrobił commita, nie zmienił kodu; worktree weryfikacyjny usunięto.

## Zarzut 1 (krok „Testy frontend-v2”, `frontend-v2.yml:81`): NAPRAW

Orzeczenie: zarzut trafny. Naprawa z obrony r3 NIE działa w CI, a jej teza jest fałszywa.

- Teza obrony: „Pod `bash -eo pipefail` (domyślna powłoka `run:` w GitHub Actions) błąd `find` przerywa krok”.
- Fakty z pliku: krok testów (linie 79–89) nie ma klucza `shell:`. `defaults:` joba (linie 43–45) ustawia tylko `working-directory`. Według dokumentacji GitHub Actions domyślna powłoka bez `shell:` na Linuksie to `bash -e {0}`, bez pipefail. `shell: bash` daje `bash --noprofile --norc -eo pipefail {0}`. Jedyny krok z `shell: bash` w tym pliku to krok pinów (linia 66); krok testów go nie ma.
- Reprodukcja FC (katalog bez `src/`, `tools/` z dwoma plikami `*.test.mjs`, ten sam skrypt co w kroku):
  - powłoka domyślna (`bash -e`): `find: 'src': No such file or directory`, `Testy: 2 plikow`, rc=0. Defekt występuje: cicha, niepełna lista.
  - `bash --noprofile --norc -eo pipefail`: ten sam błąd find, rc=1.
- Reprodukcja obrony (`bash -eo pipefail`) nie odpowiada domyślnemu zachowaniu kroku w CI, więc jej dowód nie dotyczy zmienionego kroku.
- Waga: nit. Skutek: gdy `src/` zniknie lub zmieni nazwę, krok przejdzie na samych testach z `tools/` bez błędu. Strażnik pustości (K2, „pusty wynik = błąd”) działa, ale błędu `find` nie łapie.
- Poprawka do kolejnej rundy (plik `.github/workflows/frontend-v2.yml`):
  - dodać `shell: bash` do kroku „Testy frontend-v2 (node --test, wszystkie *.test.mjs)” (wzór: linia 66), albo `set -o pipefail` jako pierwsza linia skryptu;
  - poprawić komentarz w linii 81, który opisuje nieistniejące zachowanie;
  - powtórzyć reprodukcję w obu powłokach: po poprawce z `shell: bash` (lub `set -o pipefail`) oczekiwane rc=1 dla katalogu bez `src/`;
  - `actionlint` i `git diff --check`.

## Zarzuty 2–n

Brak. Zarzut 1 jest jedynym zarzutem w tej rundzie.

## Kryteria końca (K1–K6), pomiar na `e56d10cba`

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: `i18n-parity.test.mjs` w zbiorze CI, czerwień przy brakującym kluczu w en albo pl | Plik na liście 38 z `find src tools -name '*.test.mjs'`. Mutacja: usunięcie `turn-counter` z `locales/en/common.ftl` → `node --test tools/i18n-parity.test.mjs` rc=1 (`K1 turn-counter: tylko w pl (common.ftl:2)`). Mutacja w `locales/pl/common.ftl` → rc=1 (`tylko w en`). Przywrócenie plików, `git status` czysty, baseline rc=0, 9/9. Uwaga: nazwy pliku nie ma dosłownie w yml, wchodzi przez wyszukanie (zgodnie z K2). | spełnione |
| K2: krok z wyszukania plików, pusty wynik = błąd, bez utraty testów, bez podwójnych uruchomień | Przed: stary krok `npm run test:i18n` + jawna lista 8 plików + `cameraFocus.test.mjs` = 10 plików. Po: wyszukanie = 38 plików; wszystkie 10 starych na liście (sprawdzone po nazwie). Usunięte kroki nie powtarzają się w innym workflow: jedyne `node --test` w `.github` poza frontend-v2 to `cargo-locked.yml:45` dla `tools/cargo-locked-check.test.mjs` (korzeń `tools/`, poza wyszukaniem). Pusty wynik → `::error::`, rc=1 (kod kroku, linie 83–86). Przebieg w worktree (`bash -e`): `Testy: 38 plikow`, `# tests 280`, `# pass 280`, `# fail 0`, `# skipped 0`, rc=0. Zależności spoza joba: testy czytają tylko `src-tauri/frontend-v2/`, `locales/`, `rust-port/engine/data/{ui-params,terrain-improvements}.json`, `src-tauri/src/gpu3d/testdata/{ui-focus,main-keys,map3d-input}.json` oraz piny weba przez git. Brak odwołań do `/opt`, Playwright ani cargo w 38 plikach ani w `tools/dom-harness/build.mjs`, który importuje 8 testów. Przebieg na płytkim klonie (`git clone --depth 1`, z pinami): 280/280, `skipped 0`, rc=0. Na tym hoście `/opt` istnieje, więc to dowód pośredni, uzupełniony skanem statycznym. Ograniczenie: błąd `find` nie jest łapany (zarzut 1). | spełnione, z zastrzeżeniem zarzutu 1 |
| K3: `npm run check` w CI z dociągniętymi pinami; bez pinów czerwono albo jawny błąd; z pinami zielono | Krok `npm run check`: `frontend-v2.yml:92–93`, po kroku „Fetch web pin objects (testy i check)” (linie 64–74) z czterema pinami 86d510c, 9b019a7d, dde5e903, edb8fb56. Płytki klon (`git clone --depth 1`, origin = GitHub, `npm ci`): bez pinów `npm run check` rc=1 z jawnymi `GIT NIE_ZMIERZONO … (brak obiektu …)`. Po `git fetch --depth=1 origin <pin>` ×4 oraz `git cat-file -e 86d510c…:gra/src/ui/newGameFlow.ts` → `npm run check` rc=0. W worktree: rc=0, 30,7 s wall, 16,1 s user. | spełnione |
| K4: kandydaci z `tools/` w korzeniu, których nie uruchamia żaden workflow (tylko wypisać) | Korzeń `tools/`: pliki testowe to `cargo-locked-check.test.mjs` (uruchamiany przez `cargo-locked.yml:45`, nie kandydat) i `clean-test-binaries.test.sh` (kandydat). `grep -rn clean-test-binaries .github src-tauri/frontend-v2/package.json` → rc=1, 0 trafień. Poza literą K4, z `frontend-v2/tools/`: `selftest-verify-repin-ui3d.mjs` i `verify-repin-render3-scope.mjs --self-test` (`grep -rln render3 .github/workflows/` → rc=1; `selftest-verify-repin-ui3d` w `.github/` → rc=1). Kod bez zmian. | spełnione (wypisane, bez zmian) |
| K5: filtry `paths` obejmują pliki zależności; czas joba w szacunku poniżej 15 min | Filtr `paths:` (linie 5–23) obejmuje `src-tauri/frontend-v2/**`, `locales/**`, `rust-port/engine/data/{ui-params,terrain-improvements}.json` i trzy pliki `testdata` (dodane względem bazy). Lista względnych ścieżek czytanych przez 38 testów (grep `../`, `new URL`, `readFileSync`) nie wychodzi poza te zbiory. Czas, szacunek (nie pomiar na runnerze): 3,5 min (baza, dispatch) + 1,7 min (4 piny, pomiar Operatora r3: 99,4 s) + 1,6 min (krok testów, pomiar FC: 97,7 s wall, maszyna obciążona) + 0,5 min (`npm run check`, pomiar FC: 30,7 s wall) ≈ 7,3 min. Poniżej 15 min. | spełnione (szacunek) |
| K6: przebieg CI na gałęzi | Niemierzalne w tej rundzie: push i rerun CI są wykluczone zleceniem (po stronie działu). | niemierzalne: poza zakresem FC, NIE WYKONANO |

Bramki z dispatchu (wszystkie na `e56d10cba`, worktree świeży, `npm ci` w `src-tauri/frontend-v2`):
- `npm run check`: rc=0.
- `npm run typecheck`: rc=0.
- `npm run typecheck:harness`: rc=0.
- `/usr/local/bin/actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `node tools/cargo-locked-check.mjs`: rc=0, `workflow=6 komend-cargo=26 Cargo.lock=7 naruszeń=0`.
- `git diff --check` baza..cel: rc=0.
- Cargo: nie uruchamiano, brak zmian w Rust, nic do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.

## Uwagi poza zarzutami (bez wpływu na werdykt)

- Atrybucja commita: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`, a reguła sesji `Co-Authored-By: Claude Haiku 5.5`. Operator i obrona zastosowały regułę sesji. Decyzja orkiestratora.
- Pozycje z raportów Operatora r2/r3, poza zakresem tej rundy i niezweryfikowane przez FC: automatyzacja pinów (cztery SHA na sztywno w yml i w manifestach `tools/repin-*`), luka w `verify-repin-ui3-copies.test.mjs` przy braku obiektu `dde5e903`, nit `tools/verify-repin-ui3-copies.mjs:517`. To decyzje właściciela lub osobne tematy.

## BLOKADY

Brak blokad technicznych. Jedyna przeszkoda to zarzut 1, do naprawy w kolejnej rundzie. K6 wymaga pushu przez dział.

RUNDY: 3/5. Po poprawce zarzutu 1 pozostaje runda 4/5 i ostatnia runda 5/5.
NASTĘPNY KROK: Obrona r4 (ten sam ID, ten sam dispatch): `shell: bash` albo `set -o pipefail` w kroku „Testy frontend-v2” oraz poprawiony komentarz w linii 81, z reprodukcją w obu powłokach. Następnie Final Control r4 sprawdza tylko zmieniony krok i nowy raport. Integracja orkiestratora dopiero po PASS.
DEPLOY/PUSH: NIE WYKONANO
