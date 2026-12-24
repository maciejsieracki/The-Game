# Mysz w bitwie: web a okno 3D

Web: pin `07d2fbd72`, `gra/src/battle/battleScene.ts` (dalej `bs`). Port: `src-tauri/src/gpu3d/battle_camera.rs` (`bc`), `battle.rs`, `runtime.rs` (`rt`), `frontend-v2/public/map3d/input.js` (`js`).

## Gdzie web słucha

| Zdarzenie | Element w web | Rejestracja | Port |
|---|---|---|---|
| `wheel` | canvas | bs:3501, handler bs:10793-10799 | js:87, strona okna |
| `pointerdown` | canvas | bs:3527, handler bs:12165-12214 | js:78 |
| `pointermove`, `pointerup` | window | bs:3528-3529, handlery bs:12216-12384 | js:80, js:82 |
| `contextmenu` | canvas, tylko blokada menu | bs:3531 | js:168 |
| `pointermove`, `pointerleave` (podpowiedź, kursor) | canvas | bs:3532-3533 | brak podpowiedzi bitwy w oknie |
| `pointercancel`, `blur` | brak | brak | js:85, js:102 |

Web nie używa w bitwie `mousedown`, `mousemove` ani `mouseup`.

## Liczby

| Co | Web | Port |
|---|---|---|
| Krok kółka | cel odległości × `exp(deltaY × 0,0012)`, bs:10797 | ten sam wzór, bc:101 → `BattleView::on_wheel` |
| Kierunek | `deltaY > 0` oddala | tak samo |
| Granice odległości | 110 × 0,07 = 7,7 do 156 × 1,65 = 257,4, bs:3442-3443 | te same (test limitów w fixture) |
| Dojście do celu | 0,18 różnicy na klatkę, skok poniżej 0,01, bs:10782-10790 | `BattleView::tick_zoom` |
| Punkt odniesienia | środek obrazu (`camTarget`), położenie kursora bez znaczenia | tak samo |
| Próg przeciągania | brak, pierwszy piksel już przesuwa | brak (na mapie próg 6 px zostaje) |
| Piksel na ruch | `camDist × 1,2 / clientHeight`; X i Z z minusem, bs:12285-12288 | bc:92 → `DragPan::move_to` |
| Granice pola | margines `max(2, camDist × 0,28)`, pole 67 × 155, bs:10836-10844 | `clamp_cam_target` |
| DPI | piksele CSS; `deltaY` bez zmian | `CameraRig::css_point`; `deltaY` bez zmian |

Pole nie trzyma się kursora idealnie ani w web, ani tutaj: 1,2 to przybliżenie, a po dojściu do marginesu nadmiar ruchu przepada.

## Gesty

| Gest | Web | Port | Wynik |
|---|---|---|---|
| Lewy, przeciąganie w walce AUTO | przesuwa kamerę, bs:12207-12213 | bc:82, bc:92 | ZROBIONE |
| Lewy, przeciąganie w walce ręcznej (generał w armii) | prostokąt zaznaczenia, bs:12200-12204 | silnik nie ma trybu ręcznego: `ManualModeNotPorted` (`siege_battle_session.rs:98`), sesja ma `manual_mode: false` | BRAK ŹRÓDŁA |
| Lewy w fazie rozstawiania | wybór i przesuwanie oddziałów, nigdy kamera, bs:12167-12198 | kamera stoi, bc:82; wyboru oddziałów nie ma | kamera ZROBIONE, wybór BRAK ŹRÓDŁA |
| Lewy, klik w walce AUTO | nic, bs:12374-12382 | nic | ZROBIONE |
| Środkowy, przeciąganie | przesuwa kamerę | bc:82 | ZROBIONE |
| Środkowy, klik | nic, bs:12369-12373 | nic | ZROBIONE |
| Prawy, przeciąganie | przesuwa kamerę | bc:82 | ZROBIONE |
| Prawy, klik | odznacza oddziały, tylko gdy są zaznaczalne, bs:12361-12367 | nie ma czego odznaczać | BRAK ŹRÓDŁA (w AUTO web też nic nie robi) |
| Przyciski boczne (3, 4) | nic, bs:12206 | nic | ZROBIONE |
| Drugi przycisk w trakcie przeciągania | przeglądarka daje `pointermove`, przeciąganie trwa do puszczenia ostatniego | te same zdarzenia | ZROBIONE |
| Kółko w obie strony | bs:10793-10799 | bc:101 | ZROBIONE |
| Kółko z Ctrl | jak bez Ctrl, strona się nie powiększa (`preventDefault`) | tak samo, js:149 | ZROBIONE |
| Kółko z Shift | Chromium daje `deltaX`, a `deltaY = 0`: nic | tak samo | ZROBIONE |
| Kursor poza oknem, przycisk trzymany | przeciąganie trwa | js:104 nie kończy przeciągania | ZROBIONE |
| Puszczenie poza oknem | `pointerup` na window kończy | bc:100 | ZROBIONE; dostarczenie zdarzenia przez webview NIE_ZMIERZONO |
| Utrata fokusu (`blur`) | nic, przeciąganie trwa do `pointerup` | tak samo | ZROBIONE |
| `pointercancel` | brak obsługi: przeciąganie zostałoby włączone | kończy przeciąganie, js:85, bc:100 | RÓŻNICA celowa: bez „wciśniętego” przycisku |

## Stany

| Stan | Web | Port | Wynik |
|---|---|---|---|
| Pauza | kamera działa, bs:10910-10912 | działa | ZROBIONE |
| Prędkość | nie wpływa na kamerę | nie wpływa | ZROBIONE |
| Ekran końca | nakładka `inset: 0` na całej stronie (`endScreen1E.ts:109-122`): kółko i nowe naciśnięcie nie dochodzą, zaczęte przeciąganie trwa do puszczenia | tak samo od końca walki, battle.rs:366 | ZROBIONE |
| Ekran końca, gdy `main` go nie pokaże | nie występuje | mysz też stoi do zamknięcia pola (ok. 2 s) | RÓŻNICA, krótka |
| Zmiana rozmiaru w trakcie | nowa wysokość od następnego ruchu | tak samo | ZROBIONE, z wierszem niżej |
| Okno spłaszczone | canvas zachowuje proporcje ostatniego obrazu i wystaje poza stronę (zmierzone w Chromium: 1280×800 → 1000×700 → 1280×800 daje `clientHeight` 896 zamiast 800) | wysokość okna | RÓŻNICA: błąd układu strony web, nie przeniesiony |
| Nowa sesja albo inna bitwa w trakcie | nowa `BattleScene`, `panning = false` | nowa `BattleCameraControl` | ZROBIONE |
| Przeciąganie i klawisze naraz | ruchy się dodają | tak samo | ZROBIONE |
| Panele bitwy nad polem | zatrzymują kółko i naciśnięcie | okno nie ma paneli (D2-52) | BRAK ŹRÓDŁA |
| Przeciąganie minimapy bitwy | bs:11835-11880 | okno nie ma minimapy (D2-41) | BRAK ŹRÓDŁA |
| Gest zaczęty na mapie, bitwa się otwiera | mapa pod bitwą dalej się przesuwa do puszczenia przycisku (`render/camera.ts:227-228`, nasłuch na window; `:175-208`) | tak samo od D2-60 (battle.rs `world_input_allowed`; do D2-55 przeciąganie się kończyło) | ZROBIONE (D2-60, `map-drag.json`) |
| Gest zaczęty w bitwie, bitwa się kończy | mapa nic nie robi | tak samo | ZROBIONE |
