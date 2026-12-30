# R-CLAUDE-P6-TURA-EKONOMIA-20261231 — dispatch

DOMAIN: GAME · P6 (6.6 miasta/wzrost, 6.7 ekonomia/produkcja, 6.8 kolejka budowy). Właściciel 2026-12-31: przycisnąć P6.
BAZA: a1175ba4c (scalona partia na wip, bramki w toku w chwili startu).

## GOAL
Koniec tury sesji Rust (advance_turn) wykonuje ekonomię i produkcję miast gracza i AI 1:1 jak web (pin 07d2fbd72, gra/src — tylko `git show`/`git grep`, nie czytaj z drzewa):
żywność i wzrost ludności, dochody/skarbiec, postęp kolejki budowy z ukończeniem budynku/jednostki.
Dziś `run_economy_tick_for_game*` (rust-port/engine/src/domain/turn_economy_wire.rs) i `advance_production` (domain/production_queue.rs) nie są wołane z tury sesji.

## Kroki
1. Rozpoznanie: kolejność faz końca tury w webie (plik:linia) i w porcie; które wejścia ticku istnieją w stanie sesji, a których brak.
2. Wpięcie w takiej kolejności jak web. Brakującego wejścia nie zastępuj stałą z głowy: użyj wartości jak web dla nowej gry albo zapisz lukę w raporcie.
3. Testy w rust-port/engine: po N turach miasto rośnie, skarbiec się zmienia, budynek z kolejki powstaje; zapis/odczyt sejwu zachowuje postęp; wartości oczekiwane z reguł weba.
4. Jeśli całość nie mieści się w jednym przebiegu: domknij i przetestuj najpierw ekonomię+wzrost, resztę wypisz jako NASTĘPNY KROK (status PASS-WITH-NOTES tylko gdy to, co wpięte, jest kompletne).

## Kryteria końca
cargo fmt czysto; cargo test --no-fail-fast w rust-port/engine, rust-port/client i src-tauri bez nowych czerwonych; zestawy testów wygenerowane `python3 tests/suites/generate.py` (+ --check).
CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0, CARGO_TARGET_DIR w katalogu scratch tematu.

## Allowlista
rust-port/engine/**, rust-port/client/** i src-tauri/** (tylko gdy wymaga tego DTO/test), ten katalog runu. Bez gra/, bez push/merge/deploy.
Decyzje o zasadach gry: parytet z webem; DECISION_REQUIRED tylko gdy web nie rozstrzyga.
