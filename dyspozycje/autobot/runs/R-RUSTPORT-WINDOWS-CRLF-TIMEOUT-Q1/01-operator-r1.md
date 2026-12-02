# Operator r1 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: PASS
DOMAIN: INFRA/RUST
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## Zmiana

- Parser manifestu usuwa opcjonalne `\r` na końcu nagłówka i każdego
  wiersza, zachowując odrzucanie złego nagłówka, kolumn i pustych linii.
- Bezpośrednia asercja nagłówka stosuje tę samą normalizację.
- Regresja CRLF wymaga jednego wpisu i dokładnie `dst == "dst"`, więc mutacja
  zostawiająca `\r` w ostatniej kolumnie musi obalić test.
- Timeout Linux i Windows podniesiono z 20 do 45 minut. Polecenia, runnery,
  toolchain i kolejność bramek są niezmienione.

## Dowody

- Natywny Windows run `46941336975`: Rust 1.97.0, format i parity PASS;
  jedyny błąd pełnych testów to 12 asercji manifestu z końcowym `\r`.
- Natywny Linux został anulowany dokładnie przez limit 20 minut podczas
  testów; Clippy i benchmarki były skipped.
- Lokalny Rust 1.97.0: rustfmt PASS; wydzielona regresja CRLF 1/1 PASS.
- Pełny lokalny test jest nieważny z powodu braku assetów w sparse checkout;
  pełne 428 wpisów pozostaje bramką natywnego CI.
- Nie zmieniono manifestu, assetów, logiki gry, skryptu batchującego ani Z1.

BLOKADY: brak dla Evaluatora r1
NASTĘPNY KROK: niezależny Evaluator, Final Control, FF z lease i jeden run CI
