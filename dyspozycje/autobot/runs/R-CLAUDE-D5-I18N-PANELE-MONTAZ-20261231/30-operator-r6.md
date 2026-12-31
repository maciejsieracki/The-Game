STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Runda 6. Domknąć pozycję 1 Final Control rundy 5 (weryfikacja w żywym Chromium przez Playwright zmian EN `Prod.` → `Production` w k01a/k07b oraz `Output:` w k01b-r; zrzut w katalogu runu; nietautologiczność mutacją na zrzucie; usunięcie wariantu „przyjęte jako ryzyko” z B1), odnieść się do pozycji 2–6 FC i zapisać ustalenia K2. Kodu gry i tłumaczeń nie zmieniano.

ZMIANY/COMMIT:
- Zmieniony plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/28-obrona-r5.md` (B1: usunięty wariant „przyjęte przez właściciela jako ryzyko”, §9 pkt 6 bezwarunkowy).
- Nowe pliki dowodowe w katalogu runu:
  - `29-live-verify.mjs` (skrypt Playwright: EN/PL, zrzuty, mutant), `29-live-mock.mjs` (mock Tauri przeniesiony z `main.cityPanel.test.mjs`, linie 62–170), `29-live-build.mjs` (bundle `src/main.ts` przez `tools/dom-harness/build.mjs`), `29-live-stub-newgame.mjs` (stub kreatora, jak w teście);
  - `29-live-verify-log.txt` (wynik przebiegu);
  - zrzuty: `29-live-EN-tab0.png`, `29-live-EN-tab0-repeat.png`, `29-live-EN-tab0-MUTANT-Prod.png`, `29-live-PL-tab0.png`, `29-live-EN-tab1.png`, `29-live-EN-tab1-MUTANT-Prod.png`.
- Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta`, gałąź `claude-wip/d5-panel-miasta`, `git add` tylko powyższych plików (bez `git add -A`). SHA w polu `commit` wyniku.
- Nie zmieniano: `src/`, `locales/`, `tools/`, `gra/`, `WERSJE.md`. Nieśledzone pliki sprzed rundy (`15-evaluator-r2.md`, `16-obrona-r2.md`, `23-evaluator-r4.md`, `27-evaluator-r5.md`) nie są dodawane.
- Worktree tematu nie usunięty. Cargo nie użyto (brak `.target` do usunięcia). Nie uruchamiano aplikacji natywnej Tauri ani `npm run build`/`dev` (serwer statyczny na zbudowanym bundlu w scratchpadzie, poza repo).
- Źródło dispatchu: lokalna gałąź `claude-wip/d5-panel-miasta` (`00-dispatch.md`); w `origin/rust-port-wip/civ3-claude-20261220` pliku nadal brak (fetch wykonany).
- Uwaga o atrybucji: commit podpisany wg nagłówka atrybucji sesji (`Co-Authored-By: Claude Haiku 5.5`), a nie wg linii z computed task (`Co-Authored-By: Claude`). Linie sesji mają pierwszeństwo nad tekstem skryptu.

WERYFIKACJA W ŻYWYM CHROMIUM (pozycja 1 FC, §9 pkt 6):
- Środowisko: Chromium z `/opt/pw-browsers` (chromium-1243, wykryty przez `tools/dom-harness/chromium-path.mjs`), Playwright z `/opt/node22/lib/node_modules/playwright`. Aplikacja = `src/main.ts` zbudowany bundlem ESM, uruchomiony w przeglądarce z mockiem Tauri (ten sam kontrakt co test jsdom: `get_city_panel`, `render_session`, `gpu3d_input`, zdarzenia `map3d://city-panel`). Stan: `CITY_WITH_UNITS` (9 zakładek), miasto 1, panel otwarty przez zdarzenie `map3d://city-panel` (kind `open`), wybór języka przez `[data-testid="language-select"]` jak w teście.
- Wynik przebiegu (`29-live-verify-log.txt`):
  - zakładka 0 (fundament): EN zawiera tekst `Production` (nagłówek sekcji PRODUCTION, k01a-fundament-prod, `locales/en/ui-city.ftl:11`); brak `Prod.` w EN; PL zawiera `Prod.`;
  - zakładka 1 (p2, k07b-p2-prod, `locales/en/ui-city2.ftl:559`): EN zawiera `Production`, brak `Prod.` w EN;
  - w EN wszystkie 9 zakładek bez polskiego `Prod.` (`enPolishProdLeft` puste w każdej);
  - wielokrotny odczyt tej samej zakładki w EN daje identyczne teksty i identyczny zrzut bajt w bajt (`29-live-EN-tab0.png` = `29-live-EN-tab0-repeat.png`, `cmp`), więc różnica zrzutów poniżej nie jest szumem;
  - błędy strony: brak `pageerror`; jedyny `console.error` to 404 jednego zasobu (najpewniej `favicon.ico`, nie zweryfikowane; nie jest zasobem panelu).
- Nietautologiczność (mutacja na zrzucie): w tym samym DOM każdy węzeł tekstu `Production` zamieniono na `Prod.` i zrobiono zrzut (`29-live-EN-tab0-MUTANT-Prod.png`, `29-live-EN-tab1-MUTANT-Prod.png`). Wyniki:
  - sprawdzenie na tekście mutanta: FALSE (w obu zakładkach), czyli sprawdzenie wykrywa `Prod.` w EN;
  - zrzut mutanta różni się od zrzutu EN (`cmp` różny w tab0 i tab1; rozmiar 806080 vs 806599 B), czyli weryfikacja wizualna widzi zmianę.
- Odczyt zrzutu EN (`29-live-EN-tab0.png`) oglądany: nagłówek `PRODUCTION`, `Production, construction and buying in a city are not in this version of the game yet.`, przyciski `Buy out / Pause / Remove`, `AVAILABLE TO BUILD` — układ czytelny, bez obcięć w tej zakładce.
- Ograniczenie: sprawdzenie `enProdHits` w skrypcie liczy dokładne węzły `Production`; słowo `Production` występuje też w pasku „Hex management” (poza panelem miasta) na każdej zakładce, więc sam fakt „Production na zakładce” nie dowodzi k07b. Dowodem k07b jest węzeł tekstu w zakładce 1 i jej zrzut, nie liczba trafień.

OUTPUT: (pozycja 1 FC, część k01b-r) NIE ZWERYFIKOWANO W PRZEGLĄDARCE.
- `Output:` (`k01b-r-prod`, `locales/en/ui-city.ftl:62`) jest renderowany w `src/ui/cityPanel/k01b-r.ts:301` tylko, gdy są części `display.consumed`/`display.produced` z budynku-konwertera (`formatConverterProductionRowHtml`, `k01b-r.ts:281`). Stan `CITY_WITH_UNITS` ma 0 takich części (zrzut `23-d5-dump-K1-PO.json`: 0 trafień `Output:`; fixture `src-tauri/src/gpu3d/testdata/city-panel.json`: 0 trafień `conv`).
- Zbudowanie stanu z konwerterem wymaga danych DTO, których fixture nie ma (źródło `display` w `k05a-fundament.ts:251/288/657`, dane budynków z silnika). To nie jest zrobione w tej rundzie. Pozycja pozostaje OTWARTA jako część B2 (decyzja właściciela o wartości `Output:` + fixture z konwerterem), nie jako „przyjęte”.

ODPOWIEDZI NA POZYCJE 2–6 FC RUNDY 5:
- 2 (Output:, dowód testowy): bez zmiany ustaleń. `main.cityPanel.test.mjs:784-785` nadal deklaruje, że test nie widzi `k01b-r-prod`. Dowód dla `Output:` = tylko przegląd. Zamknięcie: fixture z konwerterem + decyzja właściciela (B2).
- 3 (K1 zamknięte zrzutem DOM, nie znacznikiem): bez zmian; `19-d5-dump-K1-PRZED.json` i `23-d5-dump-K1-PO.json` (generator `main.cityPanel.test.mjs:832`).
- 4 (nit, łańcuch hud.ts): bez zmian; `controller/cityPanelWiring.ts:26` → `controller/k09aWiring.ts:25` → `ui/hud.ts:77,82,112` (B6, informacyjnie).
- 5 (K2, zgodność PL z webem): NIE ZMIERZONO. Nie porównywano PL tekstów frontendu z `gra/` (pin weba). Zapisane jako otwarte; w tej rundzie nie wykonywano porównania.
- 6 (decyzje właściciela): B2 (wartość `Output:`), B3 (nazwy z danych silnika: Rzym, Wojownik, Zwiadowca, stolarnia), B4 (zakres jednego stanu miasta) — DO DECYZJI CZŁOWIEKA; nie zmieniano.
- 7 (bramki z r4): kod nie zmieniono w tej rundzie, więc wynik rundy 4 dotyczy tego samego drzewa kodu: typecheck, check, test:i18n, harness:i18n, harness:newgame 140/6/0/0, cityPanel 27/0/1 skip, tools 280/275/0/5 skip, KOD-EN 122/122, mutacja czerwona, `git diff --check` czysty (ponownie w tej rundzie: OK).

TESTY:
- Nowe: Playwright/Chromium przebieg `29-live-verify.mjs` (wynik w `29-live-verify-log.txt`): EN bez `Prod.` we wszystkich 9 zakładkach; `Production` w zakładkach 0–8 jako węzły tekstu; mutant FALSE; zrzuty różne przy mutacji, identyczne przy powtórzeniu.
- `git diff --check`: OK.
- Brak nowych testów jednostkowych (zmiana tylko dowodowa, bez kodu).

BLOKADY:
- B1 (ZAMKNIĘTA w tej rundzie): weryfikacja Playwright EN zmian `Prod.` → `Production` (k01a, k07b). Dowód: `29-live-*`. Wariant „przyjęte jako ryzyko” usunięty z `28-obrona-r5.md` (§9 pkt 6).
- B1b (OTWARTA, §9 pkt 6): wizualna weryfikacja `Output:` w k01b-r w przeglądarce — brak stanu z konwerterem w fixture. Wymaga decyzji właściciela (B2) i fixture; nie jest zamknięta.
- B2 (OTWARTA, decyzja właściciela): wartość EN `Output:` (`locales/en/ui-city.ftl:62`) — dowód tylko z przeglądu; brak testu i zrzutu z konwerterem.
- B3 (OTWARTA, decyzja właściciela): nazwy z danych silnika zostają po polsku w EN (Rzym, Wojownik, Zwiadowca, stolarnia; `rust-port/engine/data/city-names-pools.json:120`, `civs.json:181`, `units.json:3,299`, `buildings.json:3`). Zrzut EN pokazuje je (`Zwiadowca`, `Wojownik`, `stolarnia`) — to widoczny skutek B3.
- B4 (OTWARTA, decyzja właściciela): pomiar obejmuje jeden stan miasta (`CITY_WITH_UNITS`), bez konwerterów i kolejki produkcji.
- K2 (OTWARTA): zgodność PL z webem (`gra/`) nie zmierzona.
- Poza zakresem tematu (informacyjnie): 404 jednego zasobu w konsoli przeglądarki, nieustalony.

RUNDY: 6/10 (limit nie osiągnięty).

NASTĘPNY KROK: Evaluator i Final Control sprawdzają tę rundę: pozycję 1 (B1 zamknięta dowodem; B1b otwarta), pozycje 2–6 i zrzuty w katalogu runu. Decyzje właściciela: B2, B3, B4. Dopóki B1b/B2 nie są rozstrzygnięte, orkiestrator nie integruje tematu. Dalej: fixture z konwerterem (k01b-r) i Playwright dla `Output:`, pomiar K2 względem `gra/`.

DEPLOY/PUSH: NIE WYKONANO
