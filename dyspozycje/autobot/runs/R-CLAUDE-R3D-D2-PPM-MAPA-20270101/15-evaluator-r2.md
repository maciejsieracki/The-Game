STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101
GOAL: Prawy klik na mapie świata działa w porcie jak w web, w obu oknach, które pokazują mapę.
ZMIANY/COMMIT: ocenione 4d43d7d44ea3d80b6585fbb4ce5ac9be81ee9569 (claude-wip/d2-ppm), diff względem 575558423841122f8b3929c7cd42ae542d5187c3: 4 pliki, +62/-4. Allowlista OK: src-tauri/frontend-v2/src/controller/hexSelection.ts, src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/rendering/hexPick.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/tabela.md. Brak zmian w src-tauri/src, gra/, rust-port/, .github/. Zakres cały przejrzany.
TESTY (świeży worktree, usunięty po ocenie):
- git diff --check (baza..HEAD): czysto.
- tsc --noEmit (frontend-v2): 0.
- node --test src/rendering/hexPick.test.mjs src/ui/hexInfoPanel.test.mjs: 17/17 pass.
- Mutacja: usunięcie linii addEventListener('contextmenu') w hexSelection.ts -> 1 fail (test prawego kliku); po przywróceniu 5/5 pass.
- npm run check (frontend-v2): 0.
- tools/i18n/check-new-code-en.mjs --base 575558423841122f8b3929c7cd42ae542d5187c3 --head HEAD: 0 trafień, 58 linii dodanych sprawdzonych.
- dom-harness run-mapa-duza.mjs: rc 0, clickMismatches 0, consoleErrors 0.
- dom-harness run-tile-yield.mjs: OK, errors 0.
- Nie uruchamiano ponownie cargo (diff nie dotyka Rusta); nie uruchamiano npm run harness:i18n / typecheck:harness / node tools/bramki-przed-push.mjs (to bramki Operatora i orkiestratora; NIESPRAWDZONE przez Evaluatora).
BLOKADY: brak blokad środowiskowych. Błędy merytoryczne w ustaleniach poniżej.
RUNDY: 2/10 (ta runda; ostatni werdykt Evaluatora R1 nieznany w tym kontekście, ocena R2 = FAIL)
NASTĘPNY KROK: Operator (ten sam ID, runda 3) usuwa luki 1-4 poniżej; potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

ustalenia:
1. tabela.md (wiersz "PPM w oknie `main`: bramka contextmenu (galeria, animacja, podsumowanie bitwy, panel miasta)") oraz wiersz "Prawy klik na minimapie i w bitwie" mają status NIE_ZMIERZONO. Dispatch (kryterium 1) dopuszcza wyłącznie ZROBIONE / RÓŻNICA / BRAK, a dopisek rundy 1 wprost wymagał sprawdzenia w oknie main galerii, animacji, podsumowania bitwy i panelu miasta (gra/src/main.ts:32218-32232). Oczekiwana poprawka: zweryfikować te warunki w porcie main (plik:linia po obu stronach), dla każdej różnicy wpisać RÓŻNICA albo zaimplementować bramkę w obsłudze contextmenu w src-tauri/frontend-v2/src/controller/hexSelection.ts lub main.ts (z testem), a dla minimapy/bitwy zamiast NIE_ZMIERZONO podać ZROBIONE/RÓŻNICA/BRAK z dowodem. Obecny kod: onContextMenu (hexSelection.ts:80-84) nie sprawdza żadnego stanu galerii/animacji/podsumowania/panelu miasta, więc PPM w tych stanach czyści zaznaczenie heksa, czego web nie robi (web main.ts:32218-32221 zwraca wcześniej).
2. Dispatch (dopisek rundy 2, pkt 3) nakazał udowodnić z kodu, czy okno main pokazuje klikalną mapę z zaznaczaniem jednostek. Tabela (wiersz "PPM w oknie `main`: odznacza jednostkę gracza") ma BRAK z twierdzeniem "nie dodano komendy", ale dowód jest niepełny: w porcie istnieje komenda EngineCommand::SelectUnit używana przez runtime (src-tauri/src/gpu3d/runtime.rs:2051, 2322, 2518, 2542) oraz ścieżka selectUnit hosta (src-tauri/frontend-v2/src/controller/cameraFocus.ts:89, 158; controller/cityPick.ts:101-103). Tabela wymienia tylko select_unit_view (controller/commands.ts:117) i stwierdza brak obsługi w Rust, nie sprawdza czy main może wysłać SelectUnit z pustym identyfikatorem. Oczekiwana poprawka: albo udokumentować w tabela.md, dlaczego okno main nie ma zaznaczenia jednostki klikiem na mapie i dlaczego SelectUnit nie jest tam używany (plik:linia), albo zaimplementować odznaczenie jednostki w main z testem; w obu przypadkach z odnośnikiem web main.ts:32227 i :32354-32356.
3. Kryterium 2 (test przez prawdziwą trasę zdarzenia) nie jest spełnione dla zmiany w main.ts: test "right click (contextmenu) drops the selected hex..." (src-tauri/frontend-v2/src/rendering/hexPick.test.mjs, nowe linie 104-137) sprawdza tylko licznik wywołania onHexCleared i stan kontrolera. Wiring w main.ts (src-tauri/frontend-v2/src/main.ts:680-684: pickedHex = null; hexInfo.replaceChildren(hexHint)) nie ma żadnego testu, więc usunięcie tych dwóch linii przechodzi wszystkie testy. Oczekiwana poprawka: test (np. w harnessie DOM dla main lub w hexInfoPanel.test.mjs) który po kliknięciu heksa i PPM sprawdza, że panel hexInfo wraca do podpowiedzi session-click-hex i że późna odpowiedź fillHexInfo nie wypełnia panelu (isCurrent); mutacja usuwająca replaceChildren musi czerwienieć.
4. Tabela.md, wiersz "PPM w oknie main: zamyka panel heksa": dowód "Test ... (przechodzi; bez listenera 1 fail, sprawdzone mutacja)" jest prawdziwy dla listenera, ale nie dla wiring main.ts (patrz pkt 3); wiersz należy zaktualizować po dodaniu testu. Dodatkowo odwołanie do "main.ts:669-685" powinno wskazywać faktyczne linie 670-684 po zmianie (plik:linia musi być zgodny z kodem w HEAD 4d43d7d44e).
5. Wiersz tabela.md "Commit kodu" podaje tylko dwa SHA bez wskazania, który commit zawiera poprawkę rundy 2 dla okna 3D; przed integracją uzupełnić (niski priorytet, dokumentacyjny).

Ustalenia zweryfikowane i poprawne (bez zarzutu):
- Lewy klik, przeciąganie dowolnym przyciskiem i Escape nie zmienione w diffie; istniejące testy (hexPick 5/5, hexInfoPanel) zielone, asercje nie osłabione poza zamierzoną zmianą w testach map_click poza zakresem tego diffu.
- Kod nowych komentarzy i nazw testów po angielsku (check-new-code-en: 0 trafień).
- Listener contextmenu jest sprzątany w dispose (hexSelection.ts:88-89); mutacja potwierdza test prawego kliku.
- Okno 3D (public/map3d/input.js:235 preventDefault dla contextmenu; zachowanie z rundy 1) nie zmienione w tym commicie.
- Brak wpływu na allowlistę ani na gra/.

Werdykt: FAIL. Wymagane poprawki: pkt 1-3 (blokujące), pkt 4-5 (dokumentacyjne, w tej samej rundzie). Defekty są w zakresie tematu, defenseNeeded=true.
