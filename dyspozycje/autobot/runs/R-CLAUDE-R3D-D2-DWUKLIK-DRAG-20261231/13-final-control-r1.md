# Final Control r1: R-CLAUDE-R3D-D2-DWUKLIK-DRAG-20261231 (D2-16)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DWUKLIK-DRAG-20261231
GOAL: Przeciąganie i dwuklik w oknie map3d zachowują się jak w web (te same progi i skutki).
ZMIANY/COMMIT: stan oceniany 0149419494b1ce8e281db0671fbde3424e26cf63 (gałąź claude-wip/d2-dwuklik-drag), baza merge-base = fde9d47a6f8ef753cdb5c066e990c4266b1dbe52 (potwierdzona). Zakres diff: 4 pliki, 248 dodanych linii, 0 usuniętych: `dyspozycje/.../00-dispatch.md` (63), `dyspozycje/.../tabela.md` (38), `src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs` (27), `src-tauri/src/gpu3d/camera.rs` (120). Wszystkie w allowliście. Kod produkcyjny nie zmieniony (wszystkie dodane linie camera.rs w `mod tests`, jeden hunk `@@ -669,6 +669,126 @@ mod tests`). Final Control nie zmieniał plików gałęzi; worktree tymczasowy usunięty; `.target` usunięty (1,9 GB).
TESTY: patrz tabela K1 niżej.
BLOKADY: (1) wiersz 8 tabeli (dwuklik → panel „Pole mapy”) wymaga decyzji właściciela, czy okno 3D ma otwierać ten panel (patrz zarzut 2). (2) Pełny zestaw bramek (cargo test --lib, clippy z cechą i bez, bridge_contract, testy node frontendu, harnessy Chromium, gpu3d-lokalnie) nie uruchomiony przez FC: zrobi CI lub trzeba ich uruchomić przed integracją (patrz K1). (3) Natywne okno i zachowanie przy puszczeniu poza oknem: NIE_ZMIERZONO (zakaz uruchamiania aplikacji).
RUNDY: 1/10
NASTĘPNY KROK: decyzja właściciela w sprawie wiersza 8 tabeli (BRAK W PORCIE: panel „Pole mapy” w oknie main czy poza zakresem okna 3D); następnie integracja orkiestratora. Bez zmian kodu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## Werdykty na zarzuty

1. NAPRAW (poprawka obecna w commicie, potwierdzona przeze mnie). Trzy mutacje z zarzutu wykonane w worktree tematu (`rust-port/renderer/src/camera.rs` jest zależnością `civ-renderer` z `src-tauri/Cargo.toml:33`, więc mutacja trafia w test). Każda przywrócona z kopii, `cmp` zgodny:
   - (a) bez `if button != 0 { return; }` (renderer camera.rs:289-291): CZERWONY `other_buttons_and_release_outside_follow_the_web_controller`, `src/gpu3d/camera.rs:743`, `!apply(MouseMove 420)`.
   - (b) w `mouse_leave` dodane `is_dragging = false` (renderer camera.rs:340): CZERWONY tym samym testem, `src/gpu3d/camera.rs:754`, `apply(MouseMove 360)`.
   - (c) w `mouse_up` usunięte `is_dragging = false` (renderer camera.rs:329-330): CZERWONY tym samym testem, `src/gpu3d/camera.rs:759`, `!apply(MouseMove 440)`.
   Mutacja progu (6 → 4 px) nie została powtórzona przez FC; wynik czerwony zapisany przez Operatora w tabeli, nie zweryfikowany ponownie.
2. DO DECYZJI CZŁOWIEKA. Premisa zarzutu nie zgadza się z commitem: wiersz 8 tabeli ma status BRAK W PORCIE, nie NIE DOTYCZY, a legenda nie przypisuje mu NIE DOTYCZY. Web ma skutek: `gra/src/main.ts:32721-32731` (dblclick, `isWorldMapUnitMode()`, `showHexContextPanel`) zweryfikowany przez `git show 07d2fbd72`. Port okna 3D go nie ma (`src-tauri/src/gpu3d/camera.rs:19`, cytat `main.ts:2219`). Zachowanie web jest rozstrzygnięte, ale wykonanie wymaga panelu w oknie main, czyli zmiany poza oknem 3D i poza allowlistą. Zgodnie z regułą „nie buduj panelu bez decyzji” nic nie dodano. Decyzja o zakresie należy do właściciela.
3. NAPRAW (zrobione w tabeli). Tabela wprost pisze „PRZED = PO” i że osobnego uruchomienia na bazie nie wykonano. Teza zweryfikowana przeze mnie: `git diff --numstat` pokazuje 0 usuniętych linii w `camera.rs`, a hunk leży w `mod tests`. Pomiar PRZED z dispatchu nie został wykonany jako osobne uruchomienie; zgodnie z propozycją zarzutu jest to napisane wprost, więc uznaję to za spełnione.
4. NAPRAW (zrobione). Odnośnik D2-63 jest w wierszu 2 tabeli i w komentarzu testu `button_up_of_any_button_ends_the_map_drag`. Test używa `WindowInput::ButtonUp` (gpu3d/camera.rs:780), a `to_camera_inputs` mapuje `ButtonUp` na `MouseUp` (gpu3d/camera.rs:250). Dodatkowa mutacja (d): `ButtonUp` → `Vec::new()` w `to_camera_inputs` daje CZERWONY ten test (`src/gpu3d/camera.rs:788`). Zastrzeżenie: FC nie czytał katalogu raportów, więc treści D2-34 i D2-63 (`tabela-web.md:38`) nie zweryfikowałem; cytat `input.js` (pointerup → mouseRelease) też nie był sprawdzany.
5. ODDAL. Nazwa `double_click_in_place_does_not_move_the_camera` jest wyjaśniona w komentarzu (brak `dblclick` w `WindowInput`, dwie pary wciśnięcie/puszczenie). Nit bez wpływu na integrację.

## K1: kryteria końca zmierzone na 0149419494

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 tabela.md: zachowanie → web plik:linia → port przed i po → status | `cat tabela.md`: 9 wierszy, wszystkie kolumny obecne. Cytaty web sprawdzone przez `git show 07d2fbd72:...`: `camera.ts:25` (`DRAG_THRESHOLD_PX = 6`), `:165` (`button !== 0`), `:208` (`_onMouseUp`), `:212` (`_onWindowBlur`), `:213` (`_onDocMouseLeave`), `:228` (window mouseup), `main.ts:32721-32731` (dblclick). `git grep dblclick 07d2fbd72 -- gra/src/render gra/src/input`: brak trafień. | spełnione (z notami: „port przed” = „port po”, zadeklarowane; wiersz 9 NIE_ZMIERZONO; wiersz 8 BRAK W PORCIE, decyzja w zarzucie 2) |
| K1.2 test przez zdarzenia wejścia dla każdego zmienionego zachowania, czerwieni po cofnięciu; brak zmian produkcyjnych, jeśli port spełnia cel, i napisane wprost | `cargo test --features gpu3d --lib gpu3d::camera` (baza): 22 passed, 0 failed. Mutacje (a), (b), (c), (d): czerwone, przywrócone, `cmp` zgodny. `node --test src/map3d/map3dInput.test.mjs`: 11 pass, 0 fail (w tym `a double click sends two press/release pairs and no dblclick input`). `git diff --numstat` camera.rs: 120+/0-. | spełnione dla: bramka przycisku, mouseleave, mouseup, ButtonUp, dblclick (JS). Próg: wynik Operatora, nie powtórzony. Zastrzeżenie: „pętla okna” = `rig.apply(WindowInput)` i zdarzenia DOM w JS, nie natywne okno (NIE_ZMIERZONO). |
| K1.3a istniejące testy nie usunięte ani nie osłabione | `git diff fde9d47a6f..HEAD` linie `^-` (bez nagłówków): 0; numstat: 0 usuniętych we wszystkich plikach | spełnione |
| K1.3b bramki zielone: cargo test gpu3d | `gpu3d::camera`: 22 passed (j.w.). Pełny `cargo test --lib`: nie uruchomiono przez FC. | część zmierzona |
| K1.3c cargo fmt --check | `RUSTUP_TOOLCHAIN=1.100.1 cargo fmt --check` w `src-tauri`: rc 0 | spełnione |
| K1.3d git diff --check | `git diff --check fde9d47a6f..HEAD`: rc 0 | spełnione |
| K1.3e check-new-code-en | `node tools/i18n/check-new-code-en.mjs --base fde9d47a6f --head HEAD`: rc 0, 0 trafień, 147 linii sprawdzonych; grep polskich znaków w dodanych liniach `src-tauri/src`, `frontend-v2/src`: 0 | spełnione |
| K1.3f bramki przed pushem (szybkie) | `node tools/bramki-przed-push.mjs --base fde9d47a6f` (z `flock cargo.lock`, cel cargo tymczasowy): rc 0. Zielone: git-diff-check, i18n-kod-en, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Czerwone: brak. | spełnione dla szybkich bramek |
| K1.3g bramki długie i tylko CI | Nie uruchomiono przez FC: cargo test --lib (pełny), clippy z cechą i bez, bridge_contract (lib.rs nie zmieniany, nie dotyczy), frontend-v2-testy-node (pełny), gpu3d-lokalnie, harnessy Chromium (mapa-duża, newgame), tauri-gpu3d/tauri-windows/msrv (tylko CI). Powód: czas (build ~9 min) i brak gwarancji środowiska. | NIEZMIERZONE (wymienione osobno) |
| K1.4 NAJPIERW: raporty D2-34 i D2-63 przeczytane | Nie mierzalne przez FC: katalog raportów jest poza zakresem tej roli. | NIEZMIERZONE (powód: zakres roli) |
| K1.5 format raportu i zapis | Ten plik zawiera wszystkie pola kontraktu i tabelę K1 | spełnione |

## Notatki dla integracji

- Obecny stan commita jest spójny z dispatchem w punktach zmierzonych. Blokerem integracji jest tylko decyzja właściciela w sprawie wiersza 8, nie błąd kodu.
- Zestaw długich bramek (w tym clippy i pełny lib) musi przejść w CI lub lokalnie przed integracją; FC tego nie potwierdził.
- Nie pushowano, nie mergowano, nie tworzono PR, nie zmieniano `gra/`, nie uruchamiano natywnej aplikacji.
