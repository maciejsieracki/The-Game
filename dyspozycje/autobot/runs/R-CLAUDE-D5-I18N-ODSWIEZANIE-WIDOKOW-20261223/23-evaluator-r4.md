> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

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

Poza zakresem: brak zmian w src/ui/** (K6: piny weba nietknięte), brak zmian w locales/, gra/, Rust, workflow, repin-r4-exclusions.json, tools/i18n-*.json. `git diff --check` 31f714caa..8bd3b1cf9: EXIT 0.

## TESTY (ocena na własnym świeżym worktree, `npm ci` OK)

| Bramka | Wynik |
|---|---|
| `npm ci` | OK, 53 pakiety |
| `node --test` wszystkich 48 plików `*.test.mjs` | tests 402, pass 402, fail 0 |
| `npm run check` | EXIT 0 |
| `npm run harness:i18n` | EXIT 0, WYNIK PASS; wyjątki 79 (stale 79, untranslated 0); wiring 8/8; kreator ponownie otwarty: 17 tekstów, 9 zmienionych EN, PL po EN 0, PL wraca TAK |
| `npm run typecheck:harness` | EXIT 0 |
| `npm run typecheck` | EXIT 0 |
| `npm run harness:i18n:mutate` | EXIT 0; 27/27 CZERWONE; M23–M27 czerwone przez oczekiwane testy |
| `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright npm run harness:mapa-duza` | EXIT 0; clickMismatches 0; outsideEvents 0; consoleErrors 0 |
| `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright npm run harness:newgame` | EXIT 0; oczekiwane 127; known_bug 6 (linia bazowa); nieoczekiwane 0; nieaktualne 0 |
| Cargo | nie dotyczy (brak zmian w Rust) |

Zgodność z raportem Operatora r4: wszystkie wymienione bramki potwierdzone, liczby zgodne.

## KRYTERIA KOŃCA (sprawdzone samodzielnie)

- K1: spełnione dla scen z appWiring (start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore). Wpisy „stale” usunięte dla army-list-autoexplore (7). Produkcyjne plakietki armii nie są mierzone — ustalenie 1.
- K2: niezależna analiza domknięcia importów od src/main.ts (78 plików). Moduły 15 scen N są nieosiągalne z main.ts, zgodnie z powodami. Wyjątek: army-status-badges (moduł osiągalny, ale funkcja armyStatusBadge nieużywana w produkcji) — ustalenie 1. Scena new-game-flow (8 wpisów, klasa R) osiągalna przez `await import('./ui/newGameFlow')` (src/main.ts:491), powód z plik:linia zgodny. Guard M22 czerwieni po wpięciu createBottomBarHud w main.ts.
- Liczby z dispatchu: 86 → 79 wpisów, 18 → 17 scen, usunięte 7 (army-list-autoexplore), N 71, R 8; zgodne z dopiskiem D3.
- K3: testy jsdom w main.viewRefresh.test.mjs: fokus na przełączniku ekranu startowego i w widoku sesji, ustawienia otwarte, fokus na „Załóż miasto”, przewinięcie i fokus listy armii, zaznaczenie wiersza i badge „zaznaczona”. Kreator (klasa R) nie jest przerysowywany, zgodnie z wariantem B.
- K4: test 10 przełączeń: invoke tylko ['set_language_setting'], stała liczba zmian DOM (pośrednio, zaakceptowane przez D5). M26 i M27 czerwone.
- K5: M4, M5, M7, M21 czerwone z nazwą sceny. Potwierdzone.
- K6: src/ui/** nietknięte; repin-r4 i verify-pin-copies zielone.
- K7 (zrzuty Chromium przed/po): NIE odtwarzane przez ewaluatora (zrzuty poza repo); ograniczenie oceny, nie wada.
- K8 (push/CI): NIE WYKONANO, zgodnie z dispatchem.

## USTALENIA

1. [ważne; defenseNeeded] Produkcyjne plakietki armii i podpowiedzi wierszy nie są mierzone, a uzasadnienie wyjątków przypisuje je błędnie do sceny.
   - tools/dom-harness/i18n-panels.exceptions.json, wpisy „stale” o indeksach 60–62 (scena army-status-badges: „w garnizonie”, „ufortyfikowana w polu”, „uśpiona”). Uzasadnienie: „Produkcyjne plakietki armii to ARMY_STATUS_BADGE w armyListHud.ts:29-33, odświeżane przez scenę army-list-autoexplore (wpięta)”. Nieprawda: scena army-list-autoexplore mierzy tylko „auto-eksplorację” (plExpect tylko ['auto-eksploracja']; komentarz w tools/dom-harness/i18n-panels-entry.ts:391–395 sam to przyznaje).
   - tools/dom-harness/i18n-panels-entry.ts:349–363 (scena army-status-badges) mierzy funkcję testową armyStatusBadge z src/ui/sideListHud.css.ts:116, której produkcja nie używa.
   - Produkcyjne teksty: src/ui/armyListHud.ts:29–33 (ARMY_STATUS_BADGE: garnizon, ufortyfikowana w polu, uśpiona) oraz src/ui/armyListHud.ts:185–189 (podpowiedzi title wiersza). Żaden harness, scena ani test jsdom ich nie mierzy. Mutacja M9 (tools/dom-harness/mutate-i18n-panels.mjs:104–107) celuje w sideListHud.css.ts, więc nie dowodzi odświeżania produkcyjnej listy armii.
   - Ocena kodu (czytanie, nie pomiar): armyListHud.ts:143 render() odbudowuje wiersze przy każdym update(), a teksty idą przez gettery t() w chwili renderu, więc produkcja najpewniej działa. Wada dotyczy dowodu i uzasadnienia, nie zachowania.
   - Oczekiwana poprawka (jedna z dwóch): (a) dodać scenę/test montujący createArmyListHud z wpisami inGarnizon, sentry i ufortyfikowanyWPolu, sprawdzający PL→EN→PL dla plakietek i podpowiedzi title, plus mutację na armyListHud.ts:30–32; albo (b) przepisać uzasadnienie wpisów 60–62 tak, by wprost mówiło, że te teksty nie są mierzone przez harness, i dopisać mutację. Wariant (a) preferowany, bo K1 i GOAL dotyczą każdego widocznego widoku.

2. [uwaga, bez defenseNeeded] Trailery commitów: 8bd3b1cf9 i c3f0f7dff mają `Co-Authored-By: Claude <noreply@anthropic.com>` oraz linię `Claude-Session:`, a dispatch mówi „wyłącznie Co-Authored-By”. Konflikt zgłoszony już przez Operatora (22-operator-r4 pkt 1); rozstrzyga orkiestrator. Ewaluator nie przepisuje historii.

3. [uwaga] Sprawdzono bez wad: kolejność unlock w onCancel, onStart (sukces i błąd) i catch przy imporcie; newGame.focus po anulowaniu; keepViewState (ścieżki indeksów, brak root, fokus poza root, usunięty wiersz). Test main.viewRefresh.error.test.mjs obejmuje unlock po nieudanym renderze.

## BLOKADY

- Brak blokad technicznych; wszystkie bramki zielone.
- Ustalenie 1 wymaga poprawki Operatora przed uznaniem K1 za w pełni dowiedziony dla produkcyjnej listy armii.
- K7 nie odtworzone przez ewaluatora; K8 poza zakresem, NIE WYKONANO.

## RUNDY

4/5 (ocena rundy 4). Po ustaleniu 1 pozostaje runda 5/5 na poprawkę; po 5 rundach LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Operator rundy 5 (ta sama ID): naprawić ustalenie 1 (wariant a lub b). Potem Evaluator i Final Control na tym samym ID. Trailery (ustalenie 2) — decyzja orkiestratora. Integracja i READY_FOR_DEPLOY po Final Control.

DEPLOY/PUSH: NIE WYKONANO
