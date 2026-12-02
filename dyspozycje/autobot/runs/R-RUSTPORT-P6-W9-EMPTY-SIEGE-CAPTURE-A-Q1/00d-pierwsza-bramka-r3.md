# W9 A r3/5 · pierwsza pełna próba po odtworzeniu środowiska

Kandydat `eb038e48ca78d9882454f73165bdce1ac6c2f2ea`, dispatch `94f5b6d4a19f87b83dc9bc93502835af774282d6`. Pojedynczy przebieg `cargo test --offline --locked --all-targets --no-fail-fast` doszedł do końca. **EXIT 101, 563 zestawy, 4434 zaliczone, 6 niezaliczonych, 1 historycznie pominięty.** Wynik obejmuje zielony W9 bridge. Wszystkie niepowodzenia dotyczą odczytu dwóch śledzonych plików pominiętych w odtworzonym sparse checkoutcie:

| Zestaw | Liczba | Brakująca ścieżka |
|---|---:|---|
| `p6_m00_skeleton` | 5 | `dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-m00-row.txt` |
| `p6_m16_doc` | 1 | `dyspozycje/rust-port/p6/P6-M16-ULEPSZENIA-BUDOWA-REGULY.md` |

Pełny log [03-full-test.log.gz](r3/03-full-test.log.gz). SHA-256 po dekompresji `034d93ad18f12617f3a2308c88152adf838fc79be16b2639e8879e8a21df99d0`. SHA-256 archiwum `687e4b81ff8cd1a913f9228c9eafc23307df79da516dbd4cecf1cf50c6b85ed3`. Bez pełnego PASS. W tej samej rundzie Operator sprawdza checkout, odtwarza obie fixtury z niezmienionego drzewa i ponawia testy oraz Clippy.
