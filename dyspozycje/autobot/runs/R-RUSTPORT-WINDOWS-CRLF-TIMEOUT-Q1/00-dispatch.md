# Dispatch — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: ACTIVE
DOMAIN: INFRA/RUST
BAZA ZDALNA: e383b8dac88743a79cdc7f0bf9a9c36382518914
RUNDY: 0/5
MODEL: Sol

## Cel

Usunąć dwa faktyczne blokery ujawnione przez natywny run `46941336975`:

1. parser manifestu assetów musi działać po Windows checkout z CRLF,
2. oba pełne joby muszą mieć czas na testy, Clippy i benchmarki.

## Allowlista

- `.github/workflows/rust-engine.yml`,
- `rust-port/engine/tests/assets_manifest.rs`,
- `dyspozycje/autobot/runs/R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1/**`,
- raport zamykający poprzedni temat:
  `dyspozycje/autobot/runs/R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1/12-evaluator-r5.md`.

## Zakazy

- bez zmian w logice gry, manifeście i assetach,
- bez zmian `src-tauri/**`, `gra/**` i `WERSJE.md`,
- bez uznawania tego tematu za Z1,
- bez nowego W9 B lub #422,
- bez retry przed Evaluatorem i Final Control,
- bez force-push i bez zapisu do main/parity-v2.

## Bramki

Operator → Evaluator → warunkowa Obrona → Final Control → zwykły
fast-forward gałęzi roboczej → jeden natywny run Linux/Windows.

BLOKADY: brak dla Operatora r1
NASTĘPNY KROK: minimalna poprawka CRLF, mocna regresja i timeout obu jobów
