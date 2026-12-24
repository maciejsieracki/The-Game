> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223

STATUS: FAIL
DOMAIN: INFRA (zgodnie z dispatchem)
TEMAT: R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223
GOAL: Po każdym błędzie otwarcia lub startu użytkownik może ponownie otworzyć kreator bez przeładowania aplikacji (zakres zawężony dopiskiem D1).
ZMIANY/COMMIT: Badany stan eea8e275b0ab78be4c704a68d0fa0b7fee711eef (gałąź claude-wip/d5-kreator-blad, merge-base 88c939a71 = baza). Allowlista: `git diff --name-only 88c939a71 eea8e275b` zwraca tylko: runs/…/00-dispatch.md, 10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, src-tauri/frontend-v2/src/main.ts, src/main.newgame-reopen.test.mjs, src/viewRefresh.fixture.mjs. Brak zmian w gra/, Rust, newGameFlow.ts, locales, workflow. `git diff --check` rc=0. Brak commitów przez FC.

## Stan repo i metoda
- Świeży worktree detached na eea8e275b, npm ci w src-tauri/frontend-v2 (53 pakiety). Worktree usunięty na końcu (`git worktree remove --force`, rc=0).
- Pliki przeczytane: main.ts linie 500-595 (startButton) oraz grep flow/inert/startLock; main.newgame-reopen.test.mjs w całości (147 linii); viewRefresh.fixture.mjs tylko diff z 88c939a71; viewRefresh.ts linie 21-27 (createStartScreenLock); newGameFlow.ts linie 2440-2460 i grep startSubmitted. Nie czytałem katalogu raportów. Uwaga: grep po nazwie testu trafił w jedną linię pliku raportu Evaluatora (wyświetlony przypadkowo); nie opierałem wniosków na tej treści, nazwę sprawdziłem w kodzie.
- Mutacje wykonywane przez kopie pliku main.ts (nie git checkout), przywracanie zweryfikowane diffem.

## TESTY (bramki z .github/workflows/frontend-v2.yml, kolejno)
| Krok | Wynik |
|---|---|
| npm ci | rc=0 (53 pakiety) |
| node --test wszystkie src/tools *.test.mjs (51 plików) | 434 pass, 0 fail, rc=0, ok. 150 s wall |
| npm run check | rc=0 (verify-pin-copies, repin ui2/ui3, r4, port-completeness: bez niezgodności) |
| Pobranie obiektów pinów (5 SHA) | wszystkie obecne; gra/src/ui/newGameFlow.ts w pinie 86d510c dostępny |
| npm run typecheck | rc=0 |
| npm run harness:i18n | PASS, rc=0 |
| npm run typecheck:harness | rc=0 |
| npm run harness:i18n:mutate | rc=0 (wszystkie mutacje czerwone, oczekiwane) |
| npm run harness:newgame | log: nieoczekiwana=0, known_bug=6, bez ERR; kod wyjścia nie odczytany osobno (pipeline), CPU user 25,4 s, real 1 min 59 s |
| npm run harness:mapa-duza | WYNIK rc:0 w JSON, clickMismatches 0, consoleErrors 0; CPU user 3,0 s, real 8,4 s |
Uwaga środowiskowa: Playwright z /opt/node-tools oraz Chrome z /usr/bin/google-chrome (CHROMIUM_PATH), nie pw-browsers z CI. Cargo nie był potrzebny (kroki frontendowe), nic nie kompilowano, nie było czego usuwać.

## MUTACJE (main.newgame-reopen.test.mjs, 9 testów w wariancie zielonym)
| Mutacja | Wynik |
|---|---|
| M0 main.ts z bazy 88c939a71 (test punktu 1) | 5 red (4× „fails to open”, 1× „two quick clicks”) |
| M1 usunięcie try/catch wokół partial?.hideNewGameFlow (main.ts:580-584) | 2 red (hideFails × before-dom/after-dom) |
| M2a usunięcie sprawdzenia attempt w sukcesie (main.ts:551) | 0 red (równoważne: shouldPresentRenderResult sprawdza to samo) |
| M2b usunięcie sprawdzenia attempt w catch (main.ts:562) | 0 red (LUKA, patrz pkt 2) |
| M2c usunięcie podbicia latestStartAttempt w onCancel | 1 red („start porzucony”) |
| M3 usunięcie `|| newGame.disabled` (main.ts:508) | 1 red („two quick clicks”) |
| M4 usunięcie zerowania flow w outer catch (main.ts:579) | 4 red |
| M5a/M5b usunięcie flow=null w onStart sukces/catch (main.ts:558, 564) | 0 red (zgodnie z D3) |
| M6 usunięcie flow=null w onCancel | 2 red |
| M7 usunięcie newGame.disabled=false w outer catch (main.ts:586) | 5 red |
Probe poza repo (nie zapisany w repo, usunięty z worktree wraz z nim):
- P2 (showFails after-dom + hideFails): po błędzie overlay .civ-newgame present=true, display=flex; inert=false; przycisk odblokowany.
- P3 (importFails): po drugim kliku przycisk odblokowany, komunikat błędu pojawia się, showNewGameFlow 0 wywołań, flow=null.
- Probe „start porzucony z błędem” (deferCreate + failRender, onCancel w locie): PASS na eea8e275, FAIL na M2b.

## KRYTERIA KOŃCA (K1-K5) — pomiar na eea8e275
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: test z punktu 1 zielony | node --test src/main.newgame-reopen.test.mjs na eea8e275: 9 pass, 0 fail; na bazie (M0): 5 red | spełnione |
| K1b: po błędzie brak częściowo zbudowanej nakładki i blokady inert | Warianty before-dom i after-dom bez hideFails: display:none, inert=false (asercje linie 20, 26 zielone). Wariant after-dom + hideFails (P2): overlay display:flex | niespełnione (wariant hideFails+after-dom, pkt 1) |
| K2: spójny stan na każdej ścieżce z tabeli, test na każdą | anulowanie: test linia 59 zielony; start udany: pokryty przez istniejące testy onStart (main.viewRefresh.test.mjs:58, main.language.test.mjs:109, main.mapView.test.mjs:126, main.cameraKeys.test.mjs:120), asercji nie badałem głębiej; błąd tworzenia: test 137 zielony, ekran bez przycisku (#app button = 0), droga powrotu tylko przeładowanie; start porzucony sukces: test 78; start porzucony z błędem: BRAK testu (M2b 9/9, probe czerwony); błąd importu: test 112; showNewGameFlow przed/po nakładce: test 36; dwa kliki: test 46 | niespełnione (pkt 2 i pkt 1) |
| K3: podwójne kliknięcie = jeden kreator | test 46 zielony; M3 → 1 red | spełnione |
| K4: usunięcie zerowania flow → czerwony test | M4 (bug, outer catch) → 4 red; M6 (onCancel) → 2 red; M5a/M5b (onStart) → 0 red, wyłączone D3 | spełnione dla miejsca błędu; onStart poza zakresem wg D3 |
| K5: CI na gałęzi po pushu | wymaga pushu; nie wykonano | NIE ZMIERZONO (poza zakresem FC; nie jest powodem DECISION_REQUIRED) |

## ODPOWIEDZI NA ZARZUTY (werdykt)
1. Try/catch bez testu: NAPRAW (wykonane). Test 36-44 z hideFails; M1 daje 2 red (zweryfikowane). Residuum wariantu hideFails+after-dom → pkt 1 w ustaleniach.
2. Test „start porzucony”: NAPRAW częściowo. Test 78 pokrywa sukces po anulowaniu (M2c daje 1 red, zweryfikowane). Wariant z błędem po anulowaniu nie jest pokryty (catch, main.ts:562; M2b przechodzi). Pkt 2.
3. Test błędu importu: NAPRAW (wykonane). Test 112; M7 daje czerwone; asercja „wejście w ścieżkę” poprawna (P3).
4. Nazwa testu „drops the wizard reference”: NAPRAW (wykonane). Stara nazwa nie występuje w src; nowa nazwa test 137 odpowiada asercjom (hide wywołany przez stub, brak inert, brak przycisku). Zerowanie flow w onStart nieobserwowalne z UI (M5a/b zielone) — zgodne z D3.
5. Ukryta nakładka w DOM: NAPRAW (luka). D2 rozstrzyga display:none dla wariantów, w których hide działa; w wariancie hideFails+after-dom nakładka zostaje display:flex (P2), a test pomija asercję. Pkt 1.
6. Raporty Operatora i Evaluatora nieśledzone: ODDAL (zarzut nieaktualny). Pliki 00, 10, 11, 12 są w commicie eea8e275 (sprawdzono nazwy w git diff --name-only; treści nie czytano). Raport 13 jeszcze nie istnieje, zgodnie z przebiegiem.
7. Ekran błędu tworzenia sesji bez drogi powrotu: DO DECYZJI CZŁOWIEKA. Zgodnie z D1 to osobna decyzja produktowa, nie warunek zamknięcia. Nie sprawdzono, czy pytanie A/B/C jest zarejestrowane.

## USTALENIA DO NAPRAWY (kolejna runda, to samo ID i gałąź)
1. main.newgame-reopen.test.mjs:22-27 i main.ts:578-584: w wariancie hideFails+after-dom nakładka zostaje widoczna (display:flex). Naprawić w catch (ukrycie nakładki po nieudanym hide) albo jawnie zapytać właściciela; usunąć `if (!hideFails)` i asertować K1 we wszystkich wariantach.
2. main.newgame-reopen.test.mjs (po linii 107): dodać test „anulowanie w trakcie CreateSession + błąd render → brak ekranu błędu, kreator ponownie otwieralny”, który pada na mutacji M2b (main.ts:562).
3. Nit: usunąć wiersz Claude-Session z commitów (9e4d4dc9b, 6c9369f39, 1b08d9e60, eea8e275b), zgodnie z BRAMKĄ „wyłącznie Co-Authored-By”; nie zmienia wyniku testów.
4. Poza zakresem FC: potwierdzić rejestrację pytania A/B/C o ekran błędu tworzenia sesji (D1).

## BLOKADY
- K5 (CI po pushu) nie zmierzony: NIE WYKONANO (wymaga pushu; nie jest DECISION_REQUIRED).
- Brak weryfikacji, czy pytanie produktowe z D1 jest zarejestrowane.
- Playwright i Chrome z innych ścieżek niż CI (środowisko lokalne).

RUNDY: 1/5 (po tej rundzie: 1 zużyta, ostatni werdykt FAIL, decyzja wymagana tylko w pkt 7 zarzutów).
NASTĘPNY KROK: Operator r2 (ten sam ID i gałąź) usuwa luki z pkt 1-3; potem Evaluator i Final Control r2. Pkt 7 zarzutów wymaga decyzji właściciela; nie blokuje pozostałych pkt.
DEPLOY/PUSH: NIE WYKONANO

## Zapis raportu
Plik 13-final-control-r1.md NIE został zapisany: reguła tego subagenta zabrania zapisu plików raportów .md. Pełna treść jest w tym polu report i w polu reportPath (oznaczonym jako niezapisany).
