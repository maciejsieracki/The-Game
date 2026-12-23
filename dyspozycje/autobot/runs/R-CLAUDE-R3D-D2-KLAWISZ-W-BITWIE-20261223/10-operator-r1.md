# OPERATOR R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZ-W-BITWIE-20261223
GOAL: klawisz kamery naciśnięty w trakcie bitwy i trzymany po jej końcu rusza mapą od pierwszej klatki po zamknięciu bitwy, tak jak w web, a w trakcie bitwy mapa świata stoi.

## ZMIANY/COMMIT

Commit kodu: `45ad0ea4f6daa2c396756193b1a72286e3914d6c` (baza `6670686546`). Ten raport jest w osobnym, następnym commicie.

- `src-tauri/src/gpu3d/battle.rs`: `world_input_allowed` przepuszcza `KeyDown` przy otwartej bitwie. To jedyna zmiana działania. Poprawione komentarze i testy.
- `src-tauri/src/gpu3d/runtime.rs`: tylko komentarz `route_cmd` i testy.

## USTALENIA W WEB (pin 07d2fbd72)

- `camera.ts:222-223`, `:230-231`: `keydown` dodaje klawisz do zbioru, `keyup` go usuwa. Nasłuch jest na `window`, bez warunku na bitwę.
- `main.ts:44285`: bitwa wstrzymuje tylko `camCtrl.update()`, czyli ruch, a nie zapamiętywanie klawiszy.
- `battleScene.ts:3502-3518`: bitwa ma własne nasłuchy na `window`. Dla WASD i strzałek (`:10814-10834`) woła tylko `preventDefault`, co nie zatrzymuje innych nasłuchów. Klawisze bitwy nie wołają `stopPropagation` ani `stopImmediatePropagation`; wszystkie wywołania `stopPropagation` w tym pliku dotyczą kliknięć i wskaźnika.
- Jedyne zatrzymanie klawisza kamery: strzałki w lewo i w prawo przy otwartym panelu miasta (`cityUxFrame.ts:131-146`). Port już to robi w `CameraRig::apply` i działa to także w trakcie bitwy.
- Esc w trakcie bitwy nie kasuje zaznaczenia: `dismissPlayerUnitSelectionIfAny` (`main.ts:7138-7139`) wymaga `isWorldMapUnitMode()`, które przy bitwie zwraca `false` (`:6742`). Port zachowuje się tak samo (`map_input` kończy się od razu przy otwartej bitwie), bez zmian.

## KRYTERIA KOŃCA

| Nr | Wynik | Dowód |
|---|---|---|
| 1 | PRAWDA | `key_pressed_once_in_a_battle_pans_from_the_first_frame_after_it`: dokładnie jedno `KeyDown`, wysłane w trakcie bitwy, bez powtórzeń; pierwszy `tick_camera` po bitwie przesuwa kamerę o 0,3 w dobrym kierunku. Sprawdzone 8 klawiszy (WASD i strzałki). |
| 2 | PRAWDA | Ten sam test: 30 klatek w trakcie bitwy, cel i odległość bez zmian, brak przerysowania. |
| 3 | PRAWDA | Ten sam test, wariant z `KeyUp` w trakcie bitwy: po bitwie kamera stoi. |
| 4 | PRAWDA | Nowy test `open_battle_keeps_mouse_and_escape_off_the_world`: przycisk, ruch myszy, kółko i Esc przy otwartej bitwie nie zmieniają kamery ani zaznaczenia w silniku. |
| 5 | PRAWDA | Opis zmian niżej; żaden test nie został usunięty ani wyłączony. |
| 6 | PRAWDA | Mutacje i bramki niżej. |

Zmiany w istniejących testach:

- `world_input_is_gated_while_a_battle_is_open`: asercja dla `KeyDown` w bitwie odwrócona, bo `camera.ts:222` nie ma warunku na bitwę. Asercja dla kółka bez zmian.
- `open_battle_freezes_the_world_camera`: dodane `KeyUp` dla `ArrowLeft` przed drugą częścią. Test naciskał ten klawisz w bitwie i nigdy go nie zwalniał, a w web taki klawisz przesuwałby mapę po bitwie (`camera.ts:222-223`). Asercje bez zmian.
- `key_held_through_the_end_of_a_battle_pans_again`: tylko komentarz, bo ruch nie czeka już na powtórzenie klawisza.

## TESTY

| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --features gpu3d --lib` | 110 zielonych, 0 czerwonych, 1 pominięty | 112 zielonych, 0 czerwonych, 1 pominięty |
| `cargo clippy --features gpu3d --all-targets` | nie mierzono | kod 0, tylko znane ostrzeżenie `incompatible_msrv` |
| `cargo clippy` bez cechy `gpu3d` | nie mierzono | kod 0, to samo ostrzeżenie |
| `cargo fmt --check` | nie mierzono | czysto |
| `git diff --check` | nie mierzono | czysto |

Po przebiegu PO zmienił się tylko numer linii w jednym komentarzu testu (`camera.ts:278-281`). Po tej zmianie powtórzyłem jedynie `cargo fmt --check`.

Mutacje (filtr `gpu3d::`, pliki przywracane z kopii):

| Mutacja | Wynik |
|---|---|
| Cofnięta poprawka (`KeyDown` odrzucany w bitwie) | czerwone: nowy test klawisza i `world_input_is_gated_while_a_battle_is_open` |
| Razem: `map_input` bez warunku na bitwę i `tick_camera` bez warunku na bitwę | 4 czerwone; test Esc pada na skasowanym zaznaczeniu, test klawisza na ruchu w trakcie bitwy |
| Razem: mysz i kółko przepuszczone, `KeyUp` odrzucany | 4 czerwone; test myszy pada na kółku, test klawisza na ruchu po zwolnieniu |

`open_battle_keeps_mouse_and_escape_off_the_world` przechodzi także bez poprawki. Pilnuje kryterium 4, a nie samej poprawki.

## UWAGI

- Zamknięcie bitwy w oknie następuje przy odświeżeniu stanu (`reload_world`), które w pętli wypada po `tick_camera`. Klatka z odświeżeniem pokazuje więc mapę w starym miejscu, a ruch zaczyna się w następnym obiegu pętli. Wynika to z kolejności w kodzie; nie mierzyłem tego w działającym oknie.
- Test klawisza podaje stan bitwy do `route_cmd` i `tick_camera` jako parametr, tak jak wymaga kryterium 1. Nie przechodzi przez pełną pętlę okna.
- NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
