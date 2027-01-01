STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi plansze ładowania jak w web (dispatch, runda 3: plansza w głównym oknie `main` do pierwszej klatki sesji 3D).
ZMIANY/COMMIT: oceniany commit 9c6e3ee32d46a1457c30e4c869b1de6fada25af7 (gałąź claude-wip/d2-ladowanie). Diff względem bazy aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 mieści się w allowliście: src-tauri/src/gpu3d/mod.rs, src-tauri/src/gpu3d/runtime.rs, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/controller/mapView.ts, src-tauri/frontend-v2/src/main.mapView.test.mjs, src-tauri/frontend-v2/src/main.map3dBoard.test.mjs (nowy), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/** (00-dispatch, 10, 11, 12, 14, tabela.md). Brak zmian w lib.rs, gra/, rust-port/, .github/, locales/ (klucze mlo-* już istnieją w locales/pl/ui-panels.ftl:94-100 i locales/en/ui-panels.ftl:94-100). public/map3d/index.html po rundzie 3 jest identyczny z bazą (blob 1107b0343c): martwa nakładka z ee5e342 usunięta, netto zero. Brak śmieci w diffie.
TESTY (wykonane przeze mnie w świeżym worktree na 9c6e3ee, worktree usunięty po badaniu, .target usunięty):
- git diff --check aaf2a46 HEAD: czysto (RC 0).
- cargo fmt --check: RC 0.
- cargo test --features gpu3d --lib first_frame (RUSTUP_TOOLCHAIN=1.100.1, pod flock): 4 testy ok (first_frame_hook_fires_only_on_a_presented_session_frame, first_frame_hook_runs_once_when_called, first_frame_hook_is_called_from_the_render_loop, plus key_pressed_once_in_a_battle... z filtra). Clippy nie uruchamiano (poza zakresem tej oceny; ryzyko małe, kod prosty).
- tsc --noEmit (frontend-v2): RC 0.
- node --test src/main.map3dBoard.test.mjs src/main.mapView.test.mjs: 13/13 ok.
- Mutacja: w main.ts zmieniono nazwę słuchacza EVENT_MAP3D_FIRST_FRAME (odcięcie sygnału pierwszej klatki) → main.map3dBoard.test.mjs: 5 z 5 czerwone. Po mutacji plik przywrócony z kopii, drzewo czyste.
- npm run harness:i18n: PASS. npm run check: RC 0 (verify-port-completeness, verify-repin-*).
- node tools/i18n/check-new-code-en.mjs --base aaf2a46 --head HEAD: 0 trafień (kod-EN OK).
- Nie uruchamiano: bramki-przed-push.mjs (ok. 10 min, poza zakresem tej oceny), bridge_contract (lib.rs nie zmieniany), aplikacja natywna (zakaz).
BLOKADY: brak blokad procesowych. Widoczność okna natywnego: NIE_ZMIERZONO (zakaz uruchamiania Tauri), patrz ustalenie 2.
RUNDY: 3/10 (runda 3 ocenia Evaluator; zużyte 3 z limitu 10).
NASTĘPNY KROK: Operator r4 (ta sama gałąź claude-wip/d2-ladowanie, to samo ID): poprawić ustalenia 1 i 3, rozstrzygnąć ustalenie 2 (dowód lub zmiana), potem Evaluator r4 i Final Control.
DEPLOY/PUSH: NIE WYKONANO

Ustalenia (plik:linia, oczekiwana poprawka):

1. src-tauri/frontend-v2/src/ui/mapLoadingOverlay.ts:185 (meta trybu create; ten sam szablon w :175 dla trybu load): szablon `${sizePart} · ${typLabel}` przy pustym typLabel daje „4×6 · ” z wiszącym separatorem. Wejście: src-tauri/frontend-v2/src/main.ts:226 (beginMap3dBoard, `typLabel: ''`, funkcja od :218). Potwierdzone kodem i wierszem 5 tabeli. Oczekiwana poprawka: składać meta bez separatora, gdy typLabel jest pusty, albo dostarczyć typ mapy; web pokazuje „rozmiar · typ”, więc różnica ma być świadomie opisana. Dodać asercję na tekst meta w main.map3dBoard.test.mjs. Plik mapLoadingOverlay.ts mieści się w allowliście (src-tauri/frontend-v2/src/**).

2. Widoczność planszy (cel GOAL, wiersz 1 i 10 tabeli): plansza siedzi w oknie `main`, a pierwsza klatka i pętla renderu w oknie `map3d` (gpu3d/mod.rs:309 inner_size 1280x800, :561-567 show() + set_focus()). To dwa natywne okna. Gdy okno 3D się pokazuje i dostaje fokus, może zasłaniać `main`, więc gracz w fazie przed pierwszą klatką widzi okno 3D (CLEAR_COLOR), a nie planszę. Tabela sama oznacza to jako NIE_ZMIERZONO. Ten werdykt to PLAUSIBLE, nie CONFIRMED: nie uruchomiłem aplikacji (zakaz). Oczekiwana poprawka: albo dowód statyczny, że `main` jest nad oknem 3D w fazie ładowania (pozycja/rozmiar okna map3d względem main, kolejność z-order, fokus), albo zmiana, która gwarantuje widoczność (np. ustawienie okna 3D na obszarze planszy w main, albo wariant właściciela z tabeli). Bez tego kryterium GOAL „gracz widzi” nie jest zamknięte.

3. Pokrycie testami trybu load: src-tauri/frontend-v2/src/main.ts (beginMap3dBoard('load', …) przy wczytaniu sejwu) nie ma testu w src-tauri/frontend-v2/src/main.map3dBoard.test.mjs (grep: brak scenariusza wczytania; tabela wiersz 4 sam to przyznaje). Oczekiwana poprawka: test przez prawdziwy main.ts: wczytanie sejwu w 3D pokazuje tytuł „Wczytywanie zapisu” (mlo-load-title) do zdarzenia map3d://first-frame, czerwienieje po usunięciu beginMap3dBoard('load', …) w main.ts:597.

4. src-tauri/src/gpu3d/runtime.rs:1942 (test first_frame_hook_is_called_from_the_render_loop): wywołanie w pętli renderu sprawdzane jest kontraktem tekstowym (zliczenie dosłownego ciągu w pliku), a nie wykonaniem pętli. To jest świadome ograniczenie operatora (tabela, Zastrzeżenia). Nie blokuje samo w sobie, bo kryterium 2 dispatchu dopuszcza „albo prawdziwy main.ts” i ta część jest pokryta mutacją (ustalenie testów: 5/5 czerwone). Oczekiwana poprawka: brak wymagana w tej rundzie; wpisać w tabeli, że po stronie Rust pokrycie to kontrakt tekstowy (już jest), a nie wykonanie pętli. Klasyfikacja: nit.

5. Wpis rejestru i stany: tabela.md wiersz 10 opisuje sygnał jako „ZROBIONE”, a test przez prawdziwą pętlę jako NIE. Po naprawie ustaleń 1-3 zaktualizować tabelę (wiersze 4, 5, 12 i zastrzeżenie o widoczności), tak aby statusy były zgodne z dowodem.
