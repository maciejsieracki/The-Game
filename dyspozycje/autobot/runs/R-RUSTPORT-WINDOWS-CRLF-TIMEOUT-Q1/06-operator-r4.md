# Operator r4 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: PASS
DOMAIN: INFRA/RUST
RUNDY: 4/5
DEPLOY/PUSH: NIE WYKONANO

## Faktyczny wynik runu 820

- Linux: format i parity 11/11 PASS. `cargo test --all-targets` nie
  zgłosił rozbieżności testu; runner wyczerpał dysk (`os error 28`) podczas
  zapisu artefaktu, a późniejszy `lld` bus error był skutkiem wtórnym.
- Windows: pełny job PASS. Parity 11/11, `cargo test --all-targets`
  4 441 PASS, 0 FAIL, 1 pominięty w 563 podsumowaniach; Clippy z
  `-D warnings`, kompilacja profilu benchmark i release benchmark smoke 4/4
  zakończyły się powodzeniem.

## Poprawka r4

- Oba checkouty nadal udostępniają pełną historię commitów, ale używają
  partial clone `filter: blob:none`. Historyczne piny pozostają osiągalne,
  a `git show`/`git archive` pobierają potrzebne bloby przez promisor remote.
- `persist-credentials: true` jawnie zachowuje możliwość lazy fetch podczas
  testów na Linux i Windows.
- `CARGO_PROFILE_TEST_DEBUG: 0` usuwa wyłącznie symbole debug z setek binariów
  profilu testowego; nie wyłącza `debug_assertions`, nie zmienia poleceń ani
  zakresu bramek.

Nie zmieniono kodu Rust, komend testów, runnerów, toolchainu, timeoutów,
Clippy ani benchmarków. Nie kasowano katalogów systemowych runnera.

## Czysta rekonstrukcja

Kandydat workflow `197da5c0178b6e4eeae2c14b540edbfe5e017853` ma rodzica
`08a6f7195c00b1bf912cff8f96b64b5c0aca3ccc`. Compare potwierdza `ahead 1`,
`behind 0` i wyłącznie dwie dozwolone ścieżki: workflow oraz ten raport.

BLOKADY: brak wyniku CI dla r4
NASTĘPNY KROK: ponowny Evaluator r4, Final Control r4, FF z lease i jeden run
