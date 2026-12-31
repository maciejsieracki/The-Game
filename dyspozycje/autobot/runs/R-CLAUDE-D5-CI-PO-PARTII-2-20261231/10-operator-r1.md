# 10-operator-r1 — R-CLAUDE-D5-CI-PO-PARTII-2-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PO-PARTII-2-20261231
GOAL: Poz. 157: odczyt (gh api / gh run, tylko odczyt) wszystkich przebiegów CI na rust-port-wip/civ3-claude-20261220 po scaleniu partii 2 (od 0777f75b8) i 3, w tym Windows. Czerwone -> przyczyna z linią logu; poprawka w zakresie D5 albo przekazanie autorowi.

ZMIANY/COMMIT: brak zmian w kodzie i CI. Tylko raport `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-PO-PARTII-2-20261231/10-operator-r1.md` (allowlista katalogu runu). Brak poprawki w `tools/**` i `.github/workflows/**`: czerwony przebieg ma już poprawkę na gałęzi `origin/rust-port-wip/claude-d5-clean-ci-fc` (K3), więc nie poprawiano jej drugi raz. Brak rerunów (K4). Brak zmian w `gra/`.

## K1 — tabela przebiegów (rust-port-wip/civ3-claude-20261220, odczyt 2026-12-31 ok. 13:37–13:50 UTC)

| Workflow | Job | SHA | Wynik | run id |
|---|---|---|---|---|
| Merge rust-port-wip/civ3-claude-20261220 (baza partii 2) | actionlint | 0777f75b8 | success | 52966689220 |
| idem | Cargo --locked guard | 0777f75b8 | success | 52966689226 |
| idem | Tools tests | 0777f75b8 | cancelled (nie czerwony; anulowany przez kolejkę) | 52966689247 |
| idem | Dependency audit (report only) | 0777f75b8 | success | 52966689237 |
| idem | Frontend v2 (typecheck + harness mapy 168x120) | 0777f75b8 | success | 52966689280 |
| idem | Code language (warn mode) | 0777f75b8 | success | 52966689188 |
| idem | Rust engine (Linux + Windows parity) | 0777f75b8 | success (4/4 jobów: Guard, Native Windows parity, civ-i18n, Public parity) | 52966689200 |
| idem | Tauri gpu3d tests (lavapipe, REQUIRE_GPU=1) | 0777f75b8 | success | 52966689273 |
| idem | Rust lint (fmt + clippy) | 0777f75b8 | success | 52966689224 |
| idem | Tauri Windows cargo check (--locked, default and gpu3d) | 0777f75b8 | success | 52966689318 |
| idem | MSRV 1.88 | 0777f75b8 | success | 52966689201 |
| idem | Bridge contract | 0777f75b8 | success | 52966689242 |
| idem | Rust renderer (scaffold, CPU + GPU) | 0777f75b8 | success | 52966689486 |
| D2 scalenie wip (partia 3) | Tools tests | 99b3709d2 | **failure** | 52967370443 |
| ZADANIA-DZIALOW D5-132 | Tools tests | 513720dfc | cancelled (kolejka) | 52972334794 |
| Rejestr D1 D1-64/65/66 (HEAD) | Tools tests | 424b8e198 | cancelled (kolejka, brak wyniku) | 52973964601 |
| Merge claude-d5-clean-ci-fc (3b3a0c000a, 13:36:47 UTC) | actionlint | 3b3a0c000a | queued w chwili odczytu | 52974349870 |
| idem | Cargo --locked guard | 3b3a0c000a | queued w chwili odczytu | 52974349867 |
| idem | Frontend v2 | 3b3a0c000a | queued w chwili odczytu | 52974349930 |
| idem | Code language | 3b3a0c000a | queued w chwili odczytu | 52974349877 |
| idem | Tools tests | 3b3a0c000a | cancelled (13:42:49 UTC, anulowany przez nowszy push) | 52974349865 |
| HEAD wip `ff0eead97` ("D3: poz. 69 w toku") | Tools tests | ff0eead976 | cancelled (13:44:42 UTC) | 52975280538 |
| HEAD wip `a8df7c34d` ("D3: poz. 66 po FC") | Tools tests | a8df7c34d4 | cancelled (13:43:22 UTC) | 52975178715 |
| HEAD wip `29083403e` ("D3: rejestr poz. 80") | Tools tests | 29083403e1 | cancelled (13:52:53 UTC) | 52975469849 |
| HEAD wip `dbc15165dc` ("ZADANIA-DZIALOW: D5-133/139 vite 8 po FC") | Tools tests | dbc15165dc | queued (13:52:43 UTC) | 52976610518 |

Uwaga (migawka odczytu 2026-12-31 ok. 13:55 UTC, `gh api .../actions/runs?branch=rust-port-wip/civ3-claude-20261220`): dla HEAD `424b8e198` nie ma zakończonego przebiegu Tools tests (anulowany). Dla partii 3 jedyny zakończony wynik Tools tests to czerwony z 99b3709d2. Późniejsze przebiegi Tools tests (3b3a0c000a, ff0eead97, a8df7c34d, 29083403e) są `cancelled` — anulowane przez kolejne pushe, nie przez błąd testu. Aktualny HEAD wip `dbc15165dc` ma przebieg Tools tests w kolejce (52976610518); zielony wynik na nim jeszcze nie istnieje. Zgodnie z dispatchem nie robiono rerunów.

## K2 — czerwony przebieg: przyczyna i właściciel

Czerwony: run 52967370443, workflow "Tools tests (node --test, every tools/**/*.test.mjs)", SHA 99b3709d2, job wynik `65 ok, 17 FAIL, 0 SKIP` (`tools/clean-test-binaries.test.sh`).

Linie logu (wybór):
- `FAIL  dowiazanie twarde do binarki w uzyciu (ten sam inode) zostaje`
- `tools/clean-test-binaries.test.sh: line 78: kill: (20239) - No such process`
- `FAIL  prawdziwy cargo build nie zablokowal .cargo-lock w 30 s`
- `FAIL  nieczytelne exe: podglad ostrzega (UWAGA)`
- `FAIL  dowiazanie: held-cccc (nieczytelna, po dowiazaniu) zostaje`

Przyczyna (stwierdzone): test buduje proces "held" z kopii `/bin/sleep` (`cp -L /bin/sleep .../held-cccc...`). W logu jobu 52967370443 linie `tools/clean-test-binaries.test.sh: line 78: kill: (9266) - No such process` (ok. 12:55:16 UTC) oraz `kill: (20239) - No such process` (ok. 12:56:04 UTC) potwierdzają, że proces held nie żyje; po nim idą FAIL dla dowiązania i blokady `.cargo-lock`.

Mechanizm (HIPOTEZA, nie ustalony): że `/bin/sleep` na Ubuntu 26.04 to applet multicall (uutils), który wybiera applet z `argv[0]`, więc kopia `held-...` kończy się od razu. Log CI nie zawiera ani jednej linii z `applet`, `multicall`, `uutils` (grep na pełnym logu: 0 trafień), a lokalnie GNU coreutils 9.4 (`sleep --version`) tego nie wykazuje. Hipoteza wymaga potwierdzenia na środowisku CI; nie jest podstawą żadnej decyzji poza tym, że poprawka z 9b2d4a3763 zastępuje `cp -L /bin/sleep` (`mkhold`/`start_hold`).

Rozbieżność liczby sprawdzeń (nieustalona): log CI daje 65 linii `ok` i 17 `FAIL` (82 linie sprawdzeń, potwierdzone: 65 i 17 w sekcji testu, ok. linie 985-1079 pełnego logu). Lokalny przebieg tego samego skryptu daje 85 ok, 0 FAIL (wg Evaluatora). Możliwe wyjaśnienie (hipoteza): część `check` leży w gałęziach `if start_lock ...` (skrypt linie ok. 329-362) i w pętli czekania na cargo (ok. 380-398); gdy blokada lub proces held nie wystartuje, te sprawdzenia się nie wykonują, a w ich miejsce idzie jeden `bad`. Nie zweryfikowano tego, a CI nie uruchamia wariantu z lokalnym `sudo`/środowiskiem, więc różnica pozostaje nieustalona.

Właściciel: D5 (zakres CI/narzędzia, `tools/clean-test-binaries.test.sh`). Poprawka istnieje i JEST już w wip: `git merge-base --is-ancestor 9b2d4a3763 origin/rust-port-wip/civ3-claude-20261220` zwraca tak; wejście przez merge `3b3a0c000a` (`Merge rust-port-wip/claude-d5-clean-ci-fc`, 13:36:41 UTC, parent `424b8e198`). Opis poprawki:
- `origin/rust-port-wip/claude-d5-clean-ci-fc`, commit `9b2d4a3763` „Napraw test clean-test-binaries na Ubuntu 26.04 (uutils, sudo-rs)” — zmienia `tools/clean-test-binaries.test.sh` (funkcje `mkhold` i `start_hold`, zamiast `cp -L /bin/sleep`), plus `f5abe78f6c` (zmienne CARGO/RUST przez sudo, aktualne czasy w `.github/workflows/tools-testy.yml`).
- Sprawdzone: `git show 9b2d4a3763 -- tools/clean-test-binaries.test.sh` zawiera zmiany `+# (multicall, applet wybierany z argv[0])...`, `+  HELD_PID=$!`, `-  cp -L /bin/sleep "$d/held-cccc..."` → `+  mkhold ...`, `-  "$d/held-cccc..." 600 ... &` → `+  start_hold ...`. Pokrywa dokładnie czerwone przypadki held-cccc / dowiązanie / nieczytelne exe.
- Zakres wip vs fix: `git diff FETCH_HEAD origin/rust-port-wip/claude-d5-clean-ci-fc -- tools` = 1 plik, 20 insertions, 10 deletions (tylko `clean-test-binaries.test.sh`).

## K3 — zgodność z kryterium

- Czerwony „Tools tests / clean-test-binaries” ma poprawkę na `claude-d5-clean-ci-fc` → nie poprawiano drugi raz (potwierdzone; brak zmian w tools/).
- `map_flat` web vs rust: nie występuje w czerwonych logach tego przebiegu; nie analizowano (poza zakresem; znany błąd D1, nie dotyczy tego przebiegu).

## K4 — poprawki

Brak poprawek w tym przebiegu. Jedyna poprawka dla czerwonego (9b2d4a3763) została już zintegrowana do wip przez merge `3b3a0c000a` (patrz K2 i BLOKADY pkt 1). Bez rerunów.

## Windows

Zakończone na 0777f75b8: Native Windows parity (w ramach Rust engine) — success; Tauri Windows cargo check (default i gpu3d) — success. Brak wyniku Windows dla Tools tests (workflow działa tylko na Linux).

## Pomiar (PRZED / PO)

- Zmian kodu nie było, więc PRZED = PO. Brak lokalnego uruchomienia testów i brak cargo build (nie tworzono `.target`; nic do usunięcia).
- Czasy z CI (createdAt → updatedAt, czas ścienny, nie CPU): Tools tests 99b3709d2 ok. 10 min 24 s (failure); Tools tests 0777f75b8 ok. 5 min 12 s (cancelled); Rust engine 0777f75b8 ok. 1 h 7 min (success). Czasu CPU (user) z CI nie odczytano: API GitHub Actions (`gh api .../actions/runs/<id>`) zwraca tylko `created_at` i `updated_at` (czas ścienny), a log jobu zawiera tylko znaczniki czasu kroków, bez czasu CPU; dlatego dispatchowy wymóg czasu CPU nie może być spełniony danymi z CI. Zmian kodu nie było, więc porównanie PRZED/PO nie dotyczy tego tematu.

## BLOKADY

1. Integracja `origin/rust-port-wip/claude-d5-clean-ci-fc` (commity 9b2d4a3763, f5abe78f6c) do `rust-port-wip/civ3-claude-20261220` jest WYKONANA przez merge `3b3a0c000a` (13:36:41 UTC; 9b2d4a3763 jest przodkiem origin wip, potwierdzone `git merge-base --is-ancestor`). Brak zielonego wyniku Tools tests na obecnym HEAD wip: `dbc15165dc` ma przebieg 52976610518 w kolejce (13:52:43 UTC).
2. Brak zakończonego i zielonego wyniku Tools tests na HEAD wip po integracji. Przebiegi 3b3a0c000a, ff0eead97, a8df7c34d, 29083403e są `cancelled` (anulowane przez kolejne pushe, nie przez błąd testu). Wynik 424b8e198 i 513720dfc również anulowany.

## RUNDY

1/10 (runda 1). Limit nie przekroczony.

## NASTĘPNY KROK

Integracja `claude-d5-clean-ci-fc` już nastąpiła (merge `3b3a0c000a`), więc nie jest do decyzji. Otwarte pozostaje tylko K1 na HEAD wip: czekać na wynik przebiegu Tools tests 52976610518 (HEAD `dbc15165dc`, w kolejce). Zielony wynik zamyka K1 dla tej partii; czerwony wraca do D5 z nową linią logu. Bez rerunów przez agentów. Ten raport nie zamyka tematu.

## DEPLOY/PUSH: NIE WYKONANO
