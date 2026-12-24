# 11-evaluator-r1 — R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223
GOAL: Po każdym błędzie otwarcia lub startu użytkownik może ponownie otworzyć kreator bez przeładowania aplikacji.
ZMIANY/COMMIT: oceniany commit 6c9369f39f8bf26a7b150c3fa1e66626b2e17044 (gałąź claude-wip/d5-kreator-blad, baza 88c939a71). Diff zgodny z allowlistą, 4 pliki:
- src-tauri/frontend-v2/src/main.ts (startButton: guard `flow || newGame.disabled`; zerowanie `flow` w onStart sukces, onStart błąd i catch startButton; try/catch wokół `partial?.hideNewGameFlow()`)
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (opcje `failCreate`, `showFails`; czyszczenie stanu atrapy)
- src-tauri/frontend-v2/src/main.newgame-reopen.test.mjs (nowy, 5 testów)
- dyspozycje/autobot/runs/R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223/00-dispatch.md (nowy)
Brak zmian w gra/, newGameFlow.ts, locales/, Rust, workflow, tools/dom-harness. Evaluator nie zmieniał kodu i niczego nie commitował. Dispatch odczytany z claude-wip/d5-kreator-blad (9e4d4dc9b); na rust-port-wip/civ3-claude-20261220 pliku nie ma.
Logika zmiany w main.ts nie wykazuje błędu: kolejność odblokowania (inert, przycisk) i zerowanie `flow` przed hideNewGameFlow są poprawne. Zastrzeżenia dotyczą pokrycia testami i sformułowań kryteriów, nie działania kodu.

TESTY (własne pomiary w świeżym worktree eval-ATOR-PO-BLEDZIE-20261223-r1, npm ci, worktree usunięty na końcu):
- Nowy plik testowy na 6c9369f39: 5/5 zielone (wall 2,75 s, user 1,40 s).
- Ten sam plik testowy z main.ts z bazy 88c939a71: 3 czerwone: otwarcie po błędzie przed nakładką (timeout „wizard reopened”), po błędzie po nakładce (overlay display:flex), podwójny klik (showNewGameFlow 2 razy zamiast 1). Anulowanie i błąd create_session zielone. Test odtwarza błąd na bazie.
- Pełny zbiór CI (51 plików *.test.mjs w src i tools): 430/430 zielone, exit 0, wall 2 min 17,6 s, user 1 min 46,7 s, sys 40,3 s.
- Mutacje main.ts (kopia pliku, przywracanie przez kopię, cmp zgodny):
  - M1 usunięte `flow = null` w catch startButton: 2 czerwone (K4 spełnione)
  - M2 usunięte wszystkie trzy zerowania `flow` (onStart sukces, onStart błąd, catch startButton): 2 czerwone
  - M3 usunięty guard `newGame.disabled`: 1 czerwony (podwójny klik, K3)
  - M4 usunięte try/catch wokół `partial?.hideNewGameFlow()`: 0 czerwonych (PRZESZŁO, pkt 1)
  - M5 usunięte `flow = null` tylko w onStart sukces (main.ts:558): 0 czerwonych (PRZESZŁO, pkt 4)
  - M6 usunięte `flow = null` tylko w onStart błąd (main.ts:564): 0 czerwonych (PRZESZŁO, pkt 4)
  - M7 usunięte `startLock.unlock()` w catch startButton (main.ts:585): 2 czerwone
  - M8 usunięte `newGame.disabled = false` w catch startButton (main.ts:586): 2 czerwone
- Bramki frontend-v2 (npm ci w worktree oceny):
  - npm run check: exit 0
  - npm run harness:i18n: exit 0
  - npm run typecheck:harness: exit 0
  - npm run harness:i18n:mutate: exit 0 (wall 2 min 21 s, user 1 min 42 s)
  - npm run typecheck: exit 0
  - npm run harness:newgame: exit 0 (wall 2 min 6 s, user 25 s)
  - npm run harness:mapa-duza: exit 0 (wall 7,7 s, user 2,7 s)
  - Harnessy Chromium uruchomiono z PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright (playwright 1.63.0) i CHROMIUM_PATH=/usr/bin/google-chrome. Krok CI „Instalacja Playwright” i „Fetch web pin objects” nie były uruchamiane; obiekty pinów są lokalnie obecne (git cat-file OK).
- git diff --check 88c939a71..6c9369f39: OK.
- Cargo: nie uruchamiano, diff nie dotyka Rust.
- Zgodność z raportem Operatora (10-operator-r1.md, nieśledzony w wt-kreator-blad): wyniki PRZED/PO, 430/430, M1 i M3 zgadzają się z moimi pomiarami. Operator nie zanotował M4 (try/catch przechodzi bez testu) i M5/M6 jako przechodzących mutacji; zanotował je tylko częściowo (M5/M6 jako „niewidoczne z zewnątrz”).

OCENA KRYTERIÓW (dispatch):
- K1: SPEŁNIONE w części „test z punktu 1 zielony, czerwony na bazie”. Część „nie zostaje częściowo zbudowana nakładka” — patrz pkt 5 (sformułowanie a zachowanie).
- K2: NIESPEŁNIONE. Brak testu dla ścieżek: start porzucony, błąd importu modułu, błąd w hideNewGameFlow (pkt 1–3). Ekran błędu tworzenia sesji: opis drogi powrotu w pkt 7.
- K3: SPEŁNIONE (test zielony, M3 czerwony).
- K4: SPEŁNIONE (M1 i M2 czerwone).
- K5: NIE WYKONANO (CI po pushu, poza zakresem agentów; nie jest powodem DECISION_REQUIRED).

BLOKADY:
- Pkt 7 wymaga decyzji właściciela (nie jest to poprawka dla Operatora w tej rundzie).
- Pkt 1–5 to poprawki testów i sformułowań, które Operator wykonuje w rundzie 2 (bez zmiany treści ekranu błędu).

RUNDY: 1/5

NASTĘPNY KROK: Operator r2 na tym samym ID i gałęzi: pkt 1–4 (testy i ich nazwy), pkt 5 (doprecyzowanie K1 albo asercja), decyzja właściciela w pkt 7 przed domknięciem GOAL dla ścieżki błędu tworzenia sesji; potem Evaluator r2 i Final Control.

DEPLOY/PUSH: NIE WYKONANO

---

## Ustalenia (plik:linia, oczekiwana poprawka)

1. main.ts:579–584 (try/catch wokół `partial?.hideNewGameFlow()`) nie jest testowany. Komentarz w kodzie mówi, że błąd hideNewGameFlow nie może przerwać odblokowania przycisku, ale stub `hideNewGameFlow` w viewRefresh.fixture.mjs nigdy nie rzuca. Mutacja M4 przechodzi 5/5. Poprawka: opcja fixture (np. `hideFails`), przy której stub hideNewGameFlow rzuca po błędzie showNewGameFlow; test sprawdza: inert zdjęty, przycisk „Nowa gra” odblokowany, kolejny klik otwiera kreator.

2. Brak testu ścieżki „start porzucony” (K2). Dotyczy main.ts:520 (onCancel zwiększa latestStartAttempt) i main.ts:551 (`if (attempt !== latestStartAttempt) return;`). Ścieżka jest osiągalna: startSubmitted (newGameFlow.ts:2449–2452) blokuje tylko przycisk start, nie anulowanie. Poprawka: fixture z odroczonym create_session (Promise rozwiązywany ręcznie); test: onStart, potem onCancel, potem rozwiązanie odpowiedzi. Test ma jawnie opisać oczekiwany stan: brak ekranu błędu, inert zdjęty, przycisk odblokowany, flow null, kolejne otwarcie działa. Należy też ustalić i opisać, co dzieje się z sesją utworzoną w silniku po anulowaniu (UI wraca na ekran startowy bez present).

3. Brak testu ścieżki „błąd importu modułu kreatora” (K2). main.ts:512 (`await import('./ui/newGameFlow')`) nie jest wymuszany; alias w fixture wskazuje na stub, który nie rzuca przy imporcie. Poprawka: wariant fixture, w którym alias wskazuje na moduł rzucający na poziomie top-level (`throw new Error('harness: import')`); test: status „start-wizard-open-failed”, inert zdjęty, przycisk odblokowany, kolejny klik ponawia import.

4. Test „a failed session creation shows the error view and drops the wizard reference” (ostatni w main.newgame-reopen.test.mjs) nie sprawdza tego, co nazywa. Asercja `app.flow() === null` czyta `globalThis.__flowConfig`, który zeruje stub hideNewGameFlow, a nie zmienną `flow` z main.ts. Mutacje M5 i M6 (main.ts:558 i main.ts:564) przechodzą. Na tej ścieżce zmienna nie jest obserwowalna z UI, bo przycisk znika. Poprawka: zmienić tytuł testu na to, co faktycznie sprawdza (błąd → ekran błędu, brak inert), albo usunąć twierdzenie o referencji i opisać w komentarzu, że zerowanie jest nieobserwowalne. Severity: nit.

5. Rozbieżność K1 z zachowaniem kodu. K1 wymaga: po błędzie w DOM nie zostaje częściowo zbudowana nakładka. W realnym newGameFlow.ts `rootEl` jest zmienną modułową (newGameFlow.ts:2737–2741), więc po wyjątku w showNewGameFlow element `.civ-newgame` zostaje w <body> z display:none i częściowo zbudowaną treścią. render() czyści innerHTML dopiero przy kolejnym otwarciu (newGameFlow.ts:2523). Test sprawdza tylko `display !== 'flex'`. Wymagana decyzja: albo doprecyzować K1 (ukryta, przebudowywana przy kolejnym otwarciu), albo dodać asercję display:none i brak widocznych elementów interaktywnych. Uwaga: atrapa w fixture symuluje nakładkę, prawdziwy moduł nie jest uruchamiany w tym teście (Operator to zanotował). Severity: nit / decyzja.

6. Dowód pokrycia (tabela ścieżek z dispatchu) jest tylko w nieśledzonym pliku 10-operator-r1.md w wt-kreator-blad. Commit zawiera wyłącznie 00-dispatch.md w runs/. Nie jest to wada kodu; Final Control musi wiedzieć, że tabela nie wchodzi do commita. Severity: nit (proces).

7. (pre-existing, DECYZJA WŁAŚCICIELA) Ekran błędu tworzenia i renderu sesji (main.ts:567–570) zastępuje cały #app dwoma elementami: h1 i p. Brak przycisku i linku, więc jedyna droga powrotu to przeładowanie aplikacji. GOAL („bez przeładowania”) nie jest spełniony dla tej ścieżki. Naprawa wymaga zmiany treści/UI ekranu, czego dispatch zabrania (K2: nie zmieniaj jego treści). Zgadzam się z zapisem Operatora w BLOKADY. Ta pozycja nie jest w zakresie poprawek tej rundy. Severity: pre_existing.
