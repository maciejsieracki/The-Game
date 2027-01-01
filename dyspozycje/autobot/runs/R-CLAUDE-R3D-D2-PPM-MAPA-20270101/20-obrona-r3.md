# Obrona, runda 3/10: R-CLAUDE-R3D-D2-PPM-MAPA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PPM-MAPA-20270101
GOAL: Prawy klik na mapie świata działa w porcie jak w web, w obu oknach, które pokazują mapę.
ZMIANY/COMMIT: 538bd79a0562811b5fd30720706fa15125aff827 (gałąź claude-wip/d2-ppm, na fa31bba57b). Zmiana: wyłącznie src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs (2 linie). Kod gry bez zmian. Worktree tematu nie usuwany. Poza allowlistą: brak. Brak dotknięcia gra/, rust-port/, .github/.
TESTY:
- node --test src/i18n/perf-report-pl-en.test.mjs (w worktree tematu): 4 pass, 0 fail, rc 0 (log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-PPM-MAPA-20270101/perf-r3.log).
- node tools/i18n/check-new-code-en.mjs --base d0306b2472db865b0f192f9ed241eda5f103f8e8 --head HEAD: 0 trafień, rc 0.
- git diff --check HEAD~1 HEAD: czysto.
- Nie uruchamiano ponownie pełnych bramek (cargo, tsc, bramki-przed-push): zmiana dotyczy wyłącznie jednego pliku testu, który przeszedł samodzielnie; pełne bramki zostały wykonane przez Evaluatora na fa31bba57b i nie zmieniały się w kodzie produkcyjnym.
BLOKADY: brak blokad technicznych. Dwa punkty (1 i 3) wymagają decyzji Final Control, opisane niżej.
RUNDY: 3/10
NASTĘPNY KROK: Final Control (runda 3) z tym samym ID; FC rozstrzyga punkt 1 i 3 oraz akceptuje wyjątek 4 (zob. odpowiedzi).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (runda 3)

1. DO DECYZJI CZŁOWIEKA — onDismissSelection w oknie main jest bramkowane przez is3dGame() (src-tauri/frontend-v2/src/main.ts:690). Fakt zarzutu jest prawdziwy: web nie ma tego warunku (gra/src/main.ts:32227 `dismissPlayerUnitSelectionIfAny()` bez gate, :32354-32356 `mouseup` button 2 bez gate). Nie zmieniłem tego, bo bezwarunkowe wywołanie prowadzi do efektu ubocznego: `focusPanels.dismissSelection()` (src-tauri/frontend-v2/src/controller/cameraFocusPanels.ts:554-556) wywołuje `deps.camera.clearSelection()`, a ta funkcja wysyła `keyDown` Escape do okna 3D (src-tauri/frontend-v2/src/controller/cameraFocus.ts:58). Bez gate prawy klik w widoku 2D wysłałby Escape do okna 3D, którego stan nie jest związany z widokiem 2D. Zachowanie z gate ma skutek zgodny z web (brak zaznaczenia jednostki w 2D), ale formalnie różni się od web w warunku. Wybór między „zgodne w skutku, z gate” a „identyczne z web, z ryzykiem Escape do 3D” zależy od intencji; dokumentuję to jako wyjątek do przyjęcia lub odrzucenia przez FC.

2. ODRZUCAM — zarzut o bramkach bitewnych dla prawego kliku nie dotyczy tej ścieżki przy układzie DOM. Dowody:
   - Ekran przedbitewny `.pb-overlay` jest `position:fixed; inset:0; z-index:9900` (src-tauri/frontend-v2/src/ui/preBattle.ts:442); zakrywa mapę svg, więc zdarzenie `contextmenu` nie dochodzi do svg (hexSelection.ts:98) przy otwartym oknie bitwy.
   - Ekran końca oblężenia ma `screen.backdrop` i `screen.wrap` nad mapą (src-tauri/frontend-v2/src/controller/siegeEnd.ts:114); to te same elementy, które ukrywa `onDetails` (siegeEnd.ts:114-116).
   - Port nie zamyka cityPick przez PPM: web `contextmenu` (gra/src/main.ts:32218-32229) nie zawiera obsługi wyboru miasta, więc brak zamknięcia cityPick przy PPM jest zgodny z web. Zamknięcie cityPick przez Escape (main.ts:414) pochodzi z osobnej, web-zgodnej ścieżki klawiatury.
   - Zastrzeżenie: powyższe to dowód z DOM/CSS, nie z przeglądarki. Zgodnie z dyspozycją weryfikacja natywna i wizualna jest NIE_ZMIERZONO.

3. DO DECYZJI CZŁOWIEKA — zarzut jest prawdziwy: wiązanie main.ts (isBlocked: isPostBattleSummaryOpen, onDismissSelection z is3dGame) jest sprawdzane tylko regexem na źródle (src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs, test „main.ts: the hex panel is the slot…”). Nie poprawiłem tego w tej rundzie: test zachowania wiązania wymagałby harnessu montującego main.ts, czyli zakresu większego niż poprawka rundy. Zarzut sam określa „nie blokuje”. FC decyduje, czy brak testu zachowania jest akceptowalny w tym temacie.

4. PRZYJMUJĘ — zarzut trafny i naprawiony. Poprzednia wersja asercji `\d{1,2}` była osłabieniem. Poprawka (src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72-73): zamiast luźnego regexu sprawdzana jest dokładna data z `toLocaleDateString('pl-PL')` z prefiksem `Data: `:
   `assert.ok(text.includes(\`Data: ${new Date().toLocaleDateString('pl-PL')}\`));`
   Dowód: test przechodzi (4 pass, 0 fail). Asercja jest ścisła dla dni 1-9 bez zera wiodącego, a dzisiejsza data (2027-01-01) jest takim przypadkiem. Oryginalne `\d{2}` nie przejdzie dla dnia 1 bez zera wiodącego. Zmiana jest w granicach allowlisty (plik testu frontend-v2 w src-tauri/frontend-v2/**). FC może odnotować to jako naprawę, nie jako wyjątek. Uwaga: to wymaga, by i tak bliskie sprawdzenie pozostało po stronie „Data: ” w tekście raportu, co przechodzi.

5. ODRZUCAM — zarzut „NIE SPRAWDZONO” był oparty na braku refu wip. Sprawdzenie lokalne: lokalny ref `rust-port-wip/civ3-claude-20261220` wskazuje 017eafde09, a `git merge-base --is-ancestor 017eafde09 HEAD` zwraca rc 0 (WIP_IN_HEAD). Tip lokalnego wip jest więc scalony do gałęzi tematu. Zastrzeżenie: nie porównywałem z refem origin (nie wykonywano git fetch zgodnie z dyspozycją), więc potwierdzam stan względem lokalnego refu wip, nie względem zdalnego.

## Uwagi do Final Control

- Punkt 1 i 3 wymagają decyzji FC (zob. wyżej). Punkt 2 i 5 odrzucone z dowodem. Punkt 4 naprawiony.
- Zmiana w tej rundzie to jeden plik testu, 2 linie. Kod gry bez zmian. Bramki produkcyjne z rundy 3 (Evaluator: node --test, tsc, npm run check, harness:i18n, typecheck:harness, bramki-przed-push rc 0, cargo fmt i map_click 43 pass) nie są zmieniane przez tę poprawkę.
- Worktree tematu: /tmp/claude-0/s/463370339795/scratchpad/d2-13. Symlink node_modules w worktree do /tmp/claude-0/s/463370339795/scratchpad/fe/node_modules. Cargo nie był uruchamiany w tej rundzie, więc .target nie powstał.
- Pliki nieśledzone runs/R-CLAUDE-R3D-D2-PPM-MAPA-20270101/14-18 i 19 nie są dodane do commita (wymóg: git add konkretnych plików).
- DEPLOY/PUSH: NIE WYKONANO.
