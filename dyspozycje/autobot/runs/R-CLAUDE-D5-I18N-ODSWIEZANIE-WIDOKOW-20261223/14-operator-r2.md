STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widok widoczny w aplikacji pokazuje teksty w nowym języku bez utraty stanu; lista wyjątków zawiera tylko widoki niemontowane w aplikacji (wariant B: kreator w klasie R, bez repinu).
RUNDA: 2/5 (Operator)
BAZA: 4fa96357b (gałąź claude-wip/d5-odswiezanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-odswiezanie)

## Rozstrzygnięcie Działu (runda 1) i założenie wariantu B

Wariant B: kreator nowej gry zostaje w klasie R, bez repinu newGameFlow.ts i bez zmiany newGameFlow.ts. Założenie sprawdzone w prawdziwym Chromium (Playwright 1.63.0, chromium-1243), runner `tools/dom-harness/run-i18n-wizard.mjs`:

- mysz: środek przełącznika języka pod otwartym kreatorem trafia w nakładkę kreatora (elementFromPoint), klik nie zmienia języka. Założenie prawdziwe.
- klawiatura BEZ blokady (kontrola `--nolock`): Tab i Shift+Tab z kreatora docierają do przełącznika pod spodem; fokus programowy też się udaje. Założenie NIE było pełne: klawiatura dosięga przełącznika. Naprawione.
- klawiatura Z blokadą: Tab, Shift+Tab i fokus programowy NIE docierają do przełącznika.
- po anulowaniu kreatora (przycisk wstecz): blokada zdjęta, fokus wraca na „Nowa gra”, przełącznik fokusowalny.

Poprawka (main.ts + nowy moduł src/viewRefresh.ts): `createStartScreenLock(shell)`. Blokada zakładana tuż przed `showNewGameFlow`, zdejmowana w każdej ścieżce zamknięcia: anulowanie (onCancel), start sesji (onStart, sukces), błąd renderu (onStart, catch), błąd otwarcia kreatora (startButton, catch). Przy porzuconym starcie (`attempt !== latestStartAttempt`) kreator zostaje otwarty i blokada zostaje (zgodnie z tym, że kreator nie jest wtedy zamykany). Przy anulowaniu fokus wraca na przycisk „Nowa gra” (inert odbiera fokus w przeglądarce).

Nie zmieniano: kopii weba, newGameFlow.ts, armyListHud.ts, locales/, gra/, Rust, workflow, package.json.

## Ustalenia K3 (stan utracony i naprawiony)

- Lista armii: armyListHud.render() czyści cały kontener (`el.innerHTML = ''`), więc po zmianie języka przewinięcie wracało do 0, a fokus klawiatury na wierszu ginął. Zaznaczenie (selectedHighlightId) żyje poza DOM i nie ginie. Naprawa BEZ zmiany kopii pinowanej: `keepViewState` w src/viewRefresh.ts (zapamiętuje przewinięcie i fokus jako ścieżkę indeksów, przerysowuje, przywraca), wpięte w main.ts (refreshSessionView) i używane przez scenę harnessu jsdom (ta sama ścieżka co aplikacja).
- Kreator: przy zamknięciu z inert fokus wraca na przycisk otwierający (nowa utrata stanu wprowadzona przez blokadę, naprawiona w main.ts).
- Pozostałe widoki M bez utraty stanu (sprawdzone testem): start-language-switch (fokus na przełączniku), session-settings (otwarte rozwinięcie i fokus na przełączniku), found-first-city (fokus na przycisku „Załóż miasto”, redraw tylko tekstu), rivals (brak elementów interaktywnych i brak stanu DOM; redraw wymienia węzeł, ale nic w nim nie jest fokusowalne ani rozwijane).
- Wpisany tekst: w pięciu widokach M nie ma pola tekstowego, więc nie ma czego zachować (sprawdzone przeglądem kodu rivalsPanel, foundFirstCityPanel, armyListHud, languageSwitch).

## Ustalenia K2 (ponowne otwarcie kreatora)

Blok w `i18n-panels.mjs` („kreator — ponowne otwarcie po zmianie języka”), ścieżka jak w aplikacji (`showNewGameFlow`): PL → EN → PL. Wynik: 17 tekstów, 9 zmienionych w EN, 0 polskich po EN, PL wraca identycznie. Test NIE usunął 8 wpisów „stale” kreatora: scena nie jest odświeżana przez zmianę sceny (zgodnie z regułą przeciw samooszukiwaniu), więc wpisy zostają z klasą R i uzasadnieniem wskazującym ten test oraz runner Chromium.

## Ustalenia K4 (dziesięć przełączeń)

Test `K4` w `src/main.viewRefresh.test.mjs` (prawdziwy main.ts w jsdom, atrapa Tauri): 10 przełączeń języka. Każde przełączenie wywołuje WYŁĄCZNIE `set_language_setting` (asercja na dokładną listę invoke). Liczba zmian DOM na przełączenie (MutationObserver liczony w callbacku) jest stała we wszystkich 10 przełączeniach i > 0. Uwaga: liczba nasłuchów nie jest mierzona bezpośrednio (i18n nie eksponuje licznika); stałość zmian DOM jest miarą pośrednią. Mutacja M26 (nasłuch dokładany przy każdym odświeżeniu) daje czerwień, więc miara wykrywa narastanie.

## Mutacje (K5, K3, K4)

`npm run harness:i18n:mutate`: 27 z 27 CZERWONYCH (EXIT 0). Nowe:
- M21 (wpięcie listy armii, nowy wzorzec keepViewState): czerwień harnessu (WIRING „focus-panels-redraw”, scena army-list-autoexplore).
- M23 blokada nie zakładana: czerwień testów zachowania (`not ok`, plik main.viewRefresh.error.test.mjs i main.viewRefresh.test.mjs).
- M24 blokada nie zdejmowana przy anulowaniu: czerwień (test „the start screen is inert while the wizard is open; cancelling releases it”).
- M25 keepViewState nie przywraca stanu (K3): czerwień („the army list keeps its scroll position and the keyboard focus across a switch”).
- M26 nasłuch narasta (K4): czerwień („ten switches…”).
- M27 dodatkowe invoke przy zmianie języka (K4): czerwień („ten switches…”).
Mutacje zachowania są uruchamiane przez `node --test` na kopii drzewa (`check: 'behaviour'` w mutate-i18n-panels.mjs), nie harnessem jsdom.

## Pomiar PRZED (bazowy, do porównania)

- `npm run harness:i18n` na 4fa96357b: PASS (wall 1566 ms, CPU 1715 ms).
- Chromium, kontrola bez blokady: klawiatura dociera do przełącznika (dowód defektu).
- Lista armii przed poprawką: przewinięcie i fokus gubione przy zmianie języka (potwierdzone mutacją M25: bez przywracania test K3 czerwieni).

## ZMIANY/COMMIT

Commit w worktree tematu (gałąź claude-wip/d5-odswiezanie), wyłącznie konkretne pliki (bez `git add -A`):
- src-tauri/frontend-v2/src/main.ts (blokada, keepViewState, fokus przy anulowaniu)
- src-tauri/frontend-v2/src/viewRefresh.ts (nowy moduł: createStartScreenLock, keepViewState)
- src-tauri/frontend-v2/src/viewRefresh.test.mjs (nowy; testy jednostkowe modułu)
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (nowy; wspólny fixture testów zachowania, bez `.test.`)
- src-tauri/frontend-v2/src/main.viewRefresh.test.mjs (nowy; K3, K4, blokada przy anulowaniu i starcie)
- src-tauri/frontend-v2/src/main.viewRefresh.error.test.mjs (nowy; blokada przy błędzie startu)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts (scena army-list przez keepViewState)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs (WIRING „focus-panels-redraw”, blok K2 ponownego otwarcia)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json (tylko pole reason 8 wpisów new-game-flow; liczba wpisów bez zmian: 79)
- src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs (M21 nowy wzorzec, M23–M27, uruchamianie testów zachowania)
- src-tauri/frontend-v2/tools/dom-harness/i18n-wizard-entry.ts (nowy; strona Chromium)
- src-tauri/frontend-v2/tools/dom-harness/run-i18n-wizard.mjs (nowy; runner Chromium z trybem --nolock)
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223/14-operator-r2.md (ten raport)

Hash commita: w polu `commit` wyniku StructuredOutput (commit zawiera ten raport).

## TESTY (dokładne wyniki, runda 2, drzewo końcowe)

- `find src tools -name '*.test.mjs' | node --test` (jak w CI): 401/401 pass, 0 fail (rundy 1: 388).
- `node --test src/viewRefresh.test.mjs src/main.viewRefresh.test.mjs src/main.viewRefresh.error.test.mjs`: 13/13 pass.
- `npm run check`: EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3, verify-repin-r4-exclusions, verify-port-completeness: bez_wpisu=0).
- `npm run harness:i18n`: PASS (wall 3343 ms, CPU 2705 ms, budżet 60000 ms); 8/8 wpięć statycznie; wyjątki użyte 79 (stale 79, untranslated 0); klucze en=4721, pl=4617, brak w en 0, brak w pl 0; kreator — ponowne otwarcie: 0 polskich po EN.
- `npm run harness:i18n:mutate`: EXIT 0, 27/27 czerwone.
- `npm run typecheck`: EXIT 0. `npm run typecheck:harness`: EXIT 0.
- `npm run harness:mapa-duza`: EXIT 0 (1062 kliknięć, 0 niezgodności).
- `npm run harness:newgame`: EXIT 0 (nieoczekiwane=0, nieaktualne=0, known_bug=6 jak w bazie).
- `node tools/dom-harness/run-i18n-wizard.mjs`: EXIT 0, PASS (z blokadą).
- `node tools/dom-harness/run-i18n-wizard.mjs --nolock`: EXIT 0, PASS (kontrola: klawiatura bez blokady dociera do przełącznika).
- `git diff --check`: OK.
- Cargo: nie uruchamiano (brak zmian Rust); brak katalogu .target do usunięcia.

K7 (dowód wizualny) NIE powtórzono w tej rundzie: zmiany rundy 2 nie zmieniają wyglądu (inert, przywracanie przewinięcia i fokusu). Dowód z rundy 1 (zrzuty poza repo, 5 widoków M) pozostaje aktualny.

## BLOKADY / NOTATKI (do decyzji orkiestratora)

1. Trailer commitu: dispatch rundy 2 zamawia wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Atrybucja sesji w prompcie systemowym wymaga „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” oraz linii Claude-Session. Commit ma linie z atrybucji systemowej (Haiku 5.5 + Claude-Session); linia z dispatchu NIE jest dodana. Do decyzji orkiestratora (K8 i atrybucja nie są powodem DECISION_REQUIRED).
2. Zakres plików: dodane pliki w tools/dom-harness/ (i18n-wizard-entry.ts, run-i18n-wizard.mjs) są poza dosłowną allowlistą (dozwolone: i18n-panels* i mutate-i18n-panels.mjs). To narzędzia testowe kontroli wariantu B; package.json i .github/workflows nie zmieniano (brak npm script i brak kroku CI). Do decyzji: dodać krok CI i script w osobnej paczce albo zaakceptować uruchamianie `node tools/dom-harness/run-i18n-wizard.mjs`.
3. K4: liczba nasłuchów mierzona pośrednio (stała liczba zmian DOM na przełączenie + mutacja M26), nie bezpośrednio.
4. Selekcja w liście armii (selectedHighlightId) nie ma testu: ustawienie wymaga komendy silnika select_unit, której atrapa main.ts nie obsługuje. Stan jest modułowy i poza DOM; zachowanie wynika z kodu armyListHud.ts (setArmyListSelectedId), nie z testu.
5. K8 (CI na gałęzi po pushu): NIE WYKONANO (poza zakresem Operatora, bez pushu).
6. Kopia pinowana armyListHud.ts zostaje bez zmian. Gdyby dział chciał usunąć wrapper w main.ts, potrzebna byłaby zmiana kopii (repin): kandydat, nie wykonane.

## RUNDY

2/5. Brak FAIL i BLOK technicznego w bramkach. Status PASS-WITH-NOTES: wszystkie kryteria K1–K6 spełnione z notatkami wyżej; K7 z rundy 1; K8 NIE WYKONANO (nie jest powodem DECISION_REQUIRED).

## NASTĘPNY KROK

Integracja orkiestratora po decyzji w pkt 1 i 2 (trailer; zakres plików / krok CI dla run-i18n-wizard). Bez tego: merge do wip wymaga osobnej autoryzacji, a deploy/push pozostaje poza Operatorem.

DEPLOY/PUSH: NIE WYKONANO
