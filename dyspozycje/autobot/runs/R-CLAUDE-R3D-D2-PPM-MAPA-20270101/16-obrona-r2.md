STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101 (dzial D2 OKNO, pozycja D2-13 MENU-KONTEKSTOWE, PPM na mapie swiata)
GOAL: Prawy klik na mapie swiata dziala w porcie jak w web, w obu oknach, ktore pokazuja mape.
ZMIANY/COMMIT: galaz claude-wip/d2-ppm, baza 4d43d7d44e (runda 2 operatora). Commity obrony:
- 9f284c89be: bramka podsumowania bitwy (hexSelection.ts), odznaczenie jednostki (contextmenu i mouseup btn 2), slot panelu heksa w controller/hexInfoSlot.ts (nowy), main.ts, testy hexPick.test.mjs i hexInfoPanel.test.mjs.
- 6f3db0cf76: poprawka bramki (import postBattleSummary po installStaticCatalog, main.ts:181) i test perf-report-pl-en (dzien bez zera wiodacego, \d{1,2}).
- commit dokumentacyjny tego raportu i tabela.md (SHA w polu commit).
Allowlista: src-tauri/frontend-v2/src/controller/hexSelection.ts, src-tauri/frontend-v2/src/controller/hexInfoSlot.ts (nowy), src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs, src-tauri/frontend-v2/src/rendering/hexPick.test.mjs, src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs (poza zakresem D2, patrz NOTES), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md, 16-obrona-r2.md. Bez Rust, bez gra/, bez rust-port/, bez .github/.

ODPOWIEDZI NA ZARZUTY EVALUATORA (15-evaluator-r2.md):
1. PRZYJMUJE - bramki w oknie main zweryfikowane i wpisane w tabela.md osobno:
   - podsumowanie bitwy: ZROBIONE. Bramka: main.ts:689 `isBlocked: () => isPostBattleSummaryOpen()`; hexSelection.ts:88 `if (options.isBlocked?.()) return;` po `preventDefault` (jak web main.ts:32218-32221). Overlay podsumowania to document.body (ui/postBattleSummary.ts:566). Test hexPick.test.mjs "gate blocks the right click drop..." (blokada: brak drop i dismiss, defaultPrevented true). Mutacja bez bramki: 1 fail.
   - galeria i animacja: BRAK (nie ma ich w porcie okna main). Dowod: `grep -rn galleryOn src-tauri/frontend-v2/src` -> jedyne trafienie to pole typu src-tauri/frontend-v2/src/viewmodel/types.ts:1902 bez odczytu; `isAnimating` nie wystepuje w src-tauri/frontend-v2/src.
   - panel miasta: ZROBIONE strukturalnie. Panel (renderFoundFirstCityPanel) jest dolaczany do result poza mapFigure (main.ts:604), wiec contextmenu na svg nie dotyczy punktu nad panelem.
   - minimapa: BRAK w oknie main. main.ts nie importuje ui/minimapHud.ts ani ui/hud.ts; listenMinimapView (main.ts:378) tylko przesuwa ramke w oknie 3D.
   - bitwa (PPM poza canvasem mapy): ZROBIONE dla podsumowania (wyzej). Scena bitwy nie ma wlasnego canvasu w oknie main (main.ts nie importuje battlePanels).
   NOTE: tabela ma teraz statusy tylko ZROBIONE/RÓŻNICA/BRAK/ZACHOWANE/NIE_ZMIERZONO (natywne okno).
2. PRZYJMUJE - odznaczenie jednostki zaimplementowane w oknie main z testem:
   - hexSelection.ts:90 `options.onDismissSelection?.()` po bramce (contextmenu, web main.ts:32227) i hexSelection.ts:95 `if (event.button === 2) options.onDismissSelection?.()` (mouseup, web main.ts:32354-32356, bez bramki i bez zamykania panelu, jak web).
   - main.ts:690 `onDismissSelection: () => { if (is3dGame()) focusPanels.dismissSelection(); }`. Warunek is3dGame() jak przy Escape (main.ts:415). Powod: focusPanels.dismissSelection (cameraFocusPanels.ts, komentarz "needs the 3D window") wysyla clear_selection przez okno 3D; bez gry 3D nie ma czego odznaczac.
   - Dlaczego nie SelectUnit: odznaczenie idzie droga Escape (clear_selection), nie select_unit. Okno main wybiera tylko heks (SVG), nie jednostke, wiec select_unit_view i EngineCommand::SelectUnit nie sa potrzebne do tego gestu. Dowod w tabela.md, wiersz "odznacza jednostke gracza".
   - Test: hexPick.test.mjs "gate blocks the right click drop; right button release dismisses the unit selection" (kolejnosc dismiss -> cleared, mouseup bez zamykania panelu, lewy przycisk nic nie robi, po dispose brak reakcji); mutacje: bez onDismissSelection w contextmenu -> 1 fail; bez listenera mouseup -> 1 fail.
   - Status: RÓŻNICA (udokumentowana), bo warunek is3dGame() odbiega od web (web nie ma podzialu 2D/3D). Patrz NOTES.
3. PRZYJMUJE - wiring panelu heksa wydzielony do controller/hexInfoSlot.ts (attachHexInfoSlot). Teraz main.ts ma jedno wywolanie `hexSlot = attachHexInfoSlot(svg, {...})` (main.ts:680), a stan wyboru (picked, replaceChildren(hint), isCurrent) jest w module testowanym przez JSDOM.
   - Test: hexInfoPanel.test.mjs "hexInfoSlot: right click puts the hint back and a late answer for the dropped hex does not fill the panel": klik -> panel "loading"; PPM -> panel = podpowiedz (childNodes.length 1, firstChild === hint); pozna odpowiedz dla odrzuconego heksa nie wypelnia panelu; nowy wybor dziala ("filled 2,1").
   - Mutacja A: usuniecie `container.replaceChildren(hint)` (hexInfoSlot.ts:49) -> 1 fail. Mutacja B: `isCurrent` zawsze true -> 1 fail. Po przywroceniu 19/19 pass (przywrocenie z kopii, porownanie zawartosci).
   - Test regex hexInfoPanel.test.mjs "main.ts: the hex panel is the slot..." sprawdza wiring w main.ts (getSelectedHex, attachHexInfoSlot, presentHexInfo, setFoundCityTarget, isBlocked, onDismissSelection).
4. PRZYJMUJE - wiersz "PPM w oknie main: zamyka panel heksa" przepisany: dowod to teraz test slotu (hexInfoPanel.test.mjs) plus test listenera (hexPick.test.mjs) i mutacje wyzej. Odwolanie do linii zaktualizowane na HEAD 6f3db0cf76 (listener hexSelection.ts:76-92, replaceChildren hexInfoSlot.ts:49, main.ts:680). Stare "main.ts:669-685" nie obowiazuje po zmianach.
5. PRZYJMUJE - wiersz "Commit kodu" podaje teraz: okno 3D b006c22679 (runda 1; c622e49b54 to ten sam tytul i statystyki na innej galezi), okno main 4d43d7d44e (runda 2), poprawka obrony 9f284c89be + 6f3db0cf76.

NOTES (dla Final Control, bez blokady):
a) Regresja zlapana przez bramke: statyczny import ui/postBattleSummary.ts w main.ts (commit 9f284c89be) wczytywal leaderPortraits przed installStaticCatalog i wywalal src/main.viewRefresh.error.test.mjs (frontend-v2-testy-node czerwony: 276 fail). Naprawione w 6f3db0cf76 przez import dynamiczny po katalogu (main.ts:181, wzorzec jak fieldBattle). Wynik: 1011 pass, 0 fail, 7 skipped.
b) Poza zakresem D2-13, ale wymagane przez bramke: src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72 asercja `Data: \d{2}\.\d{2}\.\d{4}` nie przechodzi 1.01.2027 (pl-PL pisze "1.01.2027"; ta sama linia 73 uzywa toLocaleDateString('pl-PL')). Zmieniono na \d{1,2} (6f3db0cf76). Operator i dispatch podawali, ze poprawka jest "w wip" i wip scalono; sprawdzone: `git show rust-port-wip/civ3-claude-20261220:src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs` nie zawiera tej linii, a `git merge-base --is-ancestor rust-port-wip/civ3-claude-20261220 HEAD` = tak. Poprawka nie byla wiec na galezi. Do decyzji Final Control, czy akceptowac te zmiane w tym temacie.
c) Roznica swiadoma: focusPanels.dismissSelection nie sprawdza zaznaczenia przed wyslaniem (web dismissPlayerUnitSelectionIfAny sprawdza selectedId i isWorldMapUnitMode). Skutek: PPM w oknie main przy grze 3D wysyla clear_selection nawet bez zaznaczenia; to jest ten sam efekt co Escape w porcie, bez widocznej zmiany.
d) Nie zweryfikowano w przegladarce ani w natywnej aplikacji (zakaz). Dom-harness run-mapa-duza (klik, 0 clickMismatches, 0 consoleErrors) i run-tile-yield przechodza.

TESTY:
- `node --test src/rendering/hexPick.test.mjs src/ui/hexInfoPanel.test.mjs` (frontend-v2): 19/19 pass (przed: 17).
- Pelny `node --test` po `find src tools -name '*.test.mjs'` (jak w bramce, z wyjatkiem tools/check-frontend-ci-paths.test.mjs): 1011 pass, 0 fail, 7 skipped (przed: 1 fail = perf-report-pl-en; przed naprawa bramki: 276 fail z powodu regresji importu).
- Mutacje (po jednej, kopia pliku, przywrocenie): hexInfoSlot bez replaceChildren(hint) -> 1 fail; hexInfoSlot isCurrent zawsze true -> 1 fail; hexSelection bez bramki -> 1 fail; bez onDismissSelection w contextmenu -> 1 fail; bez listenera mouseup -> 1 fail.
- `./node_modules/.bin/tsc --noEmit` (frontend-v2): 0 (przed i po poprawce importu).
- `npm run check`: 0. `npm run harness:i18n`: 0. `npm run typecheck:harness`: 0.
- `node tools/dom-harness/run-tile-yield.mjs`: OK, errors 0. `node tools/dom-harness/run-mapa-duza.mjs`: rc 0, clickMismatches 0, consoleErrors 0 (na finalnym kodzie).
- `node tools/i18n/check-new-code-en.mjs --base d0306b2472 --head HEAD`: 0 trafien (304 linie dodane).
- `git diff --check`: czysto.
- `node tools/bramki-przed-push.mjs` (na 6f3db0cf76): ZIELONE git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-testy-node, frontend-ci-sciezki-testy. Nie uruchomiono (dlugie, tylko CI): gpu3d-lokalnie, bridge-contract, src-tauri-clippy, frontend-v2.yml (Chromium), tauri-gpu3d, tauri-windows, msrv, tauri-windows-check. Rust nie zmieniony w rundzie 3.
- Logi: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PPM-MAPA-20270101/bramki-r3c.log, alltests2.log.

BLOKADY: brak blokad srodowiskowych. Zakaz natywnej aplikacji Tauri zachowany.

RUNDY: 3/10 (obrona po ocenie rundy 2: FAIL; ten sam ID; bez decyzji wlasciciela).

NASTEPNY KROK: Evaluator (ta sama runda 3) weryfikuje zarzuty 1-5 i commity 9f284c89be, 6f3db0cf76, potem Final Control. Do uwagi: notes a) i b) wymagaja swiadomego zatwierdzenia przez Final Control.

DEPLOY/PUSH: NIE WYKONANO
