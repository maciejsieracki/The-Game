# Final Control r4 — R-RUSTPORT-WINDOWS-CRLF-TIMEOUT-Q1

WERDYKT: APPROVE
DOMAIN: INFRA/RUST
RUNDY: 4/5
KANDYDAT: `529a3e0bcf063a6577683b0eb778028973e21510`

## Kontrola

- Linia `08a6f719` → `197da5c0` → `08b9799b` → `529a3e0b` jest
  zwykłym fast-forwardem; compare: ahead 3, behind 0.
- Diff zawiera wyłącznie workflow oraz raporty Operatora i Evaluatora tego ID.
- Workflow blob `86604b44f9e0cfb02f0e041cc35a0a8e478a49ce`; YAML poprawny.
- Bez zmian pozostają runnery, Rust 1.97.0, SHA toolchainu, timeout 90 minut
  i wszystkie komendy format/test/Clippy/benchmark.
- `filter: blob:none`, pełna historia i zachowane poświadczenia umożliwiają
  lazy fetch źródeł pinów; test profile bez symboli zachowuje semantykę i
  `debug_assertions`.
- Run 820: Windows pełny PASS; Linux parity PASS i ENOSPC podczas all-targets.
- Brak zmian Rust, manifestu, assetów, Tauri, `gra/**`, `main` i `parity-v2`.

WARUNKI ZAPISU: ponowny odczyt head i aktywnych runów; `expected_sha=08a6f719`,
`force=false`; dokładnie jeden run Linux/Windows bez równoległego retry.

NASTĘPNY KROK: FF z lease i weryfikacja obu pełnych jobów r4
