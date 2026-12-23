# Raport Obrony, runda 2

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-SKOKU-OKNO-3D-20261223 (D2-28)
GOAL: spacja, Esc i N naciśnięte w oknie mapy 3D dają ten sam skutek co w web i co ten sam klawisz w oknie main; w tej rundzie: gałąź przebazowana na aktualny wip bez utraty zmian żadnej ze stron.

Gałąź stoi na `17bc92f79`, jedyny konflikt był w komentarzu, wszystkie bramki na nowej bazie są zielone. Zachowanie tematu się nie zmieniło.

## ZMIANY/COMMIT

- `git rebase 17bc92f79b5288ea518e53235c79e4d1ef26f97c`: 6 commitów, `3010a69617` → `bad63c2bce`. `git merge-base HEAD 17bc92f79` = `17bc92f79b5288ea518e53235c79e4d1ef26f97c`.
- `5f469fb523cfab01da45494183129f817d1b9e7a`: jeden nowy test w `window_keys.rs` i poprawione numery linii w `tabela-klawisze-skoku.md`. Kod produkcyjny bez zmian.
- Ten raport jest w osobnym commicie nad nim.

Zakres względem nowej bazy: 18 plików (z tym raportem 19), wszystkie w allowliście.

### Konflikty

| Miejsce | Strony | Rozwiązanie |
|---|---|---|
| `gpu3d/runtime.rs`, komentarz nad `map_input` (dziś :646-652) | wip (D2-29): w bitwie wejście idzie do kamery bitwy; temat: Esc przysyła main przez `window_keys` | komentarz połączony, oba zdania zostały |

Innych konfliktów nie było; `mod.rs` i reszta `runtime.rs` scaliły się automatycznie. `git range-diff 6ae68425f..3010a6961 17bc92f79..bad63c2bc`: commity 1 i 3-6 identyczne, w commicie 2 różni się tylko ten komentarz i kontekst sąsiedniego testu.

## ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Gałąź przebazowana, konflikt rozwiązany jak wyżej, kryteria 9-11 sprawdzone poniżej, bramki powtórzone.

## KRYTERIA RUNDY 2

| Kryterium | Dowód | Wynik |
|---|---|---|
| 9. Baza i zmiany obu stron | Kod D2-29 jest: `runtime.rs:674` (`battle.camera_input`), `handle_cmd`, `tick_frame`, `mod.rs:35`. Kod tematu jest: `runtime.rs:606,1053` (`publish_key_guards`), `mod.rs:182,395,406`. `battle.rs`, `battle_camera.rs`, `scene.rs`, `plate_pick.rs` są identyczne z wip. Testy D2-27 (`key_pressed_once_in_a_battle_…`, `key_held_through_the_end_…`) i plakietek D2-4 (`plate_pick::tests`, 6) zielone | PRAWDA |
| 10. Klawisze w otwartej bitwie | Esc, spacja, N: `a_battle_stops_every_key_and_a_glide_only_space`, `open_battle_keeps_mouse_and_escape_off_the_world`. Kamera bitwy: 12 testów `battle_camera::tests` i nowy `a_battle_leaves_the_camera_keys_to_the_render_thread` (W A S D, strzałki, + i - z okna 3D przechodzą przez `take` do pętli przy otwartej bitwie). Żaden test nie usunięty: diff względem `17bc92f79` i względem `3010a6961` nie kasuje żadnego `#[test]` ani `test(` | PRAWDA |
| 11. Bramki | tabela niżej | PRAWDA |

Nowy test jest potrzebny, bo testy D2-29 zaczynają się od `LoopCmd::Input`, czyli za miejscem, w którym ten temat rozdziela klawisze.

## TESTY

| Bramka | Runda 1 (stara baza) | Po przebazowaniu |
|---|---|---|
| `cargo test --features gpu3d --lib` (bez filtra) | 127 zaliczonych, 1 pominięty | 149 zaliczonych, 0 błędów, 1 pominięty |
| `cargo clippy --all-targets --features gpu3d` | tylko `incompatible_msrv` | kod 0, bez ostrzeżeń |
| `cargo clippy --all-targets` | tylko `incompatible_msrv` | kod 0, bez ostrzeżeń |
| `cargo fmt --check` | czysto | czysto |
| `node --test` (wszystkie `*.test.mjs` z src i tools) | 268/268 | 309/309 |
| `npx tsc --noEmit` | czysto | czysto |
| `git diff --check` (względem nowej bazy) | czysto | czysto |

Ostrzeżenie `incompatible_msrv` wycisza teraz wip (`src-tauri/src/lib.rs`, D5-17). Samej bazy `17bc92f79` bez tematu nie mierzono osobno.

Mutacje na scalonym kodzie, każda cofnięta przez kopię pliku:

- `take` odrzuca każde wejście w bitwie: 1 czerwony (nowy test);
- `route` bez warunku `battle_open`: 1 czerwony;
- `map_input` bez `battle.camera_input`: 12 czerwonych.

## BLOKADY

Brak. Uwagi:

1. `claude-wip/d2-klik-lewy` (`8fa1194c3c`, D2-34) stoi już na `bad63c2bce` z tej gałęzi. Próbne scalenie z obecnym HEAD: bez konfliktu. Kolejne przebazowanie D2-28 rozjechałoby historię obu gałęzi, więc dalsze zmiany lepiej dokładać commitami.
2. NIE_ZMIERZONO: natywne okno Tauri. Uwagi 2 i 3 z `13-final-control-r1.md` bez zmian.

RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
