STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widok widoczny w aplikacji pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji.
RUNDA: 1/5 (Operator)
BAZA: 31f714caa (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie, gałąź claude-wip/d5-odswiezanie; dispatch 19b9a82fb)

## Pomiar PRZED

Import-closure od src/main.ts (statyczne i dynamiczne import) = 77 plików. Klasyfikacja 18 scen harnessu (wyjątki „stale” PRZED = 86):

| scena | grupa | moduł / symbol | osiągalny z main.ts | klasa | stale PRZED → PO |
|---|---|---|---|---|---|
| start-language-switch | M | languageSwitch.ts | tak | M, wpięta | 0 → 0 |
| session-settings | M | languageSwitch.ts (createSettingsPanel) | tak | M, wpięta | 0 → 0 |
| found-first-city | M | foundFirstCityPanel.ts | tak | M, wpięta | 0 → 0 |
| rivals | M | rivalsPanel.ts | tak | M, wpięta | 0 → 0 |
| army-list-autoexplore | M | armyListHud.ts (createArmyListHud) | tak (cameraFocusPanels.mount) | M, odświeżana przez refreshSessionView → focusPanels.redraw() → armies.update(), nieoznaczona w harnessie | 7 → 0 |
| new-game-flow | M/R | newGameFlow.ts (showNewGameFlow) | tak (startButton, dynamic import) | R: wywołujący renderuje przy każdym otwarciu; overlay bez przełącznika języka | 8 → 8 |
| army-status-badges | N | armyStatusBadge w sideListHud.css.ts | moduł tak, symbol nie (brak importu z kodu osiągalnego; produkcyjne plakietki = ARMY_STATUS_BADGE w armyListHud.ts) | N | 3 → 3 |
| hud-bottom-bar | N | bottomBarHud.ts | nie | N | 7 → 7 |
| city-list | N | cityListHud.ts | nie | N | 15 → 15 |
| city-exit-footer | N | cityPanel/k08b-rail.ts | nie | N | 3 → 3 |
| city-section-title | N | cityPanel/k08b-title.ts | nie | N | 2 → 2 |
| city-build-list | N | cityPanel/k06b-kolejki.ts | nie | N | 4 → 4 |
| city-build-list-rival | N | cityPanel/k06b-kolejki.ts | nie | N | 4 → 4 |
| diplomacy-placeholder | N | diplomacyPanel.ts | nie | N | 17 → 17 |
| stock-resource-labels | N | cityPanel/k04-stock.ts | nie | N | 1 → 1 |
| stock-cost-chips | N | cityPanel/k04-stock.ts | nie | N | 3 → 3 |
| city-resource-strip | N | cityPanel/k04b-stock.ts | nie | N | 4 → 4 |
| recruit-resource-strip | N | cityPanel/k04b-stock.ts | nie | N | 3 → 3 |
| queue-missing-stock-title | N | cityPanel/k04b-queue.ts | nie | N | 2 → 2 |
| stock-resource-k05a | N | cityPanel/k05a-fundament.ts | nie | N | 1 → 1 |
| stock-resource-empire | N | empireDetailPanel.ts | nie | N | 1 → 1 |
| stock-resource-building-card | N | entityCards/buildingAdapter.ts | nie | N | 1 → 1 |

Podsumowanie PRZED: M = 7 wpisów (wszystkie w army-list-autoexplore), R = 8 (new-game-flow), N = 71 (17 scen). Suma 86.
Wiring PRZED: 7/7 wpięć statycznych w main.ts.
Stan PRZED: npm run harness:i18n = PASS, wall 2015 ms, CPU 1785 ms.

Dodatkowe ustalenia (dowód w kodzie):
- Lista armii nie była wpięta w harnessie, ale w aplikacji była już odświeżana: main.ts refreshSessionView (linia ~346) woła focusPanels.redraw(). Uzasadnienie wyjątków „stale” dla army-list-autoexplore (tekst „main.ts nie wywołuje refreshArmyList”) było fałszywe i zostało usunięte.
- Kreator nowej gry: .civ-newgame to position:fixed; inset:0; z-index:500 (newGameFlow.ts:945) bez przełącznika języka; przełącznik jest tylko na ekranie startowym pod nakładką. showNewGameFlow (newGameFlow.ts:2716) przy każdym otwarciu woła resetSettingsFromParams (→ applyDifficultyTooltipContent) i render(), więc teksty są czytane na nowo. Przy otwartym kreatorze zmiany języka nie da się wywołać z UI.
- Pliki newGameFlow.ts i armyListHud.ts są kopiami portu przypiętymi do weba (tools/repin-ui3-manifest.json, gate verify-repin-ui3-copies). Zmiana tych plików wymaga repinu, a dispatch zakazuje repinów (K6).

## Zmiany (commit w gałęzi claude-wip/d5-odswiezanie)

1. tools/dom-harness/i18n-panels.mjs
   - WIRING „focus-panels-redraw”: refreshSessionView zawiera focusPanels.redraw(); (SESSION_REFRESH).
   - Guard K2 (SCENE_MOUNT, importClosure, importsSymbolsFrom): mapa 16 scen klasy N → plik i symbole. Gdy main.ts osiąga moduł i importuje symbol, a scena ma wyjątki „stale”, harness czerwieni.
   - Nagłówek dokumentacji uzupełniony o K2.
2. tools/dom-harness/i18n-panels-entry.ts: army-list-autoexplore ma appWiring ['lang-subscribe', 'lang-session-view', 'focus-panels-redraw'] (scena woła ten sam update() co aplikacja).
3. tools/dom-harness/i18n-panels.exceptions.json: usunięte 7 wpisów army-list-autoexplore; 79 pozostałych wpisów ma nowe, konkretne uzasadnienia (klasa N: symbol, plik, brak osiągalności z main.ts, guard K2; new-game-flow: klasa R z opisem blokady). Klucze, _opis i untranslated bez zmian.
4. tools/dom-harness/mutate-i18n-panels.mjs: dodane M21 (usunięte wpięcie focusPanels.redraw w main.ts) i M22 (import createBottomBarHud w main.ts, guard K2).

Nie zmieniano: src/main.ts, src/ui/**, pinów, gra/, Rust, locales/, workflow. Nie utworzono nowego modułu odświeżania w src/: lista armii już odświeża się przez istniejące focusPanels.redraw(), a nowy moduł nie miałby konsumenta.

## Kryteria końca

- K1 (częściowo): wszystkie sceny M odświeżają się po setLanguage PL→EN→PL, wpisy usunięte, appWiring zgodny z WIRING: start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore (PO: 0 polskich tekstów po EN bez odczytu). NIE spełnione dla new-game-flow (8 wpisów): patrz BLOKADY.
- K2 (spełnione): sceny N i R zostają z konkretnym powodem (plik, symbol, brak osiągalności z main.ts, guard). Guard zweryfikowany mutacją M22.
- K3 (NIE zweryfikowane): brak testu stanu (zaznaczenie, zakładka, przewijanie, tekst, rozwinięcia). Lista armii przy update() zachowuje selectedHighlightId, nie sprawdzono przewijania; kreator wymaga zmiany w pinowanym pliku.
- K4 (NIE zweryfikowane testem): ścieżka odświeżenia lista armii nie wywołuje invoke (czysty DOM), ale nie napisano testu liczenia wywołań i nasłuchów (10 przełączeń).
- K5 (spełnione): M21 (usunięcie wpięcia listy armii) → czerwień ze nazwą sceny army-list-autoexplore; M22 (N zamontowane w main.ts) → czerwień ze nazwą hud-bottom-bar.
- K6 (spełnione): zero zmian w kopiach pinowanych; main.ts nietknięty; npm run check EXIT 0 (verify-pin-copies, verify-repin-*, verify-port-completeness).
- K7 (spełnione z zastrzeżeniem): prawdziwy Chromium (Playwright 1.63.0 z /opt/node-tools, chromium-1243 z /opt/pw-browsers), 5 widoków M (army-list-autoexplore, start-language-switch, session-settings, found-first-city, rivals): zrzut PL, przełączenie na EN bez innej akcji, zrzut EN, powrót na PL. Zrzuty poza repo: /tmp/claude-0/s/978716030049/scratchpad/d5od/vis/ (np. army-list-autoexplore-1-pl.png, army-list-autoexplore-2-en.png, rivals-2-en.png). Obejrzano listę armii (PL: ARMIE, auto-eksploracja; EN: ARMIES, auto-exploring, przyciski i podpowiedź po angielsku) i rywali (EN: „AI rivals (1) and city-states (1)”). Zastrzeżenie: scena harnessu w Chromium, nie pełna aplikacja Tauri (natywnej nie uruchamiano).
- K8 (NIE WYKONANO): przebieg CI na gałęzi po pushu, poza zakresem Operatora.

## TESTY (dokładne wyniki)

- npm run harness:i18n: PASS (86 → 79 wpisów stale, 8/8 wpięć, czas wall 2726 ms, CPU 1807 ms).
- npm run harness:i18n:mutate: EXIT 0; 22 mutacje (M1–M22) wszystkie CZERWONE, w tym M21 i M22.
- node --test wszystkich *.test.mjs (find src tools, 45 plików): 388 tests, 388 pass, 0 fail.
- npm run check: EXIT 0.
- npm run typecheck:harness: EXIT 0.
- npm run typecheck: EXIT 0.
- npm run harness:mapa-duza (Chromium): EXIT 0.
- npm run harness:newgame (Chromium): EXIT 0; wynik: tylko oczekiwane odstępstwa i KNOWN_BUG_Q27 (6 wpisów, wzór ls[civ-new-game-prefs-v1].settings.*), bez zmian w kodzie kreatora.
- git diff --check: OK.
- Pliki pinów (86d510c, 9b019a7d, dde5e903, edb8fb56) dociągnięte przed bramkami.
- CARGO: nie uruchamiano (brak zmian Rust, brak .target do usunięcia).

## BLOKADY

1. new-game-flow (8 wpisów, klasa R): odświeżenie w miejscu wymaga zmiany src/ui/newGameFlow.ts (kopia portu przypięta do weba 9b019a7d8, repin-ui3-manifest). Zakaz repinów w dispatchu → DECISION_REQUIRED. Wariant (a): zgoda na repin newGameFlow.ts z zachowaniem stanu kreatora (K3). Wariant (b): uznać ponowne otwarcie kreatora za odświeżenie (obecne zachowanie; kreator jest zasłonięty w czasie zmiany języka) i zaakceptować klasę R z uzasadnieniem z pliku wyjątków.
2. K3 i K4 bez testów (poza zakresem zrobionym w tej rundzie; do zrobienia niezależnie od decyzji 1 dla listy armii).
3. Trailer commitu: dispatch wskazuje wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”, a atrybucja sesji wymaga „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” oraz Claude-Session. Commit kończy się liniami z atrybucji sesji (Haiku 5.5 + Claude-Session). Do decyzji orkiestratora, która linia Co-Authored-By ma zostać.

## RUNDY

1/5. Brak FAIL/BLOCK technicznego w bramkach; status DECISION_REQUIRED dotyczy wyłącznie wariantu dla new-game-flow.

## NASTĘPNY KROK

Decyzja właściciela (wariant a lub b dla kreatora nowej gry). Po decyzji: (a) runda 2 — repin newGameFlow.ts (osobna autoryzacja), odświeżanie w miejscu z zachowaniem stanu, testy K3/K4; (b) zmiana kryteriów K1 dla kreatora na klasę R i zamknięcie K3/K4 testami listy armii. Bramki pozostają: npm run check, harness:i18n(+mutate), typecheck(+harness), mapa-duza, newgame, node --test.

DEPLOY/PUSH: NIE WYKONANO
