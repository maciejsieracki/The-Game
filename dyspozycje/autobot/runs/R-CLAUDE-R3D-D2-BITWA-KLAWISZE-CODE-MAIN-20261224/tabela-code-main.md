# Klawisze wysyłane z okna `main` i przeciąganie mapy pod bitwą (D2-60)

Web: pin `07d2fbd72`; `bS` = `gra/src/battle/battleScene.ts`, `cam` = `gra/src/render/camera.ts`, `main` = `gra/src/main.ts`.
Port PRZED: `3bee9de9c4`. Port PO: commit tego tematu. `cK` = `src-tauri/frontend-v2/src/controller/cameraKeys.ts`, `mW` = `controller/mapWindowKeys.ts`, `c.rs` = `src-tauri/src/gpu3d/camera.rs`.
Web to jedna strona: wszystkie słuchacze niżej są na `window` (`cam:230-231`, `bS:3502-3512`), więc działają niezależnie od tego, który element ma fokus.

## Kamera i bitwa

| Klawisz z `main` | Web (linia, pole) | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Przesuw mapy: w, a, s, d, strzałki | `cam:222-223`, `:278-281`, `key` | sam `key` | `key` i `code` (`cK` `sendKey`); mapa czyta `key` | ZROBIONE (bez zmian na mapie) |
| Przesuw bitwy: fizyczne W, A, S, D | `bS:10814-10834`, `code` | litery `key`: na AZERTY, cyrylicy i Dvoraku zły klawisz albo nic | `code` | ZROBIONE |
| Fizyczne W, A, S, D z inną literą (AZERTY `z`, `q`; `ц`, `ф`, `ы`, `в`; `ą`, `ś` z AltGr) | bitwa jedzie, mapa stoi | niewysyłane | wysyłane, Rust przyjmuje po `code` (`c.rs` `is_main_key`) | ZROBIONE |
| Litera przesuwu mapy na innym klawiszu (AZERTY `w` na fizycznym Z) | mapa jedzie, bitwa stoi | bitwa też jechała | mapa jedzie, bitwa stoi | ZROBIONE |
| Strzałki bloku numerycznego | mapa jedzie (`key`), bitwa stoi (`code` = `Numpad4`…) | bitwa jechała | jak web | ZROBIONE |
| Zoom bitwy `+ = Add`, `- _ Subtract` | `bS:10802-10811`, `key`, tylko wciśnięcie | niewysyłane | wysyłane | ZROBIONE |
| Zoom bitwy w polu tekstowym | `bS:10802` nie sprawdza pola: pisanie `-` oddala bitwę | brak | nie wysyła | RÓŻNICA: wymaga jej kryterium 4 (pola tekstowe w `main` nie sterują kamerą) |
| V, tempo | `bS:10869-10878`, `code === 'KeyV'` albo `key`; nie z Ctrl/Meta/Alt, nie w polu | niewysyłane | `battleKey` | ZROBIONE |
| H, paski; P, pauza | `bS:10887-10899`, `:10914-10920`, `key`; j.w. | niewysyłane | `battleKey` | ZROBIONE |
| Klawisz z dwiema rolami (Neo, Workman, Colemak-DH) | każdy słuchacz osobno | jedna rola albo żadna | obie role | ZROBIONE |
| Puszczenie po zmianie znaku (układ, AltGr) | `cam:223` usuwa tylko znak z `keyup`, mapa jedzie dalej | puszczenie mogło nie wyjść z `main` | wychodzi (`cK` `held` po fizycznym klawiszu) | RÓŻNICA jak w D2-37 (kryterium: nic nie zostaje wciśnięte); pole `webMap` |
| Pole tekstowe | mapa: bez kontroli (`cam:222`); bitwa: `isEditableTarget`, `bS:20746` | nie wysyła | nie wysyła; puszczenie klawisza trzymanego wcześniej wychodzi | ZROBIONE (kryterium 4) |
| Zdarzenie bez `code` | bitwa nie przesuwa | po `key` | po `key` | RÓŻNICA przyjęta w D2-37 |
| Domyślna akcja (przewijanie) | bitwa: `preventDefault` (`bS:10825`), mapa: nie | nie blokuje | nie blokuje: `main` nie wie w tym miejscu o bitwie, a `main.ts` jest poza listą | RÓŻNICA: strzałki przewijają panel `main`, który ma fokus |
| Lewo/prawo przy otwartym panelu miasta | `ui/cityUxFrame.ts:131-146`, capture i `stopImmediatePropagation`: ani mapa, ani bitwa | jak web (ta sama ramka w `main`) | bez zmian | ZROBIONE; droga z okna 3D to D2-40 |
| I, M, Ctrl+M, R, spacja (rozkazy), Escape (marsz-atak) bitwy | `bS:10901`, `:10936`, `:11715`, `:17406`, `:17423` | brak | brak | BRAK ŹRÓDŁA (funkcji bitwy nie ma w porcie) |

## Klawisze gry

| Klawisz | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Escape, którego nie wziął panel | `main:43908-43929`, `key` | `main` wysyła `keyDown Escape` (`cameraFocus.ts`); w bitwie Rust nic nie robi | bez zmian | ZROBIONE (bez zmian) |
| N | `main:44027-44040`, `code` albo `key` | obsługa w `main` (`mW`), do okna 3D nic; w bitwie silnik odmawia | bez zmian; `n` na fizycznym D (Halmak) wychodzi też jako klawisz bitwy, jak w web | ZROBIONE |
| Spacja | `main:43931-43939` | obsługa w `main` (`cameraFocus.ts`), do Rust idzie skok kamery | bez zmian | ZROBIONE (bez zmian) |
| 1, 2, Enter, strzałki okna wyboru | `ui/cityUnitPick.ts:241-260` | obsługa w `main` | bez zmian | ZROBIONE (bez zmian) |
| Klawisz okna 3D odtworzony w `main` (`map3d://key`) | jedno zdarzenie | `w` na fizycznym N wracał do Rust drugi raz | nie wraca (`markReplayed`) | ZROBIONE: bez tego klawisz działałby podwójnie |

## Lista zamknięta (`parse_input` → `is_main_key`)

Od `main` przechodzi: skok kamery, Escape (wciśnięcie), wciśnięcie i puszczenie w/a/s/d/strzałek po `key` albo `KeyW/A/S/D` po `code`, wciśnięcie klawisza zoomu, `battleKey` z V, H, P lub `KeyV`. Odrzucone: każdy inny klawisz (`q`, `n`, spacja, Enter, F9, `KeyQ`, `KeyN`, `battleKey` z `i`, `m`, `w`), puszczenie zoomu, mysz, kółko, `focus`, rozmiar, DPI i każde inne okno. Test: `main_window_input_is_a_closed_list`.

## Przeciąganie mapy pod bitwą

Web: naciśnięcie przyjmuje canvas mapy (`cam:226`), ruch i puszczenie `window` (`cam:227-228`). Nakładka bitwy przykrywa canvas (`bS:2815-2826`), ale nie zatrzymuje zdarzeń. `_onMouseMove` sam przesuwa kamerę (`cam:175-206`); bitwa wyłącza tylko `camCtrl.update()` (klawisze i krawędź, `main:44285`). Kamery mapy nikt po bitwie nie cofa.

| Gest | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| Zaczęty na mapie, bitwa się otwiera | mapa jedzie dalej z ruchem | kończył się w pierwszej klatce bitwy (`runtime.rs` `tick_frame`) | jedzie dalej (`battle.rs` `world_input_allowed`) | ZROBIONE |
| Puszczenie w bitwie | kończy | bez znaczenia | kończy | ZROBIONE |
| Puszczenie po bitwie, dwie bitwy w jednym geście | trwa do puszczenia | nie trwał | trwa | ZROBIONE |
| Naciśnięcie na mapie, próg 6 px przekroczony dopiero w bitwie | jedzie | stała | jedzie | ZROBIONE |
| Kamera bitwy | nie rusza się (`panning` tylko z jej canvasu, `bS:12165`) | nie rusza się | nie rusza się | ZROBIONE |
| Nowe naciśnięcie w bitwie, kółko w bitwie | nie dochodzą do mapy | nie dochodzą | nie dochodzą | ZROBIONE |
| Puszczenie w bitwie poniżej 6 px | nie jest kliknięciem mapy (canvas przykryty) | nie jest | nie jest | ZROBIONE |
| `blur`, kursor poza oknem, puszczenie poza oknem | przeciąganie trwa do `mouseup` | j.w. | j.w. | ZROBIONE; dostarczenie zdarzenia przez webview NIE_ZMIERZONO |
| `pointercancel` | brak obsługi | kończy | kończy | RÓŻNICA przyjęta w D2-38 |
| Drugi przycisk wciśnięty i puszczony w trakcie | `mouseup` dowolnego przycisku kończy | trwa do puszczenia ostatniego (`pointerup`) | bez zmian | RÓŻNICA: była też na samej mapie; `input.js` słucha `pointer*`, nie `mouse*`. Do osobnego tematu |

Liczby `map` w `map-drag.json` pochodzą z prawdziwego `CameraController` z pinu; w Chromium 159 (prawdziwa kamera, nakładka o układzie z web, zdarzenia CDP): 316 kroków, 160 zaufanych zdarzeń myszy, 0 różnic, pominięte 2 przypadki `pointercancel` (`chromium-web-drag.cjs`).
