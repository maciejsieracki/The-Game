STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: `dcc84e9efbdf9703b76dc3cf0b279134183d5abf` (baza rundy 829275596, czyli scalenie baf49fed5 plus dispatch). Jeden plik: `src-tauri/src/gpu3d/arrival.rs`, tylko moduł testów `march_tests` (8 dodanych linii, 1 zmieniona w komentarzu). Kod produkcyjny, fixture i asercje bez zmian.

## Pomiar PRZED (stan po scaleniu, przed poprawką)

`cargo test --locked --features gpu3d --lib gpu3d::arrival`, 3 biegi: za każdym razem 3 passed, 1 failed. Pada `march_tests::a_finished_march_names_its_unit_once` (`arrival.rs:524`), już na pierwszym marszu: jednostka kończy na `[130,60]` z 0 ruchu i planem marszu do `[131,60]`, a fixture oczekuje `[131,60]` bez planu.

## Przyczyna (hipoteza z dispatchu potwierdzona)

Sonda (tymczasowy test, cofnięty przez kopię pliku) na grze testowej, rząd 60: `128` Pustynia, `129` Równina, `130` Pustynia, `131` Równina; heksy 128-137 bez lasu, wzgórz i gór. Pustynia kosztuje 2 (`gra/data/terrain-movement.json`, `terrainMoveCost` w `gra/src/units/setup.ts:639-657` @07d2fbd72). Marsz 128 do 131 to więc 1 + 2 + 1 = 4 punkty, a jednostka ma 3. Przed tematem sesja rzutowała pustynię na Równinę i koszt wynosił 3. To fixture z D2 zakłada dawny teren; port zachowuje się jak web.

## Poprawka

`save_with` zamienia w zapisie testowym pustynie (`/playable/state/map/tiles`) na równiny. Ten sam zabieg jest już w `map_click.rs` i `map_ui_tests.rs::without_deserts`. `testdata/next-army.json` nie zmienia się, więc `main.nextArmy.test.mjs` czyta te same stany.

## Pomiar PO

| Bramka (Rust 1.100.1) | Wynik |
|---|---|
| `gpu3d::arrival`, 3 biegi | 4 passed, 0 failed (każdy) |
| Mutacja produkcyjna (`Arrival::release` gubi jednostkę, która doszła) | test czerwony (1 failed); plik przywrócony z kopii |
| src-tauri `--features gpu3d`, `REQUIRE_GPU=1`, `--test-threads=1` | 388 passed, 0 failed, 12 ignored |
| src-tauri, cechy domyślne | 85 passed, 0 failed, 0 ignored |
| silnik, pełne `cargo test --locked --no-fail-fast`, `CARGO_BUILD_JOBS=1` | 5846 passed, 0 failed, 8 ignored (z `bridge_contract`) |
| client, `cargo test --locked --no-fail-fast` | 293 passed, 0 failed |
| `cargo fmt --check`: silnik, client, src-tauri | rc 0 |
| `cargo clippy --locked --all-targets -D warnings`: silnik, client, src-tauri (z `gpu3d` i bez) | rc 0 |
| `generate.py --check`, `test_generate.py` | zgodne; 7 OK |
| frontend `node --test` | `main.nextArmy` 8/8, `main.mapState` 22 i 1 pominięty, `main.cityPanel` 26/26, `renderPayload` 5/5, `main.cameraFocus` 11/11 |
| KOD-EN (polecenie z dispatchu) | 0 trafień, 14 ostrzeżeń nieblokujących, rc 0 |
| `git diff --check cfc5afdeb HEAD` | rc 0 |

## Zakres i kod z wip

- Zakres wobec scalonego wip `cfc5afdeb`: 106 plików, w tym raporty tematu; spoza rund 1-4 nic poza `arrival.rs` i tym raportem.
- Kod produkcyjny z wip od `e5fad4d3f` (postęp generacji mapy, próg odległości miast-państw w `first_city.rs`, okno 3D w src-tauri) nie zakłada 4 terenów. `check_can_found` czyta teren generatora (8 wariantów, góry odrzucane).
- Rozmiaru `render_session` 168x120 nie mierzyłem ponownie. Ostatni pomiar (FC r4): 329 436 B przed, 339 983 B po, limit 500 000 B. Scalenie nie zmienia `render_frame.rs`.

TESTY: jak w tabelach wyżej. Katalog `.target` worktree usunięty po bramkach.
BLOKADY: brak
RUNDY: 5/10
NASTĘPNY KROK: Evaluator, potem Final Control, push -fc przez kierownika działu i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
