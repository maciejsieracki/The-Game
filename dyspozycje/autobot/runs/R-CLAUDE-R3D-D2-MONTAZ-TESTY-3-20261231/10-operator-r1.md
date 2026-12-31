STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231
GOAL: Testy przez prawdziwy main.ts pilnują: (a) podświetlenia zaznaczonej armii po montażu listy, (b) usunięcia paneli na ekranie błędu startu, (c) odświeżenia minimapy przy otwarciu listy.

ZMIANY/COMMIT: Gałąź claude-wip/d2-montaz-testy, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-32, baza 195a04e1c5. Jeden commit (SHA w polu commit odpowiedzi). Allowlista zachowana:
- src-tauri/frontend-v2/src/main.cameraFocus.test.mjs: nowy test (c) i minimapPoint/near/OWN_UNIT_COLOR; fałszywy kontekst canvas rejestruje łuki kropek minimapy (wcześniej getContext zwracał null). Żadnego istniejącego testu nie usunięto ani nie osłabiono.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231/tabela.md (nowy)
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-MONTAZ-TESTY-3-20261231/10-operator-r1.md (nowy)
Kod produkcyjny (main.ts, controller/**, src-tauri/src, rust-port/, gra/) nietknięty. Mutacje cofane kopią pliku, po każdej `cmp` potwierdził przywrócenie.
symlink src-tauri/frontend-v2/node_modules -> .../scratchpad/fe/node_modules (ignorowany przez .gitignore, nie wchodzi do commita).

TABELA (pełna: tabela.md):
- (a) podświetlenie po zmianie zaznaczenia w oknie 3D (cameraFocusPanels.ts:352): pokryte przez main.mapState.test.mjs:301. Mutacja linii 352 i 335: 4 testy czerwone (liczba zmierzona; przypisanie nazw plików nie zweryfikowane).
- (a') podświetlenie przy montażu sesji (cameraFocusPanels.ts:551): NIE pokryte, a nie da się tego pokryć obserwowalnym testem. Mutacja linii 551: 41 testów zielonych. Powód: toggleArmyList wysyła clear_selection przed pokazaniem listy, a answerAfter (:335) ustawia podświetlenie na null; web robi to samo (clearPlayerUnitSelection w onOpenArmy, gra/src/main.ts:26680; onOpenArmy zaczyna się w :26679). Linia 551 nie zmienia widocznego wyniku. Nie dopisano testu, który przechodziłby po usunięciu linii.
- GOAL (a) — zakres jednoznacznie: wersja „po montażu listy" jest niepokrywalna (martwa linia cameraFocusPanels.ts:551, wiersz a'). Pokryty jest przypadek zmiany zaznaczenia w oknie 3D przy otwartej liście (wiersz a). DO DECYZJI CZŁOWIEKA (Final Control): czy taki zakres spełnia GOAL (a).
- (b) brak paneli na ekranie błędu startu (main.ts:687-696, focusPanels.unmount): pokryte przez main.cityPanel.test.mjs:405 i main.diploList.test.mjs:425. Mutacja unmount: 5 testów czerwone. Uwaga: w pinie 07d2fbd72 nie ma ekranu błędu startu, to konstrukcja portu, więc odnośnik web nie istnieje.
- (c) minimapa przy otwarciu listy (cameraFocusPanels.ts:413-414): NIE było pokryte. Mutacja na istniejącym zestawie (cameraFocus, mapState, minimapView, nextArmy, cityList, diploList): 76 zielonych. Dodano test "army list opened: the minimap draws the units where the 3D window moved them". Po przesunięciu jednostki bez zdarzenia test sprawdza kropkę jednostki na nowym heksie i brak na starym. Test przed zmianą: zielony. Z mutacją (usunięte 413-414): czerwony (AssertionError 'the unit on its new hex').

TESTY:
- Przed zmianą, zestaw army/minimap (main.cameraFocus, mapState, viewRefresh, minimapView, cityPanel, diploList, cityList, nextArmy): 111 testów, 110 zielonych, 0 czerwonych, 1 pominięty.
- Po zmianie main.cameraFocus.test.mjs: 12/12 zielone (w tym nowy test).
- Mutacje: (a') 41 zielonych przy usuniętej linii; (a) 4 czerwone; (b) 5 czerwonych; (c) istniejący zestaw 76 zielonych, nowy test 1 czerwony.
- Bramki (frontend-v2, z katalogu src-tauri/frontend-v2): npm run typecheck = 0; npm run check = 0; npm run harness:i18n = 0; npm run harness:i18n:mutate = 0; npm run typecheck:harness = 0.
- node tools/i18n/check-new-code-en.mjs --base 195a04e1c5893efb2e73b8d5ad2a90e4944dee66 --head HEAD = 0 (0 trafień).
- node tools/bramki-przed-push.mjs (bez --pelne) = 0: zielone git-diff-check, i18n-kod-en, frontend-v2-szybkie (119 s), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy.
- git diff --check: czysto. Dodane linie ASCII, bez polskich znaków w kodzie.

BLOKADY:
- Bramki cargo (cargo test --features gpu3d --lib, clippy, fmt --check) NIE uruchomiono: temat nie zmienia ani jednego pliku Rust (src-tauri/src, lib.rs, bridge_contract nietknięte). Nie zużywano blokady cargo.lock ani CARGO_TARGET_DIR. Brak .target do usunięcia.
- Pełny zestaw bramek (--pelne), gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs: NIE uruchomiono. Pliki wymienione przez bramkę jako tylko-CI (tauri-gpu3d, tauri-windows, msrv, frontend-v2.yml) zrobi CI. Wynik bramki: "szybkie zielone, nie jest zielonym zestawem pełnym".
- Test (c) potwierdzony na poziomie kropek w canvas (łuki w fałszywym kontekście), nie w prawdziwym oknie 3D. Zrzut z Chromium nie był wymagany ani wykonany.
- Linia cameraFocusPanels.ts:551 to kandydat na martwy kod. Usunięcie to osobna zmiana produkcyjna, poza tym tematem.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja tabeli i mutacji na commicie claude-wip/d2-montaz-testy), potem Final Control. Decyzja do właściciela (poza tym tematem): czy usunąć martwą linię cameraFocusPanels.ts:551 (a'), czy zostawić.
DEPLOY/PUSH: NIE WYKONANO
