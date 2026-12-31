# Tabela: kursor mapy web vs port map3d (D2-11, R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231)

Źródło web: pin 07d2fbd72 (wyłącznie `git show` / `git grep`). Port: runda 2, commit z gałęzi claude-wip/d2-kursor (po 5a5308b13e).

Runda 1: pomiar PRZED = PO (brak zmian w kodzie). Runda 2: kolumna „Port po” opisuje wdrożenie.

| Stan / tryb (web) | Web plik:linia @07d2fbd72 | Kursor web | Port przed (map3d) | Port po | Wynik |
|---|---|---|---|---|---|
| Domyślny: brak zaznaczonej jednostki gracza, animacja, poza trybem świata, opuszczenie płótna, budowa | main.ts:14733-14734 (`applyMapCanvasCursor`), main.ts:32272-32344 | `default` (`CURSOR_MAP_DEFAULT`, ui/mapUnitCursor.ts:52) | `body { cursor: default }` (public/map3d/index.html:10) | `MapCursor::Default` (map_click.rs), `send_cursor` w runtime.rs wysyła `default` przy zmianie; `setCursor('default')` w input.js | ZROBIONE |
| Miecz: atak na widoczną wrogą jednostkę (ruchLeft > 0) lub obce miasto w zasięgu 1 heksu | ui/mapUnitCursor.ts:7-16, :89-95; main.ts:32320 | `url(miecz) 12 4, crosshair` | BRAK (brak `resolveMapUnitCursor`) | `MapCursor::Sword` w `map_cursor` (map_click.rs), CSS w input.js `MAP_CURSORS.sword` | ZROBIONE (kursor; test kursora miecza NIE dodany, patrz raport) |
| Domek: wejście na heks własnego miasta w zasięgu | ui/mapUnitCursor.ts:29-38, :103 | `url(domek) 12 20, pointer` | BRAK | `MapCursor::EnterCity`, `MAP_CURSORS.enterCity` | ZROBIONE (kursor; test NIE dodany) |
| Spinacz: scalenie z własną armią na heksie w zasięgu | ui/mapUnitCursor.ts:18-27, :111 | `url(spinacz) 6 20, pointer` | BRAK | `MapCursor::Merge`, `MAP_CURSORS.merge`; test `map_cursor_joins_an_own_army_on_a_reachable_hex` | ZROBIONE |
| Ruch: pusty heks w zasięgu | ui/mapUnitCursor.ts:40-50, :112 | `url(idący żołnierz) 8 12, crosshair` | BRAK | `MapCursor::Move`, `MAP_CURSORS.move`; test `map_cursor_is_a_move_on_a_reachable_hex_and_default_otherwise` | ZROBIONE |
| Kursory bitwy polowej (łuk / miecz / krzyż, miejsce walki) | battle/battleScene.ts:696-709, :11551-11574, :12134, :12164 | `CURSOR_BOW`, `CURSOR_SWORD`, `crosshair`, `default` | nie dotyczy okna map3d | w bitwie `send_cursor` daje `default` | POZA ZAKRESEM D2-11 (dispatch: „Kursory bitwy polowej poza zakresem”) |

## Zgodność stałych (test)

`src/map3d/map3dCursor.test.mjs` składa każdą wartość z `src/ui/mapUnitCursor.ts` (literały SVG, `encodeURIComponent`, punkt zaczepienia, fallback) i porównuje z `MAP_CURSORS` z `public/map3d/input.js`. Sprawdzono też mutację (punkt zaczepienia `12 4` → `12 5`): test czerwienieje, po przywróceniu zielony.

## Co nie jest zmierzone

- Okno natywne i Windows: NIE_ZMIERZONO (dispatch: bez natywnego uruchamiania aplikacji).
- Ścieżka `cursor_to_window` → `window.eval` → `setCursor` nie ma testu jednostkowego; zweryfikowano kompilacją, typami i testem JS na `setCursor` przez test strony.
