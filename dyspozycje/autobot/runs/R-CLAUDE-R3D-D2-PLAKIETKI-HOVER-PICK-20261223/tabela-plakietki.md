# Plakietki miast: najechanie i klik, web a okno 3D

Web: pin `07d2fbd72`, pliki w `gra/src/` (`cities.ts` = `render/cities.ts`). Port: `src-tauri/src/gpu3d/`, stan po Obronie rundy 1.

## Ustalenie główne

Plakietka jest w webie celem **tylko najechania**. Najechanie robi osobny raycast na sprite'y (`cities.ts:692-715`, wołany z `main.ts:32260-32270`). Klik nie pyta o plakietkę: `mouseup` używa `pickMapTarget` (`main.ts:32384`), a ta funkcja sprawdza najpierw model jednostki, potem teren (`main.ts:2184-2191`). Klik w plakietkę daje więc skutek heksa, który widać za nią. Dlatego dla kliku nie dodano nowej funkcji (kryterium 5).

## Tabela

| Sytuacja | Web | Port | Wynik |
|---|---|---|---|
| Najechanie na plakietkę | raycast na `statSprites`, wynik do `statChipHoverCityId`, potem `syncStatChips` (`main.ts:32262-32266`) | PRZED: brak. PO: `runtime.rs:642` → `plate_pick.rs:141` → `scene.rs:310`, `:331` | różnica, poprawiona |
| Obszar trafienia | cały prostokąt sprite'a z przezroczystymi rogami (three r169 `Sprite.raycast`), wysokość w świecie 0,52 × skala grupy (`cityMapStatChip.ts:1117-1122`) | `plate_pick.rs:48`, `:67`, rogi z `SpriteDraw::view_corners`, tych samych, z których powstaje rysowana partia | różnica, poprawiona |
| Zoom | prostokąt w świecie, więc na ekranie maleje z oddaleniem; LOD zmienia tylko rozdzielczość tekstury (`cities.ts:676-682`) | tak samo; plakietka Ostii 404 px przy odległości 7, 91 px przy 26 | zgodne po poprawce |
| Skala ekranu | piksele CSS (`clientRectToNdc`, `input/picker.ts:87-98`) | `CameraRig::css_point` w `hover_badge` | zgodne po poprawce |
| Skutek najechania | `hoverExpanded` (`cities.ts:889`): druga linia z produkcją lub ostrzeżeniem surowców (`cityMapStatChip.ts:834`) | przełączane i rysowane (`scene.rs:255`) | mechanizm zgodny, patrz wiersz niżej |
| Dane produkcji na plakietce | `getProduction` (`main.ts:2984`) | `render_frame.rs:979-987` silnika podaje `production = None` | **brak źródła w porcie**: w prawdziwej sesji plakietka po najechaniu wygląda tak samo |
| Rozwinięta plakietka zmienia rozmiar | wysokość w świecie stała, wyższy canvas daje węższy prostokąt; następny `mousemove` bada już nowy | tak samo (246 → 169 px w teście) | zgodne |
| Zejście z plakietki | `null` i zwinięcie (`main.ts:32263-32266`) | `runtime.rs:642` | różnica, poprawiona |
| Kursor opuszcza okno | `mouseleave` zwija (`main.ts:32343-32350`) | `runtime.rs:643` | różnica, poprawiona |
| Bitwa przykrywa mapę | `isWorldMapUnitMode()` fałsz, najechanie czyszczone (`main.ts:6742`, `:32267-32270`) | `runtime.rs:640` | różnica, poprawiona |
| Panel miasta, okienko przed bitwą i inne panele | `isWorldMapUnitMode()` (`main.ts:6733-6750`), `hideStatChips` (`:2977`) | okno 3D nie zna stanu paneli z okna `main` (`MapUiState::WEB_INITIAL`) | **brak źródła w porcie** |
| Kursor, podświetlenie, podpowiedź | najechanie na plakietkę ich nie zmienia; kursor zależy od heksa (`main.ts:32320`) | brak zmian | zgodne; kursor to D2-11, podpowiedź heksa D2-12 |
| Dwie nakładające się plakietki | najbliższa kamery (trafienia posortowane po odległości) | `plate_pick.rs:88` | różnica, poprawiona |
| Nakładające się na tej samej głębokości | rozstrzyga szum zmiennoprzecinkowy | wygrywa rysowana na wierzchu (`SAME_DEPTH`, `plate_pick.rs:44`) | celowo ustalone, w webie nieokreślone |
| Cudze miasto | najechanie bez sprawdzania właściciela | tak samo (testy na cudzej Ostii) | zgodne po poprawce |
| Miasto we mgle | brak plakietki (`cities.ts:652`, `:940-942`); sprite grupy ukrytej przez `applyFogVisibility` znika przy pierwszym najechaniu | plakietka nierysowana i nietrafialna | zgodne w skutku |
| Trasa zaznaczonej jednostki, kursor na plakietce | cel to `pickMapTarget`, czyli heks za plakietką (`main.ts:32280`, `:32340`) | `plate_pick.rs:118`, wołane z `runtime.rs:549` | zgodne |
| Model jednostki w mieście pod kursorem | ma pierwszeństwo przed terenem (`main.ts:2185-2189`) | PRZED: tylko teren. PO: `plate_pick.rs:99` | różnica, poprawiona dla siatek modelu; dodatki żetonu w dwóch następnych wierszach |
| Tabliczka jednostki (paski ruchu i HP) pod kursorem | dziecko żetonu (`unitStatPlate.ts:862`), więc `pickUnitIdAt` trafia też ją (`intersectObjects(roots, true)`, `units.ts:5936`) | rysowana (`scene.rs:807`), ale nietrafialna: `token_pick_meshes` bierze tylko siatki modelu (`rust-port/renderer/src/map_units/mod.rs:630`) | **różnica, niepoprawiona**; API trafienia jest w rendererze, kandydat dla D1 |
| Znaczek „×N” i ikony głodu lub braku złota pod kursorem | sprite'y dołączone do żetonu (`units.ts:6302`, `:6368`), trafiane tak samo | ani rysowane, ani trafialne: port trzyma tylko dane (`map_units/mod.rs:27-29`, `:467`) | **różnica, niepoprawiona**; najpierw rysowanie, potem trafienie, kandydat dla D1 |
| Klik lewy na plakietkę | jak klik w heks za nią (`main.ts:32384`): własne miasto otwiera panel lub wybór jednostki (`:32607-32636`), cudze: walka lub rozmowa (`:32639-32665`), zaznaczona jednostka: marsz (`:32572-32605`) | okno 3D nie ma **żadnej** obsługi kliku w mapę: `map_input` (`runtime.rs:629`) nie zna przycisków, `MouseUp` nie niesie położenia (`camera.rs`) | **brak źródła w porcie**, kandydat na temat |
| Klik na cudze miasto we mgle | komunikat o niewidocznym celu (`main.ts:32542-32544`) | jak wyżej | **brak źródła w porcie** |
| Klik prawy | zdejmuje zaznaczenie i zamyka panel, bez pytania o plakietkę (`main.ts:32218-32230`, `:32354-32357`) | tylko `preventDefault` (`map3d/input.js:104`) | **brak źródła w porcie**, D2-13 |
| Próg przeciągania | 6 px, wspólny dla kamery i kliku (`render/camera.ts:25`, `main.ts:32211`, `:32365`) | kamera ma 6 px (`rust-port/renderer/src/camera`, `DRAG_THRESHOLD_PX`); klik nie istnieje | kamera zgodna, klik: brak źródła |
| Najechanie w trakcie przeciągania | działa dalej (`mousemove` nie sprawdza przycisku) | tak samo | zgodne |
| Zmiana jakości mapy pod nieruchomym kursorem | `statChipHoverCityId` zostaje | `scene.rs:688` | zgodne po poprawce |
