# Napis oblężenia: element po elemencie (web pin 07d2fbd72, `gra/src/main.ts`)

| # | element | web plik:linia | port PRZED | port PO | wynik |
|---|---|---|---|---|---|
| 1 | napis nad każdym miastem z `oblegane`, jeden na miasto, kolejność miast | main.ts:17567-17568 | brak | `SessionScene::siege_label_batches` z `frame.sieges` i `frame.cities` | ZROBIONE |
| 2 | bez filtra mgły (napis także nad miastem nieodkrytym) | main.ts:17567-17568 (brak testu mgły; zrzut `web-mgla.png`) | brak | tak samo jak web | ZROBIONE (patrz uwaga o kryterium 3) |
| 3 | kotwica: środek heksu, `topYAt + 1.1` | main.ts:17569-17571; render/units.ts:6515-6518 | brak | `axial_to_world`, `top_y_at`, `r5_anchor_world` | ZROBIONE |
| 4 | rzut na ekran, zaokrąglenie do px CSS | main.ts:17616-17626 | funkcja `siege_label_position` bez wołającego | wołana przez listę okna | ZROBIONE |
| 5 | znika tylko za daleką płaszczyzną (`z > 1`) | main.ts:17618-17621 | brak | `None` z `siege_label_position` | ZROBIONE |
| 6 | `translate(-50%,-100%)`: dolna krawędź w punkcie, środek w poziomie | main.ts:17583 | brak | `anchored_rect(CenterBottom)` | ZROBIONE |
| 7 | ikona U+2694, 18 px | main.ts:17574 | brak | `layout_r5_titled`; czcionka renderera rysuje znak wyraźnie cieńszy i nieco węższy niż w webie (`porownanie-web-port.png`, x3) | RÓŻNICA (czcionka renderera) |
| 8 | tytuł „OBŁĘŻENIE”, bold 11px/1.3 Arial, #ffe8e8 | main.ts:17574, 17585 | brak | jak web; klucz `siege-label-title` (PL = web, EN „UNDER SIEGE”) | ZROBIONE |
| 9 | nazwa miasta w `<small>`, bez wersalików | main.ts:17574 | brak | jak web | ZROBIONE |
| 10 | licznik „poddanie za N tur” / „poddanie: —”, #ffd9a0 | main.ts:17575-17578; game/siege-surrender-forecast.ts | brak | brak | BRAK (czeka na D3-64: silnik nie podaje prognozy) |
| 11 | podpowiedź po najechaniu na licznik (`title`) | main.ts:17579, 17606 | brak | brak | BRAK (D3-64) |
| 12 | odświeżanie licznika co klatkę | main.ts:17598-17608 | brak | brak | BRAK (D3-64) |
| 13 | padding 4px 10px, promień 8, ramka 2px #ff5252, tło rgba(140,20,20,0.88), cień 0 0 12px rgba(255,60,60,0.65), `nowrap` | main.ts:17584-17587 | brak | `R5_BOX`, `R5_BORDER` (istniejące) | ZROBIONE |
| 14 | stały rozmiar w px CSS niezależnie od oddalenia | element HTML, main.ts:17582-17589 | brak | quad w pikselach celu przeliczony z px CSS; test `window_redraw_places_the_label_by_css_pixels_at_any_pixel_ratio` (przerysowanie okna: DPI 1 i 2, `pixelRatio` 0.75 i 2, ramka w polu weba razy cel/CSS) | ZROBIONE |
| 15 | ostrość niezależna od `pixelRatio` kanwy | element HTML | brak | rysowany w celu renderu: przy `pixelRatio` < DPI okna obraz jest rozciągany jak kanwa | RÓŻNICA (mniej ostry przy oddaleniu; NIE_ZMIERZONO natywnie) |
| 16 | nad kanwą 3D (nad plakietkami miast i znacznikami) | main.ts:17583; ui/worldOverlayLayer.ts:8 | brak | `group_order = i32::MAX`, bez testu głębi | ZROBIONE |
| 17 | pod panelami interfejsu | ui/worldOverlayLayer.ts:1-8 | brak | panele to webview nad oknem 3D | ZROBIONE (natywnie NIE_ZMIERZONO) |
| 18 | nie przechwytuje kliknięć (`pointer-events:none`) | main.ts:17583 | brak | quad nie bierze udziału w wyborze heksu ani plakietki | ZROBIONE |
| 19 | zostaje pod panelem miasta (bez filtra `isVisible`) | main.ts:17567-17568 | brak | tak samo | ZROBIONE |
| 20 | znika po końcu oblężenia | main.ts:17557-17566 | brak | lista liczona z bieżącej ramki; test przez listę i obraz | ZROBIONE |
| 21 | w czasie bitwy niewidoczny (nakładka bitwy nad mapą) | nakładka sceny bitwy | brak | `World::render` rysuje wtedy tylko bitwę | ZROBIONE |
| 22 | język | web tylko PL (literały) | brak | jak tytuły okien 3D: zapisany wybór, bez niego język systemu, EN jako zapas; przy polskim wyborze lub systemie tekst z webu | RÓŻNICA (rozszerzenie portu, patrz uwaga) |

## Uwagi

- Różnica w znaku mieczy (wiersz 7): czcionka renderera daje U+2694 cieńszy i nieco węższy niż w Chromium. Rozmiar
  (18 px), kolor i położenie są te same.
- Kryterium 3 dispatchu („nie zdradza miast ukrytych we mgle (jak web)”): przesłanka jest sprzeczna z webem. Web nie
  sprawdza mgły (`refreshSiegeHtmlLabels`), co potwierdza zrzut `web-mgla.png` (miasto „Daleko” na nieodkrytym heksie).
  Port robi jak web (stała dyspozycja właściciela 2026-12-24). Znacznik 3D oblężenia w porcie i w webie też nie zna mgły.
- Język: web zna tylko polski. Port liczy tytuł napisu tą samą regułą co tytuły okien 3D i paneli
  (`settings::window_title`: zapisany wybór, bez niego język systemu zgłoszony przez frontend, EN gdy nieznany).
  Przy polskim wyborze albo polskim systemie bez wyboru jest „OBŁĘŻENIE” jak w webie, inaczej „UNDER SIEGE”. Tytuł
  jest brany przy tworzeniu okna, po zmianie wyboru i po zgłoszeniu języka systemu; po zmianie wyboru w trakcie gry
  nowy tytuł pojawia się przy następnym przerysowaniu mapy. Literały napisów renderera (np. powód trybu budowy,
  `labels/style.rs:90`) są poza zakresem tematu i zostają po polsku.
- Bez licznika ramka jest o jedną linię (ok. 15 px CSS) niższa niż w webie; dolna krawędź i szerokość są te same
  (web 106.16 x 65.23, port 106.16 x 50.31 px dla „Testpolis”, 1280x800, DPR 1).

## Zrzuty

- `porownanie-web-port.png`: web (Chromium, zbudowany z pinu w katalogu roboczym) i port (offscreen), z bliska
  (dist 12) i z daleka (dist 40), z powiększeniem x3. Mapy są różne (sesja domyślna portu a preset `playtest=mapa` weba);
  stan ten sam: miasto gracza „Testpolis” oblężone.
- `przed-po.png`: port bez wywołania (PRZED) i z nim.
- `web-mgla.png`: web, oblężone miasto na nieodkrytym heksie.
