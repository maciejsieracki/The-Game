# Klawisze przy otwartym panelu miasta, na mapie i w bitwie (D2-40)

Web: pin `07d2fbd72`. `cUF` = `gra/src/ui/cityUxFrame.ts`, `cP` = `gra/src/ui/cityPanel.ts`, `bS` = `gra/src/battle/battleScene.ts`, `cam` = `gra/src/render/camera.ts`, `main` = `gra/src/main.ts`.
Port PRZED: `c8e1fe5c57`. Port PO: commit tego tematu. Pliki portu w `src-tauri/src/gpu3d/`.
Wartości web w `testdata/battle-city-keys.json` pochodzą z prawdziwych słuchaczy z pinu, wyciętych z plików i uruchomionych na jednej stronie jsdom (`gen-battle-city-keys.cjs`), nie z ręcznego wpisu.

## Co ustalono w web

| Pytanie | Odpowiedź | Źródło |
|---|---|---|
| Czy panel może być otwarty pod bitwą | Tak. N nie zamyka panelu, a atak wroga w turze otwiera okno przed bitwą i bitwę bez `hideCityPanelFull` | `main:44027-44037`, `:34289-34304`; wszystkie wywołania zamknięcia: `:7245`, `:8501`, `:8572`, `:9704`, `:16510`, `:32439`, `:43928`, `:43950` |
| Co go wtedy zamyka | Escape (stos nakładek), wczytanie gry lub reset. Start i koniec bitwy go nie zamykają; klik w mapę nie dochodzi | `cUF:271`, `main:9704` |
| Kto zabiera klawisz | Panel: `document`, capture, `stopImmediatePropagation`. Bitwa i kamera mapy słuchają na `window` w fazie bubble, więc go nie dostają | `cUF:131-146`, `bS:3502-3504`, `cam:230` |
| Czy `keyup` strzałki dochodzi do bitwy | Tak, panel słucha tylko `keydown` | `cUF:146`, `bS:3504`, `:10831` |
| Pole tekstowe | Panel oddaje klawisz polu; bitwa też go pomija przy przesuwie | `cUF:122-126`, `:133`, `bS:10815` |

W porcie bitwę rozpoczyna dziś tylko szturm, a ten zamyka panel (`main.ts:369`). Panel pod bitwą pojawi się z bitwami rozpoczynanymi przez wroga albo gdy odczyt miasta skończy się po starcie bitwy.

## Klawisz × fokus × panel × bitwa

„Mapa” i „bitwa” = kamera, która jedzie. „Miasto” = panel pokazuje poprzednie lub następne miasto, raz.

| Klawisz | Fokus | Panel | Bitwa | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|---|---|---|
| ← → | main | otwarty | jest | miasto; `cUF:134-144`, `cP:10757` | miasto | miasto | ZROBIONE (bez zmian) |
| ← → | okno 3D | otwarty | jest | miasto; j.w. | bitwa jechała, miasto stało | miasto | ZROBIONE |
| ← → | main | otwarty | nie ma | miasto; j.w. | miasto | miasto | ZROBIONE (bez zmian) |
| ← → | okno 3D | otwarty | nie ma | miasto; j.w. | miasto | miasto | ZROBIONE (bez zmian) |
| ← → | oba | zamknięty | jest | bitwa; `bS:10818-10819` | bitwa | bitwa | ZROBIONE (bez zmian) |
| ← → | oba | zamknięty | nie ma | mapa; `cam:280-281` | mapa | mapa | ZROBIONE (bez zmian) |
| ↑ ↓ | oba | dowolny | jest | bitwa; `bS:10820-10821` | bitwa | bitwa | ZROBIONE (bez zmian) |
| ↑ ↓ | oba | dowolny | nie ma | mapa; `cam:278-279` | mapa | mapa | ZROBIONE (bez zmian) |
| W A S D | oba | dowolny | jest | bitwa, po `code`; `bS:10818-10821` | bitwa | bitwa | ZROBIONE (bez zmian) |
| W A S D | oba | dowolny | nie ma | mapa, po `key`; `cam:278-281` | mapa | mapa | ZROBIONE (bez zmian) |
| , . | main | otwarty | dowolna | miasto; `cUF:134`, `:140` | miasto | miasto | ZROBIONE (bez zmian) |
| , . | okno 3D | otwarty | dowolna | miasto; j.w. | nic | miasto | ZROBIONE |
| , . | oba | zamknięty | dowolna | nic | nic | nic | ZROBIONE (bez zmian) |
| + - | oba | dowolny | jest | zoom bitwy; `bS:10802-10811` | zoom bitwy | zoom bitwy | ZROBIONE (bez zmian) |
| + - | oba | dowolny | nie ma | nic | nic | nic | ZROBIONE (bez zmian) |

## Inne układy klawiatury (panel otwarty, w bitwie)

| Klawisz | Web | Port przed | Port po | Wynik |
|---|---|---|---|---|
| ← → bloku numerycznego (`Numpad4`, `Numpad6`) | miasto (po `key`) | okno 3D: nic | miasto | ZROBIONE |
| Fizyczny przecinek lub kropka z innym znakiem (`б`, `<`, `;`); `,` i `.` w innym miejscu | miasto (po `code` albo `key`) | okno 3D: nic | miasto | ZROBIONE |
| Dvorak: `,` na fizycznym W, `w` na fizycznym przecinku, `v` na fizycznej kropce | miasto; kamera i tempo bitwy stoją | okno 3D: kamera albo tempo działały | main: jak web. Okno 3D: kamera i tempo stoją, miasto się nie zmienia | RÓŻNICA: `input.js` wysyła jeden komunikat, a klawisz należy też do kamery; drugi komunikat wymaga zmiany `input.js` (poza listą). Pole `webCity` |

## Klawisz trzymany

| Sytuacja (← i →, oba okna) | Web | Port po | Wynik |
|---|---|---|---|
| Panel otwiera się w bitwie | bitwa jedzie dalej do `keyup`, powtórzenia zmieniają miasto | jak web | ZROBIONE |
| Panel zamyka się w bitwie | bitwa rusza od następnego powtórzenia | jak web | ZROBIONE |
| Bitwa zaczyna się i kończy pod panelem | kamera bitwy ani mapy nie rusza, powtórzenia zmieniają miasto | jak web | ZROBIONE |
| Wciśnięty na mapie, potem panel i bitwa | nowa bitwa nie zna klawisza; po bitwie mapa jedzie do `keyup` | jak web | ZROBIONE |
| Puszczony w bitwie pod panelem | nic nie zostaje wciśnięte | jak web | ZROBIONE |
| Fokus przechodzi między oknami | jedna strona, nic się nie dzieje | klawisze są puszczane, rusza następne powtórzenie | RÓŻNICA przyjęta w D2-26 (bez zmian) |
| Pole tekstowe w `main` ma fokus | mapa jedzie (`cam:222` nie sprawdza pola), bitwa nie | nic nie jedzie | RÓŻNICA przyjęta w D2-60 (bez zmian) |

## Poza tematem

Escape wciśnięty w oknie 3D podczas bitwy w web zamyka panel miasta (`cUF:271`), w porcie nic nie robi: strażnik bitwy w `window_keys.rs` zatrzymuje go jak przed zmianą. Kandydat na osobny temat.
