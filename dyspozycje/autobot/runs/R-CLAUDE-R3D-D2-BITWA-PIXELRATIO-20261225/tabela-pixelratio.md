# Rozdzielczość rysowania mapy i bitwy: web i port przed i po

Pin web: `07d2fbd72`. Bitwa: `battleScene.ts:3414` `setPixelRatio(window.devicePixelRatio)`, raz, w konstruktorze, bez górnego limitu. Mapa: `scene.ts:1630` i `:3243`, `zoomLod.ts:117-120`: `min(dpr, max(0.75, 2 * mnożnik))` dla jakości „średnia”; blisko mnożnik 1, daleko 0,35, czyli 0,75.

Liczby to rozmiar tekstury oddanej do okna 240 x 144 px fizycznych. „Blisko” i „daleko” to skrajne odległości kamery mapy. Źródło: testy `a_battle_has_the_pixel_ratio_of_the_screen_and_the_map_its_own` (B, matryca) i `a_storm_over_a_distant_map_is_drawn_at_the_scale_of_the_screen` (S, prawdziwy szturm w pętli okna, 480 x 300 px, skala 1,5, mapa daleko), uruchomione na kodzie sprzed zmiany i po niej.

## Matryca (B)

W kolumnie „po bitwie” kamera mapy została w czasie bitwy przestawiona na drugą skrajną odległość (jak `focusAt` pod bitwą), więc widać też spóźnioną klatkę mapy.

| Skala | Mapa | Chwila | Web | Port przed | Port po | Stan |
|---|---|---|---|---|---|---|
| 1 | blisko | przed bitwą | 240x144 | 240x144 | 240x144 | ZROBIONE |
| 1 | blisko | pierwsza klatka bitwy | 240x144 | 240x144 | 240x144 | ZROBIONE |
| 1 | blisko, potem daleko | pierwsza klatka po bitwie | 180x108 | 240x144 | 180x108 | ZROBIONE |
| 1 | daleko | przed bitwą | 180x108 | 180x108 | 180x108 | ZROBIONE |
| 1 | daleko | pierwsza klatka bitwy | 240x144 | 180x108 | 240x144 | ZROBIONE |
| 1 | daleko, potem blisko | pierwsza klatka po bitwie | 240x144 | 180x108 | 240x144 | ZROBIONE |
| 1,5 | blisko | przed bitwą | 240x144 | 240x144 | 240x144 | ZROBIONE |
| 1,5 | blisko | pierwsza klatka bitwy | 240x144 | 240x144 | 240x144 | ZROBIONE |
| 1,5 | blisko, potem daleko | pierwsza klatka po bitwie | 120x72 | 240x144 | 120x72 | ZROBIONE |
| 1,5 | daleko | przed bitwą | 120x72 | 120x72 | 120x72 | ZROBIONE |
| 1,5 | daleko | pierwsza klatka bitwy | 240x144 | 120x72 | 240x144 | ZROBIONE |
| 1,5 | daleko, potem blisko | pierwsza klatka po bitwie | 240x144 | 120x72 | 240x144 | ZROBIONE |
| 2 | blisko | przed bitwą | 240x144 | 240x144 | 240x144 | ZROBIONE |
| 2 | blisko | pierwsza klatka bitwy | 240x144 | 240x144 | 240x144 | ZROBIONE |
| 2 | blisko, potem daleko | pierwsza klatka po bitwie | 90x54 | 240x144 | 90x54 | ZROBIONE |
| 2 | daleko | przed bitwą | 90x54 | 90x54 | 90x54 | ZROBIONE |
| 2 | daleko | pierwsza klatka bitwy | 240x144 | 90x54 | 240x144 | ZROBIONE |
| 2 | daleko, potem blisko | pierwsza klatka po bitwie | 240x144 | 90x54 | 240x144 | ZROBIONE |
| 3 | blisko | przed bitwą | 160x96 | nie mierzono | 160x96 | ZROBIONE |
| 3 | blisko | pierwsza klatka bitwy | 240x144 | nie mierzono | 240x144 | ZROBIONE |
| 3 | blisko, potem daleko | pierwsza klatka po bitwie | 60x36 | nie mierzono | 60x36 | ZROBIONE |
| 3 | daleko | przed bitwą | 60x36 | nie mierzono | 60x36 | ZROBIONE |
| 3 | daleko | pierwsza klatka bitwy | 240x144 | nie mierzono | 240x144 | ZROBIONE |
| 3 | daleko, potem blisko | pierwsza klatka po bitwie | 160x96 | nie mierzono | 160x96 | ZROBIONE |

Skala 3 (dodana w Obronie, runda 1) pokazuje różnicę limitów: mapa blisko ma najwyżej 2, bitwa pełne 3.

## Cały szturm (S), mapa daleko, skala 1,5

| Chwila | Web (plik:linia) | Web | Port przed | Port po | Stan |
|---|---|---|---|---|---|
| przed bitwą, zaraz po skoku kamery | `main.ts:44285-44289`: `setZoomLod` przed rysowaniem | 240x150 | 480x300 | 240x150 | ZROBIONE |
| pierwsza klatka bitwy | `battleScene.ts:3414` | 480x300 | 240x150 | 480x300 | ZROBIONE |
| w bitwie, po 30 klatkach | `:9279`, `:9291` | 480x300 | 240x150 | 480x300 | ZROBIONE |
| okno zmienione na 450x360 px w bitwie | `:9296-9307`, `:12386`: tylko `setSize` | 450x360 | 225x180 | 450x360 | ZROBIONE |
| skala zmieniona na 2 w bitwie (450x360 px, czyli 225x180 CSS) | jw.; skala zostaje 1,5 | 337x270 | 168x135 | 337x270 | ZROBIONE |
| ekran końca (skala znów 1,5) | `:9291`, bitwa nadal rysowana | 480x300 | 240x150 | 480x300 | ZROBIONE |
| po bitwie | `scene.ts:3243` | 240x150 | 240x150 | 240x150 | ZROBIONE |
| następna bitwa otwarta przy skali 2, potem przed pierwszym rysowaniem okno 160x100 px i skala 1 | `:3414`: nowy `BattleScene` bierze skalę z chwili otwarcia | 320x200 | nie mierzono w tym kroku | 320x200 | ZROBIONE |

Ekran końca i skala zmieniana w bitwie są zmierzone tylko przy mapie daleko: po zmianie rozmiar bitwy nie zależy od mapy (matryca, pierwsza klatka bitwy).

## Różnice, które zostają

| Sprawa | Web | Port | Stan |
|---|---|---|---|
| rozmiar CSS przy niecałkowitym podziale (np. 1280 px / 1,5) | `clientWidth` w całych pikselach CSS (`battleScene.ts:9297-9302`), bufor może mieć 1-2 px mniej niż okno | dokładny podział, bufor równy oknu | RÓŻNICA: reguła `render_target_size` sprzed tematu, nieruszana; dispatch wymaga rozmiaru okna |
| skala ekranu zmieniona, gdy widać mapę | nowa skala dopiero po zmianie poziomu oddalenia (`scene.ts:3243`; `onResize` `:3105-3114` jej nie zmienia) | od razu | RÓŻNICA sprzed tematu (R-CLAUDE-R3D-PIXELRATIO-20261223), dotyczy mapy, nieruszana |
| wygładzanie krawędzi w bitwie | zawsze włączone (`battleScene.ts:3413`, `antialias: true`) | według jakości mapy (`sync_antialias`) | RÓŻNICA poza zakresem, do osobnej pozycji |
