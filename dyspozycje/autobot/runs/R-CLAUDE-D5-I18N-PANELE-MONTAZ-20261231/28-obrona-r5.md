STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: Odpowiedzieć na cztery zarzuty Evaluatora rundy 5 (27-evaluator-r5.md) i poprawić BLOKADY rundy 5 tak, aby każda pozycja miała dowód lub była jawnie otwarta. Bez zmian kodu gry i bez zmian w tłumaczeniach.

ZMIANY/COMMIT:
- Zmieniony plik: `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231/28-obrona-r5.md` (ten raport). Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-panel-miasta`, gałąź `claude-wip/d5-panel-miasta`, `git add` konkretnego pliku.
- Plik `26-operator-r5.md` NIE został zmieniony: poprawiona lista BLOKAD jest w tym raporcie (sekcja BLOKADY poniżej) i ma pierwszeństwo przed listą z 26.
- Kod, `locales/*`, `gra/`, `WERSJE.md`, `tools/` nietknięte. Worktree nie usunięty. Nie użyto cargo ani `npm run build`/`dev`. Nie uruchamiano aplikacji natywnej.
- Niezacommitowane pliki w katalogu runu (`15-evaluator-r2.md`, `16-obrona-r2.md`, `23-evaluator-r4.md`, `27-evaluator-r5.md`) pozostają nieśledzone i nie są dodawane.
- Źródło dispatchu: w tym worktree `00-dispatch.md` zawiera tylko dopisek rundy 2 (brak dopisków rund 3–5). Odczytano go z gałęzi lokalnej; ścieżka na `origin/rust-port-wip/civ3-claude-20261220` nie była tu ponownie sprawdzona.

ODPOWIEDZI NA ZARZUTY EVALUATORA:

1. PRZYJMUJĘ (w części, ze sprostowaniem). Zarzut mówi, że BLOKADA 7 z r4 zniknęła z listy. To nieprawda w całości: `26-operator-r5.md:52` (BLOKADY pkt 4) zawiera „wizualna weryfikacja układu w przeglądarce nie była wykonana”. Trafny jest zarzut, że pozycja została zlana z decyzją o wartości `Output:`/`Production`, nie jest oznaczona jako otwarta blokada i nie wskazuje R-PROC-AUTOBOT §9. Poprawka: osobna, otwarta pozycja B1 poniżej. Weryfikacja w przeglądarce NIE została wykonana i nie jest zgłaszana jako wykonana.

2. PRZYJMUJĘ. Dopisano wprost (B2 poniżej). Dowody:
   - wartość EN `Output:` jest w `locales/en/ui-city.ftl:62`, użycie w `src-tauri/frontend-v2/src/ui/cityPanel/k01b-r.ts:301` (`t('k01b-r-prod')` tylko przy konwerterze);
   - test wprost to deklaruje: `src-tauri/frontend-v2/src/main.cityPanel.test.mjs:784-785` („klucz `k01b-r-prod` … NIE jest w tym stanie … test tego nie widzi”);
   - zrzut `23-d5-dump-K1-PO.json`: 0 trafień `Output:` (sprawdzone grepem);
   - fixture `src-tauri/src/gpu3d/testdata/city-panel.json` (ładowany przez `src-tauri/frontend-v2/src/cityPanel.fixture.mjs:11`): 0 trafień `conv`;
   - `21-sprawdz-en-pl.py` sprawdza tylko EN==PL i polskie znaki, nie wartość `Output:`.
   Zatem wartość EN `Output:` ma dowód wyłącznie z przeglądu.

3. PRZYJMUJĘ. K1 jest zamknięte zrzutem DOM, a nie znacznikiem `tools/dom-harness/i18n-dto-marker-entry.ts`. Dowody: `19-d5-dump-K1-PRZED.json` (108482 B, 03:01) i `23-d5-dump-K1-PO.json` (108528 B, 03:15); generator to test `src-tauri/frontend-v2/src/main.cityPanel.test.mjs:832` uruchamiany z `D5_DUMP_FILE`. Dispatch rundy 2 dopuszcza zrzut DOM jako alternatywę. Pozycja „r4 BLOKADA 5” jest zamknięta jako zastąpiona zrzutem (B5 poniżej).

4. PRZYJMUJĘ (nit, nie blokuje). Dopisano niżej. Łańcuch ładowania: `controller/cityPanelMount.ts:33` → `controller/cityPanelWiring.ts:26` → `controller/k09aWiring.ts:25` → `ui/hud.ts`. `hud.ts` importuje dalej `./diplomacyAudience` (`hud.ts:77`), `./scienceHubHud` (`hud.ts:82`) i `./empireOverlayHud` (`hud.ts:112`). Te moduły są więc ewaluowane w runtime, mimo że nic z nich nie jest montowane.

SPIS PANELI (K1b) — bez zmian względem `26-operator-r5.md` i względem zweryfikowanego przez Evaluatora grepu: miasto ZAMONTOWANE (`main.ts:34,365`); imperium, dyplomacja pełna i nauka NIEZAMONTOWANE (bez ścieżki montażu z `main.ts`); zamontowana jest lista dyplomacji (`main.ts:167,311`), a nie pełny panel.

TESTY:
- Runda 6 nie zmienia kodu, więc nie uruchamiano bramek. Wynik bramek rundy 4 (typecheck, check, test:i18n, harness:i18n, harness:newgame, `node --test` cityPanel 27/27 + 1 skip bez `D5_DUMP_FILE`, tools 280/275/0/5 skip, KOD-EN 122/122, mutacja czerwona) dotyczy tego samego drzewa kodu, co potwierdził Evaluator.
- Sprawdzenia tej odpowiedzi: `git diff --check` czysty (rc=0); wszystkie cytowania plik:linia zweryfikowane grepem w worktree na d1bcaa530d.

BLOKADY (poprawiona lista rundy 5, zastępuje pkt 1–4 z `26-operator-r5.md`):
- B1 (OTWARTA, R-PROC-AUTOBOT §9): brak wizualnej weryfikacji w przeglądarce zmiany `Prod.` → `Production` dla `k01a-fundament-prod` (`locales/en/ui-city.ftl:11`) i `k07b-p2-prod` (`locales/en/ui-city2.ftl:559`). Do wykonania w kolejnej rundzie (§9 pkt 6 jest bezwarunkowy; brak wariantu „przyjęte jako ryzyko”).
- B2 (OTWARTA, decyzja właściciela): EN `Output:` dla `k01b-r-prod` (`locales/en/ui-city.ftl:62`, użycie `k01b-r.ts:301`) ma dowód tylko z przeglądu. Brak w teście (`main.cityPanel.test.mjs:784-785`), w zrzucie 23 (0 trafień) i w fixture (0 trafień `conv`). Właściciel akceptuje wartość albo wskazuje inną; dowód testowy wymaga fixture z budynkiem-konwerterem (kolejna runda).
- B3 (OTWARTA, decyzja właściciela): nazwy z danych silnika zostają po polsku w EN: Rzym (`rust-port/engine/data/city-names-pools.json:120`, `civs.json:181`), Wojownik (`rust-port/engine/data/units.json:3`), Zwiadowca (`rust-port/engine/data/units.json:299`), stolarnia (`rust-port/engine/data/buildings.json:3`). Poza allowlistą tematu; właściciel decyduje, czy tłumaczyć dane silnika.
- B4 (OTWARTA, decyzja właściciela): pomiar obejmuje jeden stan miasta (`CITY_WITH_UNITS`, `main.cityPanel.test.mjs:782-783`), bez budynków-konwerterów i kolejki produkcji. Właściciel: kolejna runda z fixture albo jawna akceptacja zakresu.
- B5 (ZAMKNIĘTA, nie blokuje): pomiar znacznikiem `tools/dom-harness/i18n-dto-marker-entry.ts` nie był wykonany; K1 zamknięte zrzutem DOM `19-d5-dump-K1-PRZED.json` / `23-d5-dump-K1-PO.json` (generator: `main.cityPanel.test.mjs:832`).
- B6 (nit, informacyjnie): `diplomacyAudience`, `scienceHubHud`, `empireOverlayHud` są ewaluowane w runtime tranzytem przez `hud.ts` (łańcuch podany w odpowiedzi 4), bez montażu.

RUNDY: 5/10 (ta odpowiedź obrony to runda 5, limit nie osiągnięty).

NASTĘPNY KROK: Evaluator i Final Control sprawdzają tę odpowiedź i B1–B6. Decyzje właściciela: B2, B3, B4. B1 wymaga weryfikacji przeglądarkowej (bez wariantu akceptacji ryzyka). Orkiestrator nie integruje przed decyzją właściciela i Final Control.

DEPLOY/PUSH: NIE WYKONANO
