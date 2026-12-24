STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-F-20261223
GOAL: Gdy silnik rozpocznie szturm miasta, okno 3D samo otwiera bitwę, odtwarza ją do końca z akcji i klatek silnika tak jak web i zamyka się po jej zakończeniu, a klawisze bitwy działają jak w web. W tej rundzie: test kontraktu mostu znów zielony.
ZMIANY/COMMIT: 57fe8451947c1c18af8f2ec6bbc1d03044bb025d (`rust-port/engine/tests/bridge_contract.rs`, +19/-3, tylko test `tauri_shell_wires_the_same_command_and_event_contract`); po nim commit z tym raportem. Kod produkcyjny bez zmian.

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ. Test sprawdza teraz oba ogniwa: `engine_command` → `handle_request(` → `.handle(` (bridge_contract.rs:1613-1643). Wynik: 57 zielonych, 0 czerwonych.
2. PRZYJMUJĘ. Testy czytające pliki D2-8 wyszukane i uruchomione, wszystkie zielone (lista przy kryterium 19).

## Kryterium 16: co sprawdza test
- `handle_request(` jest w ciele `engine_command` i w żadnej innej komendzie powłoki (:1635).
- `.handle(` jest w ciele `handle_request` (:1623).
- `.handle(` nie ma w ciele żadnej komendy powłoki, także `engine_command` (:1640).
- `handle_request` jest zdefiniowana raz i prywatna (:1616-1617).

Dawna asercja „`.handle(` tylko w `engine_command`” jest rozdzielona na trzy pierwsze punkty. Pozostałe asercje testu są nietknięte.

Granica testu, taka sama jak przed zmianą: czyta tekst ciał komend, więc nie zauważy komendy, która woła silnik przez jeszcze inną funkcję pomocniczą.

## Kryterium 17: mutacje `src-tauri/src/lib.rs`
Każda cofnięta z kopii pliku; po wszystkich plik jest identyczny z kopią (`cmp`).

| Mutacja | Wynik testu |
|---|---|
| `get_map_view` woła `handle_request(` | czerwony, :1635 (get_map_view) |
| `get_map_view` woła `.handle(` | czerwony, :1640 (get_map_view) |
| `engine_command` nie woła `handle_request(` | czerwony, :1635 (engine_command) |
| `.handle(` znika z `handle_request` | czerwony, :1623 |
| `handle_request` staje się `pub` (dodatkowa) | czerwony, :1617 |

## Kryterium 18: przed i po
- Przed: 56 zielonych, 1 czerwony (`tauri_shell_wires_the_same_command_and_event_contract`, :1623, `engine_command`).
- Po: 57 zielonych, 0 czerwonych.
- `cargo fmt --check`, `cargo clippy --test bridge_contract -- -D warnings` i `git diff --check`: czyste.

## Kryterium 19: testy czytające pliki zmienione przez D2-8
Lista plików D2-8 pochodzi z diffu scalenia 7369a34baa względem pierwszego rodzica (10 plików). W Rust przejrzałem wywołania `include_str!`, `include_bytes!`, `read_to_string`, `fs::read`, `File::open` i `read_dir`. We froncie zapisałem przez `strace` pliki otwierane przez cały zestaw testów.

| Test | Czytany plik | Wynik |
|---|---|---|
| `rust-port/engine/tests/bridge_contract.rs` | `src-tauri/src/lib.rs` | 57/57 |
| `src-tauri/src/gpu3d/camera.rs:804` (testy modułu) | `public/map3d/input.js` | zielony, w przebiegu gpu3d |
| `src-tauri/src/gpu3d/siege_tests.rs:1021`, `battle_keys_do_what_the_fixture_says` | `testdata/battle-keys.json` | zielony, w przebiegu gpu3d |
| `src/map3d/map3dInput.test.mjs` | `input.js`, `battle-keys.json` | 6/6 |
| `src/controller/cityPick.test.mjs` | `input.js` | 28/28 |
| `src/controller/mapWindowKeys.test.mjs` | `input.js` | 26/26 |
| `src/main.cameraKeys.test.mjs` | `input.js` | 4/4 |
| `tools/native-harness/gpu3d-proba-lib.test.mjs` | `input.js` | 11/11 |
| `tools/verify-repin-ui3-copies.test.mjs` | `map3dInput.test.mjs` (kopiuje drzewo frontu) | 25/25 |

- W `rust-port/` poza `bridge_contract.rs` żaden test nie sięga do `src-tauri/`.
- `runtime.rs`, `battle.rs`, `mod.rs`, `camera.rs`, `siege_lead.rs` i `siege_tests.rs` nie są czytane jako tekst przez żaden test.
- Innego czerwonego testu nie ma.

TESTY:
- engine, `cargo test --test bridge_contract`: przed 56/1, po 57/0
- src-tauri, `cargo test --features gpu3d --lib`: 221 zielonych, 0 czerwonych, 5 pominiętych (pomiary na żądanie)
- src-tauri, `cargo test --lib` bez cechy: 44 zielone, 0 czerwonych
- frontend-v2, `node --test` (58 plików): 516 zielonych, 0 czerwonych, 1 pominięty (pomiar na żądanie)
- Nie uruchomiono: pozostałe testy silnika, client i renderer (nie czytają plików D2-8); clippy src-tauri i `tsc` (kod produkcyjny bez zmian); natywna aplikacja (NIE_ZMIERZONO)

BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
