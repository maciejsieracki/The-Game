# Tabela: prawy klik na mapie swiata (D2-13), web @07d2fbd72 -> port

| Zachowanie web | Dowod web (plik:linia @07d2fbd72) | Port PRZED | Port PO | Status |
|---|---|---|---|---|
| PPM (mouseup, przycisk 2) poza trybem budowy: odznacza jednostke gracza | gra/src/main.ts:32353-32358 (`if (e.button === 2) ... dismissPlayerUnitSelectionIfAny()`), funkcja :7138 | brak reakcji (`map_click.rs` ClickTracker: `MouseRelease` button != 0 -> None) | `map_click.rs` `on_input`: `MouseRelease`/`ButtonUp` button 2 -> `MapMouse::Dismiss`; `runtime.rs` `click()`: `clear_selection` (jak Escape) | ZROBIONE (okno 3D) |
| PPM na mapie w trybie budowy: anuluje tryb budowy (exitBuildMode) | gra/src/main.ts:32356 (`if (buildModeOpen) { exitBuildMode(); }`), :16526 | brak | brak trybu budowy w porcie (brak `exitBuildMode` / `buildModeOpen` w frontend-v2/src/main.ts i controller) | BRAK (poz. D2-9 ULEPSZENIA-BUDOWA-OKNO) |
| PPM zamyka panel kontekstowy heksa (hideHexContextPanel) | gra/src/main.ts:32229-32230 (contextmenu), :13700 | brak | brak panelu heksa w porcie (brak `hideHexContextPanel` w frontend-v2/src) | BRAK (brak funkcji w porcie) |
| PPM (contextmenu) nie robi nic w galerii, podczas animacji, przy podsumowaniu bitwy i nad panelem miasta | gra/src/main.ts:32220-32224 | n/d (menu kontekstowe nie bylo otwierane; preventDefault w input.js:235) | zachowane: `click()` dla Dismiss nie sprawdza animacji; brak bramki galerii/podsumowania po stronie okna 3D (NIE_ZMIERZONO w tym zakresie) | CZESCIOWO / NIE_ZMIERZONO |
| PPM pod bitwa (canvas bitwy przejmuje mysz) | gra/src/main.ts (canvas map, mouseup) + battleScene | n/d | `on_input`: `covered` -> None, brak Dismiss | ZROBIONE (test: `click_under_a_battle_never_reaches_the_map` nie zmieniony) |
| Lewy klik, przeciaganie dowolnym przyciskiem (D2-63), Escape | main.ts:32354+, D2-63 | zielone | zielone: `a_left_release_beside_a_held_button_is_one_click` (zmieniona tylko asercja PPM), pozostale testy map_click bez zmian | ZACHOWANE |
| Prawy klik w oknie `main` (nie 3D) i na minimapie/bitwie | nie sprawdzone w tej rundzie | n/d | n/d | NIE_ZMIERZONO (nie uruchomiono w tej rundzie; zmiana tylko w oknie 3D) |
| Natywne okno Tauri, Windows | n/d | n/d | n/d | NIE_ZMIERZONO (zakaz uruchamiania natywnej aplikacji) |

Testy (cargo test --features gpu3d --lib):
- PRZED: map_click 41 ok, 2 FAILED (`a_left_release_beside_a_held_button_is_one_click` asercja PPM, `a_right_release_drops_the_selection`).
- PO: map_click 43 ok; pelny --lib 458 ok, 0 failed, 14 ignored.
