# Final Control r2 — dodatkowe dowody na kandydacie #417A

**STATUS** — PASS dla zmian testowych w `ab7071b61ba2f110390791aaad2afa29ad69e6a5`. Pełna bramka integracji w osobnym przebiegu jest warunkiem scalenia.

**DOMAIN** — GAME  
**TEMAT** — `R-RUSTPORT-P4-417A-K5EXEC-H4-MANUAL-MODE-STATE-Q1`  
**RUNDY** — uzupełnienie Final Control w r2/5, zgodnie z dispatchem `325b0cc94b869e4d90e01467b967a4805de1e4ae`.  
**GOAL** — sprawdzić wprost na kandydacie zakres Obrony i wzmocnionych asercji wobec uwag 1, 2 i 5 w `03-final-control.md`.

## Zakres i dowód z drzewa

- `rust-port/engine/src` ma to samo drzewo `5322191ec8f9b2f46bb668454324d92bfa9f13f8` na ocenianym `f6cde9a26`, oficjalnym `28f3680c9`, Obronie `ee919d28c` i kandydacie `ab7071b61`. `03-final-control.md` na obu kandydatach wskazuje `f6cde9a26` i ma identyczny blob `fdfecd3c453ad66d60aecb2aab7a2a696534e894`.
- Diff `28f3680c9..ab7071b61` obejmuje `02a-obrona.md` oraz `rust-port/engine/tests/{p4_417a_manual_body_vectors.rs,p6_k5loop_wiring_a_gen.mjs,p6_k5loop_wiring_a_pin_vectors/manual_body_step_vectors.json}`. `git diff --check` zwrócił 0. Porównałem rekordy JSON po usunięciu wyłącznie nowych pól `expect.unitsAfter` i `expect.occSize`. Wszystkie 1410 wcześniejszych rekordów zachowało treść, krotność i kolejność.
- Regenerację wykonałem w trybie `WIRING_A_MANUAL_BODY_STEPS=1` z `WIRING_A_OUT=/dev/stdout`, bez nadpisania strażnika SHA. Wynik odpowiada fixturze w każdym z 5 844 008 bajtów, MD5 `4712cb66e49c6d2f546df66edbaa4f0e`. Pin `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, SHA-256 tekstu pinu `3eeeb760bc0efdbb8108ac3dcf36efe5a202a8f1bec5583ede354abc0d4da34d`, 0 odrzuconych przypadków. SHA-256 generatora `5fc110b8e705e11f78a7f67f1b914bb1ae24bc3d386952359e2d5672c6b091c7`.

## Rozstrzygnięcia

| Uwaga | Werdykt | Dowód |
|---|---|---|
| 1. Brak przypadku `attack` na `removed` stojącego na polu aktora | **ODDAL** | 60 nowych wektorów `attack` przy celu na pozycji aktora, w tym 31 `removed` z decyzją `move` oraz 12 `dead`, 10 `fadingOut`, 7 `routed` z decyzją `done`. Odczytane z fixtury z pinu, 37 przypadków gracza po stronie atakującej i 23 po stronie obrońcy. Konsument uruchamia te sceny na `ProdBody` i pilnuje progów per wariant. |
| 2. Brak porównania pozostałych jednostek i zajętości | **ODDAL** | Test porównuje liczność obu rosterów, pozycje każdej jednostki, zgodność jej wpisu na polu z `occByKey` oraz całkowitą liczność mapy zajętości. Atrapa `_doAttack` rejestruje decyzję bez modyfikacji jednostek. Dozwolona różnica dotyczy tylko zniknięcia pojedynczego wpisu jednostki po stronie Rust, gdy pin miał jej wpis i rzeczywisty cios tej aktywacji obejmował jednostkę, która jest teraz `dead`, `routed` albo `removed`. Sprawdzenie pozycji działa także przy takim wyjątku. `occSize` musi się różnić dokładnie o liczbę dopuszczonych utrat. Efekty ciosu na flagi jednostek pozostają poza tym wektorem kroku. |
| 5. Niskie progi i próbka marszu atomowego | **ODDAL** | Asercje dla `attack/cel-fadingOut`, `attack/cel-routed` i `attack/cel-removed` podniesiono do 13, 20 i 12. Marsz atomowy obejmuje 1170 z 1170 przypadków bez `none`, wobec 284 wcześniej, w tym wszystkie 8 odmów bramki muru. Filtr wyłącza `none`, którego marsz doktryny może trwać przez kolejne aktywacje. |

## Testy i granica werdyktu

Odczyt nagłówka logu i lokalnego worktree przed testami potwierdził `ab7071b61ba2f110390791aaad2afa29ad69e6a5` i drzewo `rust-port/engine` `1ee3d23451f8bf0e39850d0bc1d247081d342eb8`. Uruchomiłem samodzielnie z katalogu `rust-port/engine` pliki wykonywalne z kompilacji Rust 1.97.0:

- `p4_417a_manual_body_vectors-482956a18d060d2b` — 2 passed, 0 failed, 0 ignored, 100,66 s. Macierze 1470 i 1170 bez rozbieżności.
- `p4_417a_manual_mode_state-cd3afee85e29eb3d` — 41 passed, 0 failed, 0 ignored, 0,03 s.

Log oddzielnego przebiegu `417a-full-ab7071b61-20261202.log` potwierdza `fmt` i `clippy` z kodem 0. Pełny `cargo test --all-targets --no-fail-fast` nadal trwał w chwili tego odczytu. Werdykt nie obejmuje ręcznego oblężenia przy murze ani wektorów kolejki ProdBody z r3, blokady generała i produkcyjnego przejścia przez `SiegeLoop` z #422.

**BLOKADY** — brak dla sprawdzonych zmian testowych.  
**NASTĘPNY KROK** — odczyt zakończenia pełnej bramki i weryfikacja fast-forward tego samego SHA przez orkiestratora.  
**DEPLOY/PUSH** — nie wykonano.
