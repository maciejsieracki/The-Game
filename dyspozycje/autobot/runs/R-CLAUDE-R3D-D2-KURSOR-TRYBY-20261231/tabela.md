# Tabela: kursor mapy web vs port map3d (D2-11, R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231)

Źródło web: pin 07d2fbd72 (wyłącznie `git show` / `git grep`). Port: baza worktree 8052db9197 (gałąź claude-wip/d2-kursor).

Pomiar PRZED = pomiar PO: brak zmian w kodzie (patrz raport, sekcja ZMIANY/COMMIT).

| Stan / tryb (web) | Web plik:linia @07d2fbd72 | Kursor web | Port przed (map3d) | Port po | Wynik |
|---|---|---|---|---|---|
| Domyślny: brak zaznaczonej jednostki gracza, animacja, poza trybem świata, opuszczenie płótna | main.ts:14733-14734 (`applyMapCanvasCursor`), main.ts:32276, :32290, :32297, :32304, :32310, :32344 | `default` (`CURSOR_MAP_DEFAULT`, ui/mapUnitCursor.ts:52) | brak ustawiania kursora w gpu3d; `body { cursor: default }` (public/map3d/index.html:10) | bez zmian | ZROBIONE (ten sam kursor) |
| Tryb budowy (zakładanie miasta / ulepszenie / cud) | main.ts:32272-32277 | `default` | jak wyżej; ghost w build_ghost.rs nie zmienia kursora | bez zmian | ZROBIONE (ten sam kursor) |
| Miecz: atak na widoczną wrogą jednostkę (ruchLeft > 0) lub miasto wroga w zasięgu 1 heksu | ui/mapUnitCursor.ts:7-16, :89-95; main.ts:32320 | `url(miecz) 12 4, crosshair` | brak (w porcie nie ma `resolveMapUnitCursor`) | bez zmian | BRAK W PORCIE |
| Domek: wejście na heks własnego miasta w zasięgu | ui/mapUnitCursor.ts:29-38, :103 | `url(domek) 12 20, pointer` | brak | bez zmian | BRAK W PORCIE |
| Spinacz: scalenie z własną armią na heksie w zasięgu | ui/mapUnitCursor.ts:18-27, :111 | `url(spinacz) 6 20, pointer` | brak | bez zmian | BRAK W PORCIE |
| Ruch: pusty heks w zasięgu | ui/mapUnitCursor.ts:40-50, :112 | `url(idący żołnierz) 8 12, crosshair` | brak | bez zmian | BRAK W PORCIE |
| Kursory bitwy polowej (łuk / miecz / krzyż, miejsce walki) | battle/battleScene.ts:696-709, :11551-11574, :12134, :12164 | `CURSOR_BOW`, `CURSOR_SWORD`, `crosshair`, `default` | nie dotyczy okna map3d; w gpu3d nie ma ustawiania kursora (battle.rs, battle_layer.rs) | bez zmian | POZA ZAKRESEM D2-11 (ścieżka battle/, nie main/render/input) — do decyzji właściciela |

## Co sprawdzono

- Web: `git grep` po `style.cursor`, `.cursor =`, `cursor:` w `gra/src` @07d2fbd72. Jedyny setter kursora płótna mapy w main.ts/render/input to `applyMapCanvasCursor` (main.ts:14733-14734).
- Port: `git grep -i cursor` w `src-tauri/src/gpu3d`, `src-tauri/frontend-v2/public/map3d`, `src-tauri/frontend-v2/src`. Trafienia dotyczą stylów przycisków, nie kursora okna map3d. Brak `set_cursor`/`CursorIcon`/`setCursor` w `src-tauri`, z wyjątkiem komentarza w mapUnitCursor.ts (tylko w `frontend-v2/src/ui`, nieużywany).
- Port: `src-tauri/frontend-v2/src/ui/mapUnitCursor.ts` istnieje jako kopia 1:1, ale nie jest wpięty (PORTING-QUEUE.md:95: „REGUŁA", wymaga proponowanego `HexContextDto.cursorAction`, którego nie ma w DTO).
- Jedyny kursor w oknie map3d to `default` z CSS. Zgodny z web dla wszystkich trybów, które w porcie istnieją (default, budowa).

## Wniosek

Trzy tryby z wyzwalacza (ruch, atak, wejście do miasta / scalenie) są BRAK W PORCIE. Dispatch zabrania ich budowy. Kryterium 4 („wynikiem rundy jest wdrożenie”) nie da się spełnić bez budowy brakujących trybów.
