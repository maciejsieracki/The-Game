STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101 (D2-13 MENU-KONTEKSTOWE)
GOAL: Prawy klik na mapie świata działa w porcie jak w web, w obu oknach, które pokazują mapę.
ZMIANY/COMMIT: Stan zmierzony na 6d3c6a612f5b11785a52c91829d5682336b4821d (gałąź claude-wip/d2-ppm). Zakres tematu = `git diff a00ca45d43 HEAD` (a00ca45d43 = origin/rust-port-wip/civ3-claude-20261220). Pliki kodu w allowliście: src-tauri/frontend-v2/src/{controller/hexInfoSlot.ts, controller/hexSelection.ts, main.ts, map3d/map3dInput.test.mjs, rendering/hexPick.test.mjs, ui/hexInfoPanel.test.mjs, i18n/perf-report-pl-en.test.mjs}, src-tauri/src/gpu3d/{map_click.rs, runtime.rs}, runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/**. Poza allowlistą: brak (lib.rs, gra/, rust-port/, .github/ nie zmienione w temacie). Nie zmieniano kodu ani nie commitowano w tej rundzie. Worktree fc-R3D-D2-PPM-MAPA-20270101-r4 usunięty po pomiarach.
TESTY: patrz tabela K1 poniżej. Skrót:
  - node --test (4 pliki tematu): 35/35 pass.
  - node --test (pełny zestaw 108 plików, bez tools/check-frontend-ci-paths.test.mjs): 1061 testów, 1054 pass, 0 fail, 7 skipped.
  - cargo test --features gpu3d --lib map_click: 43 passed, 0 failed.
  - cargo test --features gpu3d --lib: 480 passed, 0 failed, 14 ignored.
  - cargo fmt --check: rc 0. npx tsc --noEmit: rc 0. npm run check: rc 0. npm run harness:i18n: PASS. node tools/i18n/check-new-code-en.mjs --base a00ca45d43 --head HEAD: 0 trafień, rc 0. git diff --check (zakres tematu): czysto.
  - Mutacja 1 (TS): public/map3d/input.js pointerup button 2 -> 0: 5 testów map3dInput czerwonych, w tym "the right button release sends the fixture payloads". Plik przywrócony (git diff puste).
  - Mutacja 2 (Rust): map_click.rs:112 `=> (!covered).then_some(MapMouse::Dismiss)` -> `=> None`: FAILED a_right_release_drops_the_selection oraz a_left_release_beside_a_held_button_is_one_click (41 ok, 2 FAILED). Plik przywrócony (git diff puste).
  - NIE ZMIERZONO przeze mnie: cargo clippy (z cechą i bez), npm run harness:i18n:mutate, npm run typecheck:harness, node tools/bramki-przed-push.mjs. Rust nie zmieniał się od merge a1692ff09e (git diff a1692ff09e HEAD -- src-tauri/src puste), a raport Operatora R4 podaje dla a1692ff09e clippy/harness wynik 0; zmiany po merge dotyczą tylko testów TS i tabeli.
BLOKADY: Brak blokad technicznych. Natywna aplikacja Tauri i Windows: NIE_ZMIERZONO (zakaz z dispatchu).
RUNDY: 4/10 (ta runda = 4 Final Control; ten sam ID).

## Zarzuty (numer = numer zarzutu)

1. NAPRAW (zrobione w HEAD, 6d3c6a612f). Zarzut był prawdziwy dla stanu sprzed 6d3c6a612f, ale na HEAD test istnieje: src-tauri/frontend-v2/src/map3d/map3dInput.test.mjs:183-194, "the right button release sends the fixture payloads": pointerup button 2 -> {kind:'mouseRelease', button:2, x:610, y:410}; mouseup button 2 przy buttons 0 -> brak wysyłki; mouseup button 2 przy buttons 1 -> {kind:'buttonUp', button:2, x:640, y:400}. Test przechodzi i czerwienieje po mutacji input.js (mutacja 1). Zastrzeżenie: trasa input.js -> Rust jest złożona z dwóch testów połączonych tym samym fixture (mouse-buttons.json), a nie z jednego testu end-to-end; test Rust a_right_release_drops_the_selection nadal podaje JSON ręcznie.

2. NAPRAW (zrobione w HEAD). runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md, wiersz "PPM w trybie budowy" na HEAD opisuje dokładnie to, co postulował zarzut: stan buildModeOpen/MapBuildMode istnieje (controller/bridgeTypes.ts:58, controller/mapUiState.ts:8-11, czytany przez gpu3d/build_ghost.rs), ale nigdy nie wychodzi poza off (brak panelu budowy, D2-9). Status BRAK pozostaje. Zweryfikowane odnośniki: bridgeTypes.ts:58 = buildModeOpen; mapUiState.ts:8-11 = MapBuildMode.

3. NAPRAW (zrobione w HEAD). src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs na HEAD ma jedną asercję daty pl-PL (diff względem a00ca45d43: usunięte 1 linia, bez duplikatu). Test przechodzi.

4. ODDAL. Zarzut częściowo nieprawdziwy: input.js:224-228 rejestruje pointerup i mouseup, ale dla samego prawego przycisku mouseup nie wysyła nic (public/map3d/input.js:142-145, otherButtonsHeld = false, bo buttons 0), więc zwolnienie prawego przycisku daje jedno zdarzenie. Podwójne zdarzenie (mouseRelease 2 + buttonUp 2, oba -> MapMouse::Dismiss, map_click.rs:111-112) powstaje tylko przy trzymanym lewym przycisku. Drugie zdarzenie nie ma skutku (brak zaznaczenia -> clear_selection zwraca false, zgodnie z web, gdzie mouseup button 2 też wywołuje dismissPlayerUnitSelectionIfAny). Nit, bez poprawki wymaganej przed integracją.

## Sprawdzenie odpowiedzi na zarzuty
Brak odpowiedzi na zarzuty w zleceniu; każdy zarzut liczony jak PRZYJMUJĘ (§3c pkt 2). Werdykty powyżej oceniają tezy na stanie faktycznym.

## Weryfikacja tez web (pin 07d2fbd72, git show)
- gra/src/main.ts:32218-32229 (contextmenu: bramki galeria/animacja/podsumowanie/panel miasta, buildModeOpen -> exitBuildMode, dismissPlayerUnitSelectionIfAny, hideHexContextPanel) — zgodne z tabelą.
- gra/src/main.ts:32352-32357 (mouseup, button 2: buildModeOpen -> exitBuildMode, inaczej dismissPlayerUnitSelectionIfAny) — zgodne z tabelą.
- Port: hexSelection.ts:84-99 (contextmenu z bramką isBlocked, mouseup button 2 bez bramki) — zgodne z tabelą.
- gra/src/ui/preBattle.ts:438-439 i src-tauri/frontend-v2/src/ui/preBattle.ts:442-443 (.pb-overlay pointer-events:none) — zgodne; poprzedni dowód z-index w tabeli został poprawiony.

## K1: kryteria końca (dispatch 00-dispatch.md + dopiski rund 1-2)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1.1 tabela.md: zachowanie web (plik:linia) -> port przed/po -> ZROBIONE / RÓŻNICA / BRAK | Odczyt tabela.md: 10 wierszy danych, każdy ma dowód web plik:linia, Port PRZED, Port PO i status ZROBIONE/RÓŻNICA/BRAK; spot-check odnośników web (main.ts:32218-32229, :32352-32357) i portu (hexSelection.ts:84-99, controller/bridgeTypes.ts:58, mapUiState.ts:8-11) zgodny | spełnione |
| K1.2 test trasy zdarzenia input.js -> kontroler -> stan zaznaczenia, czerwieni po cofnięciu | node --test src/map3d/map3dInput.test.mjs: pass; mutacja TS (input.js button 2->0): 5 fail w tym test PPM; mutacja Rust (map_click.rs:112 -> None): FAILED a_right_release_drops_the_selection | spełnione (z zastrzeżeniem: dwa testy połączone fixture, nie jeden end-to-end) |
| K1.3a lewy klik, przeciąganie, Escape bez zmian; istniejące testy nie usunięte | cargo test map_click: 43 ok; jedyna zmiana asercji istniejącego testu: a_left_release_beside_a_held_button_is_one_click (przyjęta w R2 dopisku pkt 2, wzmacnia zachowanie zgodne z web); usunięte/przepisane testy: perf-report (asercja daty zastąpiona ściślejszą, nie osłabiona), hexInfoPanel.test.mjs (test regex o pickedHex przepisany na wiring hexSlot, ta sama intencja), brak usuniętych testów bez zamiennika | spełnione |
| K1.3b bramki zielone | fmt rc 0; tsc rc 0; npm run check rc 0; harness:i18n PASS; check-new-code-en 0 trafień; node pełny 1054 pass/0 fail; cargo --lib 480 pass/0 fail; git diff --check czysto | spełnione dla zmierzonych; clippy i bramki-przed-push NIE ZMIERZONO (patrz niżej) |
| K1.4 dopisek R1: czerwony test daty naprawiony | perf-report-pl-en.test.mjs przechodzi w node --test (35/35 w czterech plikach tematu, 0 fail w pełnym zestawie) | spełnione |
| K1.5 dopisek R2 pkt 1: merge wip --no-ff | git log --parents: a1692ff09e ma rodziców 538bd79a05 i a00ca45d43 (--no-ff) | spełnione |
| K1.6 dopisek R2 pkt 2: zmiana asercji a_left_release... przyjęta | map_click.rs: asercja zmieniona zgodnie z web main.ts:32354-32357; test przechodzi | spełnione |
| K1.7 dopisek R2 pkt 3: dowód, czy okno main pokazuje klikalną mapę; implementacja lub BRAK z dowodem | tabela.md: wiersze okna main z dowodem plik:linia (hexSelection.ts:84-99, hexInfoSlot.ts, main.ts:689-690); spot-check hexSelection.ts zgodny; testy hexPick/hexInfoPanel przechodzą | spełnione wg tabeli (nie re-weryfikowano każdego wiersza) |
| K1.8 dopisek R2 pkt 4: stopka commita bez nazwy modelu | git log --format=%B dla 16 commitów tematu: stopka "Co-Authored-By: Claude <noreply@anthropic.com>" + Claude-Session, bez nazwy modelu | spełnione (ocena formalna; treści promptu wykonawcy nie widzę) |

NIE DA SIĘ ZMIERZYĆ (osobno, z powodem):
- Dopiski rund 3 i 4 do 00-dispatch.md: w dispatchu pod commitem 575558423841122f8b3929c7cd42ae542d5187c3 (i w worktree d2-13 na 6d3c6a612f) są tylko DOPISEK RUNDA 1 i DOPISEK RUNDA 2. Nie mogłem zmierzyć kryteriów z dopisków 3 i 4, bo ich nie ma w dokumencie. Ta rozbieżność jest do wyjaśnienia przez orkiestratora; nie blokuje werdyktu, bo zarzuty rundy 4 są zmierzone osobno.
- Natywne okno Tauri i Windows: NIE_ZMIERZONO (zakaz uruchamiania natywnej aplikacji).
- cargo clippy (z cechą i bez) oraz node tools/bramki-przed-push.mjs: NIE ZMIERZONO przeze mnie w tej rundzie (limit czasu i kolejka cargo.lock). Rust nie zmieniał się od a1692ff09e, gdzie raport Operatora R4 podaje wynik 0; przed integracją orkiestrator powinien puścić je na HEAD.

## Ustalenia
Brak ustaleń wymagających poprawki przed integracją. Zarzuty 1-3 są już zamknięte na HEAD; zarzut 4 to opcjonalna nit. Notatki do integracji: (a) uruchomić clippy i bramki-przed-push na HEAD; (b) wyjaśnić brak dopisków rund 3-4 w dispatchu; (c) trasa input.js -> Rust jest pokryta dwoma testami przez wspólny fixture.

## NASTĘPNY KROK
Orkiestrator: przed READY_FOR_DEPLOY uruchomić clippy (z cechą i bez) i node tools/bramki-przed-push.mjs na 6d3c6a612f, wyjaśnić brak dopisków rund 3-4 w 00-dispatch.md. Integracja dopiero po tym; bez push, PR i deployu w tej roli.

DEPLOY/PUSH: NIE WYKONANO
