# W9 A · Kwalifikacja przejęcia miasta bez obrońców

TEMAT: R-RUSTPORT-P6-W9-EMPTY-SIEGE-CAPTURE-A-Q1
RUNDA: 1/5
DATA: 2026-12-02
DOMAIN: GAME
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT per rola: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Final Control #423 `03000f6e73c39da6e8e34660f614f65cc7afd3b1` zakwalifikował W9 jako następną niezależną różnicę w produkcyjnym starcie oblężenia. Priorytet 3D i rozdzielenie A/B wynikają z GOAL i kolejki. Slot 3D zwolniony po #424 A `341a6cc9f15a836e39cd5e5bba039ad1f8fdf20a`. #422 wciąż oczekuje na bramkę Z1. Jego parkowany diff ma zmianę nazwy selektora rosteru w sąsiedztwie W9, do sprawdzenia przy przyszłej integracji, bez przenoszenia jego kodu.

## GOAL

Na starcie produkcyjnego oblężenia bez obrońców zakwalifikować tak jak pin możliwość przejęcia miasta, gdy machina jest gotowa lub już w rosterze atakujących.

## KRYTERIA KOŃCA — PRAWDA/FAŁSZ

Na przypiętym `07d2fbd72` potwierdzić regułę `some(isSiegeUnit)` na faktycznym rosterze podglądu i istotną kategorię jednostki. Rzeczywista bramka Rust zwraca dotychczasowe `NoDefendersCaptureRequested` przy gotowej machinie oraz przy machinie już w kwalifikowanym rosterze z pustą kolejką, a `NoDefendersWallIntact` bez obu. Obca, wyłączona lub niedostępna machina poza rosterem nie kwalifikuje. Utrzymać dotychczasowe wywołanie ze zwykłymi obrońcami. Odmowa i sygnał B pozostawiają stan mapy, gotowe machiny, aktywną sesję oraz licznik startów, w tym po ponowieniu. W tej części stosujemy markery bramki, a rzeczywisty wynik przejęcia i zdarzenie ze Start należą do B. Asercje w rzeczywistej ścieżce mostu; wykaż czerwony wariant przed zmianą, zielony i zasadniczą mutację po, fmt, Clippy i pełną bramkę silnika z jednym Cargo.

## ALLOWLISTA — nic poza tym

`rust-port/engine/src/domain/siege_battle_apply.rs`, `rust-port/engine/tests/p6_k5loop_wiring_b.rs` i katalog raportów tego węzła. Jeżeli wystarczy mniejsza zmiana, zachowaj mniejszy zakres. Testy śladu i dodatkowe narzędzia pomiarowe poza drzewem produktu albo w katalogu raportu.

## IZOLACJA

Worktree `run-w9-a-20261202`, baza `dc287e5411a1547a474e63bb9e00416fd304275d` na `rust-port/parity-v2`. Jedna osoba pisze. Przed Cargo skontrolować istniejące przebiegi i rezerwację slotu, próg engine co najmniej 8 GB. Przy zbiegu plików z #422 porównać obie delty, a integrację rozstrzygać osobno bez podmiany cudzej poprawki.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Pusta kolejka nie oznacza braku machiny w rosterze. Rzutowanie dowolnej jednostki na machinę ani zmiana fixture w miejsce pomiaru przejścia przez normalny Start nie dowodzą parytetu. Sygnalizacja kwalifikacji w A nie jest przejęciem.

## PROCEDURA NAPRAWCZA PRZY FAIL

Evaluator wskazuje numerowane braki i minimalną korektę. Obrona pracuje na tym samym ID. Final Control oddziela prawdziwą regresję od blokady infrastruktury. Limit 5 rund. Zapis produkcyjnego przejęcia pozostaje w zatwierdzonej odrębnej części B.

## GRANICE

Bez zmian Web, reguł dyplomacji, kolejki #422, zapisu, danych sceny ani publikacji. P11 po osobnej zgodzie.

## OBIEG

Operator → Evaluator → warunkowa Obrona → Final Control → integracja wyłącznie zielonej allowlisty. Następstwo A/B zgodnie z raportem i bramkami.
