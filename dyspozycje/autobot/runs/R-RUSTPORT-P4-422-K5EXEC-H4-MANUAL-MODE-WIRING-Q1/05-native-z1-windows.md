# #422 r3 · Z1 w natywnym oknie na Windows

2 grudnia 2026 zaakceptowano wariant B, osobny przebieg na gałęzi testowej GitHub Actions. Kandydat produktu to `045f50afbc6c5c2653392d3acac340f864d161f3`. Kod aplikacji i silnika zachowano z tej rewizji.

Workflow buduje binarkę diagnostyczną i zapisuje jej SHA-256 bez instalatora. Stan początkowy testu pochodzi z istniejącego scenariusza `p6_k5loop_wiring_b` przez produkcyjny serializer zapisu. Na Linuksie próba eksportu zakończyła się 1/1 i dała SHA-256 `8fc4dd9b0ada854c2c0ce779036079dc9a3978e020b3d5910be866bea621c8f4`. Wynik eksportu stanowi dowód przygotowania danych.

Z1 wymaga natywnego PID, dokumentu WebView2 z prawdziwym `window.__TAURI__`, zgodnych identyfikatorów żądań i odpowiedzi `engine_command` dla wczytania, rozpoczęcia szturmu i rozkazu ręcznego. Dowód obejmuje ukończenie ruchu przez prawdziwy krok bitwy, zmianę współrzędnych oddziału i zastosowanie wyniku. Artefakt ma zawierać `provenance.txt`, `native-ipc.json` i zrzut okna. Przebieg natywny jest jeszcze otwarty.

Walidacja przed uruchomieniem: `actionlint 1.7.7`, `node --check` i lokalny eksport zapisu przeszły. Workflow przypina drzewa źródeł i ARTIFACT zawiera różnice tymczasowego lockfile, jeśli Cargo musi go dostosować.
