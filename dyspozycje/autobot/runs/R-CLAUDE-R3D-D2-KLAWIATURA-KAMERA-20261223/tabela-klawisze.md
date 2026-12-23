# Klawisze kamery: web → port (R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223)

Web: `gra/src` @07d2fbd72. Port, skróty nazw: `input.js` = `src-tauri/frontend-v2/public/map3d/input.js`,
`gpu3d/…` = `src-tauri/src/gpu3d/…`, `renderer/camera.rs` = `rust-port/renderer/src/camera.rs`.
Testy: „sesja” = `map3dInput.test.mjs` (zdarzenie DOM → payload) + `page_keys_pan_the_camera_like_the_web`
(ten sam payload z `map3d-input.json` → `parse_input` → `CameraRig` → ruch w liczbach).

## Kamera mapy świata: ruch ciągły

Droga w porcie: `input.js:39, 41` → `gpu3d/camera.rs:139-140` → `renderer/camera.rs:363,371` → `gpu3d/runtime.rs:805` → `renderer/camera.rs:436`.

| Klawisz / warunek | Web | Port | Wynik |
|---|---|---|---|
| `W`, `↑` → −Z | camera.ts:278 | renderer/camera.rs:441 | zgodne (sesja) |
| `S`, `↓` → +Z | camera.ts:279 | renderer/camera.rs:444 | zgodne (sesja) |
| `A`, `←` → −X | camera.ts:280 | renderer/camera.rs:447 | zgodne (sesja) |
| `D`, `→` → +X | camera.ts:281 | renderer/camera.rs:450 | zgodne (sesja) |
| Prędkość `0.3 · (dist / 30)` na klatkę | camera.ts:276, main.ts:2200 | renderer/camera.rs:88, 438 | zgodne (sesja: dist 22 i 60) |
| Czas klatki | camera.ts:275-289: stały krok na klatkę | renderer/camera.rs:426: `min(dt, 0.1) · 60` | różnica świadoma, wcześniejsza decyzja P4-11 Q2; przy 60 FPS równe. Bez zmian |
| Kilka klawiszy: skos bez normalizacji, przeciwne się znoszą, `W`+`↑` = jedna prędkość | camera.ts:276-281 | renderer/camera.rs:436-452 | zgodne (sesja) |
| Wielkość liter, Shift, Caps Lock | camera.ts:222-223 (`toLowerCase`) | renderer/camera.rs:363, 371 | zgodne (sesja: `D` wciśnięte, `d` puszczone) |
| Ctrl / Alt / Meta nie blokują (Ctrl+S też przesuwa) | camera.ts:222 (brak warunku) | input.js:39 (brak warunku) | zgodne (sesja: Ctrl+S) |
| Powtórzenia `keydown` | camera.ts:222 (brak warunku `repeat`) | input.js:39 | **poprawione**: port gubił powtórzenia, więc klawisz trzymany przez start nowej gry albo koniec bitwy przestawał działać |
| Utrata fokusu okna | camera.ts:212: `blur` kasuje tylko kursor, klawisze zostają | gpu3d/camera.rs:144 | **poprawione**: port zwalniał klawisze |
| Klawisz puszczony nad panelem HTML | camera.ts:231 (`keyup` na `window`, jedna strona) | gpu3d/mod.rs:587, 623; gpu3d/camera.rs:174 | **dostosowane**: panele są w oknie `main`, więc `keyup` nie dociera do okna 3D. Przejęcie fokusu przez `main` zwalnia klawisze. Różnica resztkowa: ruch kończy się przy przejściu do panelu, a nie przy puszczeniu klawisza |
| Otwarty panel miasta: `←` `→` zmieniają miasto i nie przesuwają mapy | cityUxFrame.ts:131-146 (capture + `stopImmediatePropagation`) | gpu3d/camera.rs:274, 292 | **poprawione**: port przesuwał mapę |
| Otwarty panel miasta: `W A S D`, `↑` `↓` działają | cityUxFrame.ts:134-144 | gpu3d/camera.rs:292 | zgodne (test `city_panel_takes_the_left_right_arrows`) |
| Inne panele, menu, pauza | brak blokady: camera.ts:230, main.ts:44285 | brak blokady: gpu3d/runtime.rs:805 | zgodne, gdy fokus ma okno 3D; gdy fokus ma `main` → kandydat 1 |
| Pole tekstowe | brak blokady: camera.ts:222 | okno 3D nie ma pól tekstowych (`map3d/index.html`) | nie dotyczy okna 3D; w `main` → kandydat 1 |
| Otwarta bitwa: mapa świata stoi | main.ts:44285 | gpu3d/runtime.rs:805, gpu3d/battle.rs:260 | zgodne |
| Bitwa: klawisz trzymany od przed bitwy, puszczony w jej trakcie | camera.ts:223 | gpu3d/battle.rs:260 (`KeyUp` przechodzi) | zgodne (test w `runtime.rs`) |
| Bitwa: klawisz wciśnięty w jej trakcie i trzymany po niej | camera.ts:222 | gpu3d/battle.rs:260, input.js:39 | **poprawione** przez powtórzenia: ruch wraca z następnym powtórzeniem. Reszta → kandydat 2 |
| Nowa gra: kamera od nowa, bez klawiszy | main.ts:44867-44868 | gpu3d/camera.rs:225 | zgodne (test `held_key_pans_again_in_a_new_session_from_its_repeat`) |
| Zoom z klawiatury (`+` `-` `PageUp`), obrót (`Q` `E`), `Home` | brak: camera.ts:275-289 | brak: renderer/camera.rs:436 | zgodne, port nie ma dodatkowych skrótów (sesja) |

## Kamera mapy świata: klawisze, które robią skok

| Klawisz | Web | Port | Wynik |
|---|---|---|---|
| Spacja: następna jednostka + skok | main.ts:43931-43938, 7308, 7108 | frontend-v2/src/controller/cameraFocus.ts:140 | logika jest, niezamontowana (D2-21); okno 3D nie obsługuje spacji → kandydat 3 |
| Esc: zamknięcie panelu miasta + powrót kamery | main.ts:43910-43929, 6602 | `restoreFocus`: gpu3d/camera.rs, wyzwalacz `onCityPanelClose` (D2-21) | jak wyżej → kandydat 3 (Esc w oknie 3D tylko odznacza jednostkę, runtime.rs:639) |
| `←` `→` `,` `.` w panelu miasta: inne miasto + skok | cityUxFrame.ts:134-144, main.ts:9144 | `onCityPanelOpen` (D2-21) | → kandydat 3 |
| `N`: koniec tury, na starcie tury skok do zaznaczonej jednostki | main.ts:44026-44036, 7133 | `onTurnStart` (D2-21) | → kandydat 3 |

## Kamera bitwy

| Klawisz | Web | Port | Wynik |
|---|---|---|---|
| `W A S D`, strzałki: przesuw 14 px na klatkę, granice pola | battle/battleScene.ts:10815-10865 | brak; `BattleCamera` stoi (gpu3d/battle.rs:212) | różnica → kandydat 4 |
| `+` `=` / `-` `_`: zoom ×0,88 / ÷0,88 | battle/battleScene.ts:10802-10811 | brak | różnica → kandydat 4 |
| `battle/manualBattle.ts:402-424` | klasa nieużywana w grze (importuje ją tylko README) | brak | nie dotyczy |

## Kandydaci (poza allowlistą)

1. Klawisze kamery przy fokusie w oknie `main`: web przesuwa mapę niezależnie od tego, który element strony ma fokus.
   Port wymaga nadawcy klawiszy w froncie `main` i dopuszczenia ich w `parse_input`.
2. `world_input_allowed` powinno przepuszczać `KeyDown` podczas bitwy (web zapamiętuje klawisz od razu; różnica to jedno
   powtórzenie klawisza, a przy dwóch klawiszach naraz system powtarza tylko ostatni). Blokuje to test
   `open_battle_freezes_the_world_camera` w `runtime.rs:1153-1192`, który zapisuje obecne zachowanie; plik był zajęty.
3. Klawisze skoku wciśnięte w oknie 3D trzeba przekazać do logiki gry (`runtime.rs` albo front `main`), po montażu D2-21.
4. Sterowanie kamerą bitwy z klawiatury (`rust-port/renderer`, `runtime.rs`), pasuje do D2-8 BITWA-F.
