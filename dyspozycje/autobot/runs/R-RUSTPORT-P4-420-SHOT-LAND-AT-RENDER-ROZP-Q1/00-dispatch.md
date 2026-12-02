# #420 · Rozpoznanie osi czasu trafienia w rendererze Rust 3D

**ID:** R-RUSTPORT-P4-420-SHOT-LAND-AT-RENDER-ROZP-Q1. **Runda:** 1/5. **Baza Rust:** `98136c80b643fb256f6fa012386961586722b147`. **Kontrola #422:** `b3d66a0a17a58647e28598b0a103e989e1fbdae0`. **Pomiar wolumenu przed rozpoznaniem:** 7 095 017 472 B.

**Wyzwalacz.** Priorytet 3D właściciela zapisany w projektowym GOAL. #418, #419 i #423 zakończyły rozpoznania. #422 zwalnia slot po kontroli rundy 3 i ma odrębną blokadę natywnego okna.

**GOAL.** Ustalić, czy #420 nadal ma mierzalną lukę w produkcyjnym konsumencie Rust i wyznaczyć najmniejszy zakres części A. Odróżnić czas lotu, czas raportowanego trafienia i klatkę etykiety obrażeń. Wskazać powiązanie ze strumieniem strzału/pudła #424 i natywnym wywołaniem #410.

**PRAWDA/FAŁSZ.** W raporcie wskazać konkretne pliki, wywołania, stan źródeł i istniejące testy bieżącego kandydata. Rozliczyć testy nominalnego lotu, chwili trafienia na siatce klatek, zmiany prędkości i niepoprawnego znacznika w `BattlePlayback` oraz istniejącego konsumenta w kliencie Rust. Zweryfikować z historii, które części zamyka #399 i późniejsze korekty. Jeśli brakuje dowodu, nazwać konkretny scenariusz, kontrprzykład lub pustą ścieżkę, potrzebne wejście i możliwy test czerwony/zielony. Odróżnić od #424, który mierzy producenta akcji pudła i trafienia. W raporcie opisać faktyczne wykonane próby i bramki oczekujące.

**Zakres.** Odczyt `rust-port/renderer`, `rust-port/client`, `rust-port/view-model`, wąskiego fragmentu producenta w `rust-port/engine` i historii powiązanych tematów. Ten obieg nie zmienia produktu. Bieżące pełne przebiegi silnika pozostają w swoim slocie. Budowa renderera wymaga osobnego spełnienia bramki miejsca i blokady zależności Cargo z kolejki.

**Przejście.** Po zapisaniu rozpoznania niezależnie zweryfikować dowody. Gdy luka jest potwierdzona, rozdzielić realizację na A (rdzeń) i B (wpięcie). Jeśli zależy od rzeczywistych wektorów producenta, odblokować po wymaganym wyniku #424. Jeśli dług już rozwiązano, zapisać zamknięcie rozpoznania i przejść dalej zgodnie z kolejką. Model Codex ról rozpoznania `gpt-5.6-luna`, effort `high`.
