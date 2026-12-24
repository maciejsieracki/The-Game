# 24-obrona-r4 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widok widoczny w aplikacji pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B: kreator w klasie R, bez repinu).
RUNDA: 4/5 (Obrona)
BAZA: 8bd3b1cf9042ef5b1c496887392cbfc91d734a9b (gałąź claude-wip/d5-odswiezanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie)
OCENIANY ZARZUT: Evaluator rundy 4 (zarzuty 1–2, ponumerowane jak w dispatchu rundy)

## Odpowiedzi na zarzuty Evaluatora (runda 4)

1. PRZYJMUJĘ — uzasadnienie wpisów „stale” 60–62 było nieprawdziwe, a produkcyjne plakietki i podpowiedzi title nie były mierzone. Naprawa wariant (a).
   Dowód zarzutu (zgodny z odczytem kodu):
   - Scena `army-list-autoexplore` ma `status: 'autoExplore'` i `plExpect: ['auto-eksploracja']` — mierzy tylko jeden wiersz (`tools/dom-harness/i18n-panels-entry.ts`, scena army-list-autoexplore, ok. linii 395–411).
   - Scena `army-status-badges` mierzy `armyStatusBadge` z `src/ui/sideListHud.css.ts:116`. Produkcja jej nie używa: `grep -rn armyStatusBadge src` zwraca tylko definicję; użycia są w `tools/dom-harness/i18n-panels-entry.ts:27,359` i `tools/dom-harness/run-level1a.mjs`.
   - Plakietka produkcyjna idzie z pola `status`, nie z flag: `src/ui/armyListHud.ts:207` `const statusBadge = a.status ? ARMY_STATUS_BADGE[a.status] : null;`. Słownik `ARMY_STATUS_BADGE` to `src/ui/armyListHud.ts:29–34` (nie 29–33 jak w zarzucie; wpisy tekstu w liniach 30–33). Flagi `inGarnizon` / `sentry` / `ufortyfikowanyWPolu` sterują tylko podpowiedzią `title` wiersza (`src/ui/armyListHud.ts:184–190`). Dlatego scena testowa musi ustawiać OBA: `status` (plakietka) i flagę (title). Sama flaga, jak sugerował zarzut, nie wystarczy, żeby zmierzyć plakietkę.
   Poprawka:
   a) Nowa scena harnessu `army-list-status-badges` (`tools/dom-harness/i18n-panels-entry.ts`, po scenie army-list-autoexplore). Montuje prawdziwy `createArmyListHud` z trzema wpisami: Alpha (`status: 'garrison'`, `inGarnizon: true`), Bravo (`status: 'fieldFortified'`, `ufortyfikowanyWPolu: true`), Charlie (`status: 'sentry'`, `sentry: true`). `appWiring: ['lang-subscribe', 'lang-session-view', 'focus-panels-redraw']` — ta sama ścieżka co `refreshSessionView` (`keepViewState` + `api.update()`), jak w scenie army-list-autoexplore. Asercje: `plExpect: ['w garnizonie', 'ufortyfikowana w polu', 'uśpiona', 'uśpiona; rozkaz ruchu ją obudzi']` (fragment PL także w podpowiedzi title) oraz `enExpect: ['in garrison', 'fortified in the field', 'asleep']` (dokładne węzły tekstu). Typ wpisów: `ArmyListEntry` (import type z armyListHud.ts).
   b) Uzasadnienia wpisów 60–62 w `tools/dom-harness/i18n-panels.exceptions.json` poprawione: wskazują wpiętą scenę `army-list-status-badges` (zamiast `army-list-autoexplore`) i zakres `armyListHud.ts:29-34`. Scena `army-status-badges` (pin `armyStatusBadge`, dla run-level1a) zostaje klasy N z tymi trzema wyjątkami — funkcja dalej nie jest w produkcji (guard K2 potwierdza: `harness:i18n` PASS).
   c) Komentarz sceny `army-list-autoexplore` (`i18n-panels-entry.ts`, ok. linii 390–394) nie twierdzi już, że plakietki nie są mierzone; wskazuje scenę `army-list-status-badges`. Badge „zaznaczona” nadal dowodzi test jsdom `src/main.viewRefresh.test.mjs` (K3).
   d) Nowe mutacje na produkcji (`tools/dom-harness/mutate-i18n-panels.mjs`):
      - M28: `src/ui/armyListHud.ts:30` `t('alhd-w-garnizonie')` → literał „w garnizonie” (plakietka). Wynik: CZERWONY, `army-list-status-badges: aplikacja odświeża widok, a po EN nadal polski tekst „w garnizonie”`.
      - M29: `src/ui/armyListHud.ts:187` `t('alhd-uspiona-rozkaz-ruchu-ja')` → literał „uśpiona; rozkaz ruchu ją obudzi” (title). Wynik: CZERWONY, `army-list-status-badges: ... „title: Select Charlie — uśpiona; rozkaz ruchu ją obudzi”`.
      - Mutacje M9 (pin sideListHud) i M12 (autoExplore w armyListHud) nadal czerwone; M9 zostaje, bo mierzy scenę army-status-badges.
   e) Liczby wyjątków bez zmian: stale 79 w 17 scenach (suma 86 = 79 usunięte 7 + 79 pozostałe, zgodnie z rejestrem D3). Rozbicie: diplomacy-placeholder 17, city-list 15, new-game-flow 8 (klasa R), hud-bottom-bar 7, city-build-list 4, city-build-list-rival 4, city-resource-strip 4, city-exit-footer 3, army-status-badges 3, stock-cost-chips 3, recruit-resource-strip 3, city-section-title 2, queue-missing-stock-title 2, stock-resource-labels 1, stock-resource-k05a 1, stock-resource-empire 1, stock-resource-building-card 1. Klasa N = 71, R = 8. Nowa scena jest wpięta, więc nie dodaje wyjątków.
   Zakres: zmiany tylko w `tools/dom-harness/` (allowlista: i18n-panels*, mutate-i18n-panels.mjs). Kod produkcyjny (`src/**`, w tym `src/ui/**`) bez zmian.
   Uwaga do rozstrzygnięcia przez orkiestratora: zarzut mówił o „scenie/teście montującym createArmyListHud”. Zrealizowano to jako scenę harnessu, bo harness już przełącza PL→EN→PL na prawdziwym module i zawiera asercje K3 (wiring, stale, EN po odczycie). Osobny plik `node --test` nie został dodany.

2. DO DECYZJI CZŁOWIEKA — trailery commitów. Historii nie przepisuję.
   Stan faktyczny (`git log -1 --format=%B`):
   - `2ba8c0597`, `cc90be210`: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session:`.
   - `0d97c4cab`, `c3f0f7dff`, `8bd3b1cf9`: `Co-Authored-By: Claude <noreply@anthropic.com>` + `Claude-Session:`.
   Dispatch: dopisek D4 w `00-dispatch.md` mówi, że linie z nazwą modelu w istniejących commitach nie są zarzutem, „historii nie przepisujemy, nowe commity bez nazwy modelu”. Dispatch rundy 4 wymaga dosłownie `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: …`.
   Konflikt, którego wytwór sam nie rozstrzyga:
   - dispatch pisze „trailer wyłącznie `Co-Authored-By: Claude …`”, a w tym samym dispatchu wymaga też linii `Claude-Session:`;
   - przypomnienie o atrybucji w sesji wskazuje `Co-Authored-By: Claude Haiku 5.5`, czyli z nazwą modelu.
   Ta runda zastosowała dispatch rundy i D4 (bez nazwy modelu, z `Claude-Session:`). Wybór między wariantami (a) przepisanie trailerów i (b) wyjątek potwierdzony przez orkiestratora należy do człowieka/orkiestratora. Przepisanie `2ba8c0597`…`c3f0f7dff` zmieniłoby SHA commitów cytowanych w raportach 19–22.

## Zmienione pliki (allowlista)

- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts`: nowa scena `army-list-status-badges`, komentarz sceny army-list-autoexplore, import `type ArmyListEntry`.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`: uzasadnienia trzech wpisów (60–62), bez zmiany liczby wpisów.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`: mutacje M28, M29 i wiersze nagłówka.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223/24-obrona-r4.md` (ten raport).

Nie dotknięto: `src/**` (w tym `src/ui/**`), `gra/`, `locales/`, Rust, pinów, `repin-r4-exclusions.json`, workflow CI, `ZADANIA-DZIALOW.md`. Nieśledzony `19-evaluator-r3.md` nie został dodany.

## TESTY (drzewo po zmianach; pliki dodawane konkretnie, bez `git add -A`)

| Bramka | Wynik |
|---|---|
| `npm run check` | EXIT 0 (verify-pin-copies, verify-repin-ui3-copies, verify-repin-r4-exclusions niezgodnych 0; verify-port-completeness bez_wpisu=0) |
| `npm run harness:i18n` | EXIT 0, WYNIK PASS; wyjątki użyte 79 (stale 79, untranslated 0); wiring 8/8; niewykryte=83 bez zmian; `army-list-status-badges`: 21 tekstów, 14 zmienionych EN, PL po EN bez odczytu 0, OK |
| `npm run typecheck:harness` | EXIT 0 |
| `npm run typecheck` | EXIT 0 |
| `node --test` (48 plików `*.test.mjs`, `find src tools`) | tests 402, pass 402, fail 0, cancelled 0, skipped 0 |
| `npm run harness:i18n:mutate` | EXIT 0; 29 z 29 mutacji CZERWONE (oczekiwane), w tym M28, M29, M9, M12 |
| `npm run harness:mapa-duza` (Chromium, `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`) | EXIT 0; clickMismatches 0; outsideEvents 0; consoleErrors 0; rc 0 |
| `npm run harness:newgame` (Chromium) | EXIT 0; oczekiwane 127; known_bug 6 (stała linia bazowa, nie z tego tematu); nieoczekiwane 0; nieaktualne 0 |
| `git diff --check` | EXIT 0 |

Po ostatniej korekcie samych komentarzy (etykieta rundy w komentarzach i nagłówku mutacji, zakres linii 184–190) ponownie uruchomiono: `harness:i18n` PASS, `typecheck:harness` EXIT 0, M28 i M29 CZERWONE, `git diff --check` EXIT 0. Pozostałe bramki uruchomiono przed tą korektą; zmiana dotyczyła wyłącznie komentarzy i literałów opisu.

Cargo: nie dotyczy (brak zmian w Rust), `CARGO_TARGET_DIR` nie został utworzony, nic do usunięcia.

## BLOKADY

- Zarzut 2 (trailery) — DO DECYZJI CZŁOWIEKA / orkiestratora przed integracją (patrz wyżej).
- K8 (CI na gałęzi) — po pushu przez dział; nie jest powodem DECISION_REQUIRED.

## RUNDY

4/5 (Obrona). Po tej rundzie zostaje 1 runda.

## NASTĘPNY KROK

1. Evaluator rundy 4: weryfikacja nowej sceny `army-list-status-badges` i mutacji M28/M29 na commicie tego raportu.
2. Orkiestrator: rozstrzygnąć zarzut 2 (trailery) przed integracją.
3. Final Control i integracja po werdykcie; push i K8 wykonuje dział po akceptacji.

DEPLOY/PUSH: NIE WYKONANO
