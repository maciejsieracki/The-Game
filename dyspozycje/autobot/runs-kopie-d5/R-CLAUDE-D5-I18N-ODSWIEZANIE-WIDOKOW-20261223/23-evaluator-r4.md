# 23-evaluator-r4 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widoczny w aplikacji widok pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B: kreator w klasie R, bez repinu).
OCENIANY COMMIT: 8bd3b1cf9042ef5b1c496887392cbfc91d734a9b (gałąź claude-wip/d5-odswiezanie); baza z dispatchu 31f714caa60edc9f2f87f9176c55519b09a726bf; zmiany tematu = 0d97c4cab..c3f0f7dff (commit 8bd3b1cf9 dodaje tylko raport 22-operator-r4).
Worktree oceny: /tmp/claude-0/s/978716030049/scratchpad/eval-IEZANIE-WIDOKOW-20261223-r4 (detached, usunięty po ocenie).

## ZAKRES DIFFU (allowlista)

Diff 31f714caa..8bd3b1cf9: 17 plików, +1355/−122. Wszystkie w allowlist z dispatchu:
- src-tauri/frontend-v2/src/main.ts (wpięcia: startLock, keepViewState dla listy armii, newGame.focus, unlock w 3 ścieżkach)
- src-tauri/frontend-v2/src/viewRefresh.ts (nowy moduł, port-only)
- testy: src/viewRefresh.test.mjs, src/viewRefresh.fixture.mjs, src/main.viewRefresh.test.mjs, src/main.viewRefresh.error.test.mjs
- tools/dom-harness/i18n-panels.mjs, i18n-panels-entry.ts, i18n-panels.exceptions.json, mutate-i18n-panels.mjs
- raporty runs/<ID>/ (00-dispatch, 10, 14, 16, 18, 20, 22)

Poza zakresem: brak zmian w src/ui/** (K6: piny weba nietknięte), brak zmian w locales/, gra/, Rust, workflow, repin-r4-exclusions.json, tools/i18n-*.json. Brak commitów z trailerami innymi niż opisane niżej. `git diff --check` 31f714caa..8bd3b1cf9: EXIT 0.

## TESTY (ocena na własnym świeżym worktree, `npm ci` OK)

| Bramka | Wynik |
|---|---|
| `npm ci` (src-tauri/frontend-v2) | OK, 53 pakiety |
| `node --test` wszystkich 48 plików `*.test.mjs` (find src tools) | tests 402, pass 402, fail 0, cancelled 0, skipped 0 |
| `npm run check` | EXIT 0 (verify-pin-copies niezgodnych 0; verify-repin-r4-exclusions niezgodnych 0; verify-port-completeness bez_wpisu 0) |
| `npm run harness:i18n` | EXIT 0, WYNIK PASS; wyjątki użyte 79 (stale 79, untranslated 0); wiring 8/8; kreator ponownie otwarty: 17 tekstów, 9 zmienionych EN, PL po EN 0, PL wraca TAK |
| `npm run typecheck:harness` | EXIT 0 |
| `npm run typecheck` | EXIT 0 |
| `npm run harness:i18n:mutate` | EXIT 0; 27 z 27 mutacji CZERWONE (M1–M27 łącznie z M21–M27); mutacje zachowania (M23–M27) czerwone przez oczekiwane testy (not ok 1/3/7/9) |
| `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright npm run harness:mapa-duza` | EXIT 0; clickMismatches 0; outsideEvents 0; consoleErrors 0 |
| `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright npm run harness:newgame` | EXIT 0; oczekiwane 127; known_bug 6 (linia bazowa, nie z tematu); nieoczekiwane 0; nieaktualne 0 |
| Cargo | nie dotyczy (brak zmian w Rust; CARGO_TARGET_DIR nie powstał) |

Zgodność z raportem Operatora r4 (22-operator-r4): wszystkie wymienione bramki potwierdzone; liczby zgodne (402/402, 79 wyjątków, 27/27 czerwonych, 127/6/0 newgame). Różnice tylko w czasach (informacyjne).

## KRYTERIA KOŃCA (sprawdzone samodzielnie)

- K1 (sceny grupy M odświeżają się): spełnione dla scen z appWiring (5 scen "tak": start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore). Wpisy "stale" usunięte tylko dla army-list-autoexplore (7 wpisów). Patrz ustalenie 1 — dla produkcyjnych plakietek armii brak pomiaru.
- K2 (N/R z konkretnym powodem; guard klasy N): sprawdzone niezależnie. Domknięcie importów od src/main.ts = 78 plików. Moduły 15 scen N (bottomBarHud, cityListHud, k08b-rail, k08b-title, k06b-kolejki, diplomacyPanel, k04-stock, k04b-stock, k04b-queue, k05a-fundament, empireDetailPanel, buildingAdapter) są NIE osiągalne z main.ts, zgodnie z powodami. Wyjątek: scena army-status-badges (moduł sideListHud.css.ts osiągalny, ale funkcja armyStatusBadge nieużywana w produkcji) — patrz ustalenie 1. Scena new-game-flow (8 wpisów, klasa R) osiągalna przez `await import('./ui/newGameFlow')` (src/main.ts:491), powód z plik:linia zgodny. Guard M22 czerwieni po wpięciu createBottomBarHud w main.ts (zmierzone).
- Liczby z dispatchu: 86 → 79 wpisów, 18 → 17 scen, usunięte 7 (army-list-autoexplore), N 71, R 8; suma 79 zgodna z 86 − 7. Zgodne z dopiskiem D3.
- K3 (stan nieutracony): testy jsdom w main.viewRefresh.test.mjs: fokus na przełączniku ekranu startowego i w widoku sesji, ustawienia otwarte, fokus na „Załóż miasto”, przewinięcie i fokus listy armii, zaznaczenie wiersza i badge „zaznaczona”. Kreator (klasa R) nie jest przerysowywany — zgodnie z wariantem B. Przy ponownym przełączeniu wiersz armii zachowuje zaznaczenie.
- K4 (brak invoke poza zapisem; brak narastania nasłuchów): test 10 przełączeń: każde wywołanie invoke = ['set_language_setting'], stała liczba zmian DOM (pośrednio, zaakceptowane D5). M26 i M27 czerwone.
- K5 (mutacja usunięcia wpięcia → czerwień z nazwą sceny): M4, M5, M7, M21 — czerwone z nazwą sceny. Potwierdzone.
- K6 (piny weba bez zmian, wpięcie w main.ts/nowym module): src/ui/** nietknięte; repin-r4 i verify-pin-copies zielone. Potwierdzone.
- K7 (zrzuty Chromium przed/po, ≥3 widoki): NIE odtwarzane przez ewaluatora (zrzuty poza repo, wymagają uruchomienia aplikacji); zgłaszam jako ograniczenie oceny, nie jako wadę.
- K8 (push/CI): NIE WYKONANO — zgodnie z dispatchem.

## USTALENIA

1. [ważne; defenseNeeded] Produkcyjne plakietki armii i podpowiedzi wierszy nie są mierzone, a uzasadnienie wyjątków je błędnie przypisuje do sceny.
   - tools/dom-harness/i18n-panels.exceptions.json, wpisy „stale” o indeksach 60–62 (scena army-status-badges: „w garnizonie”, „ufortyfikowana w polu”, „uśpiona”). Uzasadnienie mówi: „Produkcyjne plakietki armii to ARMY_STATUS_BADGE w armyListHud.ts:29-33, odświeżane przez scenę army-list-autoexplore (wpięta)”. To nieprawda: scena army-list-autoexplore mierzy wyłącznie „auto-eksplorację” (plExpect tylko ['auto-eksploracja']; komentarz w tools/dom-harness/i18n-panels-entry.ts:391–395 sam to przyznaje).
   - tools/dom-harness/i18n-panels-entry.ts:349–363 (scena army-status-badges) mierzy funkcję testową armyStatusBadge z src/ui/sideListHud.css.ts:116, której produkcja nie używa.
   - Produkcyjne teksty: src/ui/armyListHud.ts:29–33 (ARMY_STATUS_BADGE: garnizon, ufortyfikowana w polu, uśpiona) oraz src/ui/armyListHud.ts:185–189 (podpowiedzi title wiersza: „w garnizonie — rozkaz ruchu”, „uśpiona”, „ufortyfikowana w polu”). Żaden harness, scena ani test jsdom ich nie mierzy (grep po kluczach alhd-w-garnizonie, alhd-uspiona, alhd-ufortyfikowana-w-polu poza armyListHud.ts zwraca tylko sideListHud.css.ts i mutację M9).
   - Mutacja M9 (tools/dom-harness/mutate-i18n-panels.mjs:104–107) celuje w sideListHud.css.ts, więc nie dowodzi odświeżania produkcyjnej listy armii.
   - Ocena kodu (czytanie, nie pomiar): armyListHud.ts:143 render() odbudowuje wiersze przy każdym update(), a teksty idą przez gettery t() w chwili renderu, więc produkcja najpewniej działa. Wada dotyczy dowodu i uzasadnienia, nie zachowania.
   - Oczekiwana poprawka (wybrać jedną): (a) dodać scenę/test, który montuje createArmyListHud z wpisami inGarnizon, sentry i ufortyfikowanyWPolu i sprawdza PL→EN→PL dla plakietek i podpowiedzi title, plus mutację; albo (b) przepisać uzasadnienie w exceptions.json (wpisy 60–62) tak, by wprost mówiło, że produkcyjne plakietki i podpowiedzi armii nie są mierzone przez harness, a odświeżanie opiera się na update(); i przenieść mutację M9 albo dopisać mutację na armyListHud.ts:30–32. Wariant (a) preferowany, bo K1 i GOAL mówią o każdym widocznym widoku.

2. [uwaga, bez defenseNeeded] Trailery commitów. Commit 8bd3b1cf9 i c3f0f7dff mają `Co-Authored-By: Claude <noreply@anthropic.com>` oraz linię `Claude-Session:`. Dispatch mówi „wyłącznie Co-Authored-By”, a instrukcja atrybucji sesji wymaga linii Claude-Session. Commity r2/r3 (2aa7b7ea0, 0222a4928, 2ba8c0597, cc90be210) mają nazwę modelu, co D4 wyłącza z zarzutów. Konflikt już opisał Operator (22-operator-r4 pkt 1); rozstrzyga orkiestrator. Ewaluator nie przepisuje historii.

3. [uwaga] Sprawdzono i nie stwierdzono wad: kolejność unlock w ścieżkach onCancel, onStart (sukces i błąd) i catch przy imporcie; newGame.focus po anulowaniu; keepViewState (ścieżki indeksów, brak root, fokus poza root, usunięty wiersz). Test błędu startu w main.viewRefresh.error.test.mjs obejmuje ścieżkę unlock po nieudanym renderze.

## BLOKADY

- Brak blokad technicznych; wszystkie bramki zielone (patrz tabela).
- Ustalenie 1 wymaga poprawki Operatora przed uznaniem K1 za w pełni dowiedziony dla produkcyjnej listy armii.
- K7 (zrzuty) nie odtworzone przez ewaluatora; K8 (CI na gałęzi) poza zakresem, NIE WYKONANO.

## RUNDY

4/5 (ocena rundy 4). Po ustaleniu 1 pozostaje runda 5/5 na poprawkę; po 5 rundach LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Operator rundy 5 (ta sama ID): naprawić ustalenie 1 (wariant a lub b). Potem Evaluator i Final Control na tym samym ID. Trailery (ustalenie 2) — decyzja orkiestratora. Integracja i READY_FOR_DEPLOY po Final Control.

DEPLOY/PUSH: NIE WYKONANO
