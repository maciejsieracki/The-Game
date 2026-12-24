# 19-evaluator-r3 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widoczny w aplikacji widok pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B).
OCENIANY COMMIT: 0d97c4cab956ef5f3ce135aa9d20f5f1c80f1d9c (gałąź claude-wip/d5-odswiezanie). Baza: 31f714caa. Świeży worktree ewaluatora: `eval-IEZANIE-WIDOKOW-20261223-r3` (detached, usunięty po ocenie). Nic nie zmieniono, nic nie commitowano.

## ZAKRES (allowlista)

Diff względem bazy: 15 plików, +1141 / −122. Wszystkie w allowlist dispatchu:
- `src-tauri/frontend-v2/src/main.ts` (wpięcia: lista armii w refreshSessionView, startLock przy kreatorze, newGame.focus() przy anulowaniu),
- nowe `src/viewRefresh.ts` (port-only) + testy `src/viewRefresh.test.mjs`, `src/viewRefresh.fixture.mjs`, `src/main.viewRefresh.test.mjs`, `src/main.viewRefresh.error.test.mjs`,
- `tools/dom-harness/i18n-panels-entry.ts`, `i18n-panels.mjs`, `mutate-i18n-panels.mjs`, `i18n-panels.exceptions.json`,
- `runs/<ID>/` (00-dispatch, 10, 14, 16, 18).

Nie dotknięto: `gra/`, `locales/`, Rust, `.github/workflows`, `package.json`, `ZADANIA-DZIALOW.md`, `src/ui/**`, pinów ani `repin-r4-exclusions.json`. `git diff --check` EXIT 0. Zakres = allowlista: PASS.

Commit 0d97c4ca sam zmienia tylko `00-dispatch.md` (+9, dopisek działu D1–D6). Trailer tego commita: `Co-Authored-By: Claude <noreply@anthropic.com>` oraz dodatkowa linia `Claude-Session:` (patrz finding 3).

## BRAMKI (uruchomione przeze mnie w świeżym worktree, `npm ci` OK)

| Bramka | Wynik |
|---|---|
| `node --test` 48 plików `*.test.mjs` (wyszukanych jak w CI) | tests 401, pass 401, fail 0 (62 s wall) |
| `npm run check` | EXIT 0 (verify-pin-copies niezgodnych 0; port-completeness bez wpisu 0) |
| `npm run harness:i18n` | EXIT 0, PASS; wyjątki użyte 79 (stale 79); wiring 8/8 |
| `npm run typecheck:harness` | EXIT 0 |
| `npm run typecheck` | EXIT 0 |
| `npm run harness:i18n:mutate` | EXIT 0; M1–M27 wszystkie CZERWONE (oczekiwane), w tym M21 (lista armii), M22 (guard N), M23–M27 (zachowanie) |
| `npm run harness:mapa-duza` (Chromium: /usr/bin/google-chrome, Playwright 1.63.0 z /opt/node-tools) | EXIT 0, wszystkie asercje OK |
| `npm run harness:newgame` (Chromium) | EXIT 0; nieoczekiwane 0; KNOWN_BUG 6 (stała linia bazowa, nie z tego tematu) |
| `git diff --check` | EXIT 0 |

Cargo: nie dotyczy (brak zmian w Rust), nie uruchamiano, nic do usunięcia.
Dowód wizualny K7: patrz niżej.

## KRYTERIA KOŃCA

- K1 (M odświeża się po PL→EN→PL, wpisy stale usunięte, appWiring zgodny z WIRING): PASS. Jedyna scena M z wyjątkami to `army-list-autoexplore`: 7 wpisów usuniętych, appWiring = lang-subscribe, lang-session-view, focus-panels-redraw (wszystkie w WIRING, statyczne sprawdzenie OK). Pozostałe sceny „tak” (start-language-switch, session-settings, found-first-city, rivals) nie mają wyjątków.
- K2 (N i R zostają z konkretnym powodem; guard czerwieni przy montażu): PASS z uwagą (finding 4). Zweryfikowałem sam domknięcie importów od `main.ts` (69 plików): z 17 modułów N/R tylko `ui/sideListHud.css.ts` jest osiągalny (przez `armyListHud.ts`), ale `armyStatusBadge` nie jest importowany przez żaden osiągalny plik. Pozostałe moduły N są nieosiągalne. Mutacja M22 (import `createBottomBarHud` w main.ts) daje czerwień z nazwą sceny.
- K3 (zachowanie stanu: zaznaczenie, zakładka, przewinięcie, wpisany tekst, rozwinięcia w kreatorze i listach; test dla każdego widoku M ze stanem): FAIL (finding 1, 2). Przetestowane: fokus przełącznika, fokus przycisku „Załóż miasto”, otwarte ustawienia, przewinięcie i fokus listy armii. NIE przetestowane: zaznaczenie w liście armii (`selectedHighlightId`, klasa `.sl-item.selected`, badge „zaznaczona”); wpisany tekst i rozwinięcia w kreatorze nie są ani testowane, ani w raporcie uzasadnione jako nieistotne.
- K4 (10 przełączeń: zero invoke poza zapisem, stała liczba zmian DOM; mutacja M26/M27 czerwona): PASS wg zasady „pomiar pośredni” z D5. Test `K4: ten switches…` przechodzi; M26 i M27 czerwone.
- K5 (usunięcie wpięcia → czerwień z nazwą sceny): PASS. M21 → „army-list-autoexplore: brak wpięcia…”; M4 → start-language-switch; M5 → session-settings; M7 → city-build-list.
- K6 (piny weba bez zmian, wpięcie w main.ts lub module portu): PASS. verify-pin-copies niezgodnych 0; viewRefresh.ts to moduł portu; brak repinów; brak zmian w `src/ui/**`.
- K7 (dowód wizualny Chromium, ≥3 widoki M, przed/po, obejrzane): ACCEPTED per D5, bez mojej niezależnej rekonstrukcji. Zestaw `scratchpad/fc-k7/vis` (15 PNG: army-list-autoexplore, found-first-city, rivals, session-settings, start-language-switch; pl / en / pl-back). Kod src od 0222a4928 do 0d97c4ca NIE zmienił się (`git diff --stat 0222a4928 0d97c4ca` nie obejmuje żadnego pliku src poza komentarzem w testach), więc dowód dotyczy bieżącego kodu. Obejrzałem `army-list-autoexplore-2-en.png`: nagłówek „ARMIES”, „auto-exploring”, opis po angielsku. Uwaga: to render sceny harnessu (fixture „Alpha”), a nie zrzut pełnej aplikacji.
- K8 (CI na gałęzi): NIE WYKONANO (push przez dział; poza zakresem ewaluatora, nie jest powodem DECISION_REQUIRED).

## LICZBY WYJĄTKÓW (zmierzone, D3)

86 → 79. Zmiana tylko w `army-list-autoexplore`: 7 → 0. Pozostałe 17 scen bez zmian (hud-bottom-bar 7, city-list 15, city-exit-footer 3, city-section-title 2, city-build-list 4, city-build-list-rival 4, new-game-flow 8, diplomacy-placeholder 17, army-status-badges 3, stock-resource-labels 1, stock-cost-chips 3, city-resource-strip 4, recruit-resource-strip 3, queue-missing-stock-title 2, stock-resource-k05a 1, stock-resource-empire 1, stock-resource-building-card 1). Klasy: N 71, R 8, inne 0. Zgodne z D3.

## OBSERWACJA (nie ustalenie)

Operator pkt 6: kolumna „PL po EN” = 9 dla new-game-flow przy 8 wpisach. Harness PASS, bo dopasowuje wyjątki po tekście, a nie po wystąpieniu w DOM, więc jeden tekst występuje w DOM dwukrotnie. Nie ustaliłem, który. Nie blokuje.

## POZA ZAKRESEM (pre-existing, D6)

`flow` nie jest zerowane w `src/main.ts` po błędzie startu (ścieżka catch w `onStart` i zewnętrzny catch w `startButton`) — pozycja 48, nie ten temat.

## FINDINGS (do Obrony)

1. [K3, test-coverage, ważne] Brak testu zachowania zaznaczenia w liście armii po przełączeniu języka. Zaznaczenie to stan modułu `selectedHighlightId` (`src/ui/armyListHud.ts:120`), wiersz dostaje klasę `selected` (`:179–181`) i badge „zaznaczona” (`:209`), a `setArmyListSelectedId` wywołuje `update()` (`:357–359`). Kod wygląda na poprawny, ale żaden test tego nie mierzy: `src/main.viewRefresh.test.mjs` sprawdza tylko przewinięcie i fokus (test „K3: the army list keeps its scroll position…”). Oczekiwana poprawka: w `src/viewRefresh.fixture.mjs` ustawić `sessionState.selectedUnitId` (np. 11) albo wywołać zaznaczenie przed przełączeniem; w `src/main.viewRefresh.test.mjs` dodać asercję, że `.civ-army-list-hud.open .sl-item.selected` nadal wskazuje ten sam wiersz po przełączeniu, a badge ma tekst EN.

2. [K3, dokumentacja] K3 wymienia „wpisany tekst” i „otwarte rozwinięcia w kreatorze nowej gry”. Kreator jest klasy R (D1, wariant B) i nie jest przerysowywany w miejscu. Przełącznik języka jest zasłonięty nakładką i zablokowany przez `inert`, więc przy otwartym kreatorze zmiana języka nie zachodzi. Brak testu ani zdania w raporcie, które to mówi wprost. Oczekiwana poprawka: jednoznaczne zdanie w `main.viewRefresh.test.mjs` (komentarz nad testem „the start screen is inert…”) i w raporcie Obrony, że K3 dla kreatora jest spełnione przez brak zmiany języka przy otwartym kreatorze. Jsdom nie egzekwuje `inert`, więc sam test tego nie udowodni.

3. [proces, metadane commitów, dyspozycja D4] Commity `2ba8c0597` i `cc90be210` (nowe w r3) mają trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a D4 mówi „nowe commity bez nazwy modelu”. Dispatch wymaga „trailer wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`”. Commit `0d97c4ca` ma dodatkowo linię `Claude-Session:`, co też wykracza poza „wyłącznie”. Konflikt z atrybucją sesji (system) jest opisany w Operatorze pkt 4. Historyczne commity (`4fa96357b`, `2aa7b7ea0`, `0222a4928`) zostają zgodnie z D4. Oczekiwana poprawka: przepisać trailery nowych, nieopublikowanych commitów r3 (`2ba8c0597`, `cc90be210`, ewentualnie `0d97c4ca`) zgodnie z D4 albo potwierdzić wyjątek decyzją orkiestratora.

4. [K2, nit] Powody klasy R (8 wpisów `new-game-flow` w `tools/dom-harness/i18n-panels.exceptions.json`) nie podają plik:linia kontraktu, którego wymaga K2. Cytują „montowany w main.ts (startButton, dynamic import)”. Oczekiwana poprawka: dopisać `src/main.ts:491` (`flow = await import('./ui/newGameFlow')`) i `src/ui/newGameFlow.ts:2716` (`export function showNewGameFlow`). Zweryfikowane w tym worktree.

5. [test-coverage, nit] Scena `army-list-autoexplore` mierzy tylko wiersz „auto-eksploracja”. Badge „zaznaczona”, „w garnizonie”, „ufortyfikowana w polu” i linie rozkazów (`armyListHud.ts:185–191`, `:209`) nie są mierzone harnessem. Teksty idą przez `t()` i `update()`, więc prawdopodobnie działają. Oczekiwana poprawka: rozszerzyć scenę o wiersze z tymi statusami albo zapisać to ograniczenie w komentarzu sceny.

## BLOKADY

Brak blokad technicznych. Gałąź nie była pushowana, nic nie zmieniono, nic nie commitowano. Werdykt FAIL wynika wyłącznie z K3 (finding 1 i 2); wszystkie bramki są zielone.

## RUNDY

3/5. Werdykt: FAIL (K3). Po tej rundzie zostają 2 rundy.

## NASTĘPNY KROK

1. Obrona r3: finding 1 (test zaznaczenia) i finding 2 (zdanie o kreatorze), potem ponowne uruchomienie `node --test` i `harness:i18n:mutate` na tym samym ID.
2. Finding 3 i 4 (trailery i plik:linia) przed FC; finding 3 wymaga decyzji orkiestratora, jeśli atrybucja sesji ma pierwszeństwo.
3. Final Control r3 z pełnymi bramkami, łącznie z `harness:mapa-duza` i `harness:newgame` w Chromium.

DEPLOY/PUSH: NIE WYKONANO
