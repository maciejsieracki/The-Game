# 13 - Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231
GOAL: jedna gałąź na bazie rust-port-wip/claude-orch-partia2-wip@514eb8103 ze scalonymi czterema -fc D5 i zielonymi testami node tools.

## Werdykt

Oba zarzuty były zasadne i są naprawione w 5bfeb0e0fb. Tezy z odpowiedzi potwierdziłem na faktycznym stanie. Wszystkie mierzalne kryteria K1-K4 są spełnione na 8b65a7f40a. Uwagi na końcu nie wymagają poprawki przed integracją. defenseNeeded=false.

## Zarzuty

1. NAPRAW (zasadny; naprawa wykonana, nic nie zostaje).
   - `cargo test --locked --test suite_guard`: 514eb8103 35/35; ee1ad76318 34 passed, 1 failed (`real_tree_is_fully_registered`, joby linux i windows); 8b65a7f40a 36/36.
   - `node tools/rust-testy-po-lint.mjs`: 514eb8103 violations=6 (w tym `uses always()`), ee1ad76318 0, 8b65a7f40a 0 (exit 0).
   - Mutacja `rust-engine.yml` na samo `steps.rust.outcome == 'success'`: `real_tree_is_fully_registered` FAILED dla obu jobów, lint violations=2. Plik przywrócony z kopii.
   - Mutacja usuwająca `id: rust`: lint zgłasza oba kroki "Slow engine targets" (violations=10). Nowy warunek nie może więc po cichu pomijać kroku przez brak id.
   - Nowe teksty w `suite_guard.rs` są po angielsku, warunek w workflow nie wrócił do `always()`, nowy test `guard_accepts_slow_step_gated_on_the_rust_install_only_with_status_check` przechodzi.
   - Dodatkowo: `cargo fmt --all -- --check` i `cargo clippy --locked --test suite_guard --test bridge_contract -- -D warnings` w `rust-port/engine` exit 0.
2. NAPRAW (zasadny; naprawa wykonana, nic nie zostaje).
   - `python3 tests/suites/generate.py --check`: "OK: grupy i Cargo.toml zgodne z generatorem". Ponowna generacja: "zapisano 0 plik(ów)", `git status` czysty.
   - unittest `tests/suites`: 14 OK.
   - `git grep 'always() && !cancelled' -- rust-port/engine/tests/suites`: brak trafień. Poza runami i archiwum napis został tylko w `suite_guard.rs` (nadal akceptowana forma i dane testowe).
   - `generate.py` i `README.md` opisują `(success() || failure()) && steps.rust.outcome == 'success'`.

## Stan i zakres

- merge-base HEAD z `origin/rust-port-wip/claude-orch-partia2-wip` = 514eb8103d; `git ls-remote` potwierdza, że baza na origin nadal wskazuje ten commit.
- Cztery gałęzie -fc są przodkami HEAD: okna-3d 4ddefba971, fix-browser c67e1dd3c8, czysc a9449226f2, persist f0aa5522f5.
- `git diff --name-only 514eb8103..HEAD -- gra`: 0 plików.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: czerwone testy na bazie | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` na 514eb8103: 788/791, 3 fail ("the repository workflows pass the rule and contain the guarded test steps"; "real repo: no forbidden runtime and at least one uses: reference"; "mutation on the real repo: cache@v5 back to cache@v4 in tools-testy.yml turns it red") | spełnione (pomiar) |
| K1: czerwone po scaleniach | to samo na ec2831e928: 826/832, 6 fail (trzy powyższe plus trzy mutacje persist-credentials) | spełnione (pomiar) |
| K1: każdy konflikt opisany, co z której strony | `git merge-tree` i `git show --remerge-diff` osobno dla 4 merge'y: 14 plików w konflikcie (2 okna-3d, 2 fix-browser, 1 czysc, 9 persist); opisy w komunikatach commitów c700c5b931, 527f765cf8, ef04f2c9ce, ec2831e928 zgadzają się z rozwiązaniami | spełnione |
| K2: node tools 0 fail | na 8b65a7f40a: 832/832, 0 fail, 0 skipped | spełnione |
| K2: także w src-tauri/frontend-v2 | `npm ci`, potem `node --test` na 98 plikach `src/` i `tools/`: 949 testów, 942 pass, 0 fail, 7 skipped | spełnione |
| K2: actionlint | `actionlint` 1.7.12: exit 0 | spełnione |
| K2: shellcheck skryptów | `shellcheck` 0.9.0 na 10 plikach `.sh` z `.github/` i `tools/`: exit 0 | spełnione |
| K2: check-new-code-en | `node tools/i18n/check-new-code-en.mjs --base 514eb8103d`: 0 hit(s), 0 warning(s), exit 0 | spełnione |
| K2: git diff --check | `git diff --check 514eb8103d..HEAD`: brak wyjścia, exit 0 | spełnione |
| K2: brak znaczników konfliktu | `git grep` znaczników w zmienionych plikach: brak trafień; brak linii `=======` | spełnione |
| K3: cargo check bez cechy i z gpu3d | `cargo +1.100.1 check --locked --no-default-features` (gpu3d jest w `default`) oraz `--features gpu3d`: exit 0 i 0 | spełnione |
| K3: clippy -D warnings, oba warianty | `cargo +1.100.1 clippy --locked ... -- -D warnings`: exit 0 i 0 | spełnione |
| K3: testy gpu3d bez okna | `env -u DISPLAY REQUIRE_GPU=1 cargo +1.100.1 test --locked --features gpu3d -- --test-threads=1`: 423 passed, 0 failed, 14 ignored, exit 0 | spełnione |
| K3: miejsce i sprzątanie | wolne nie spadło poniżej 11 GB w odczytach `df`; `.target` usuwany po bramkach; harnessu natywnego i aplikacji nie uruchamiałem | spełnione |
| K4: diff własny tylko tam, gdzie wymagają konflikty i testy | commity własne: `dependency-audit.yml`, `rust-engine.yml`, `ci-persist-credentials.test.mjs`, `suite_guard.rs`, `generate.py`, `README.md`, katalog runu. Ręczne zmiany w merge'ach: pliki w konfliktach, licznik w komentarzu `tools-testy.yml`, listy i liczby w testach fixtures. Każda wynika z konfliktów lub napraw testów | spełnione (uwaga 1) |
| Bramka rundy (zarzut 1) | `cargo test --locked --test suite_guard`: 36/36; `node tools/rust-testy-po-lint.mjs`: violations=0 | spełnione |

Niezmierzone:
- K1, część raportowa: czy listę "PRZED" zapisano w raporcie operatora. Nie czytam katalogu raportów (poza dispatchem). Listy odtworzyłem sam (dwa pierwsze wiersze tabeli).

Zadania z dispatchu sprawdzone przy okazji:
- 3D: `supported(macos)` bez zmian, `default = ["gpu3d"]` bez zmian, `transparent(true)` poza macOS w obu oknach.
- persist: `node tools/ci-persist-credentials.mjs`: 0 violation(s).
- "Testów nie osłabiać": zmiana w `ci-persist-credentials.test.mjs` (v5, id ostatniego joba) nadal wymaga naruszenia w konkretnym jobie.

## TESTY (poza tabelą)

- `.github/scripts/apt-install.test.sh` i `web-pins.test.sh`: zielone.
- `rust-port/engine`, `cargo test --locked --test bridge_contract` (plik zmieniony przez scalenie): 66/66.
- `node tests/bridge_contract.cjs --handlers-only`: PASS. Pełny przebieg przerwał mój limit 60 s, więc nie daje wyniku; nie jest to kryterium tematu.
- Czasy (równolegle działały inne tematy): suite_guard build 3m44s wall, user 6m32s; check i clippy src-tauri 216 s wall, user 4m49s; testy gpu3d 1335 s wall, user 30m28s.

## Uwagi (bez poprawki przed integracją)

1. `generate.py` i `README.md` to synchronizacja opisu z naprawą, nie wymóg żadnego z 3 testów. `suite_guard.rs` i `ci-persist-credentials.test.mjs` są skutkiem napraw i scaleń. Mieści się to w zamiarze allowlisty, choć dosłownie ich nie wymienia.
2. Dispatch podaje "RUNDA: 1/5", zlecenie Final Control 1/10. Licznik do ujednolicenia przez orkiestratora.
3. Rzeczywistego przebiegu GitHub Actions (w tym Windows) nie ma, bo nie ma pusha. Pełnego zestawu testów silnika nie uruchamiałem (nie jest kryterium).

## Kontrakt

ZMIANY/COMMIT: oceniony stan 8b65a7f40a1a04c4bbcb954ccde1c01965661679 (claude-wip/d5-partia2). Final Control nie zmienił kodu i nie commitował; ten plik jest niezacommitowany. Worktree kontrolny usunięty.
BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
