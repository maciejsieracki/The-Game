# FINAL CONTROL R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223
GOAL: Klawisz kamery naciśnięty w trakcie bitwy i trzymany po jej końcu rusza mapą od pierwszej klatki po zamknięciu bitwy, tak jak w web, a w trakcie bitwy mapa świata stoi.

ZMIANY/COMMIT: oceniany stan dfdf106dd0b68816d6f14f52d2df81008d1a2908. Merge-base z commitem dispatchu = 667068654 (jego rodzic to baza 4c4144480 z dispatchu). Zmienione pliki: `src-tauri/src/gpu3d/battle.rs`, `src-tauri/src/gpu3d/runtime.rs` i `10-operator-r1.md` w katalogu tematu. Zakres zgodny z allowlistą. W runtime.rs zmienił się tylko komentarz `route_cmd` i testy. Zmiana zachowania to jedna linia: `WindowInput::KeyDown { .. }` na liście `world_input_allowed`. FC nie zmieniał kodu i nie commitował.

## Zarzuty
Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca
Dispatch ma jedną rundę, bez dopisków. Pomiary w świeżym worktree na dfdf106dd.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Jedno KeyDown w bitwie, bez powtórzeń: ruch w pierwszej klatce, przez route_cmd i tick_camera | `cargo test --features gpu3d --lib`: `key_pressed_once_in_a_battle_pans_from_the_first_frame_after_it` ok. Przeczytany kod testu: dokładnie jedno KeyDown z `battle_open = true`, 30 klatek bitwy, potem jeden `tick_camera` i oczekiwane przesunięcie 0,3; 8 klawiszy | spełnione |
| 2. W bitwie cel i odległość kamery bez zmian mimo klawiszy | Ten sam test: `focus_state()` równe początkowemu w każdej z 30 klatek, plan `Present`. Dodatkowo `open_battle_freezes_the_world_camera` ok | spełnione |
| 3. Klawisz naciśnięty i zwolniony w bitwie: kamera stoi | Ten sam test, wariant `released = true` dla 8 klawiszy: ok | spełnione |
| 4. Mysz, kółko i klawisze gry nie działają na świat w bitwie | `open_battle_keeps_mouse_and_escape_off_the_world` ok (przycisk, ruch, kółko, Esc; kamera i zaznaczenie bez zmian). `map_input` wraca od razu przy otwartej bitwie. Web: `main.ts:6742` (mapa nieinteraktywna), `:7138-7139` (Esc nie odznacza) | spełnione |
| 5. Stare testy zmienione tylko w części o KeyDown, żaden nie wyłączony ani usunięty | `git diff 667068654 HEAD`: w battle.rs jedna asercja odwrócona z odwołaniem do `camera.ts:222` i poprawiony komentarz; w runtime.rs dodane KeyUp z odwołaniem do `camera.ts:222-223`. Dodane 2 `#[test]`, usuniętych 0, nowych `#[ignore]` 0 | spełnione |
| 6a. Nowe testy czerwienieją po cofnięciu poprawki | Mutacja 1 (usunięte `KeyDown` z listy): 110 passed, 2 failed, w tym nowy test z kryterium 1 (battle.rs:500) i zmieniona asercja (battle.rs:409). Mutacja 2 (filtr przepuszcza wszystko): 109 passed, 3 failed, w tym nowy test myszy i Esc (runtime.rs:1785). Patrz uwaga 1 | spełnione |
| 6b. Bramki zielone | `cargo test --features gpu3d --lib`: 112 passed, 0 failed, 1 ignored (`perf_large_map_frame_times`, pomiar na żądanie, nie z tej zmiany). `cargo clippy --features gpu3d --all-targets`: kod 0, tylko znany `incompatible_msrv` w engine/bridge.rs:34. `cargo fmt --check`: 0. `git diff --check`: czysto | spełnione |

Niemierzalne tutaj: zachowanie w natywnym oknie aplikacji, NIE_ZMIERZONO, bo dispatch zakazuje jej uruchamiania. Nie jest to osobne kryterium końca.

## Sprawdzenie z web (pin 07d2fbd72)
- `render/camera.ts:222-223`, `:230-231`: nasłuchy na `window` dodają i usuwają klawisz bez warunku o bitwie.
- `main.ts:44285`: bitwa wstrzymuje tylko `camCtrl.update()`.
- `battle/battleScene.ts:10814-10834`: klawisze kamery bitwy (WASD i strzałki) wołają tylko `preventDefault`; w battleScene.ts nie ma `stopImmediatePropagation`. Klawisz dociera więc do kamery świata.
- Port: `CameraRig::apply` przy KeyDown tylko zapamiętuje klawisz. Odświeżenie tej samej sesji nie tworzy kamery od nowa (`set_map_focus`, ta sama generacja), więc klawisz przetrwa zamknięcie bitwy.

## Uwagi (bez poprawki)
1. Test myszy i Esc nie czerwienieje po samym cofnięciu poprawki, bo pilnuje zachowania, które ma zostać bez zmian (kryterium 4). Czerwienieje po zdjęciu filtra. Test właściwej poprawki czerwienieje po jej cofnięciu.

TESTY: jak w tabeli; `.target` i worktree FC usunięte.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
