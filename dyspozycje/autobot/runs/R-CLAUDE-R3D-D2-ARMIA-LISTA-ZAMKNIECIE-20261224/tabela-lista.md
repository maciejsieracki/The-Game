# Tabela: gest mapy a lista armii (D2-47)

Web: pin `07d2fbd72`. `main.ts` = `gra/src/main.ts`, `dismiss.ts` = `gra/src/ui/hudPanelDismiss.ts`.

## Dwie drogi zamykania w web

1. **Klik poza listą (P)**: `armyListHud.ts:307-313` podpina `bindHudPanelOutsideDismiss`. To `pointerdown` na `document` w fazie przechwytywania (`dismiss.ts:17-31`). Nie sprawdza przycisku, przeciągnięcia, animacji ani trybu mapy. Wyjątki: sama lista, `[data-act="army"]`, cały `.civ-map-toolbar`. Canvas mapy nie jest wyjątkiem, więc każdy nacisk na mapie zamyka listę **przed** `mousedown` i `mouseup` canvasu.
2. **`mouseup` mapy (M)**: `dismissMapOverlayModes()` (`main.ts:7154`) z `main.ts:32391` (poza mapą) i `:32478` (heks). Zwykle zastaje listę już zamkniętą drogą P.

`main.ts:9708` (reset przed wczytaniem) i `:7208` (otwarcie panelu miasta) nie są osobnymi gestami mapy. `:7264` (`selectPlayerUnit`) działa po drodze P. Zamknięcie zdejmuje wpis ze stosu Escape (`popOverlay('army-list')`, `armyListHud.ts:121`).

## Droga w porcie

`public/map3d/input.js` (`pointerdown` → `mouseDown`) → `map_click.rs:85` (`MapMouse::Press`) → `runtime.rs:588-592` (`World::click`) → zdarzenie `map3d://map-press` (`state_event.rs`) → `controller/mapPress.ts:25-27` → `cameraFocusPanels.ts:418-422`. W tabeli: **N**. Każdy wiersz z gestem ma przypadek w `testdata/map-press.json`, chyba że zaznaczono inaczej (numery linii portu po przebazowaniu rundy 2).

| Gest | Web: zamyka? którędy | Port | Wynik |
|---|---|---|---|
| Lewy klik, pusty heks, nic nie zaznaczone | TAK: P; potem M `:32478` | N, bez zdarzenia stanu | ZROBIONE |
| Lewy klik, własna jednostka | TAK: P; M `:32478` | N, potem jedno `state-changed` | ZROBIONE |
| Lewy klik, obca jednostka | TAK: P; M `:32478` | N | ZROBIONE |
| Lewy klik, własne miasto z jednostkami | TAK: P; M `:32478`, potem wybór `:32622` | N, potem `city-pick`; `cityPick.ts` woła też `hideLists()` jak dotąd | ZROBIONE |
| Lewy klik, własne miasto bez jednostek | TAK: P; M `:32478`; `:7208` | N; panel miasta niezamontowany (D2-35) | ZROBIONE |
| Lewy klik, obce miasto | TAK: P; M `:32478` | N | ZROBIONE |
| Lewy klik poza mapą | TAK: P; M `:32391` | N (`state-changed` tylko, gdy było zaznaczenie) | ZROBIONE |
| Marsz zaznaczonej jednostki | TAK: P; M `:32478` | N, potem jedno `state-changed` | ZROBIONE |
| Odmowa silnika (brak trasy) | TAK: P; M `:32478` | N, bez zdarzenia stanu | ZROBIONE |
| Klik podczas animacji ruchu | TAK: tylko P (`:32373` kończy `mouseup` przed M) | N | ZROBIONE |
| Klik przy zakładaniu pierwszego miasta (w kręgu, poza kręgiem) | TAK: tylko P (`:32447` kończy `mouseup` przed M) | N; w kręgu potem `state-changed` | ZROBIONE |
| Klik przy otwartym panelu miasta | TAK: tylko P (`:32439`) | N | ZROBIONE |
| Przeciąganie mapy | TAK: tylko P, już przy nacisku (`:32365` kończy `mouseup`) | N przy nacisku | ZROBIONE |
| Nacisk przerwany (`pointercancel`) | TAK: tylko P | N | ZROBIONE |
| Prawy przycisk | TAK: tylko P (`:32353`) | N | ZROBIONE |
| Środkowy przycisk | TAK: tylko P (`:32353`) | N | ZROBIONE |
| Drugi przycisk, gdy pierwszy jest wciśnięty | NIE (przeglądarka nie daje drugiego `pointerdown`) | `input.js` też go nie dostaje; tylko pomiar Chromium | ZROBIONE |
| Kółko, ruch myszy, klawisz kamery | NIE | brak zdarzenia | ZROBIONE |
| Puszczenie bez nacisku na mapie | P: NIE. M: TAK tylko wtedy, gdy nacisk był na innym elemencie strony, a puszczenie wypadło mniej niż 6 px od poprzedniego nacisku na mapie | brak zdarzenia | RÓŻNICA: nacisk w innym oknie nie daje puszczenia w oknie 3D; w porcie nie ma takiego gestu |
| Klik mapy pod oknem „miasto czy jednostka” | TAK: P (tło okna leży poza listą); klik tylko anuluje wybór | N, potem `close` jak dotąd | ZROBIONE |
| Klik w okno wyboru w `main` | bez zmian (D2-43, D2-46) | bez zmian | ZROBIONE |
| Bitwa zasłaniająca mapę | Klik bitwy nie jest klikiem mapy; bitwa zasłania też listę | brak zdarzenia | RÓŻNICA: w porcie `main` jest osobnym oknem, więc lista otwarta podczas bitwy zostaje po kliku bitwy (kryterium 6) |
| Klik po starcie szturmu, zanim okno otworzy bitwę | TAK: P (działa na całej stronie, niezależnie od bitwy) | N; silnik odmawia rozkazu, więc bez zdarzenia stanu (`siege_tests.rs`, `only_a_press_on_the_map_is_told_around_a_battle`) | ZROBIONE |
| Pierwszy klik po bitwie | TAK: P; M `:32478` | N, potem jak zwykły klik (ten sam test) | ZROBIONE |
| Zmiana stanu bez kliku (Escape w oknie 3D, ruch, tura, wczytanie) | `refreshFog` / `refreshD1bHud` nie zamykają | samo `state-changed` nie zamyka; wczytanie i tura budują widok od nowa jak dotąd | ZROBIONE |

## Panele zamykane przez `dismissMapOverlayModes` (`main.ts:7154-7168`)

| Panel / tryb | W `main` portu | Wynik |
|---|---|---|
| Lista armii | zamontowana | ZROBIONE |
| Okno „miasto czy jednostka” (`hideCityUnitPick`) | zamontowane | bez zmian: zamyka je `ToMain::Close` |
| Lista miast, lista dyplomacji | niezamontowane | BRAK ŹRÓDŁA |
| Tryb budowy, zasięgi kultury i religii, wybór cudów | niezamontowane | BRAK ŹRÓDŁA |
| Nakładka i panel imperium | niezamontowane | BRAK ŹRÓDŁA |
| Obce miasto, obca jednostka (`hideCityForeignPick`, `hideUnitForeignPick`) | niezamontowane | BRAK ŹRÓDŁA |

Panel dołożony później do `main` ma zamykać się w `mapPressed()` (`cameraFocusPanels.ts`), jeśli web zamyka go drogą P.
Lista miast i dyplomacji mają w web tę samą drogę P (`cityListHud.ts:275`, `diploListHud.ts:436`).
Panele zamykane w web wyłącznie drogą M (tryb budowy: `buildModeHud.ts:418` jawnie pomija canvas, zasięgi, wybór cudów, imperium) nie mogą używać tego sygnału: M nie działa przy przeciąganiu, prawym przycisku ani animacji.

## Kolejność zdarzeń (kryterium 5)

1. Nacisk w oknie 3D odbiera fokus oknu `main` (`blur`), potem idzie: strona okna 3D → kolejka pętli rysowania → `map-press` → `main`. Pętla może być zajęta długą klatką, więc wieść może się spóźnić.
2. Gracz wraca do `main` i klika medalion. `main` zapamiętuje ten klik (`asked`, `left = false`).
3. Spóźniony `map-press` przychodzi, a `main` od kliku medalionu nie straciło fokusu. Nacisk był więc starszy niż klik: lista zostaje.
4. Każdy następny nacisk mapy daje `blur` (`left = true`), więc jego sygnał zamyka listę, także gdy przyjdzie po powrocie gracza do `main`.
5. Nacisk w czasie, gdy lista dopiero czyta silnik, odwołuje jej otwarcie (`dismissed`); w web lista otwiera się od razu i ten nacisk by ją zamknął.
6. Sygnał nosi generację sesji pokazanej w oknie 3D; `main` pomija inną niż własna.
