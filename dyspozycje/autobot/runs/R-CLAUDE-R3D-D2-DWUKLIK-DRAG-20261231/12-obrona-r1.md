STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DWUKLIK-DRAG-20261231 (dział D2 OKNO, pozycja D2-16)
GOAL: Przeciąganie i dwuklik w oknie map3d zachowują się jak w web (te same progi i skutki).
ZMIANY/COMMIT: commit 0149419494b1ce8e281db0671fbde3424e26cf63 (gałąź lokalna claude-wip/d2-dwuklik-drag, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-16, baza b91fd1dd0e). Allowlista zachowana: src-tauri/src/gpu3d/camera.rs (tylko blok mod tests: nowy test ButtonUp, asercje, komentarz), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-DWUKLIK-DRAG-20261231/tabela.md. Kod produkcyjny nadal bez zmian (rust-port/renderer/src/camera.rs po mutacjach przywrócony, cmp zgodny z kopią). gra/, rust-port/, .github/ nietknięte. Pliki 10-operator-r1.md, 11-evaluator-r1.md i 12-obrona-r1.md pozostają untracked (nie są w commicie).
TESTY:
- Odpowiedzi na zarzuty Evaluatora: patrz pole odpowiedzi (1-5).
- Bazowy `cargo test --features gpu3d --lib gpu3d::camera` (RUSTUP_TOOLCHAIN=1.100.1, flock + timeout 900 s, CARGO_INCREMENTAL=0): 22 passed, 0 failed (21 z bazy + nowy test button_up_of_any_button_ends_the_map_drag).
- Mutacje (każda w rust-port/renderer/src/camera.rs, przywracane z kopii, cmp zgodny po każdej):
  - próg (runda 1 Operatora) DRAG_THRESHOLD_PX 6.0 → 4.0: drag_dead_zone_is_six_css_pixels_at_scale_1_5 CZERWONY (assertion !rig.apply(MouseMove 309)).
  - (a) bez `if button != 0 { return; }` w mouse_down: other_buttons_and_release_outside_follow_the_web_controller CZERWONY (src/gpu3d/camera.rs:743, !apply(MouseMove 420)).
  - (b) w mouse_leave dodane is_dragging = false: other_buttons_and_release_outside_follow_the_web_controller CZERWONY (src/gpu3d/camera.rs:754, apply(MouseMove 360)).
  - (c) w mouse_up usunięte is_dragging = false: other_buttons_and_release_outside_follow_the_web_controller CZERWONY (src/gpu3d/camera.rs:759, !apply(MouseMove 440)).
- Pierwsza wersja testu other_buttons_... nie czerwieniała przy (a) i (c). Dopisano asercje na kolejnym ruchu po wciśnięciu przycisku 2 i po mouseup. Po tym każda mutacja czerwieni.
- Pierwszy przebieg nowego testu button_up_... padł na mojej asercji (ruch wzbudzający przeciąganie zwraca false, bo CameraRig::apply zwraca true tylko przy zmianie focus_state). Poprawiono asercje; bazowy przebieg zielony.
- cargo fmt --check: exit 0. git diff --check: czysto. node tools/i18n/check-new-code-en.mjs --base fde9d47a6f8ef753cdb5c066e990c4266b1dbe52 --head HEAD: 0 trafień, 147 dodanych linii w 2 plikach sprawdzonych, exit 0.
- PRZED = PO dla kodu produkcyjnego: zapisane wprost w tabela.md (diff produkcyjny zerowy, jeden hunk `@@ -669,6 +669,92 @@ mod tests`). Osobnego uruchomienia na bazie fde9d47a6f nie wykonano.
- Nie powtórzono w tej rundzie pełnego cargo test --lib, clippy, tsc ani node --test: zmiana w tej rundzie dotyczy tylko bloku testów w camera.rs (oraz tabeli). Wyniki pełnych bramek z rundy 1 (402 passed w --lib, clippy z cechą i bez zielone, 889 testów frontu, 883 pass) pozostają z raportu Operatora i nie zostały tu potwierdzone ponownie.
- Sprzątanie: .target w worktree usunięty po bramkach. Worktree nie usunięty.

BLOKADY:
- Natywne okno i Windows: NIE_ZMIERZONO (zakaz w temacie). Dostarczenie puszczenia przycisku poza webview nie zweryfikowane.
- Dwuklik w web otwiera panel „Pole mapy” (main.ts:32721-32733, tryb isWorldMapUnitMode). Okno 3D nie ma trybu jednostek ani panelu (gpu3d/camera.rs:19), a panel leży w oknie main, poza allowlistą tematu. Status BRAK W PORCIE (nie NIE DOTYCZY). Panelu nie zbudowano: wymagałoby to zmian poza allowlistą i nie jest to konflikt web, więc nie zgłaszam DECISION_REQUIRED. Jeśli orkiestrator chce ten skutek w porcie, to osobny temat w main.
- Bramki tylko-CI (frontend-v2.yml, tauri-gpu3d.yml itp.) nie uruchomione lokalnie w tej rundzie.
- Odchylenie od dispatchu: stopka commitu. Dispatch podaje Co-Authored-By: Claude <noreply@anthropic.com>. Zastosowano stopkę z konfiguracji sesji: Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session (ten sam link). Jeśli projekt wymaga wersji z dispatchu, trzeba ją poprawić przy scalaniu.
- Incydent procesowy w tej rundzie: uruchomiony skrypt mutacji czekał na flock; został zatrzymany przed kompilacją (proces mój), a plik renderera przywrócony z kopii przed kolejnym przebiegiem (cmp zgodny). Brak wpływu na commit.

RUNDY: 1/10 (runda 1; ta obrona to Obrona r1 w tej rundzie)
NASTĘPNY KROK: Evaluator r2 na commicie 0149419494b1ce8e281db0671fbde3424e26cf63 (w szczególności: mutacje (a)-(c) i nowy test ButtonUp), potem Final Control. Integracja i push wykonuje orkiestrator, nie ta rola.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ. Wykonano trzy mutacje (a) bramka przycisku, (b) mouseleave, (c) mouseup, z przywróceniem z kopii i cmp. Każda czerwieni other_buttons_and_release_outside_follow_the_web_controller (wyniki w TESTY). Przy okazji pierwsza wersja testu nie czerwieniła przy (a) i (c); dopisano asercje na ruch po wciśnięciu drugiego przycisku (420) i po mouseup (440), src-tauri/src/gpu3d/camera.rs:742-761. Dowód: log mutacji w katalogu logów runu, w tym mutA/mutB/mutC.
2. PRZYJMUJĘ. Wiersz 8 tabela.md zmieniony na BRAK W PORCIE z uzasadnieniem zakresu: gpu3d/camera.rs:19 (okno 3D bez trybu jednostek), panel w main poza allowlistą. Legenda NIE DOTYCZY zmieniona na zgodną z użyciem (skutek bez wpływu na okno 3D). Panelu nie budowano. Test double_click_in_place_does_not_move_the_camera opisuje w komentarzu, że pokrywa tylko brak ruchu kamery (camera.rs:707-709).
3. PRZYJMUJĘ. tabela.md, sekcja pod tytułem: „PRZED = PO (wprost)”. Dowód: git diff fde9d47a6f HEAD -- src-tauri/src/gpu3d/camera.rs ma jeden hunk `@@ -669,6 +669,92 @@ mod tests`; zmiana JS dotyczy tylko pliku *.test.mjs. Osobnego uruchomienia na bazie nie wykonano, co wpisano.
4. PRZYJMUJĘ. tabela.md, wiersz 2: odnośnik do D2-63 (R-CLAUDE-R3D-D2-MYSZ-I-PRZEWIJANIE-MAIN-20261224/tabela-web.md:38, przycisk boczny kończy przeciąganie) i wskazanie testów: MouseUp w other_buttons_..., ścieżka ButtonUp w nowym teście button_up_of_any_button_ends_the_map_drag (camera.rs:762-780 ok., test zielony w bazie). Testy battle_camera.rs:1311 i map_click.rs:1053 wskazane jako pokrywające bitwę i klik mapy, nie kamerę mapy. Brak testu ButtonUp dla kamery mapy został dopisany.
5. PRZYJMUJĘ. Komentarz w camera.rs (przed double_click_in_place_does_not_move_the_camera) wyjaśnia, że WindowInput nie ma dblclick i test wysyła dwie pary wciśnięcie/puszczenie, jak map3dInput.test.mjs. Komentarz po angielsku (reguła KOD-EN, check-new-code-en: 0 trafień).
