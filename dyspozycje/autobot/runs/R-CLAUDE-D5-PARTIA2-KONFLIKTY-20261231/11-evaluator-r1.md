# 11-evaluator-r1 — R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-PARTIA2-KONFLIKTY-20261231
GOAL: jedna gałąź na bazie rust-port-wip/claude-orch-partia2-wip@514eb8103 ze scalonymi czterema -fc D5 i zielonymi testami.
Oceniany commit: `ee1ad7631854b4f52e21c2a1a31cb8df1836d7fd`.

## Werdykt

Scalenia i konflikty są poprawne. Naprawa czerwonego testu `rust-testy-po-lint` psuje jednak inny, na bazie zielony test: `rust-port/engine/tests/suite_guard.rs::real_tree_is_fully_registered`. CI wykona go w kroku "All engine targets" (`rust-engine.yml`, Linux i Windows), bo ten sam plik workflow jest na liście `paths`.

## Ustalenia

1. `.github/workflows/rust-engine.yml:108` i `:241` kontra `rust-port/engine/tests/suite_guard.rs:43`. Strażnik porównuje warunek kroku wolnego dosłownie z `["always() && !cancelled()", "success() || failure()"]`. Nowy warunek `(success() || failure()) && steps.rust.outcome == 'success'` nie jest na liście.
   - Pomiar (`rustc --test tests/suite_guard.rs`, plik używa tylko std): baza `514eb8103` 35/35, HEAD 34/35.
   - Komunikat: `slow step 'Slow engine targets' (job linux) must run unless cancelled ... (found: '(success() || failure()) && steps.rust.outcome == 'success'')`, to samo dla job windows.
   - Żaden napis z obecnej listy nie przejdzie obu strażników naraz: `rust-testy-po-lint` wymaga `steps.<id>.outcome` i zakazuje `always()`.
   - Poprawka: w `suite_guard.rs` dopisać do `RUN_UNLESS_CANCELLED` dokładnie trzeci napis `(success() || failure()) && steps.rust.outcome == 'success'`, zaktualizować komentarz (linie 39-42) i komunikat (linia 242; test mutacji przy linii 737 sprawdza jego treść). Dodać asercję, że nowy warunek przechodzi, a samo `steps.rust.outcome == 'success'` nie przechodzi.
   - Kopia robocza z samym trzecim napisem (poza repo) daje 35/35.
   - Plik mieści się w allowliście ("pliki wymagane przez 3 czerwone testy").
   - Bramka rundy: `cargo test --locked --test suite_guard` w `rust-port/engine` z wynikiem w raporcie, razem z `node tools/rust-testy-po-lint.mjs`.
2. `rust-port/engine/tests/suites/generate.py:237` i `rust-port/engine/tests/suites/README.md:32` nadal opisują krok wolny jako `if: always() && !cancelled()`. Po scaleniu opis jest nieprawdziwy. Poprawka: zmienić tekst w `generate.py`, przegenerować README (`python3 tests/suites/generate.py`), `--check` zielony.

## Potwierdzone (własny świeży worktree)

### Zakres i konflikty

- Cztery scalone końcówki są równe `origin/rust-port-wip/claude-d5-{okna-3d,fix-browser,czysc,persist}-fc` (`4ddefba971`, `c67e1dd3c8`, `a9449226f2`, `f0aa5522f5`).
- `git show --remerge-diff` czterech scaleń: ręczne rozstrzygnięcia zgodne z opisem operatora, obie strony zachowane.
- 3D: tytuł i skrypt języka obecne, `transparent(true)` nadal poza macOS, `supported` bez zmian.
- Inwentarz: 67 wpisów (baza 67, fix-browser 58); receptury: 28 (baza 23, fix-browser 25). Żaden wpis nie zginął.
- Własny commit `9ca6a33224`: tylko `rust-engine.yml`, `dependency-audit.yml`, `ci-persist-credentials.test.mjs`. Asercje testu nie są osłabione.
- `gra/`: brak zmian.
- Lista handlerów Tauri w `lib.rs` równa obu listom kontraktu (15 = 15, ta sama kolejność).

## TESTY

Maszyna współdzielona, 4 rdzenie, load około 5-6.

| Bramka | Wynik | real / user |
|---|---|---|
| node tools, baza `514eb8103` | 791 / 788 pass / 3 fail | 31,3 s / 30,4 s |
| node tools, po scaleniach `ec2831e928` | 832 / 826 pass / 6 fail | nie mierzono |
| node tools, HEAD | 832 / 832 pass / 0 fail / 0 skip | 33,4 s / 32,5 s |
| frontend-v2, wszystkie `*.test.mjs` | 949 / 942 pass / 0 fail / 7 skip | 262,9 s / 293,4 s |
| frontend-v2 typecheck, check, harness:i18n, typecheck:harness | rc=0 | - |
| actionlint 1.7.12, shellcheck-sledzone (10 plików), apt-install.test.sh | rc=0 | - |
| strażniki persist, testy-po-lint, node24 | 0 naruszeń | - |
| check-new-code-en `--base 514eb8103` | 0 hit | - |
| git diff --check, znaczniki konfliktu | czysto | - |
| cargo fmt `--check` (src-tauri) | rc=0 | - |
| check `--no-default-features --all-targets` | rc=0 | 172,1 s / 233,3 s |
| clippy `-D warnings`, bez cechy | rc=0 | 4,1 s / 4,1 s |
| check `--features gpu3d` | rc=0 | 47,9 s / 57,8 s |
| clippy `-D warnings` `--features gpu3d` | rc=0 | 10,0 s / 11,4 s |
| test `--features gpu3d`, `REQUIRE_GPU=1`, bez DISPLAY | 423 pass / 0 fail / 14 ignored, llvmpipe | 2125,6 s / 2241,7 s |
| rust-port/i18n `cargo test --locked` | pass | - |
| engine `suite_guard` | **34 / 35, FAIL** (baza 35/35) | - |

Cargo 1.100.1, `--locked`, `CARGO_INCREMENTAL=0`, debug=0. `.target` usunięty. Najniższy odczyt wolnego miejsca: 4,3 GB.

Nie uruchamiałem: `tests/bridge_contract.cjs` (tylko porównanie list), pełnych testów silnika, `fixtures-generatory.mjs`, `clean-test-binaries.test.sh`, natywnej aplikacji i harnessu natywnego.

## Sprzątanie

Własny worktree oceny i `.target` usunięte. Pliki tymczasowe usunąłem poleceniem `rm -f eval-r1-*` we wspólnym scratchpadzie. Ten wzorzec był za szeroki: mógł skasować także pliki innych tematów o tym samym przedrostku. Katalogi `eval-r1-{cmp,data,logs,measure,run,tools}` zostały nietknięte. Listy plików sprzed usunięcia nie mam, więc nie wiem, czy coś cudzego zniknęło. Repozytorium i worktree innych tematów nie były tym objęte.

## Uwagi (bez działania)

- Dispatch mówi "if zgodny ze strażnikiem, z always()", a strażnik `rust-testy-po-lint` zakazuje `always()`. Operator poprawnie poszedł za strażnikiem.
- `fixtures-repro.mjs` pobiera piny z nowego, tymczasowego repozytorium, więc token z checkoutu i tak by tam nie działał. Repo jest publiczne (sprawdzone), więc `persist-credentials: false` w jobie `fixtures-generatory` niczego nie psuje.

ZMIANY/COMMIT: brak zmian w kodzie i commitów; tylko ten raport (niezacommitowany).
BLOKADY: brak.
RUNDY: 1/10 (dispatch podaje limit 5).
NASTĘPNY KROK: Obrona, ustalenia 1 i 2, potem ponowna ocena.
DEPLOY/PUSH: NIE WYKONANO.
