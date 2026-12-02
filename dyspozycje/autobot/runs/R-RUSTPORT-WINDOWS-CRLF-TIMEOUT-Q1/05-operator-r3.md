# Operator r3 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: PASS
DOMAIN: INFRA/RUST
RUNDY: 3/5
DEPLOY/PUSH: NIE WYKONANO

## Faktyczny wynik runu 819

- Windows: checkout bajtów, Rust 1.97.0, format i parity PASS; po 45 minutach
  `--all-targets` nadal działało i job został anulowany przez timeout.
- Linux: format i parity PASS; `--all-targets` doszedł do testu
  `p6_siege_tactics_loop_body_pin`, który wymaga historycznego commita
  `07d2fbd72...`. Domyślny płytki checkout nie udostępnił jego drzewa;
  Clippy i benchmarki nie ruszyły.

## Poprawka r3

- Oba kroki checkout otrzymują `fetch-depth: 0`, aby testy historycznych
  pinów miały pełne obiekty Git.
- Timeout obu jobów rośnie z 45 do 90 minut, aby Windows mógł zakończyć
  pełne testy, Clippy i benchmarki.
- Ochrona `core.autocrlf=false` pozostaje wyłącznie w checkout Windows.

Nie zmieniono poleceń, runnerów, toolchainu, skryptu, testów, manifestu,
assetów ani logiki gry. Run 819 jest terminalny; nie ma aktywnego wykonania.

BLOKADY: brak dla Evaluatora r3
NASTĘPNY KROK: Evaluator r3, Final Control r3, FF z lease i jeden run
