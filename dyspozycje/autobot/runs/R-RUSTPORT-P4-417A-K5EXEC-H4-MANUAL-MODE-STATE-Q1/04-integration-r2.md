# #417A r2 — integracja 2026-12-02

**STATUS** — PASS, zintegrowane na `rust-port/parity-v2`.  
**DOMAIN** — GAME  
**TEMAT** — `R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1`  
**RUNDY** — r2/5, etap 9 portu Rust.  
**ZMIANY I SHA** — fast-forward z `617185ba892ee18bfb23a115ef31a65c1812d180` do `ab7071b61ba2f110390791aaad2afa29ad69e6a5`. Odczyt `git ls-remote --heads` potwierdził tę samą wartość dla `rust-port/parity-v2` i kopii `rust-port-wip/417a-r2-verified-fc`. Kod oceniany w `f6cde9a26` i Obrona `ee919d28c` są w historii kandydata. `git diff --check` EXIT 0. Zmiany w `rust-port/engine` i raportach dyspozycji.

| Bramka na zintegrowanym drzewie silnika `1ee3d23451f8bf0e39850d0bc1d247081d342eb8` | Wynik |
|---|---|
| `cargo +1.97.0 fmt --all -- --check` | EXIT 0 |
| `cargo +1.97.0 clippy --offline --all-targets -- -D warnings` | EXIT 0 |
| `cargo +1.97.0 test --offline --all-targets --no-fail-fast` | EXIT 0, 563 wyniki zestawów, 4432 passed, 0 failed, 1 istniejący ignored |
| Niezależny Final Control dodatku `e23ffa7` | PASS, ponowione 43/43 testy, 1470 przypadków kroku, 1170 marszu atomowego, brak rozbieżności, fixtura odtworzona bajt w bajt |

Przed buildem 8,7 GiB wolnego na wolumenie roboczym. Rust 1.97.0 (`2d8144b78`), bez incremental i bez informacji debug w profilach dev/test. Dwie ścieżki M00 odczytano z dokładnych blobów drzewa w worktree. SHA-256 pełnego logu `481fcc027b824151c0c4a4d1827c43321d834dd73539b68f65b18d7aafd28cd1`.

**Zakres i decyzje z r1–r2.** D-417A-5 zachowuje rozkaz marszu doktryny do rozstrzygnięcia po kroku. D-417A-6 rozróżnia natychmiastowe i odroczone zakończenie kolejki. D-417A-7 przenosi sterowanie blokadą generała do #422. D-417A-8 liczy doktrynę dla rozkazów gracza z ciała. D-417A-r2-1 buduje sceny w produkcyjnej sesji i nakłada migawkę. D-417A-r2-2 odtwarza skutki testowego ruchu dla pozycji i zajętości. D-417A-r2-3 mierzy pierwszy krok `none` + AUTO piechoty wręcz. D-417A-r2-4 używa `ProdBody::set_occupancy` do rekonstrukcji `occByKey`. R2 obejmuje `hold`, `none`, `move`, `attack` i `attackMove`.

**BLOKADY** — brak dla r2. Kolejne kroki marszu doktryny pozostają poza tym pomiarem.  
**NASTĘPNY KROK** — #417A r3 od `c15cd7246`, potem #422.  
**DEPLOY/PUSH** — aktualizacja zdalnej gałęzi Rust potwierdzona. Bez etapu wydania.
