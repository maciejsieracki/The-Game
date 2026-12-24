# 20-obrona-r3 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widok widoczny w aplikacji pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B: kreator w klasie R, bez repinu).
RUNDA: 3/5 (Obrona)
BAZA: 0d97c4cab956ef5f3ce135aa9d20f5f1c80f1d9c (gałąź claude-wip/d5-odswiezanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie)
OCENIANY ZARZUT: 19-evaluator-r3.md (FAIL, K3; findings 1–5)

## Odpowiedzi na zarzuty Evaluatora (runda 3)

1. PRZYJMUJĘ — brak testu zaznaczenia armii po przełączeniu. NAPRAWIONE.
   - `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:50–51`: `selectedUnitId: 11` (wcześniej `null`), z komentarzem. Stan sesji niesie zaznaczenie; `focusPanels.mount` ustawia `setArmyListSelectedId(String(11))`, a wiersz dostaje klasę `selected` i badge.
   - `src-tauri/frontend-v2/src/main.viewRefresh.test.mjs:105–127`: nowy test „K3: the selected army row keeps its highlight and its badge is re-read after a switch”. Sprawdza: przed zmianą dokładnie jeden `.sl-item.selected`, badge `ZAZNACZONA` (PL); po przełączeniu dokładnie jeden `.sl-item.selected`, ten sam indeks wiersza, badge `SELECTED` (EN), brak starego tekstu.
   - Dowód: `node --test src/main.viewRefresh.test.mjs` → `ok 7 - K3: the selected army row keeps its highlight…`, 8/8 ok.
   - Dowód czułości (mutacja przez kopię, cofnięta): `src/ui/armyListHud.ts:179` `const selected = selectedHighlightId === a.id;` zamieniono na `const selected = false;` → `not ok 7 - K3: the selected army row keeps…`, pozostałe 7 testów ok. Plik przywrócony z kopii; `git diff -- src/ui/armyListHud.ts` puste.

2. PRZYJMUJĘ — K3 dla kreatora nie było wprost uzasadnione. UZUPEŁNIONE w komentarzu, bez zmiany kodu testu.
   - `src-tauri/frontend-v2/src/main.viewRefresh.test.mjs:28–32` (komentarz nad testem „the start screen is inert…”): kreator jest klasy R (wariant B, D1 dispatchu), nie jest odświeżany w miejscu; przełącznik języka jest zasłonięty i przy otwartym kreatorze ekran startowy jest `inert`, więc zmiana języka przy otwartym kreatorze nie zachodzi i stan kreatora (wpisany tekst, rozwinięcia) nie jest przerysowywany. Zdanie kończy się wprost: jsdom nie egzekwuje `inert`, więc test dowodzi tylko zakładania i zdejmowania atrybutu, a zachowania zablokowanego przełącznika nie dowodzi.
   - Nagłówek pliku (linie 3–4) rozszerzony o zaznaczenie armii i jego badge.
   - Dowód: test „the start screen is inert…” ok (2 z 8 w pliku).

3. ODRZUCAM — żądanie przepisania trailerów commitów `2ba8c0597` i `cc90be210`. Dowód:
   - Kolejność historii (`git log --format='%h %P %s'`): `0d97c4cab` (dopisek D4) ma rodzica `cc90be210`, a ten ma rodzica `2ba8c0597`. Dopisek D4 powstał więc PO obu commitach i zastał je jako istniejące.
   - Dispatch, D4 (w `00-dispatch.md` z `0d97c4cab`), dosłownie: „linie Co-Authored-By z nazwą modelu w istniejących commitach nie są zarzutem; historii nie przepisujemy, nowe commity bez nazwy modelu.” Zarzut dotyczy więc wyłącznie istniejących commitów, które D4 wyłącza.
   - Nowy commit tej rundy ma trailery dosłownie z dispatchu tej rundy: `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` (bez nazwy modelu).
   - Rozbieżność do rozstrzygnięcia przez orkiestratora (poza zarzutem, zgłaszam w NASTĘPNY KROK): dispatch pisze „trailer wyłącznie `Co-Authored-By: Claude …`”, a w tym samym dispatchu wymaga też linii `Claude-Session:`. Zastosowałem obie linie, bo tak wprost nakazuje ten sam dispatch dla tego commita.

4. PRZYJMUJĘ — powody wpisów klasy R bez plik:linia. NAPRAWIONE.
   - `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json`: wszystkie 8 wpisów `new-game-flow` (klasa R) w polu `reason` ma w miejscu „montowany w main.ts (startButton, dynamic import)” dopisane: `src/main.ts:491 flow = await import('./ui/newGameFlow')` oraz `kontrakt: src/ui/newGameFlow.ts:2716 export function showNewGameFlow`.
   - Weryfikacja linii: `grep -n "await import('./ui/newGameFlow')" src/main.ts` → 491; `grep -n "export function showNewGameFlow" src/ui/newGameFlow.ts` → 2716.
   - Dowód: `python3` sprawdził, że zamiana dotknęła 8 wpisów (asercja count == 8), JSON parsuje się, 8 z 79 wpisów `stale` zawiera `src/main.ts:491`. `harness:i18n` → WYNIK PASS, wyjątki użyte 79.

5. PRZYJMUJĘ — scena `army-list-autoexplore` mierzy tylko wiersz auto-eksploracja. OGRANICZENIE ZAPISANE W KOMENTARZU SCENY (wariant wskazany w zarzucie; rozszerzenia sceny nie robiono).
   - `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:391–395`: komentarz „OGRANICZENIE SCENY” wymienia, czego harness nie mierzy: plakietki „w garnizonie”, „ufortyfikowana w polu”, „uśpiona” (`armyListHud.ts:30–32`), badge „zaznaczona” (`armyListHud.ts:209`) i podpowiedzi title (`armyListHud.ts:184–191`). Zaznaczenie i badge są dowodzone testem jsdom (punkt 1).
   - Dlaczego bez rozszerzenia sceny: dodanie wierszy zmieniłoby liczbę tekstów sprawdzanych przez detektor PL (`niewykryte=83` w bazie) i ryzykowało nowe wyjątki; w tej rundzie tego nie robiono.
   - Dowód: `harness:i18n` PASS, wyjątki użyte 79 (bez zmiany liczby), komentarz nie zmienia logiki sceny.

## Zmienione pliki (allowlista tematu)

- `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs` (+2/−1): `selectedUnitId: 11` z komentarzem.
- `src-tauri/frontend-v2/src/main.viewRefresh.test.mjs` (+33): nowy test zaznaczenia armii; komentarz K3 dla kreatora; nagłówek.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json` (8 wpisów zmienionych): plik:linia w powodach klasy R.
- `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts` (+5): komentarz ograniczenia sceny.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223/20-obrona-r3.md` (ten raport).
- Nie dotknięto: `src/main.ts`, `src/viewRefresh.ts`, `src/ui/**`, `gra/`, `locales/`, Rust, pinów, `repin-r4-exclusions.json`, `package.json`, workflow CI, `ZADANIA-DZIALOW.md`. Pliki dodawane wyłącznie konkretnie (bez `git add -A`). Plik `19-evaluator-r3.md` (niezacommitowany, nieśledzony) nie należy do tej rundy i nie został dodany.

## Bramki (drzewo po zmianach, świeże uruchomienia tej rundy)

- `npm run check`: EXIT 0 (verify-pin-copies niezgodnych 0; verify-repin-ui3-copies niezgodnych 0; verify-repin-r4-exclusions niezgodnych 0; verify-port-completeness bez_wpisu=0).
- `npm run harness:i18n`: EXIT 0, WYNIK PASS; wyjątki użyte 79 (stale 79, untranslated 0); detektor PL niewykryte=83 (jak w bazie); czas wall 2705 ms, CPU 3060 ms (budżet 60000 ms).
- `npm run typecheck:harness`: EXIT 0.
- `npm run typecheck`: EXIT 0.
- `npm run harness:i18n:mutate`: EXIT 0; 27 z 27 mutacji CZERWONE (oczekiwane), w tym M21, M22, M26, M27.
- `node --test` wszystkich 48 plików `*.test.mjs` (wyszukanych jak w CI: `find src tools -name '*.test.mjs' | sort`): tests 402, pass 402, fail 0, cancelled 0, skipped 0, EXIT 0.
- `node --test src/viewRefresh.test.mjs src/main.viewRefresh.test.mjs src/main.viewRefresh.error.test.mjs`: pass 14, fail 0.
- Mutacja zaznaczenia (punkt 1): `not ok 7`, cofnięta z kopii; `armyListHud.ts` bez zmian.
- `npm run harness:mapa-duza` (Chromium /usr/bin/google-chrome, `PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright`): EXIT 0; clickMismatches 0; outsideEvents 0; consoleErrors 0; rc 0.
- `npm run harness:newgame` (Chromium, ta sama konfiguracja): EXIT 0; oczekiwane 127; known_bug 6 (stała linia bazowa, nie z tego tematu); nieoczekiwane 0; nieaktualne 0.
- `git diff --check`: EXIT 0.
- Cargo: nie dotyczy (brak zmian w Rust); nie uruchamiano; nie powstał katalog `.target`, nic do usunięcia.
- K7 (dowód wizualny): nie powtarzano. Zmiany tej rundy nie dotykają kodu renderowania (tylko testy, fixture, dane wyjątków i komentarze harnessu); zestaw `scratchpad/fc-k7/vis` pozostaje ważny wg raportu Evaluatora.
- K8 (CI na gałęzi): NIE WYKONANO (push przez dział).

## Mapa kryteriów po rundzie 3

- K1: bez zmian (PASS wg Evaluatora r3; zmiana sceny dotyczy tylko komentarza).
- K2: uzupełnione o plik:linia dla 8 wpisów klasy R (punkt 4). Mutacja M22 nadal czerwona.
- K3: zaznaczenie armii dowiedzione testem (punkt 1); kreator uzasadniony w komentarzu (punkt 2). Pozostałe elementy bez zmian.
- K4, K5, K6: bez zmian (PASS wg Evaluatora r3 i bramek tej rundy).
- K7: bez zmian (patrz wyżej).
- K8: NIE WYKONANO (dział po pushu).

## Ustalenia i notatki dla orkiestratora

1. Dispatch sprzeczny sam ze sobą w sprawie trailera: „wyłącznie `Co-Authored-By: Claude …`” kontra wymóg linii `Claude-Session:` w tym samym dispatchu. Zastosowano obie linie. Rozstrzygnięcie po stronie orkiestratora (czy `Claude-Session:` jest dopuszczalne).
2. Wyjątki klasy N (71 wpisów) nie dostały plik:linia; zarzut 4 dotyczył wyłącznie 8 wpisów klasy R, więc nie zmieniono ich.
3. Zapisy wyjątków `stale` dla sceny `army-list-autoexplore` zostają bez zmian (7 usuniętych w r2). Pozostałe statusy wiersza armii są nadal niezmierzone harnessem (opisane w komentarzu sceny).
4. Konieczna aktualizacja poz. 23 w rejestrze `ZADANIA-DZIALOW.md` (79 wpisów: N 71 + R 8; 7 usuniętych) — po stronie działu, jak w D3.
5. Dowody Chromium wariantu B (`run-i18n-wizard.mjs`) pozostają usunięte z gałęzi; dowód w historii `0222a4928`.

## BLOKADY

Brak blokad technicznych. Jedyna rozbieżność (trailer, punkt 1 ustaleń) jest do decyzji orkiestratora i nie blokuje bramek.

## RUNDY

3/5 (Obrona). Po tej rundzie zostają 2 rundy.

## NASTĘPNY KROK

1. Final Control r3: pełne bramki z tego raportu, w tym `harness:mapa-duza` i `harness:newgame` w Chromium (uruchomione tutaj; FC powtarza na własnym worktree).
2. Orkiestrator: rozstrzygnąć trailer `Claude-Session:` (ustalenie 1) i zaktualizować poz. 23 w rejestrze (ustalenie 4).
3. Push i przebieg CI wykonuje dział po akceptacji (K8).

DEPLOY/PUSH: NIE WYKONANO
