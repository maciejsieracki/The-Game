# Evaluator r1 — R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1
KANDYDAT: d0c8c39bc0976a980c19cdc900a299ae570bedb1
RUNDY: 1/5

## Zarzut materialny

Workflow uruchamiał się dla `rust-port/engine/**`, ale zarówno dotychczasowe
`cargo fmt --all`, jak i nowy skrypt obejmują 578 ścieżek: 563 w
`rust-port/engine/**` i 15 w `rust-port/view-model/**`. Zmiana wyłącznie
jednej z tych 15 ścieżek ominęłaby całą bramkę Linux/Windows.

Wymagana poprawka: dodać `rust-port/view-model/**` do filtrów `paths` dla
`pull_request` i `push`, a następnie ponowić ocenę na nowym SHA.

## Potwierdzone dowody

- Zbiory wejściowe `cargo fmt --all` i skryptu są identyczne: 578/578,
  bez brakujących i nadmiarowych ścieżek oraz bez rozbieżności edycji.
- Jedno polecenie miałoby około 56 240 znaków UTF-16. Skrypt tworzy 4 partie;
  maksymalna rzeczywista długość po quoting Windows wynosi 14 693 znaków.
- Niezależnie powtórzona kontrola negatywna zwróciła EXIT 1 i poprawny diff.
- Linux zachowuje wcześniejsze polecenia; zmienia się przypięcie toolchainu.
- Rust jest przypięty do 1.97.0, a akcja instalacyjna do pełnego SHA.
- `rust-port/engine/Cargo.lock` pozostaje nieśledzony i poza kandydatem;
  polecenia nie używają `--locked`, więc lokalny wynik nie dowodzi identycznego
  rozwiązania zależności w świeżym CI.
- Windows i pełne bramki obu platform pozostają niewykonane.
- Z1 pozostaje niewykonane; ta bramka nie zastępuje natywnego okna Tauri ani
  dowodu `engine_command`.

BLOKADY: niepełny filtr uruchomienia workflow
NASTĘPNY KROK: Operator r2 ograniczony do filtrów paths, potem Evaluator r2
