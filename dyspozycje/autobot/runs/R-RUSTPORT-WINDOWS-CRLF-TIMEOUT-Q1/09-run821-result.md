# Wynik runu 821 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

STATUS: PASS
DOMAIN: INFRA/RUST
KANDYDAT: `e324ea457b8fa8759e4ec78e684057b117f1703c`
RUN: `46976550472` (`Rust engine (Linux + Windows parity)`)

## Linux

- checkout partial clone, Rust 1.97.0 i format: PASS;
- parity: 11/11;
- `cargo test --all-targets`: 4 441 PASS, 0 FAIL, 1 pominięty,
  563 podsumowania;
- Clippy z `-D warnings`: PASS;
- benchmark profile compile: PASS;
- deterministic release benchmark smoke: 4/4 PASS;
- brak ENOSPC i błędu linkera.

## Windows

- checkout z `core.autocrlf=false`, Rust 1.97.0, readback i format: PASS;
- parity: 11/11;
- `cargo test --all-targets`: 4 441 PASS, 0 FAIL, 1 pominięty,
  563 podsumowania;
- Clippy z `-D warnings`: PASS;
- benchmark profile compile: PASS;
- deterministic release benchmark smoke: 4/4 PASS.

Pełna historia z `filter: blob:none` obsłużyła testy historycznych pinów na obu
platformach. `CARGO_PROFILE_TEST_DEBUG=0` usunął blokadę pojemności Linux bez
zmiany zakresu bramek. Run zakończył się `success`; nie wykonano retry.

## Stan baz po wyniku

- gałąź CI: `e324ea45`;
- `rust-port/parity-v2`: `c8fd76cf` (W9 A zintegrowane);
- `main`: `0cdf93d0` (ROBOCZA FALA 950), nowszy niż baza sprzed runu;
- W9 B pozostaje jedynym tematem 3D; #422 nie został ponownie uruchomiony.

Nie wykonano integracji z `main`, publikacji, pakowania P11 ani pełnego zapisu
publicznego Goal. Następny krok tego ID to niezależna weryfikacja wyniku i
zamknięcie raportowe bramki CI.
