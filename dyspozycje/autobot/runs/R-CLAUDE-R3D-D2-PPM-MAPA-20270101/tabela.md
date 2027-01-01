# Tabela: prawy klik na mapie swiata (D2-13), web @07d2fbd72 -> port

Commit kodu: b006c22679 (poprawka obrony R1 w kolejnym commicie; branch claude-wip/d2-ppm bez scalenia wip).

| Zachowanie web | Dowod web (plik:linia @07d2fbd72) | Port PRZED | Port PO | Status |
|---|---|---|---|---|
| PPM (mouseup, przycisk 2) poza trybem budowy: odznacza jednostke gracza (okno 3D) | gra/src/main.ts:32354-32356 (`if (e.button === 2) { ... dismissPlayerUnitSelectionIfAny(); }`), funkcja :7138 | brak reakcji (`map_click.rs` ClickTracker: `MouseRelease` button != 0 -> None) | `map_click.rs:112` `MouseRelease`/`ButtonUp` button 2 -> `MapMouse::Dismiss` (bez bramki galerii/animacji, jak web :32354); `runtime.rs:763` `click()`: `clear_selection` (jak Escape) | ZROBIONE (okno 3D) |
| PPM (mouseup, przycisk 2) w trybie budowy: anuluje tryb budowy (exitBuildMode) | gra/src/main.ts:32355 (`if (buildModeOpen) { exitBuildMode(); return; }`), :16526 | brak | brak trybu budowy w porcie (brak `exitBuildMode` / `buildModeOpen` w frontend-v2/src/main.ts i controller) | BRAK (poz. D2-9 ULEPSZENIA-BUDOWA-OKNO) |
| PPM zamyka panel kontekstowy heksa (hideHexContextPanel) | gra/src/main.ts:32229 (contextmenu), :13700 | brak | brak panelu heksa w porcie (brak `hideHexContextPanel` w frontend-v2/src) | BRAK (brak funkcji w porcie) |
| PPM (contextmenu) bramka: nic nie robi w galerii, podczas animacji, przy podsumowaniu bitwy i nad panelem miasta | gra/src/main.ts:32218-32221 (`preventDefault`; `return` przy galleryOn / isAnimating / isPostBattleSummaryOpen / isPointOverCityPanelUi) | n/d (brak handlera contextmenu; `preventDefault` w public/map3d/input.js:235) | brak bramki contextmenu w porcie: `runtime.rs:763` Dismiss wykonuje sie przed sprawdzeniem ruchu (`runtime.rs:783`) i bez sprawdzenia galerii / podsumowania. Skutek na jednostke zgodny z web, bo web odznacza takze w `mouseup` (main.ts:32354, bez bramki); roznica dotyczy akcji z contextmenu (hideHexContextPanel = wiersz BRAK powyzej) | RÓŻNICA (bramka contextmenu nieodtworzona; panel miasta w oknie main nie sprawdzony w tej rundzie) |
| PPM (mouseup, przycisk 2) pod bitwa (canvas bitwy przejmuje mysz) | gra/src/main.ts (canvas map, mouseup) + battleScene | n/d | `map_click.rs:112` `(!covered)`: przy `covered` brak Dismiss; test `click_under_a_battle_never_reaches_the_map` nie zmieniony | ZROBIONE (okno 3D) |
| Prawy klik w oknie `main` (nie 3D) | gra/src/main.ts:32218 i :32352 (kanwa mapy w oknie main) | brak | brak: `git grep -i "contextmenu\|button === 2\|button == 2\|button !== 2" -- src-tauri/frontend-v2/src src-tauri/src` (bez testow) = 0 trafien; jedyne `event.button !== 0` to ui/bottomBarHud.ts:308 | BRAK (poz. D2-13 w oknie main; GOAL "w obu oknach" NIE spelniony) |
| Prawy klik na minimapie i w bitwie (poza canvas mapy) | gra/src/main.ts:32352-32356 (tylko canvas mapy) | n/d | nie sprawdzone w tej rundzie (poza zakresem zmiany, ktora dotyczy mapy 3D) | NIE_ZMIERZONO (nie uruchomiono w tej rundzie) |
| Lewy klik, przeciaganie dowolnym przyciskiem (D2-63), Escape | gra/src/main.ts:32352+, D2-63 | zielone | zielone: `a_left_release_beside_a_held_button_is_one_click` (asercja po PPM zmieniona na zamierzone odznaczenie, patrz nizej), pozostale testy map_click bez zmian | ZACHOWANE |
| Natywne okno Tauri, Windows | n/d | n/d | n/d | NIE_ZMIERZONO (zakaz uruchamiania natywnej aplikacji) |

Zmiana asercji w testach (kryterium 3):
- `map_click.rs` `a_left_release_beside_a_held_button_is_one_click` (ok. :1270-1271): PRZED `assert_eq!(w.state_events(), [] as [Value; 0])` po PPM (przycisk 2); PO `assert_eq!(w.selected(), None)` i `assert_eq!(w.state_events().len(), 1)`. Zmiana wynika z zamierzonego zachowania (web main.ts:32354-32356: PPM odznacza jednostke gracza). Reszta testu (lewy klik = 1 zdarzenie, kamera bez zmian, anulowane wcisniecie) bez zmian. Akceptacja zmiany asercji: Final Control.
- Nowy test `a_right_release_drops_the_selection` (map_click.rs ok. :1283-1304): czerwony przed zmiana (log operatora), przechodzi po zmianie.

Testy (komendy z worktree, CARGO_TARGET_DIR poza worktree, pod flock cargo.lock):
- PRZED (baza d0306b24 + kod operatora, log operatora): map_click 41 ok, 2 FAILED (`a_left_release_beside_a_held_button_is_one_click`, `a_right_release_drops_the_selection`).
- PO, commit kodu b006c22 bez scalenia wip: `cargo test --features gpu3d --lib map_click` = 43 passed, 0 failed; `cargo test --features gpu3d --lib` = 458 passed, 0 failed, 14 ignored; `cargo fmt --check` = 0; `cargo clippy --features gpu3d --lib` = 0 ostrzezen, exit 0.
- `node tools/i18n/check-new-code-en.mjs --base d0306b2472 --head HEAD` = 0 trafien, exit 0.
- `git diff --check d0306b2472 HEAD` = czysto.
- `git diff --name-only d0306b2472 HEAD` = 4 pliki kodu/runs: gpu3d/map_click.rs, gpu3d/runtime.rs, runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/00-dispatch.md, 10-operator-r1.md, tabela.md (razem 5 plikow runs+kod, wszystkie w allowliscie/runs).
