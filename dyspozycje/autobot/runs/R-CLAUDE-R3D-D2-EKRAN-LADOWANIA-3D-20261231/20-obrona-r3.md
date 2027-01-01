STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17), runda 3/10, obrona
GOAL: Od startu sesji w widoku 3D do pierwszej prezentowanej klatki tej sesji gracz widzi planszę ładowania w GŁÓWNYM oknie gry (decyzja właściciela A). Poprawki rundy obrony: zarzuty 1, 3 i 5 naprawione z dowodem; zarzut 2 (widoczność nad oknem 3D) pozostaje NIE_ZMIERZONO i blokuje READY_FOR_DEPLOY.
ZMIANY/COMMIT: bbf0044b5ae73731fd8c606c61c76f69e5216317 na gałęzi claude-wip/d2-ladowanie (nad 9c6e3ee32d). Allowlista zachowana. Pliki:
- src-tauri/frontend-v2/src/main.ts (funkcja dropDanglingTypeSeparator, wywołana po showMapLoadingOverlay w showMap3dBoard)
- src-tauri/frontend-v2/src/main.map3dBoard.test.mjs (asercja meta „4×6”, nowy test trybu load, czyszczenie osieroconych plansz w boot())
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md (wiersze 4, 5, 10; zastrzeżenie o widoczności)
- 20-obrona-r3.md: ten raport, niezacommitowany (jak 18 i 19).
Nie zmieniano: mapLoadingOverlay.ts (kopia weba, pinowana), gpu3d/**, lib.rs, gra/, rust-port/, locales/.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — zarzut trafny: src-tauri/frontend-v2/src/ui/mapLoadingOverlay.ts:185 składa meta jako `${sizePart} · ${typLabel}`, a main.ts:226 podaje typLabel ''. Poprawka: src-tauri/frontend-v2/src/main.ts, funkcja dropDanglingTypeSeparator (po `showMapLoadingOverlay(...)` w showMap3dBoard) usuwa końcowy separator z `.civ-map-load-overlay .civ-map-load-meta` regexem `/\s*·\s*$/u`. Nie poprawiono samego overlaya, bo mapLoadingOverlay.ts jest pinowaną kopią weba (sha256 w src-tauri/frontend-v2/tools/repin-ui3-manifest.json:5584), a zmiana wymagałaby repinu. Dowód: asercja w main.map3dBoard.test.mjs (test 1) `textContent === '4×6'`; mutacja (usunięcie wywołania dropDanglingTypeSeparator(); w main.ts:215) → test 1 czerwony, pozostałe 5 zielone; po przywróceniu 6/6 zielone.
2. PRZYJMUJĘ — część dowodowa trafna, bez zmiany kodu. Stwierdzenie, że kod nie dowodzi widoczności, jest prawdziwe: okno map3d (gpu3d/mod.rs:309 inner_size 1280x800, bez parent i bez set_position) jest pokazywane przez show() (mod.rs:565) i dostaje fokus przez raise() → set_focus() (mod.rs:591, :598). Nic w kodzie nie stawia main nad tym oknem. Nie zmieniam układu okien: nie mam dowodu, która zmiana gwarantuje z-order na Windows i Linux, a zgadywanie bez natywnej weryfikacji byłoby gorsze niż jawny status. Status: NIE_ZMIERZONO, zapisane w tabela.md (zastrzeżenie WIDOCZNOŚĆ). Rozstrzygnięcie: wariant A/B/C z tabeli (decyzja właściciela) albo zgoda na natywną weryfikację; do tego czasu blokada READY_FOR_DEPLOY.
3. PRZYJMUJĘ — zarzut trafny i naprawiony. Test „loading a save in 3D shows the load title until the first frame of the loaded session” w main.map3dBoard.test.mjs przechodzi przez prawdziwy main.ts: startGame, kliknięcie [data-action="save-game"], czekanie na aktywny [data-action="load-game"], kliknięcie load, czekanie na tytuł „Wczytywanie zapisu” w .civ-map-load-overlay, brak „Tworzenie świata”, potem firstFrame() i brak planszy. Dowód: wynik `node --test src/main.map3dBoard.test.mjs` 6/6 zielone; mutacja (usunięcie `beginMap3dBoard('load', outcome.state);` z main.ts:606) → test 2 („loading a save…”) czerwony, pozostałe 5 zielone (po dodaniu czyszczenia osieroconych plansz w boot()); plik main.ts przywrócony i zgodny z kopią roboczą (git status czysty).
4. PRZYJMUJĘ — klasyfikacja nit zgodna z faktem: first_frame_hook_is_called_from_the_render_loop (runtime.rs:1942, za commitem) sprawdza tekst pliku, nie wykonanie pętli. Kodu nie zmieniam w tej rundzie. Zastrzeżenie zapisane w tabela.md, wiersz 10, wprost: „kontrakt tekstowy, a nie wykonanie pętli”. Pokrycie po stronie main jest testem jsdom (zdarzenie zdejmuje planszę), co Evaluator już potwierdził mutacją.
5. PRZYJMUJĘ — zrobione: tabela.md wiersz 4 → ZROBIONE (test trybu load, mutacja), wiersz 5 → RÓŻNICA (brak typu mapy; separator usunięty w main.ts), wiersz 10 → ZROBIONE z zastrzeżeniem kontraktu tekstowego, wiersz 12 bez zmian (NIE_ZMIERZONO); dodane zastrzeżenie WIDOCZNOŚĆ z dowodem statycznym (mod.rs:565, :591, :598).

TESTY (worktree d2-17, bez natywnej aplikacji Tauri, bez cargo: rundy obrony nie zmieniają Rust):
- node --test src/main.map3dBoard.test.mjs: 6/6 pass (przed poprawką 1 z 5/5 zielonymi, bo test meta nie istniał).
- node --test src/main.mapView.test.mjs: 8/8 pass.
- tsc --noEmit (src-tauri/frontend-v2): RC 0.
- git diff --check HEAD~1 HEAD: RC 0.
- node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD (z katalogu głównego worktree): 0 trafień, 470 linii w 6 plikach, RC 0.
- Mutacje: patrz zarzuty 1 i 3 (cofnięcie przez sed, przywrócenie z kopii w scratchpadzie, kontrola git status).
- Nie uruchamiano w tej rundzie: cargo (brak zmian w Rust), bramki-przed-push.mjs (ok. 10 min, wymagane przed Final Control; do uruchomienia przez Final Control albo przed integracją), npm run check, harness:i18n (zmiana tylko w testach i jednej funkcji main.ts; do potwierdzenia przy bramkach końcowych).
- Sprzątanie: brak .target (nie używano cargo); worktree nie usunięto.

BLOKADY:
- WIDOCZNOŚĆ planszy nad natywnym oknem 3D: NIE_ZMIERZONO (zakaz uruchamiania Tauri). Blokuje READY_FOR_DEPLOY do decyzji właściciela (wariant A/B/C) albo zgody na natywną weryfikację.
- Minimalizacja okna 3D: NIE_ZMIERZONO; ochroną jest limit 90 s w main.ts (wartość operatora, do akceptacji).
- Typ mapy w linii meta: BRAK w DTO sesji (RÓŻNICA, wiersz 5).
- Pasek postępu i faza: 0 % i stała faza; podłączenie do D2-33 nie scalane.
- Stan błędu „Spróbuj ponownie” (poz. 11): BRAK W PORCIE, poz. 18/86.

RUNDY: 4/10 (runda 3 zakończona werdyktem Evaluatora FAIL; ta runda to obrona rundy 3 z tym samym ID; liczba zużytych rund wg dispatchu: 3 z limitu 10, obrona nie liczona osobno)
NASTĘPNY KROK: Evaluator r4 (ponowna ocena bbf0044b5a, ta sama gałąź claude-wip/d2-ladowanie, to samo ID), potem Final Control. Przed Final Control: bramki-przed-push.mjs i decyzja właściciela w sprawie widoczności.
DEPLOY/PUSH: NIE WYKONANO
