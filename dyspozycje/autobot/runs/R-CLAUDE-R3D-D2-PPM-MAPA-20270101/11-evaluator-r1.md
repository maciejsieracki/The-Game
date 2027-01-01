STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101 (D2-13 MENU-KONTEKSTOWE, PPM na mapie swiata)
GOAL: Prawy klik na mapie swiata dziala w porcie jak w web, w obu oknach, ktore pokazuja mape.
ZMIANY/COMMIT: ocenione 91cbd33db2a1c3975bcbfec70a40de619f0d1327 (gałąź claude-wip/d2-ppm, scalenie wip). Baza d0306b2472db865b0f192f9ed241eda5f103f8e8.
  Diff 91cbd33 vs baza: 177 plikow (po wylaczeniu runs: 80 plikow, +3937/-419 bez runs). Poza allowlista z dispatchu: .github/workflows/frontend-v2.yml (NIE), rust-port/** (NIE: engine/bridge.rs, domain/*, view-model/*, tests/*), locales/{en,pl}/ui-city.ftl, tools/bramki-przed-push.map.json, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md, runs innych tematow (D4-MIASTA, D5-*, R3D-D2-EKRAN-LADOWANIA-3D, R3D-D3-KONIEC-GRY-DTO).
  W allowliscie, ale z kodem innych tematow: src-tauri/src/gpu3d/board_order.rs (nowy, 256 linii), gpu3d/runtime.rs (after_present / first-frame hook, testy first_frame_*), gpu3d/mod.rs, frontend-v2/src/main.ts (87 linii), frontend-v2/src/controller/gameEnd.ts, k04c/k04d, dom-harness/*.
  Wlasciwy commit tematu: b006c226791b9cb7500d2a37eee69bc1e7ddb8ff ("D2-13: prawy klik na mapie 3D odznacza jednostke jak w webie"). Jest przodkiem 91cbd33. Diff b006 vs baza: 4 pliki (runs/00-dispatch.md, runs/tabela.md, gpu3d/map_click.rs, gpu3d/runtime.rs), wszystkie w allowliscie lub w runs tematu; git diff --check czysty.
TESTY:
- Swiezy worktree 91cbd33 (/tmp/claude-0/s/463370339795/scratchpad/eval-R3D-D2-PPM-MAPA-20270101-r1, usuniety po ocenie).
- cargo test --features gpu3d --lib map_click (RUSTUP_TOOLCHAIN=1.100.1, pod flock, timeout 900): 43 passed, 0 failed, EXIT 0. Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PPM-MAPA-20270101/eval-r1-map-click.log
- Test czerwony przed zmiana (log operatora, nie powtorzone przeze mnie): /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PPM-MAPA-20270101/przed-map-click.log: FAILED a_right_release_drops_the_selection (map_click.rs:1292) i a_left_release_beside_a_held_button_is_one_click (map_click.rs:1264).
- node tools/i18n/check-new-code-en.mjs --base d0306b24 --head 91cbd33: 0 trafien, EXIT 0.
- git diff --check d0306b24..91cbd33: 1 blad, dyspozycje/autobot/runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/22-operator-r4.md:15 (trailing whitespace; plik spoza tematu, znika po usunieciu scalenia wip). git diff --check b006c22 vs baza: czysty.
- Nie uruchamiano ponownie (poza zakresem tej oceny lub zbyt kosztowne przy wspolnym cargo.lock): clippy, cargo fmt, cargo test --lib pelny, frontend-v2 (tsc, node --test, harness), bramki-przed-push, bridge_contract. Wyniki operatora dotycza b006c22 i nie sa przeze mnie potwierdzone.
- Weryfikacja cytatow web @07d2fbd72 (git show): gra/src/main.ts:32218-32232 (contextmenu: gate galeria/animacja/podsumowanie/panel miasta, exitBuildMode, dismissPlayerUnitSelectionIfAny, hideHexContextPanel) i :32354-32357 (mouseup button 2: exitBuildMode albo dismissPlayerUnitSelectionIfAny, BEZ bramek). Cytaty operatora sa zgodne z pinem; funkcja dismissPlayerUnitSelectionIfAny: :7138.
- Kryterium 2 (trasa zdarzenia): test a_right_release_drops_the_selection wysyla page-event {kind: mouseRelease, button: 2} -> on_input -> MapMouse::Dismiss -> runtime click() -> clear_selection. Trasa zgodna z wymogiem (nie bezposrednie wywolanie funkcji). Zmiana input.js nie byla potrzebna (pointerup z przyciskiem 2 juz trafia do Rust, frontend-v2/public/map3d/input.js nieruszany).
- Kryterium 3 (lewy klik, przeciaganie, Escape): testy several_buttons_click_like_in_the_web, only_a_left_click_below_the_drag_threshold_selects, escape_before_the_reload_names_the_game_it_has_changed, keys_with_a_code_work... przechodza.

ZGODNOSC Z KRYTERIUM 1 (tabela.md):
- PPM odznacza jednostke poza trybem budowy: ZROBIONE (okno 3D). Zgodne z mouseup button 2 (main.ts:32354-32357).
- Tryb budowy (exitBuildMode, main.ts:32356): BRAK z numerem pozycji D2-9. Poprawnie oznaczone.
- Panel heksa (hideHexContextPanel, main.ts:32229-32230): BRAK. Poprawnie oznaczone.
- Okno main (2D): w tabeli NIE_ZMIERZONO. Dispatch wymaga BRAK gdy port nie ma funkcji. Nie znalazlem zadnego handlera contextmenu ani button===2 w src-tauri/frontend-v2/src (poza testami), wiec wg kryterium 1 to BRAK, a nie NIE_ZMIERZONO.

BLOKADY:
1. Zakres diffu nie jest allowlista (patrz ZMIANY/COMMIT): .github/ i rust-port/ sa wprost zakazane w dispatchu. To jest wada rundy, nie tylko dopisek.
2. GOAL "w obu oknach" nie jest spelniony ani nie jest dowiedziony: okno main nie ma obslugi PPM w kodzie, a tabela klasyfikuje to jako NIE_ZMIERZONO zamiast BRAK.
3. Kryterium 3: istniejaca asercja a_left_release_beside_a_held_button_is_one_click zmieniona (byly 0 zdarzen, jest 1 zdarzenie stanu i odznaczenie). Zmiana wynika z zamierzonego zachowania PPM, ale dispatch mowi "nie osłabione"; decyzja dla Final Control, czy to akceptowalne jako zmiana zamierzona.
4. Zgodnosc z bramka contextmenu nieopisana: w web contextmenu (main.ts:32220-32224) nic nie robi w galerii, animacji, podsumowaniu bitwy i nad panelem miasta. Port Dismiss nie ma tej bramki. Web mouseup button 2 (:32354-32357) tez jej nie ma, wiec port zgadza sie z sciezka mouseup, ale tabela wiersz "PPM (contextmenu) nie robi nic..." ma status CZESCIOWO / NIE_ZMIERZONO i nie wyjasnia tego. Trzeba to zapisac jako ZROBIONE (zgodne z mouseup) albo RÓŻNICA z uzasadnieniem.
5. Test daty perf-report-pl-en.test.mjs:72 zluzowany z \d{2} na \d{1,2} w scaleniu wip. Zmiana spoza tematu; wg dopisku dispatchu jest to znana poprawka wip, ale zmienia asercje. Do akceptacji przez Final Control (niska waga).
6. Pozostalosc: katalog .target/ w worktree d2-13 (po bramce cargo) - usunieto przez ewaluatora w ramach sprzatania po bramce (plik nie nalezy do commita).

FINDINGS (dla Operatora / integracji, do naprawy na tym samym ID):
1. Usunac z gałęzi claude-wip/d2-ppm scalenie wip (commit 91cbd33) i zatwierdzic tylko b006c22679 lub jego odtworzenie bez wciagniętych zmian innych tematow. Po tym diff vs baza ma byc ograniczony do: src-tauri/src/gpu3d/map_click.rs, src-tauri/src/gpu3d/runtime.rs (tylko galąz Dismiss), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/**. Sprawdzic: git diff --name-only d0306b2472 HEAD ma dawac tylko te sciezki.
2. Jesli wip ma byc scalony (dopisek dispatchu), scalenie musi byc osobnym, jawnie zatwierdzonym krokiem integracji, a nie czescia commita tematu. Bez tego diff tematu nie przechodzi kryterium zakresu i regula NIE: rust-port/, .github/ jest naruszona.
3. Po usunieciu scalenia uruchomic ponownie bramki na commicie tematu: cargo test --features gpu3d --lib map_click (pelny --lib), clippy z cecha i bez, cargo fmt --check, git diff --check, node tools/i18n/check-new-code-en.mjs --base d0306b24 --head HEAD. Wynik wpisac do raportu.
4. tabela.md, wiersz "Prawy klik w oknie main (nie 3D) i na minimapie/bitwie": zmienic NIE_ZMIERZONO na BRAK (port nie ma obslugi PPM w 2D; zrodlo: brak contextmenu/button===2 w src-tauri/frontend-v2/src), z numerem pozycji w backlogu albo zaimplementowac i przetestowac.
5. tabela.md, wiersz "PPM (contextmenu) nie robi nic w galerii...": rozdzielic na dwa wiersze: contextmenu gate (main.ts:32220-32224) i mouseup bez bramki (main.ts:32354-32357). Opisac wynik dla portu i zaklasyfikowac (ZROBIONE/RÓŻNICA/BRAK). Usunac status CZESCIOWO, ktorego nie ma w dispatchu.
6. Decyzja dla Final Control: zmiana asercji w a_left_release_beside_a_held_button_is_one_click (map_click.rs ok. :1264-1267) jako zamierzona zmiana zachowania PPM, z odnotowaniem w tabeli. Nie wolno przy tym osłabiac innych asercji.
7. Poza zakresem tego tematu (nie blokuje D2-13, ale zgłosić do Final Control/integracji): perf-report-pl-en.test.mjs:72 zluzowany regex daty; trailing whitespace w runs/R-CLAUDE-D5-TEKSTY-K04CD-20261231/22-operator-r4.md:15 (znika po punkcie 1).

RUNDY: 1/10 (ta ocena to runda 1; FAIL wraca do Operatora na ten sam ID, bez zmiany rundy do czasu wyceny operatora)
NASTĘPNY KROK: Operator: punkty 1-5 powyzej (zakres commita, tabela, gate okna main). Potem Evaluator r2 i Final Control na tym samym ID. Integracja i push nie wykonane.
DEPLOY/PUSH: NIE WYKONANO
