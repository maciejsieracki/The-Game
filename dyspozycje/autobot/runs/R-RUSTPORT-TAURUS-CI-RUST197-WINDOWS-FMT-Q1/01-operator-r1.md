# Operator r1 — R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1

STATUS: PASS
DOMAIN: INFRA
TEMAT: R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1
GOAL: odtwarzalna bramka silnika Linux/Windows bez błędu Unicode i limitu polecenia Windows
ZMIANY/COMMIT: .github/workflows/rust-engine.yml, .github/scripts/check-rustfmt-batches.py; kandydat d0c8c39bc0976a980c19cdc900a299ae570bedb1
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## Zmiana

Workflow przypina Rust 1.97.0 przez akcję dtolnay/rust-toolchain przypiętą
do commita. Linux zachowuje dotychczasowe polecenia. Windows zastępuje jedno
wywołanie cargo fmt --all -- --check skryptem, który odczytuje wszystkie
lokalne pakiety i cele przez cargo metadata --no-deps, grupuje cele według
edycji i wywołuje rustfmt --check w partiach poniżej 15 000 znaków UTF-16.

## Dowody lokalne

- rustc 1.97.0 (2d8144b78 2026-07-07).
- cargo test --test p6_1d_civ_bonuses: 14/14 PASS, w tym pełna asercja BMP.
- cargo test --test parity_suite: 11/11 PASS.
- Skrypt formatowania objął dokładnie 578 celów edycji 2021 na kandydacie,
  zgodnych z listą wejściową dotychczasowego `cargo fmt --all`; EXIT 0.
- Kontrola negatywna na osobnym, celowo niesformatowanym celu edycji 2024
  zwróciła EXIT 1 i pokazała oczekiwany diff. Ten cel testowy nie należy do
  578 ścieżek kandydata.
- git diff --check c8fd76cf..d0c8c39b: PASS.
- Zakres commita: 2 pliki, 77 dodań i 5 usunięć.

Surowe logi pozostają poza repo w taurus-infra/bmp-rust197.log,
taurus-infra/parity-suite-rust197.log, taurus-infra/fmt-batches.log i
taurus-infra/fmt-negative.log.

## Ograniczenia

Windows nie został jeszcze uruchomiony. Pełne testy, Clippy i benchmarki obu
platform są otwarte. Wygenerowany rust-port/engine/Cargo.lock jest
nieśledzonym artefaktem lokalnym i nie należy do kandydata.

BLOKADY: brak dla niezależnej oceny; natywne CI wymaga zabezpieczenia gałęzi roboczej
NASTĘPNY KROK: Evaluator r1 na dokładnym d0c8c39b, potem Final Control i natywne CI obu platform
