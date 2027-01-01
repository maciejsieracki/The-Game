# Raport Evaluatora, runda 4/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101 (D2-13 MENU-KONTEKSTOWE)
GOAL: Prawy klik na mapie świata działa w porcie jak w web, w obu oknach, które pokazują mapę.
ZMIANY/COMMIT: ocenione 5ae2f6e3acc6740efdabaa16c552db24a474b084 (claude-wip/d2-ppm). Własny zakres względem wip a00ca45d43: 14 plików, wszystkie w allowliście: `src-tauri/frontend-v2/src/controller/hexInfoSlot.ts` (nowy), `controller/hexSelection.ts`, `src/main.ts`, `src/rendering/hexPick.test.mjs`, `src/ui/hexInfoPanel.test.mjs`, `src/i18n/perf-report-pl-en.test.mjs`, `src-tauri/src/gpu3d/map_click.rs`, `src-tauri/src/gpu3d/runtime.rs`, pliki `runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/*`. Brak zmian w `gra/`, `src-tauri/src/lib.rs`, `package.json`, `siege_tests.rs`, `scene.rs`. Diff względem bazy dispatchu (d0306b2) obejmuje 470 plików, ale to skutek scalenia wip (`a1692ff09e`), zaakceptowanego w dopisku rundy 2.
TESTY (Evaluator, świeży worktree na 5ae2f6e3, worktree usunięty):
- `node --test src/rendering/hexPick.test.mjs src/ui/hexInfoPanel.test.mjs src/i18n/perf-report-pl-en.test.mjs`: 23 pass, 0 fail.
- `npx tsc --noEmit` (frontend-v2): rc 0.
- `cargo test --features gpu3d --lib gpu3d::map_click` (RUSTUP_TOOLCHAIN=1.100.1, pod flock, timeout): 43 passed, 0 failed, w tym `a_right_release_drops_the_selection`, `a_left_release_beside_a_held_button_is_one_click`, `click_under_a_battle_never_reaches_the_map`.
- `node tools/i18n/check-new-code-en.mjs --base a00ca45d43 --head HEAD`: 0 trafień, rc 0. Także względem bazy dispatchu: 0 trafień, rc 0.
- `git diff --check a00ca45d43 HEAD`: czysto.
- Nie uruchamiano ponownie: pełnego `bramki-przed-push.mjs`, `npm run check`, harnessów i18n, pełnego `cargo test --lib`, mutacji. Operator raportuje je jako zielone (rundy 3 i 4). Natywnej aplikacji Tauri nie uruchamiano (zgodnie z dispatchem). Windows i natywne okno: NIE_ZMIERZONO.

BLOKADY: brak blokad środowiskowych. Powód FAIL jest w kodzie testów (ustalenie 1).

KRYTERIA KOŃCA (ocena Evaluatora):
1. Tabela `tabela.md` (PRZED/PO, plik:linia, ZROBIONE/RÓŻNICA/BRAK): SPEŁNIONE, z zastrzeżeniem ustalenia 2. Wiersze web zweryfikowane: `gra/src/main.ts:32354-32356` (mouseup przycisk 2, dismissPlayerUnitSelectionIfAny, :7138), `:32218-32230` (contextmenu, bramki), `:13700` (hideHexContextPanel). Wiersz `.pb-overlay` zgodny: w web `gra/src/ui/preBattle.ts:438` i w porcie `src-tauri/frontend-v2/src/ui/preBattle.ts:442` mają `pointer-events:none`, więc dowód poprawiony w rundzie 4 jest prawdziwy.
2. Test przechodzący prawdziwą trasą zdarzenia (input.js → kontroler → stan zaznaczenia): CZĘŚCIOWO. Okno main: SPEŁNIONE, testy `hexPick.test.mjs` i `hexInfoPanel.test.mjs` wysyłają prawdziwe zdarzenia DOM na svg przez `attachHexSelection` i `attachHexInfoSlot`. Okno 3D: NIE SPEŁNIONE w części input.js. Test Rust `a_right_release_drops_the_selection` podaje gotowy JSON `mouseRelease` (button 2) do `Window::page`, a nie wynik `public/map3d/input.js`. Żaden test JS nie sprawdza, że input.js wysyła prawy przycisk (patrz ustalenie 1).
3. Lewy klik, przeciąganie i Escape jak przed zmianą; istniejące testy nie usunięte ani nie osłabione; bramki zielone: SPEŁNIONE w zakresie sprawdzonym przez Evaluatora (43 testy map_click, 23 testy node, tsc). Zmieniona asercja w `a_left_release_beside_a_held_button_is_one_click` (map_click.rs ok. :1264-1268) była zaakceptowana w dopisku rundy 2, a nowa asercja sprawdza zdarzenie zaznaczenia, więc nie jest osłabieniem. Ścieżka Escape nie była zmieniana (diff nie dotyka `clear_selection`).

ZGODNOŚĆ Z WEB (sprawdzone na @07d2fbd72):
- Okno 3D: PPM (mouseup, przycisk 2) odznacza jednostkę bez bramki galerii i animacji, zgodnie z `main.ts:32354-32356`. Port: `map_click.rs` gałąź `MouseRelease`/`ButtonUp` button 2 → `MapMouse::Dismiss`, `runtime.rs` → `clear_selection`.
- Okno main: contextmenu z bramką podsumowania bitwy (`isPostBattleSummaryOpen`) i zamknięciem panelu heksa; mouseup przycisk 2 odznacza jednostkę tylko w grze 3D (`is3dGame()`), co jest uzasadnione w tabeli.
- Bramki galerii (`galleryOn`) i animacji nie mają czytelnika w frontend-v2: pole `galleryOn` w `viewmodel/types.ts:1902` jest tylko w typie i nigdzie nie jest ustawiane ani czytane (sprawdzone grepem). Wpis BRAK/RÓŻNICA w tabeli jest uczciwy.
- Tryb budowy (exitBuildMode) nie jest w porcie: `mapUiState.ts` mówi wprost, że main nigdy nie ustawia `setBuildMode`, więc stan zostaje `off`. Wiersz BRAK z odwołaniem do D2-9 jest poprawny.

USTALENIA:
1. [ważne, kryterium 2] Brak testu odcinka input.js dla prawego przycisku. `src-tauri/frontend-v2/public/map3d/input.js:138-140` zamienia `pointerup` na `mouseRelease` z `button: e.button`, a `:142-145` zamienia `mouseup` na `buttonUp`. Rejestracja zdarzeń jest w `:224-228`. Plik testowy `src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs` ma 11 testów, żaden nie używa `button: 2`. Test Rust `a_right_release_drops_the_selection` (`src-tauri/src/gpu3d/map_click.rs`, ok. :1283-1304) wstrzykuje JSON zamiast wyjścia input.js. Oczekiwana poprawka: w `src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs` dodać test: `pointerup` z `button: 2` daje `{ kind: 'mouseRelease', button: 2, x, y }`, a `mouseup` z `button: 2` daje `{ kind: 'buttonUp', button: 2, x, y }`. Opcjonalnie w `map_click.rs` jeden test wchodzący przez ten sam payload. Po poprawce kryterium 2 jest spełnione, a test czerwieni się po cofnięciu `input.js` lub gałęzi `Dismiss`.
2. [nit, tabela.md] Wiersz "PPM (mouseup, przycisk 2) w trybie budowy" pisze: "brak `exitBuildMode` / `buildModeOpen` w frontend-v2/src/main.ts i controller". To nieprecyzyjne: `src-tauri/frontend-v2/src/controller/bridgeTypes.ts:58` ma pole `buildModeOpen`, a `controller/mapUiState.ts:8-11` ma typ `MapBuildMode` i pole `buildMode` w `MapUiState` (czytane przez `gpu3d/build_ghost.rs`). Oczekiwana poprawka: napisać, że stan trybu budowy istnieje w `mapUiState.ts` i `gpu3d/map_ui.rs`, ale nigdy nie przechodzi poza `off` (brak panelu budowy, D2-9). Status BRAK zostaje bez zmian.
3. [nit] `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72-74`: po nowej asercji `assert.ok(text.includes(\`Data: ${...}\`))` linia 74 `assert.ok(text.includes(new Date().toLocaleDateString('pl-PL')))` sprawdza to samo. Oczekiwana poprawka: usunąć jedną z dwóch linii. Zmiana asercji nie osłabia testu (nowa jest ściślejsza).
4. [nit] `src-tauri/frontend-v2/public/map3d/input.js:224-228` rejestruje zarówno `pointerup`, jak i `mouseup`. Dlatego zwolnienie prawego przycisku wysyła dwa zdarzenia (`mouseRelease` button 2 i `buttonUp` button 2), a oba trafiają do `MapMouse::Dismiss` (`map_click.rs` ok. :112). Drugie jest bez skutku, bo `clear_selection` zwraca false. Oczekiwana poprawka (opcjonalna): udokumentować w `map_click.rs` albo pominąć jedną ścieżkę dla przycisku 2. Nie jest to blokada.

DOBRE ZMIANY (potwierdzone, bez uwag):
- `hexInfoSlot.ts` i `hexSelection.ts`: komentarze i nazwy testów po angielsku, w nowych liniach brak polskich znaków i słów (potwierdza `check-new-code-en`).
- `hexInfoSlot.ts`: odpowiedź spóźniona po prawym kliku nie nadpisuje podpowiedzi (`isCurrentFor`), a test to sprawdza.
- Lewy klik, przeciąganie (`MouseDown` ustawia punkt dla dowolnego przycisku, jak `mouseDownX` w web) i `covered` pod bitwą nie zmieniły się w kodzie poza gałęzią przycisku 2.

NASTĘPNY KROK: Operator, runda 5, ten sam ID. Dodać test input.js dla przycisku 2 (ustalenie 1), poprawić wiersz tabeli (ustalenie 2), usunąć zdublowaną asercję (ustalenie 3). Potem Evaluator r5 z pełnym ponownym pomiarem kryterium 2. Ustalenie 4 jest opcjonalne.
RUNDY: 4/10
DEPLOY/PUSH: NIE WYKONANO
