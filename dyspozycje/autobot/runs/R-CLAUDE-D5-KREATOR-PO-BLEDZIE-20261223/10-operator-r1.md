# 10-operator-r1 — R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223
GOAL: Po każdym błędzie otwarcia lub startu użytkownik może ponownie otworzyć kreator bez przeładowania aplikacji.
ZMIANY/COMMIT: commit 6c9369f39f8bf26a7b150c3fa1e66626b2e17044 (gałąź claude-wip/d5-kreator-blad, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kreator-blad), baza 9e4d4dc9b (dispatch) na 88c939a71. Allowlista: 3 pliki, +106/−4:
- src-tauri/frontend-v2/src/main.ts (startButton: guard `if (flow || newGame.disabled) return;`; catch startButton zeruje `flow`, ukrywa nakładkę przez `hideNewGameFlow` w osobnym try, odblokowuje; onStart sukces i błąd zeruje `flow` po ukryciu kreatora)
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (opcje `failCreate`, `showFails: 'before-dom' | 'after-dom'`; czyszczenie `__showCalls`/`__flowConfig` między uruchomieniami; zachowanie domyślne bez zmian)
- src-tauri/frontend-v2/src/main.newgame-reopen.test.mjs (nowy, 5 testów)
Nie zmieniono: gra/, newGameFlow.ts, locales/, Rust, workflow, tools/dom-harness, expected-newgame-diffs.json. Ten raport (10-operator-r1.md) jest nieśledzony i nie wchodzi do commita (uniknięcie zapętlenia SHA). Poza nim `git status` jest czysty. Worktree nie usunięty; katalog .target (cargo) nie był tworzony.

TESTY:
PRZED (baza 88c939a71 + dispatch, main.ts bez zmian; plik testowy na bazie):
- open-before-dom (showNewGameFlow rzuca przed nakładką) — CZERWONY: drugie kliknięcie nie otwiera kreatora (timeout „wizard reopened”)
- open-after-dom (rzuca po dodaniu nakładki) — CZERWONY: częściowo zbudowana nakładka zostaje widoczna (display:flex) po błędzie; drugie kliknięcie też blokowane
- podwójny klik — CZERWONY: showNewGameFlow wywołane 2 razy (2 !== 1); drugie kliknięcie przechodzi między wywołaniem a przypisaniem `flow` (await importu)
- anulowanie — ZIELONY (charakteryzacja, ścieżka już działała)
- błąd tworzenia sesji (create_session odrzuca) — ZIELONY (charakteryzacja)
Czas PRZED: przebieg pliku testowego na bazie ~3,7 s wall (1,3 s CPU user) — przebieg wstępny, przed poprawką fixture (wynik „PRZED” w tabeli jest z przebiegu po poprawce fixture, log: scratchpad kreator-pre3.log).

PO (ta sama gałąź, commit 6c9369f39):
- src/main.newgame-reopen.test.mjs: 5/5 ZIELONE (log: scratchpad kreator-post1.log)
- src/main.viewRefresh.error.test.mjs + main.viewRefresh.test.mjs + main.session-render + main.language + main.cameraKeys + main.mapView + main.cameraFocus: 37/37 ZIELONE
- Pełny zbiór jak w CI (`find src tools -name '*.test.mjs'`, 51 plików): 430/430 ZIELONE; czas wall 1 m 22,6 s, CPU user 1 m 28,2 s (równoległe procesy na maszynie, porównanie orientacyjne)
- Mutacja M1 (usunięcie `flow = null` w catch startButton): CZERWONY w 2 testach (open-before-dom, open-after-dom) — K4 spełnione
- Mutacja M3 (usunięcie guardu `newGame.disabled`): CZERWONY w teście podwójnego kliku — K3 dowód
- Przywrócenie pliku: cmp zgodny z kopią (mutacje cofnięte kopią, nie git checkout)

Bramki frontend-v2 (`src-tauri/frontend-v2`, `npm ci` we własnym worktree, bez cargo):
- `npm run typecheck`: OK (exit 0)
- `npm run check`: OK (exit 0; wszystkie bramki, także verify-pin-copies, verify-repin-*, verify-port-completeness)
- `npm run harness:i18n`: PASS (jsdom)
- `npm run typecheck:harness`: OK
- `npm run harness:i18n:mutate`: OK (exit 0, wszystkie mutacje wykryte)
- `npm run harness:newgame` (Chromium): exit 0, nieoczekiwane=0 (dwa przebiegi)
- `npm run harness:mapa-duza` (Chromium): exit 0, WYNIK bez błędu
- `git diff --check`: OK
UWAGA o Playwright: harnessy Chromium uruchomiono z lokalnie zainstalowanego Playwrighta (PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright) i /usr/bin/google-chrome, a nie z przypiętej wersji 1.63.0 z kroku CI — wersji nie weryfikowano.
- K5 (przebieg CI na gałęzi po pushu): NIE WYKONANO (zgodnie z dispatchem, poza zakresem agentów).

Pokrycie ścieżek (tabela z dispatchu; „test” = test w main.newgame-reopen.test.mjs, „istn.” = istniejący test, „analiza” = bez testu):
| Ścieżka | Stan flow / przycisk / blokada / DOM | Pokrycie |
|---|---|---|
| Anuluj (onCancel) | flow=null, przycisk odblokowany, inert zdjęty, nakładka ukryta, ponowne otwarcie OK | test (zielony PRZED i PO) |
| Start udany (onStart sukces) | flow=null (nowe), kreator ukryty, inert zdjęty, presentSession | istn. main.viewRefresh.test.mjs; zerowanie `flow` niewidoczne z zewnątrz |
| Błąd tworzenia sesji (create_session odrzuca) | flow=null (nowe), kreator ukryty, inert zdjęty; ekran błędu zastępuje #app | test (zielony PRZED i PO); zerowanie `flow` niewidoczne (brak przycisku) |
| Błąd renderu (render_session odrzuca) | jak wyżej | istn. main.viewRefresh.error.test.mjs |
| Start porzucony (attempt !== latest) | onCancel już zrobił zwolnienie; wczesny return | analiza, bez testu (wymagałby osobnego scenariusza wyścigu) |
| Błąd importu modułu kreatora | `flow` nie zostaje przypisane (await rzuca przed przypisaniem), catch odblokowuje przycisk i zdejmuje inert | analiza, bez testu (atrapa aliasu nie wymusza błędu importu) |
| Wyjątek showNewGameFlow przed nakładką | flow=null (nowe), przycisk odblokowany, drugi klik otwiera kreator | test (CZERWONY PRZED, ZIELONY PO) |
| Wyjątek showNewGameFlow po dodaniu nakładki | flow=null, nakładka ukryta (display:none), drugi klik otwiera kreator | test (CZERWONY PRZED, ZIELONY PO) |
| Dwa szybkie kliknięcia | guard `flow || newGame.disabled`: jedno showNewGameFlow | test (CZERWONY PRZED, ZIELONY PO) |

Uwagi do testów:
- Atrapa kreatora w fixture (viewRefresh.fixture.mjs) zastępuje tylko newGameFlow.ts. Wyjątek „po nakładce” jest symulowany przez dołożenie `div.civ-newgame` do <body>. Prawdziwy moduł nie został uruchomiony w tym teście. Zachowanie prawdziwego modułu opisane w raporcie wynika z czytania kodu (hideNewGameFlow ustawia display:none na rootEl; showNewGameFlow ponownie używa rootEl i wywołuje render, który zaczyna od innerHTML=''). Nie zweryfikowano tego w przeglądarce na prawdziwym kreatorze.
- Fixture: globalny stan atrapy (`__flowConfig`) przeciekał między testami w tym samym pliku; dodano czyszczenie w bootMain. Bez tego test „anulowanie” widział config z poprzedniego testu.
- Mutacja usunięcia `flow = null` w onStart (sukces/błąd) nie jest wykrywana przez żaden test: zmienna nie jest obserwowalna, bo po błędzie tworzenia i po sukcesie przycisk „Nowa gra” nie istnieje w DOM. Dyspozycja K4 wskazuje zerowanie w obu miejscach; wykryto tylko zerowanie w catch startButton (M1).

BLOKADY:
- Ekran błędu tworzenia sesji i renderu (onStart catch): #app jest zastępowany przez h1 + p, przycisk „Nowa gra”, przełącznik języka i kreator znikają. Jedyna droga powrotu to przeładowanie aplikacji. Zgodnie z K2 treść ekranu NIE została zmieniona. Cel GOAL („bez przeładowania”) dla ścieżki błędu tworzenia/renderu sesji NIE jest spełniony. Naprawa wymaga decyzji produktowej: przycisk powrotu na ekranie błędu (zmiana treści/UI tego ekranu) albo akceptacja stanu. Zmiana wymaga decyzji właściciela, nie wykonano jej.
- K5 (CI na gałęzi): NIE WYKONANO, poza zakresem agentów; wymaga push przez dział.

RUNDY: 1/5

NASTĘPNY KROK: Evaluator (11-evaluator-r1.md) na commicie 6c9369f39 z gałęzi claude-wip/d5-kreator-blad: weryfikacja testów PRZED/PO i mutacji M1/M3, decyzja o ścieżce błędu tworzenia sesji (brak drogi powrotu) do właściciela.

DEPLOY/PUSH: NIE WYKONANO
