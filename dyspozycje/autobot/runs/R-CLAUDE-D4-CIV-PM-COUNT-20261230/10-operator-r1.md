# R-CLAUDE-D4-CIV-PM-COUNT-20261230 — raport Operatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-CIV-PM-COUNT-20261230
GOAL: dla każdego ustawienia kreatora liczby cywilizacji i miast-państw trafiające do generatora i na start gry w porcie są takie jak w pinie `07d2fbd72`.

## Wynik w skrócie

- „Wyłączone” działało już przed zmianą zgodnie z webem (zero miast-państw niezależnie od suwaka i `rivals`).
- `cityStatesCount` i `rivals` były zgodne, poza tekstem w zapisie `0x`/`0o`/`0b`.
- `civTypesCount` był niezgodny. Port brał domyślną wartość zawsze dla mapy „Standardowy”, odrzucał `0`, `null`, `false`, `""`, tekst, `true` i wartości ponad u16.
- Poprawki są tylko w `rust-port/engine/src/domain/playable.rs`. Frontend, most, generator i `gra/` bez zmian.

## Ścieżka obu liczb (web obok portu)

Linie portu wg commita `bb78e4f36`.

| Krok | Web (plik:linia) | Port (plik:linia) | Ocena przed | Ocena po |
|---|---|---|---|---|
| Kreator: `civTypesCount` = `min(wybór lub domyślna, pula epoki)` | `ui/newGameFlow.ts:2177` | `frontend-v2/src/ui/newGameFlow.ts:2344` | zgodne | zgodne |
| Kreator: `cityStatesCount` = `clamp(wybór lub domyślna)` | `ui/newGameFlow.ts:2181` | `frontend-v2/src/ui/newGameFlow.ts:2348` | zgodne | zgodne |
| Kreator: `rivals` | `ui/newGameFlow.ts:2166` | `frontend-v2/src/ui/newGameFlow.ts:2333`; `main.ts:97-125` (`createParams`) go nie wysyła | zgodne w skutku (`cityStatesCount` >= 1 wygrywa) | bez zmian |
| Przekazanie obu liczb i `advanced` (w tym „off”) do Rust | `main.ts:44385`, `:44429-44443` | `frontend-v2/src/main.ts:117-122` | zgodne | zgodne |
| Odczyt `civTypesCount \|\| domyślna(rozmiar mapy)` | `main.ts:44429` | `playable.rs:282` (odczyt), `:533` (domyślna) | **różne** | zgodne |
| „off” -> 0, inaczej `cityStatesCount \|\| parseInt(rivals) \|\| domyślna`, clamp 1..9 | `main.ts:44436-44442` | `playable.rs:255`, `:310`, `:561-562` | różne tylko dla tekstu `0x`/`0o`/`0b` | zgodne |
| `_menuRivals = _menuCityStates` | `main.ts:44443` | `playable.rs:503-509` (`normalized`) | zgodne | zgodne |
| Wejście generatora | `main.ts:44961-44962` | `playable_map_gen.rs:189-190` | zgodne | zgodne |
| Wioski: `??` domyślne, clamp z dopuszczonym 0 | `map/generator.ts:663-672` | `mapgen/generate.rs:1193-1200` | zgodne | zgodne |
| Start: `rywaleNaKlaster`, `aktywneTypy` | `main.ts:45176`, `:10861` | `playable.rs:1987-1988`, `playable_map_gen.rs:476-477` | zgodne | zgodne |

## Zachowanie dla nietypowych wartości (zmierzone na uruchomionym kodzie pinu)

| `civTypesCount` | Web | Port przed | Port po |
|---|---|---|---|
| brak pola | domyślna dla rozmiaru mapy | domyślna dla „Standardowy” | jak web |
| `null`, `false`, `0`, `""` | domyślna dla rozmiaru mapy | błąd | jak web |
| `"5"`, `" 4 "`, `"1e1"`, `"0x5"`, `"7.0"`, `true` | `Number()` | błąd | jak web |
| `65536`, `70000`, `1e12` | gra startuje (limit puli i mapy) | błąd | przycięte do 65535 |
| `"Infinity"`, `"+Infinity"`, `"1e400"`, `1e308` | gra startuje; cel wiosek nieskończony, więc `placeVillages` bierze ląd/140 (8 wiosek, `Malenki`, seed 1234) | błąd | **różne** (nieodwzorowane): przycięte do 65535, 85 wiosek |
| `-1`, `"abc"`, `"0"`, `"-2"`, `" "` | `buildClusterStartPlan` rzuca, gra nie startuje | błąd | błąd (jak dotąd) |

Domyślna liczba typów nie zależy od epoki startu: web woła `defaultCivTypesFromMapLabel` bez epoki (`main.ts:44429`). Port robi tak samo.

## ZMIANY/COMMIT

Commit kodu: `bb78e4f36f5e2198c96fa47172d8ca47298c202c`.

- `rust-port/engine/src/domain/playable.rs`: nowy odczyt `civ_types_count_or_zero`, rozwiązanie domyślnej w `normalized` wg rozmiaru mapy, usunięte odrzucanie `civTypesCount == 0`, tekstowy `cityStatesCount` przez istniejące `economy_city_terrain::js_number_from_str` (prywatna kopia usunięta).
- `rust-port/engine/tests/p6_d4_civ_pm_count.rs`: 5 testów przez most (`create_session`).
- `rust-port/engine/tests/p6_d4_civ_pm_count_vectors/`: generator i 103 przypadki liczb oraz 9 pełnych startów z kodu pinu. Ponowne uruchomienie generatora dało plik identyczny bajt w bajt.
- `rust-port/engine/tests/suites/{README.md,g04..g12.rs}`: wynik `tests/suites/generate.py`. `Cargo.toml` bez zmian.

## TESTY

Pomiar PRZED (nowy test na niezmienionym kodzie, wektory w pierwszej wersji, 93 przypadki):

- 24 z 93 przypadków różne od webu;
- testy nowego pliku: 2 przeszły (w tym „off”), 3 czerwone.

Pomiar PO, na końcowym commicie kodu (`RUSTUP_TOOLCHAIN=1.100.1`):

| Bramka | Wynik |
|---|---|
| `suite_g04` (nowy test i `p6_d4_genopts_session`) | 418 passed, 0 failed, 4 ignored; nowe 5/5, genopts 11/11 |
| `suite_g06` (`p6_m00_skeleton`) | 325 passed, 0 failed |
| `suite_guard` | 7 passed |
| `bridge_contract` | 66 passed |
| `rust-port/client`, `cargo test --locked` | 293 passed, 0 failed |
| `cargo fmt --check` | czysto |
| `cargo clippy --locked --all-targets -- -D warnings` | czysto (pierwszy przebieg wykrył `redundant_guards`, poprawione przed commitem) |
| `tests/suites/test_generate.py` | exit 0 |
| `git diff --check` | czysto |
| `check-new-code-en.mjs --mode error` | 0 trafień |

Clippy i `test_generate.py` uruchomione przed commitem; po clippy źródła Rust się nie zmieniły (po nim tylko komentarz `i18n-allow` w generatorze `.mjs`).

`p6_d4_wizard_limits` nie istnieje w bazie `30fa6560b`, więc go nie uruchomiono.

Mutacje (cofane z kopii pliku, po serii plik identyczny z poprawionym). Wykonane na wersji sprzed poprawki `redundant_guards`, która zmienia tylko zapis wzorca `0`:

| Mutacja | Różne przypadki | Czerwone testy |
|---|---|---|
| M1: brak własnego odczytu `civTypesCount` | 24/103 | 3 |
| M2: domyślna nie wpisana w `normalized` | 22/103 | 2 |
| M3: domyślna wg epoki startu | 6/103 | 1 |
| M4: tekst miast-państw przez zwykłe `parse` | 4/103 | 1 |
| M5: brak przycięcia do u16 (`Infinity`) | 1/103 | 1 |
| M6: wartość poniżej 1 przyjęta | 4/103 | 1 |
| M7: przywrócone odrzucanie `0` | 22/103 | 2 |
| M8: „off” ignorowane | 5/103 | 2 |
| M9: tekst `civTypesCount` przez zwykłe `parse` | 3/103 | 1 |

## Uwagi

1. Nie odwzorowane: wartości `civTypesCount` dające w webie nieskończony cel wiosek (`Infinity` także jako tekst i `"1e400"`, oraz skończone przepełniające iloczyn, np. `1e308`): port startuje z inną liczbą wiosek (tabela wyżej; kreator wysyła liczbę skończoną, `ui/newGameFlow.ts:2177`). Nie odwzorowane też ułamki (np. `2.5`), tablice i obiekty w `civTypesCount`. Web przy `2.5` startuje z mieszanym wynikiem (wioski jak dla 2, klastry jak dla 3), port zwraca błąd jak dotąd. Kreator wysyła wyłącznie liczby całkowite. Tablice w `cityStatesCount` i `rivals` były już wcześniej nieodwzorowane.
2. Zapis bez pola `civTypesCount` dałby teraz w stanie `0` zamiast domyślnej „Standardowy”. Pole czyta przy odtwarzaniu tylko generator z markerem 2, a każdy zapis z serializacji `StartGameParams` je zawiera (brak `skip_serializing`).
3. Poza zakresem, nie zmienione: komentarz w `playable_map_gen.rs:173` („web 0 … is not handled here”) i w `frontend-v2/src/main.ts:98-99` (domyślne `rivals` = 6, faktycznie 0) są nieaktualne.
4. Obserwacja bez pomiaru skutku: przy `mapSize: ""` sesja przekazuje generatorowi pustą etykietę, web podstawia „Standardowy”. Liczby cywilizacji i miast-państw są zgodne. Kreator takiej wartości nie wysyła.
5. `tests/suites/*` przetasowały się od dodania jednego pliku. Przy integracji z równoległymi tematami należy ponownie uruchomić `generate.py` zamiast rozwiązywać konflikty ręcznie.

## Domknięcie

BLOKADY: brak.
RUNDY: 1/5.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.

Katalog `.target`, `node_modules` frontendu w worktree i tymczasowe kopie pinu usunięte; brak własnych procesów w tle.
