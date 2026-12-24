# 12-obrona-r1 — R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223
GOAL: Po każdym błędzie otwarcia lub startu użytkownik może ponownie otworzyć kreator bez przeładowania aplikacji.
ZMIANY/COMMIT: commit tematu na gałęzi claude-wip/d5-kreator-blad, bazowany na 6c9369f39 (SHA: `git log -1`; nie wpisany tutaj, bo raport jest częścią tego commita). Allowlista:
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs — opcje `hideFails`, `importFails`, `deferCreate`; `createPending()`, `releaseCreate()`; wariant aliasu do modułu rzucającego przy ewaluacji. Domyślne zachowanie bez zmian.
- src-tauri/frontend-v2/src/main.newgame-reopen.test.mjs — 9 testów (było 5).
- dyspozycje/autobot/runs/R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223/12-obrona-r1.md — ten raport, śledzony (zawiera tabelę pokrycia ścieżek, odpowiedź na zarzut 6).
- NIE zmieniono src-tauri/frontend-v2/src/main.ts (`git status` i cmp po mutacjach). Logika poprawki z 6c9369f39 bez zmian. Nie zmieniano newGameFlow.ts, locales/, gra/, Rust, workflow.
- Raporty 10-operator-r1.md i 11-evaluator-r1.md pozostają nieśledzone celowo (opisują stan przed tą rundą i odnoszą się do SHA 6c9369f39).

ODPOWIEDZI NA ZARZUTY EWALUATORA:

1. PRZYJMUJĘ — main.newgame-reopen.test.mjs:10-45 (funkcja `failedOpenThenReopen`, pętla z `hideFails: true`); viewRefresh.fixture.mjs:19 (opis opcji), :56 (stub `hideNewGameFlow` rzuca przy `hideFails`). Test „...and whose hide also fails still reopens” (warianty before-dom i after-dom) sprawdza: inert zdjęty, przycisk „Nowa gra” odblokowany, drugi klik zaraz ustawia `disabled` (wejście w startButton) i otwiera kreator (`__showCalls === 2`). Mutacja M4 (usunięte try/catch main.ts:580-584, zostaje gołe `partial?.hideNewGameFlow();`): 2 czerwone testy (before-dom i after-dom). Przed poprawką M4: 0 czerwonych.

2. PRZYJMUJĘ — test „cancelling while the session is being created drops the start…” (main.newgame-reopen.test.mjs:78-107), fixture `deferCreate` (viewRefresh.fixture.mjs:127-135, odpowiedź `create_session` wraca dopiero po `releaseCreate()`). Przebieg: onStart → create_session w locie → onCancel → releaseCreate → await onStart. Oczekiwany stan sprawdzony asercjami: flow null, inert zdjęty, przycisk odblokowany, brak `#app > h1` (brak ekranu błędu), ekran startowy zostaje, komunikat „Kreator zamknięty. Brak nowej sesji.”, `render_session` wykonany raz i jego wynik odrzucony (main.ts:547-551: render przed sprawdzeniem `attempt !== latestStartAttempt`), kolejne otwarcie działa.
   Co dzieje się z sesją w silniku po anulowaniu: silnik utworzył sesję (`app.state.generation === 1` po odpowiedzi), UI jej nie prezentuje i nie przechowuje (`activeGeneration` zostaje 0), więc jest osierocona w UI. Rust: rust-port/engine/src/bridge.rs:1626-1640 — `CreateSession` zawsze zastępuje aktywną generację (`replaces_session`, nowa `session_generation`), więc kolejny start unieważnia tę sesję. To wynik czytania kodu Rust, nie testu. Błąd `create_session` po porzuceniu jest cicho odrzucany (catch main.ts:562: `if (attempt !== latestStartAttempt) return;`); bez testu.
   Dowód: mutacja MA (usunięte `latestStartAttempt = ++nextStartAttempt;` w onCancel, main.ts:520) → 1 czerwony (test 7).

3. PRZYJMUJĘ — test „a wizard module that fails to load releases the start screen and the next click retries the import” (main.newgame-reopen.test.mjs:112-131), fixture `importFails` (viewRefresh.fixture.mjs: `brokenStub` z `throw` na poziomie modułu; alias w bundle, ok. linia 147). Asercje: komunikat „harness: import modułu kreatora nieudany” w treści, flow null, inert zdjęty, przycisk odblokowany; kolejny klik: przycisk zablokowany synchronicznie (klik wszedł w startButton, guard nie zablokował), po zakończeniu importu znów odblokowany. Uwaga: bundle używa `splitting: true` (tools/dom-harness/build.mjs:160), więc moduł jest osobnym chunkiem; ponowny import tego samego chunka kończy się tym samym błędem (cache błędu modułu ESM). Test sprawdza wejście w ścieżkę ponownego importu, nie jego sukces.
   Dowód: mutacja MI (usunięte `newGame.disabled = false;` w catch startButton) → 5 czerwonych, w tym test 8.

4. PRZYJMUJĘ — zmieniono nazwę testu na „a failed session creation shows the error view, closes the wizard and leaves nothing inert” (main.newgame-reopen.test.mjs:137); usunięto twierdzenie o referencji `flow` z nazwy; zostało `app.flow() === null` jako dowód zamknięcia kreatora (wywołanie hideNewGameFlow, obserwowalne); komentarz nad testem (l.132-136) wyjaśnia, że zerowanie `flow` w onStart nie jest obserwowalne z UI. Dowód: M5 (usunięte `flow = null` main.ts:558) → 0 czerwonych; M6 (main.ts:564) → 0 czerwonych. Są udokumentowane jako nieobserwowalne, nie udawane jako wykryte.

5. PRZYJMUJĘ — asercja w `failedOpenThenReopen` (main.newgame-reopen.test.mjs:22-26): zamiast `display !== 'flex'` jest `overlay === null || overlay.style.display === 'none'` (gdy `!hideFails`). Wariant `hideFails` nie asertuje nakładki, bo wtedy hide nie działa. Doprecyzowanie słowa K1: zobacz BLOKADY (pkt 5).
   Fakty z kodu kreatora (newGameFlow.ts w wersji 88c939a71, odczyt wyłącznie przez git show): `rootEl` jest zmienną modułową (linia 897), `rootEl.innerHTML = ''` dopiero przy kolejnym renderze (linia 2523), `hideNewGameFlow` ustawia `display:none` (linia 2750). Czyli realny kreator po błędzie zostawia nakładkę w <body> ukrytą z częściową treścią. Dosłowne K1 („nie zostaje częściowo zbudowana nakładka w DOM”) nie jest spełnione przez realny moduł; spełnione jest sformułowanie „ukryta, nie zasłania ekranu”. Fixture nie uruchamia realnego kreatora.

6. PRZYJMUJĘ — proces: ten raport (12-obrona-r1.md) jest śledzony w tym commicie i zawiera tabelę pokrycia ścieżek (sekcja „Pokrycie ścieżek”). Raporty 10 i 11 celowo pozostają nieśledzone (opisują stan przed poprawką). Final Control czyta je z worktree.

7. DO DECYZJI CZŁOWIEKA — ekran błędu tworzenia i renderu sesji (main.ts:567-570, `app.replaceChildren(h1, p)`; catch obejmuje też błąd `render_session`, main.ts:547-561) nie ma przycisku ani linku. Droga powrotu: tylko przeładowanie aplikacji. Test 9 to dokumentuje: `#app button` ma 0 elementów (main.newgame-reopen.test.mjs:146). Treści ekranu nie zmieniano (dispatch, K2). Zgodnie z GOAL ta ścieżka nie spełnia kryterium „bez przeładowania”. Decyzja właściciela: dodać przycisk powrotu/„Nowa gra” na ekranie błędu (zmiana treści i UI, poza zakresem tej rundy), czy przyjąć stan obecny.

TESTY:
- Test tematu: `node --test src/main.newgame-reopen.test.mjs` (w src-tauri/frontend-v2 worktree): 9/9 zielone (5 starych + 4 nowe; warianty hideFails i testy porzuconego startu oraz importu).
- Pełny zbiór jak w CI (`find src tools -name '*.test.mjs' | sort` → 51 plików, `node --test`): 434/434, exit 0. Czas (równoległe procesy na maszynie, orientacyjnie): wall 2 min 38 s, CPU user 1 min 56 s, sys 43 s. Poprzednio 430/430.
- `npm run typecheck`: OK. `npm run check`: exit 0 (wszystkie weryfikatory). `git diff --check`: OK.
- Mutacje main.ts (kopia pliku w scratchpadzie, przywracanie przez cmp, bez git checkout):
  - M1 usunięte `flow = null` w catch startButton: 4 czerwone (K4).
  - M3 usunięty guard `newGame.disabled`: 1 czerwony (podwójny klik, K3).
  - M4 usunięte try/catch wokół hideNewGameFlow (pkt 1): 2 czerwone.
  - M5 usunięte `flow = null` w onStart sukces: 0 czerwonych (pkt 4, nieobserwowalne).
  - M6 usunięte `flow = null` w onStart błąd: 0 czerwonych (pkt 4, nieobserwowalne).
  - MA usunięte `latestStartAttempt = ++nextStartAttempt` w onCancel (pkt 2): 1 czerwony.
  - MI usunięte odblokowanie przycisku w catch (pkt 3): 5 czerwonych.
- Nie uruchamiano ponownie harness:newgame, harness:i18n, harness:mapa-duza (Chromium/jsdom). Nie zmieniają main.ts ani fixture poza testami (fixture używają tylko main.viewRefresh*.test.mjs i main.newgame-reopen.test.mjs). Wynik Operatora na tym samym main.ts pozostaje ważny. NIE WYKONANO w tej rundzie.

PLIKI PRZECZYTANE:
- W całości: src-tauri/frontend-v2/src/main.newgame-reopen.test.mjs, src-tauri/frontend-v2/src/viewRefresh.fixture.mjs, src-tauri/frontend-v2/src/main.ts (593 linie, w 4 częściach), src-tauri/frontend-v2/src/viewRefresh.ts (79 linii), dyspozycje/.../00-dispatch.md, 10-operator-r1.md, 11-evaluator-r1.md.
- Fragmentami (grep/sed, nie w całości): newGameFlow.ts z 88c939a71 (linie 365-373, 897, 2449-2456, 2516-2573, 2747-2751), rust-port/engine/src/bridge.rs (linie 40-60, 1620-1640), tools/dom-harness/build.mjs (linie 1-60, 152-161), package.json, .github/workflows/frontend-v2.yml (linie 60-136). Nie czytano całego newGameFlow.ts ani całego bridge.rs.

BLOKADY:
- Pkt 7: decyzja właściciela (ekran błędu tworzenia sesji bez drogi powrotu). GOAL nie jest spełniony dla tej ścieżki do czasu decyzji.
- Pkt 5: doprecyzowanie słowa K1 (dosłowne „nie zostaje w DOM” nie jest spełnione przez realny moduł, który zostawia ukrytą nakładkę). Do rozstrzygnięcia przez Final Control albo właściciela; kod i asercje nie zależą od tego wyboru.
- Residuum (nie zmieniano): gdyby sam `hideNewGameFlow` rzucił przed `display:none` (w realnym module możliwe przez `hideAdvancedModal()`, newGameFlow.ts:2748), nakładka zostaje widoczna, choć catch odblokowuje ekran startowy. Wariant `hideFails` testuje odblokowanie i ponowne otwarcie, nie widoczność nakładki.
- Fixture nie uruchamia realnego newGameFlow.ts; część zachowania (częściowo zbudowana nakładka) opisana z czytania kodu.
- K5 (CI na gałęzi po pushu): NIE WYKONANO, poza zakresem agentów.

RUNDY: 1/5 (Obrona r1)

NASTĘPNY KROK: Evaluator r2 na nowym commicie tematu (ponowna ocena pkt 1-6 i pokrycia), potem Final Control. Decyzja właściciela w pkt 7 przed domknięciem GOAL dla ścieżki błędu tworzenia sesji.

DEPLOY/PUSH: NIE WYKONANO

## Pokrycie ścieżek (stan po rundzie 1 Obrony)

| Ścieżka | Stan flow / przycisk / blokada / DOM | Pokrycie |
|---|---|---|
| Anuluj (onCancel) | flow=null, przycisk odblokowany, inert zdjęty, nakładka ukryta, ponowne otwarcie | test 6 |
| Start udany (onStart sukces) | flow=null (main.ts:558), kreator ukryty, inert zdjęty, presentSession | istn. main.viewRefresh.test.mjs; zerowanie flow nieobserwowalne (M5) |
| Błąd tworzenia sesji (create_session) | flow=null (main.ts:564), kreator ukryty, inert zdjęty, ekran błędu bez przycisku | test 9; zerowanie flow nieobserwowalne (M6) |
| Błąd renderu (render_session) | jak wyżej | istn. main.viewRefresh.error.test.mjs |
| Start porzucony (anulowanie w trakcie CreateSession) | flow=null, przycisk odblokowany, bez ekranu błędu, sesja w silniku osierocona | test 7 (MA czerwony) |
| Błąd importu modułu kreatora | flow nie przypisane, status błędu, inert zdjęty, przycisk odblokowany, ponowny klik wchodzi w import | test 8 (MI czerwony) |
| Wyjątek showNewGameFlow przed nakładką | flow=null, przycisk odblokowany, drugi klik otwiera | tests 1, 2 (M1, M4 czerwone) |
| Wyjątek showNewGameFlow po nakładce | flow=null, nakładka ukryta (display:none), drugi klik otwiera | tests 3, 4 (M1, M4 czerwone) |
| Wyjątek hideNewGameFlow w catch | odblokowanie i ponowne otwarcie mimo rzucenia | tests 2, 4 (M4 czerwone) |
| Dwa szybkie kliknięcia | guard `flow || newGame.disabled`: jedno showNewGameFlow | test 5 (M3 czerwony) |
