STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.
ZMIANY/COMMIT: oceniany `25a680d3aed6db2ee1057d7f6bcaae41f86728cc` wobec scalonego wip `cfc5afdeb`. Evaluator nie zmienił kodu i nie commitował; dodał tylko ten raport. Worktree oceny (i pomocniczy na bazie) oraz katalog `.target` usunięte.

## Wynik

Wszystkie kryteria końca i poprawka rundy 5 potwierdzone własnym pomiarem. Liczby z raportu Operatora (26) zgadzają się z moimi. Jedno drobne ustalenie: nieaktualny komentarz w kodzie z wip (tylko opis, zachowanie bez zmian).

## Ustalenia do naprawy

1. `src-tauri/src/gpu3d/battle_layer.rs:407-408`: komentarz przyszły z wip (D2-52C) mówi "No battle of the port lies in mountains (...): the map of the engine has none (`hex_terrain`)". Po scaleniu oba człony są nieprawdziwe: mapa sesji ma Góry (8 terenów), a funkcję `hex_terrain` ten temat usunął (na `cfc5afdeb` istniała w `siege_battle_apply.rs:826` i zwracała 4 tereny). Dopisek rundy 2 (pkt 3) wymaga poprawienia takich opisów w nowym kodzie z wip. Kod jest poprawny: jedyną bitwą w oknie jest szturm miasta (`ActiveSiegeBattle`), a miasto nie stoi na górach, więc `combat_name_of(Some(kind), false)` zostaje. Oczekiwana poprawka: sam komentarz, np. "No battle of the port lies in mountains (`presetForWorldTerrain`, base "gory"): the only battle is a city storm, and no city stands on mountains (`canFoundCity`)."

## Zakres

- `git merge-base HEAD cfc5afdeb` = `cfc5afdeb`. `git diff --stat cfc5afdeb HEAD`: 107 plików (105 z rund 1-4 i scaleń oraz raporty, do tego `arrival.rs` i raport 26), wszystkie na allowliście z dopiskami albo istniejące testy używające zmienionego typu. `gra/`, `mapgen/`, frontend: bez zmian.
- Runda 5 (`829275596..25a680d3a`): tylko `src-tauri/src/gpu3d/arrival.rs` (moduł testów `march_tests`, 9 linii dodanych, 1 usunięta) i raport 26. Asercje, fixture i kod produkcyjny bez zmian.
- Diff kodu produkcyjnego przeczytany: odwzorowania terenu wymieniają wszystkie 8 wariantów bez ramienia `_ =>`; `_ =>` w `ai_turn_core.rs` i `playable.rs:strip_forest_improvements` nie dotyczy terenu.
- Kod produkcyjny z wip od `e5fad4d3f` przeszukany pod kątem terenu: poza ustaleniem 1 nic nie zakłada 4 terenów.

## Poprawka rundy 5

| Sprawdzenie (`--features gpu3d --lib gpu3d::arrival`) | Wynik |
|---|---|
| `arrival.rs` sprzed poprawki (`829275596`) | 3 ok, 1 FAILED (`a_finished_march_names_its_unit_once`, `arrival.rs:524`): jednostka staje na `[130,60]` z planem do `[131,60]` |
| Po poprawce, 3 biegi | za każdym razem 4 ok |
| Mutacja produkcyjna (`release` gubi jednostkę, która doszła) | 3 ok, 1 FAILED; plik przywrócony z kopii |

Hipoteza potwierdzona: fixture zakładał dawny teren; pustynia kosztuje 2 (`terrain-movement.json` i `terrainMoveCost` w pinie).

## Kryteria końca

| Nr | Wynik | Pomiar własny |
|---|---|---|
| 1 | PRAWDA | `session_map_keeps_every_generator_terrain_and_forest` zielony (4 typy świata × 2 seedy, każdy kafel) |
| 2 | PRAWDA | `web-terrain8.json` wygenerowany ponownie z uruchomionego pinu: identyczny bajt w bajt; testy kosztu, marszu i startów zielone |
| 3 | PRAWDA | `git grep` po konsumentach w silniku, client i src-tauri i diff produkcyjny; nie znalazłem miejsca bez obsługi 8 terenów (poza opisem z ustalenia 1) |
| 4 | PRAWDA | `new_save_round_trips_...` i `save_from_before_the_change_loads_...` zielone (stary zapis, 40 kafli, 6 lasów). Lista utraconych informacji w raporcie 10 |
| 5 | PRAWDA | mutacje niżej |
| 6 | PRAWDA | `p6_d4_genopts_session` i mapy złote zielone w pełnym biegu; `mapgen/` bez zmian wobec wip |
| 7 | PRAWDA | 168x120, seed 13732: na `cfc5afdeb` 329 436 B, po zmianie 339 983 B, limit 500 000 B |
| 8 | PRAWDA | sekcja TESTY; 0 porażek |

Mutacje silnika (`--test suite_g04 p6_d4_terrain8_state`, kontrola 14/14, każda osobno, plik przywrócony z kopii):

| Mutacja | Wynik |
|---|---|
| Góry rzutowane na Wzgórza | 13 ok, 1 FAILED |
| Góry przejezdne w `is_passable` | 12 ok, 2 FAILED |
| "Forest" wczytany bez nakładki | 13 ok, 1 FAILED |
| Koniec wycinki ustawia Równinę | 13 ok, 1 FAILED |

Dopiski: `web.json` podświetlenia budowy wygenerowany ponownie z pinu, identyczny bajt w bajt (różnica glinianki i owiec to nakładki złóż, D4-21); `bridge_contract` 66/66; `r3d_ruch_sciezka_kontrakt` zielony.

TESTY (świeży worktree, Rust 1.100.1):

| Bramka | Wynik |
|---|---|
| Silnik, `cargo test --locked --no-fail-fast`, `CARGO_BUILD_JOBS=1` | 5846 ok, 0 porażek, 8 ignorowanych |
| Client, `cargo test --locked --no-fail-fast` | 293 ok, 0 porażek |
| src-tauri `--features gpu3d`, `REQUIRE_GPU=1`, `--test-threads=1` | 388 ok, 0 porażek, 12 ignorowanych |
| src-tauri, cechy domyślne | 85 ok, 0 porażek |
| `cargo fmt --check`: silnik, client, src-tauri | rc 0 |
| clippy `--locked --all-targets -D warnings`: silnik, client, src-tauri z `gpu3d` i bez | rc 0 |
| `generate.py --check`, `test_generate.py` | zgodne; 7 OK |
| frontend `node --test` | `nextArmy` 8/8, `mapState` 22 i 1 pominięty, `cityPanel` 26/26, `cameraFocus` 11/11, `session-render` 3/3, `renderPayload` 5/5 |
| KOD-EN (polecenie z dispatchu) | 0 trafień, 14 ostrzeżeń nieblokujących, rc 0 |
| `git diff --check cfc5afdeb HEAD` | rc 0 |

## Uwagi, bez wymaganej poprawki

1. `render_frame.rs:353-356`: opis luki `overlays.buildHighlight` nadal mówi o `hexClearingStates = {}` i braku wycinki lasu w stanie; to zdanie z wip, nie dotyczy terenu (znane z rund 3 i 4).
2. `origin/rust-port-wip/civ3-claude-20261220` jest już na `8634842ed7`, 308 commitów za bazą oceny. `git merge-tree` pokazuje konflikty tylko w `rust-port/engine/tests/suites/*` (wynik `generate.py`); w nowych liniach nie ma nowych użyć `PlayableTerrain` / `TerrainDto`. Bramki mierzyłem na `25a680d3a`, nie na scaleniu z nowszym wip.

NIE_ZMIERZONO: kompilacja `renderer/tools/web_compare/engine_inputs` i testy crate'a renderer (nie importują zmienionych typów, temat ich nie zmienia), rozmiar `render_session` dla Wysp. Natywnej aplikacji nie uruchamiano.

BLOKADY: brak
RUNDY: 5/10
NASTĘPNY KROK: Obrona (ustalenie 1, sam komentarz), potem Final Control, push -fc przez kierownika działu i integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
