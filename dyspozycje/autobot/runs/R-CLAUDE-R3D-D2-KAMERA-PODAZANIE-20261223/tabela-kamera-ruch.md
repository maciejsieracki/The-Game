# Kamera przy ruchu jednostki: web → port (R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223)

Web: `gra/src/main.ts` @07d2fbd72 (numery bez nazwy pliku). Port: `src-tauri/src/gpu3d/`.

**Wynik: web nie śledzi jednostki, ale przy starcie marszu gracza raz ustawia kamerę na heksie, z którego jednostka
rusza (odległość bez zmian). Port tego nie robił; poprawione.**

## Rodzaje ruchu

| Rodzaj ruchu | Czy web rusza kamerę | Dowód w web | Port |
|---|---|---|---|
| Start ruchu gracza (klik heksu) | **TAK, raz**: heks startu, odległość bez zmian | klik 32679, 32696, 32700, 32710 → `planMarchTo` 31213 → 31295 → 31541 `focusCameraOnUnit(u)`, zaraz potem 31542 `startAnimatedMove`; skok: 7108-7112 | **Różnica, poprawiona**: `camera.rs` `focus_march_start`, wołane w `runtime.rs` `reload_world` |
| Klatka animacji | NIE | 44073-44225: tylko `setTokenWorldPosition` (44210, 44218; `units.ts:6498-6509`); 44285 `camCtrl.update()` to wyłącznie klawisze i krawędź ekranu (`camera.ts:275-289`) | Zgodne: `runtime.rs` `tick_move` nie ma dostępu do kamery |
| Koniec animacji, jednostka ma jeszcze ruch | NIE | 44084-44196: brak `focusAt` | Zgodne |
| Koniec animacji, ruch wyczerpany, brak dalszego marszu | **TAK**: następna armia z ruchem (razem z jej zaznaczeniem) | 44200-44203 → 7308-7323 | Brak źródła w porcie: silnik ani okno nie wybierają następnej jednostki |
| Marsz wieloturowy: pierwszy odcinek (rozkaz) | TAK, jak start ruchu | 31294-31295 → 31541 | Jak start ruchu, poprawione |
| Marsz wieloturowy: przycisk „kontynuuj”, „idź do wodza” | TAK, jak start ruchu | 25914 → 31711 → 31541; 25937 → 31555 → 31551 → 31541 | Brak źródła w porcie (brak komend) |
| Marsz wieloturowy: odcinek na koniec tury | NIE | 43718 → 31684-31706 → `applyMarchSegmentInstant` 31573-31678 (bez `focusAt`, bez animacji) | Brak źródła w porcie (`advance_turn` nie wykonuje marszów); warunek tej samej tury pilnuje, by kamera i wtedy stała |
| Auto-zwiedzanie: sam ruch | NIE | 43670-43713, `scout-auto-explore.ts:225-248` | Brak źródła w porcie (funkcja silnika niepodłączona) |
| Auto-zwiedzanie: włączenie przycisku | **TAK**: następna armia z ruchem | 26120 → 7323 | Brak źródła w porcie (brak komendy) |
| Ruch AI | NIE | 42464 → `ai-city-capture-executor.ts:148`; cała faza świata 38130-43570: jedyna droga do `focusAt` to 39873 (nowa jednostka), wyłączona warunkiem 39870 podczas końca tury | Zgodne: zmiana tury i brak zaznaczenia, kamera stoi |
| Ruch barbarzyńców | NIE | 43337-43338, 43367 (pozycja wprost, bez animacji i `focusAt`) | Brak źródła w porcie; ruch obcych jednostek i tak nie rusza kamery |
| Ruch zakończony walką: dojście | TAK, jak start ruchu | 32696/32700 → 31213 → 31541 | Jak start ruchu, poprawione |
| Ruch zakończony walką: otwarcie bitwy, wynik, wejście na heks | NIE | 44184 → 31132-31144 → 33404-33477; przejęcie miasta 36368-36388 (panel miasta dopiero po kliknięciu, 36382); przesunięcia po bitwie `post-battle-map.ts:307`, `:373`, `:386` | Zgodne: klatka z bitwą nie liczy się jako rozkaz marszu (`MarchPoint::of`) |
| Zaznaczenie jednostki kliknięciem mapy | NIE | 7233-7269 | Zgodne |
| Początek nowej tury | Tylko gdy coś jest zaznaczone | 43792 → 7133; zaznaczenie jest kasowane na końcu tury (43720), wraca głównie przez nową jednostkę (43776 → 15000) | Silnik też kasuje zaznaczenie, kamera stoi; skok do nowej jednostki: brak źródła w porcie |

`beginMoveSelectedUnitTo` (32037) nie ma wywołującego; drugi `startAnimatedMove` bez skoku kamery (28060) to hak testowy.
Każdy ruch gracza z animacją przechodzi więc przez 31541.

## Przejrzane użycia kamery mapy

- `camera.ts`: cel zmieniają tylko `_pan` (mysz 205, klawisze i krawędź 288) i `focusAt` (292); odległość tylko `_zoom` (kółko) i `focusAt`.
- `main.ts`, 21 wywołań `camCtrl.focusAt`:
  - przy ruchu: 7111;
  - poza ruchem: 5524 (cud), 6598 i 6602 (panel miasta), 15000 (nowa jednostka), 16422 (start gry), 18993, 27043 i 27082
    (karty zdarzeń), 26552 (lista armii), 26981 (minimapa), 35115 (stolica);
  - haki i presety: 27371, 28110, 32198, 45467, 45477, 45483, 45731, 45978, 45981.
- `new CameraController`: 2223, 44868, 44996, 45360, 45609, 45833 (start, wczytanie, nowa gra, presety), nie przy ruchu.
- Bezpośredni zapis pozycji kamery mapy: `camera.ts:138-143` i start sceny `scene.ts:3089-3090`. Pozostałe użycia w `main.ts`,
  `units.ts`, `cities.ts`, `picker.ts`, `minimap.ts` tylko czytają (rzutowanie, trafienie myszą, LOD).
- `battleScene.ts`, `manualBattle.ts`, `unitMiniPreview.ts`, `perfTestPanel.ts`, `wonderpreview` mają własne kamery.
