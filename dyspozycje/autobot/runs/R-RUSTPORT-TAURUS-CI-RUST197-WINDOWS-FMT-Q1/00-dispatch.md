# Dispatch — R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1

STATUS: OPERATOR
DOMAIN: INFRA
TEMAT: R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1
RUNDA: 1/5

## GOAL

Przywrócić odtwarzalną, natywną bramkę silnika Rust na Linux i Windows dla
aktualnego rust-port/parity-v2. Bramka ma używać toolchainu zgodnego z
zatwierdzonymi wektorami portu i omijać systemowy limit długości polecenia
Windows bez zmniejszania zakresu formatowania.

## Baza i kandydat

- baza: c8fd76cf77c2ce19911d2d3c6e634190f4c03d70
- kandydat Operatora: d0c8c39bc0976a980c19cdc900a299ae570bedb1
- gałąź: codex/taurus-ci-gates-preflight-20261202
- zakres Civ/Taurus: wspólna bramka integracyjna dla #417A r2, #417A r3/r4,
  DYSTANS-PĘTLA oraz późniejszego połączonego kandydata #422

## Allowlista

- .github/workflows/rust-engine.yml
- .github/scripts/check-rustfmt-batches.py
- dyspozycje/autobot/runs/R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1/**

## Kryteria

1. Workflow przypina dokładny Rust używany przez potwierdzone bramki portu.
2. Linux wykonuje dotychczasowe bramki bez zawężenia.
3. Windows formatuje dokładnie wszystkie lokalne cele Cargo i nie buduje
   pojedynczego polecenia przekraczającego limit systemu.
4. Skrypt zwraca błąd dla co najmniej jednego celowo niesformatowanego celu.
5. Zmiana nie dotyka gra/**, produkcji gry, manifestów wydania ani P11.
6. Evaluator i Final Control sprawdzają faktyczny diff, pełność enumeracji
   celów, semantykę błędów oraz wyniki natywnych zadań obu platform.

## Zakazy

- Bez zmian w gra/**, rust-port/**, src-tauri/** i WERSJE.md.
- Bez uznania Z1 za wykonane. Workflow silnika nie zastępuje natywnego okna
  Tauri i dowodu prawdziwego engine_command.
- Bez integracji do parity-v2, main, publikacji lub P11 przed pełnym
  wynikiem obu platform i osobnymi bramkami.
- Bez drugiego wykonania W9 B lub #422.

## Plan roli

Operator utrwala minimalny kandydat i dowody lokalne. Evaluator sprawdza
zakres i kontrprzykłady. Po ewentualnej Obronie osobny Final Control ocenia
gotowość do uruchomienia natywnego CI. Dopiero potem orkiestrator może
zabezpieczyć gałąź roboczą i odczytać wynik Linux/Windows.
