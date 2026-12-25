# Evaluator, runda 3/5: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224 (D2-67), runda 3/5
GOAL: Przycisk „Miasta” na pasku mapy otwiera i zamyka listę miast gracza jak w web, a wybór miasta otwiera jego panel. Ocena: commit 2e7b6eee3d, kryteria końca z dispatchu i dopisków rund 1 i 2.

OCENIANY COMMIT: 2e7b6eee3d218280724ce3e1c3f96edee2cd26e6 (gałąź claude-wip/d2-lista-miast). Zmiana rundy 3 względem 12b65021cb: wyłącznie `runs/.../tabela-lista-miast.md` (+20/-20, odnośniki). Kod nie zmieniony od 12b65021cb.
Worktree oceny: świeży, detached, usunięty po ocenie. Mutanty w osobnym worktree, też usunięte. Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224-eval3/ (summary.txt, node-test-all.log, mutations.txt, bramki-quick.log, chromium.log).

## ZAKRES (zmierzony)

- Łańcuch tematu po bazie dispatchu 582e412d: 1c8327360c (dispatch) → 44e6bf2397 (kod rundy 1) → d7a6617f64 (dopisek rundy 2) → b85dac39c6 (scalenie wip) → 6938c5ff6f → 12b65021cb → 2e7b6eee3d.
- Zmiany tematu (bez scalenia wip) mieszczą się w allowliście: cameraFocusPanels.ts, controller/cityListMount.ts (jeden nowy plik), main.ts (tylko podłączenie, +20), main.cityList.test.mjs (nowy), main.cameraFocus.test.mjs i main.diploList.test.mjs (zmienione tylko oczekiwane wartości przycisku „cities”, nic nie osłabione), tools/dom-harness/i18n-panels.mjs (+2), i18n-panels-entry.ts (+2, wpisy listy miast), i18n-panels.exceptions.json (-75, wyjątki wygasłe), tools/i18n/kod-en-dopuszczenia.tsv (+3), pliki runs/R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224/. Nie zmieniono ui/cityListHud.ts, locales/, src-tauri/src/, rust-port/, gra/.
- Scalenie b85dac39c6 (dyspozycja dopisku rundy 2) wnosi 155 plików poza allowlistą (rust-port/, src-tauri/src/gpu3d/*, .github/workflows/frontend-v2.yml +105, tools/bramki-przed-push*). Treść wip po stronie scalenia jest identyczna z wip (scalenie bez konfliktów; `git diff b433567d7e b85dac39c6` pokazuje wyłącznie zmiany tematu). To jest konflikt między dispatchem (scalić wip) a dispatchem (zakres = allowlista). Decyzja orkiestratora, patrz BLOKADY pkt 1.

## KRYTERIA (ocena niezależna)

1. Tabela (odnośniki plik:linia): NIE SPEŁNIONE w 3 miejscach (patrz FINDINGS 1-3). Sprawdziłem ok. 90 odnośników. Port: cameraFocusPanels.ts (A1-A12, U1, U2), cityListMount.ts (B1-B11, A5, A8, A9, A15-A17), main.ts (315, 327, 329, 420, 468, 526, 646, 671, 745), ui/cityListHud.ts (23-50, 227, 250-254 pin i port), rust-port (playable.rs 733/734/736/738/743, owners.rs 125/143/159/160/166, units.rs 12/34, state.rs 2118, turn_events.rs 57, city_capture_apply.rs 956/958, city_panel.rs GAP_KOLEJKA_PRODUKCJI), cityPanelMount.ts 290-294. Web (git show 07d2fbd72): 8190-8213, 8486-8490, 8506, 8562 (toggleWikiFromToolbar), 13921 (switchActiveHuman), 7146-7148, 7195-7209, 7233-7269, 7241, 7264, 7322, 9704, 17478-17485, 17631, 18615, 18835, 19969, 26530-26542, 26649-26661, 26675, 31739, 32478, ui/hud.ts 2119, pin cityListHud.ts 22-51, 50, 114-139, 168, 251-254, 273-278. Wszystkie poza trzema poniżej są poprawne.
2. Klik „Miasta” otwiera i zamyka (testy 2, 4; klasa `on` przycisku w teście 2); zaznaczenie jednostki (Spacja, test 13) zostawia listę miast otwartą, zamyka armię i dyplomację: ZROBIONE (ustalenie 1 rundy 2 usunięte: cameraFocusPanels.ts:319 closeSelectionLists, wywołania :436 i :506). TAK.
3. Tylko miasta gracza, kolejność silnika, pola bez źródła nieobecne (undefined): TAK. Filtr garnizonu liczy flagi `inGarnizon` z DTO w cityListMount.ts:64-65 (dispatch dopuszcza to jako „policzenie flag z DTO”, z opisem w tabeli, sekcja C). Do przyjęcia z notą.
4. Klik miasta zamyka listę armii i otwiera panel (cityListMount.ts:155-158, main.ts:314-317; test 5): TAK. Wyjątek M6 (main.ts:315), patrz BLOKADY pkt 3.
5. Odświeżenie po turze (test 6, czerwieni po usunięciu main.ts:646), po zmianie stanu (test 10, main.ts:420), język (test 12, main.ts:468), wczytanie (test 7, main.ts:526), ekran błędu (test 8, main.ts:671), nowa gra (test 11, main.ts:745): TAK.
6. Test przez prawdziwy main.ts, czerwienieje po usunięciu wywołania: TAK dla onOpenCities, filtra właściciela i wszystkich drop/refresh/redraw. NIE dla M6 (main.ts:315, wyjątek U1), M13 (guard cameraFocusPanels.ts:402, wyjątek U2). Dodatkowo przeżywa cameraFocusPanels.ts:506 i :312 (FINDINGS 4 i 5).
7. Porównanie w Chromium z pinu: powtórzone (zrzut-chromium-miasta.mjs, wynik zgodny z porownanie-miasta-wynik.txt): 1280x800 i 1920x1080, 44/44 elementów, te same pudełka, teksty i wiersze, zamknięcie drugim kliknięciem takie samo, błędy strony 0. Ograniczenie zakresu (zapisane w tabeli, sekcja E): po stronie web `onOpenCities` jest przełącznikiem w skrypcie (zrzut-chromium-miasta.mjs:40), a nie pinowym main.ts:26649-26661. TAK z tym ograniczeniem.
8. Wyjątki i18n usunięte (i18n-panels.exceptions.json -75, brak wpisu createCityListHud), żaden test nie usunięty, bramki frontu zielone: TAK.

## TESTY I BRAMKI (wykonane przeze mnie w świeżym worktree na 2e7b6eee3d)

- `node --test src/main.cityList.test.mjs`: 13/13 zielonych.
- `node --test $(find src tools -name '*.test.mjs')`: 761 testów, 760 zielonych, 0 czerwonych, 1 pominięty (exit 0).
- `npx tsc --noEmit`: exit 0. `npm run check`: exit 0. `npm run typecheck:harness`: exit 0.
- `npm run harness:i18n`: PASS (wyjątki użyte 64). `npm run harness:i18n:mutate`: exit 0 (mutanty czerwone). `npm run test:i18n`: exit 0.
- `npm run harness:newgame`: exit 0. `npm run harness:mapa-duza`: exit 0.
- `git diff --check 582e412d HEAD`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base 582e412d --head HEAD`: exit 0, 0 trafień blokujących, 3 ostrzeżenia nieblokujące (main.cityList.test.mjs:201, :342; main.diploList.test.mjs:197 — oczekiwane polskie teksty UI w testach).
- `node tools/bramki-przed-push.mjs --base 582e412d` (tryb szybki, CARGO_TARGET_DIR prywatny pod flock, RUSTUP_TOOLCHAIN=1.100.1): exit 2 (NIEPEŁNY). Zielone: bramki-testy, git-diff-check, i18n-kod-en, i18n-kod-en-testy, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. NIE SPRAWDZONO: actionlint, shellcheck (brak narzędzi), apt-install-test. NIE URUCHOMIONO (tryb szybki): engine-clippy, engine-testy, client-clippy, i18n-testy, src-tauri-clippy, bridge-contract-cjs, frontend-v2-testy-node (pełny zestaw node wykonałem osobno, pkt wyżej), workflowy CI.
- Mutacje w prawdziwym main.ts (pliki przywracane przez cp, cmp potwierdzone; mutations.txt):
  - M-436 cameraFocusPanels.ts:436 hideLists zamiast closeSelectionLists: CZERWONY (test 13). OK.
  - M-506 cameraFocusPanels.ts:506 hideLists zamiast closeSelectionLists: ZIELONY (13/13). FINDING 4.
  - M-474 onOpenCities no-op: CZERWONE 12 z 13. OK.
  - M-402 guard isCityPanelOpen usunięty: ZIELONY (wyjątek U2).
  - M-312 cityList.close() w hideLists usunięte: ZIELONY. FINDING 5.
  - M-315 hideLists w openCity usunięte: ZIELONY (wyjątek U1).
  - M-745 cityList.drop() przy nowej grze: CZERWONY test 11 (w pełnym pliku). OK.
  - M-646 refresh po presentSession: CZERWONY test 6. OK.
  - M-420 refresh po settled: CZERWONY test 10. OK.
  - M-526 drop przy wczytaniu: CZERWONY test 7. OK.
  - M-671 drop na ekranie błędu: CZERWONY test 8. OK.
  - M-468 redraw po zmianie języka: CZERWONY test 12. OK.
  - M-61 filtr właściciela usunięty: CZERWONE 4 (testy 3, 7, 11, 12). OK.
  - M-64 flaga inGarnizon usunięta: CZERWONE 2 (testy 3, 12). OK.
  - M-124 hud.update() w readOnce usunięte: CZERWONE 2 (testy 6, 10). OK.
- Test 11 (nowa gra) sam otwiera listę przed nową grą i sprawdza zamknięcie, a potem odczyt wierszy nowej gry: samodzielny, bez zależności od testu 2 (ustalenie 3 rundy 2 zamknięte).

## ODNOŚNIKI W TABELI (ponowna weryfikacja po rundzie 3)

Poprawne po rundzie 3: wszystkie odnośniki port (A1, A3-A7, A9-A12 poza poniższymi, U1, U2, B1-B11, B13-B16, sekcje C-D) oraz web A1, A3, A4, A6, A7, A13, A14, A15, A16 (A16 bez linii), B2-B11, B16, C, A9 (pin 114-139, 273, 275-278), A11 (ui/hud.ts 2119 zgodnie z dispatchem).
Błędne (FINDINGS 1-3): web A2, A8, A12.

## USTALENIA (plik:linia, oczekiwana poprawka)

Patrz pole findings w StructuredOutput (ta sama treść, numerowana).

## DECYZJE DLA ORKIESTRATORA / FINAL CONTROL (nie są poprawkami Operatora)

1. Scalenie wip b85dac39c6 wnosi 155 plików poza allowlistą (w tym Rust i .github/workflows/frontend-v2.yml). Dispatch równocześnie każe scalić wip i mierzyć zakres względem allowlisty. Wybór: (a) zaakceptować scalenie i uruchomić pełne bramki (`bramki-przed-push.mjs --pelne`, clippy, testy Rust, workflowy CI dla scalonej treści), albo (b) zintegrować temat bez scalenia wip. Zakres własny tematu (bez scalenia) jest w allowliście, zweryfikowane.
2. Bramki: tryb szybki exit 2 (NIEPEŁNY), patrz wyżej. Rust na treści scalonej z wip nie jest zweryfikowany na tej gałęzi.
3. Kryterium 6 literalnie niespełnione dla M6 (main.ts:315) i M13 (cameraFocusPanels.ts:402). Uzasadnienie wyjątków (U1, U2) sprawdziłem: armia zamyka listę miast (toggleArmyList, cameraFocusPanels.ts:355), miasto zamyka armię (toggleCityList, :406), a kolejka enqueue (:268-275) nie przeplata działań, więc stan „obie listy otwarte” nie jest osiągalny. Zostawić wywołanie jako parytet z web (main.ts:26536) albo usunąć (zachowanie się nie zmieni). Decyzja FC.
4. Ograniczenie kryterium 7: porównanie porównuje pinowe moduły HUD z portem, a onOpenCities po stronie web jest skryptowe. Zapisane w tabeli (E). Do akceptacji FC.
5. Atrybucja stopki: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`, a sesyjna dyrektywa wymaga wersji z nazwą modelu. Operator już to zgłosił (BLOKADA 2). Decyzja orkiestratora.
6. Trzy ostrzeżenia check-new-code-en (polskie literały oczekiwane przez testy) są nieblokujące. Checker nie zwalnia ich wpisem w TSV ani markerem, więc to tylko do odnotowania.
7. Raporty 14, 15, 16, 18 leżą w worktree jako untracked (nie w commicie). Dispatch wymaga w commicie tylko tabeli. Uwaga procesowa, bez wpływu na ocenę.

## TESTY I BLOKADY

BLOKADY: brak blokad po stronie kodu. Blokada integracji: decyzja 1 (scalenie wip) i decyzja 2 (bramki, pełny zestaw Rust) przed READY_FOR_DEPLOY.
Natywna aplikacja Tauri nie była uruchamiana (zgodnie z dispatchem, NIE_ZMIERZONO).

RUNDY: 3/5 (ta ocena). Po FAIL wraca Operator, runda 4/5, na tym samym ID i gałęzi, z ustaleniami 1-5.

NASTĘPNY KROK: Operator (runda 4/5) poprawia ustalenia 1-3 (tylko tabela, bez zmian kodu) i rozstrzyga ustalenia 4-5 (test albo jawny wpis w tabeli). Potem Evaluator (runda 4/5) i Final Control. Decyzje 1-5 dla orkiestratora przed integracją.

DEPLOY/PUSH: NIE WYKONANO. Nic nie wypchnięto, nic nie scalono, nie zmieniono gra/, nie uruchomiono natywnej aplikacji, cargo target usunięty.
