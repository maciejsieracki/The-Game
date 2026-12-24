# 14-operator-r2 — R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KREATOR-PO-BLEDZIE-20261223
GOAL: Po każdym błędzie otwarcia lub startu użytkownik może ponownie otworzyć kreator bez przeładowania aplikacji.
ZMIANY/COMMIT: commit 0d69127f5e30863db6e05e256a68d0b473547893 (gałąź claude-wip/d5-kreator-blad, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-kreator-blad), baza eea8e275b. Allowlista, 3 pliki, +46/−10:
- src-tauri/frontend-v2/src/main.ts: catch startButton. Gdy `hideNewGameFlow` rzuca, nakładka `.civ-newgame` jest ukrywana bezpośrednio (display:none), zamiast zostać z display:flex. Zerowanie `flow` i odblokowanie bez zmian. (Ustalenie 1 / K1)
- src-tauri/frontend-v2/src/main.newgame-reopen.test.mjs: usunięty warunek `if (!hideFails)`, asercja ukrycia nakładki działa dla obu wariantów. Nowe testy K2 (pętla, 2 przypadki): „anulowanie w trakcie CreateSession, potem błąd render_session / create_session → brak ekranu błędu, kreator można ponownie otworzyć”. Plik ma 11 testów. (Ustalenia 1 i 2)
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs: opcja `deferCreateFails` (odroczone create_session kończy się błędem po `releaseCreate()`). Domyślne zachowanie bez zmian.
Nie zmieniano: gra/, newGameFlow.ts, locales/, Rust, workflow, tools/dom-harness, expected-newgame-diffs.json. Ten raport jest nieśledzony i nie wchodzi do commita (jak w r1).

PLIKI PRZECZYTANE W TEJ RUNDZIE:
- w całości: 00-dispatch.md, 10-operator-r1.md, src/viewRefresh.fixture.mjs (191 linii), src/main.newgame-reopen.test.mjs
- fragmentami: src/main.ts (startButton i onStart, ok. linie 480-640, plus miejsce edycji), src/ui/newGameFlow.ts (tylko grep: rootEl, .civ-newgame), .github/workflows/frontend-v2.yml (linie 1-200)
- nieczytane w tej rundzie: 11-evaluator-r1.md, 12-obrona-r1.md. Wejściem są ustalenia z dispatchu r2.

TESTY (wszystko na 0d69127f5):
- main.newgame-reopen.test.mjs: 11/11 zielone (przed r2 na eea8e275b: 9/9)
- pełny zbiór jak w CI (`find src tools -name '*.test.mjs'`, 51 plików): 436/436 zielone (r1: 430, +6 nowych przypadków)
- npm run typecheck: OK (exit 0)
- npm run check: OK (exit 0; pinowe kopie czytane przez git show, obiekty pinów obecne lokalnie)
- npm run harness:i18n: OK (exit 0)
- npm run typecheck:harness: OK (exit 0)
- npm run harness:i18n:mutate: OK (exit 0)
- npm run harness:newgame (Chromium, PLAYWRIGHT_DIR=/opt/node-tools/node_modules/playwright): exit 0, nieoczekiwane=0
- npm run harness:mapa-duza (Chromium): exit 0, clickMismatches=0, consoleErrors=0
- git diff --check: OK
- npm ci nie powtarzano (node_modules z r1 w worktree). Cargo nie uruchamiano: krok cargo nie należy do workflow frontend-v2. Katalog .target nie powstał, więc nie było czego usuwać.
- Czasów nie porównywano, więc zestawienia czasu CPU nie ma.

MUTACJE (na kopii main.ts, przywracanie kopią, cmp zgodny):
- K1: usunięcie fallbacku ukrywającego nakładkę w catch startButton → CZERWONY test 4 (after-dom + hideFails). Test 2 (before-dom + hideFails) nie wykrywa, bo nakładka wtedy nie powstaje (oczekiwane).
- K2: usunięcie `if (attempt !== latestStartAttempt) return;` w catch onStart → CZERWONE testy 8 (failRender) i 9 (deferCreateFails). Przed r2 mutacja przechodziła 9/9.
- M1: usunięcie `flow = null` w catch startButton → CZERWONE testy 1-4.
- M3: usunięcie guardu `newGame.disabled` → CZERWONY test 5 (podwójne kliknięcie).

POKRYCIE ŚCIEŻEK (zmiana względem r1): start porzucony z błędem ma teraz test (8, 9). Błąd importu modułu ma test 10 (z r1). Reszta bez zmian: anulowanie, start udany, błąd tworzenia i renderu, wyjątek przed i po nakładce, dwa kliknięcia.

BLOKADY:
1. K5 (CI na gałęzi po pushu): NIE WYKONANO. Poza zakresem agentów, wymaga push przez dział.
2. Ekran błędu tworzenia i renderu sesji (create-unconfirmed-*) nadal nie ma przycisku powrotu: #app jest zastępowany przez h1 i p, treść bez zmian. Dla tej ścieżki GOAL („bez przeładowania”) nie jest spełniony. Zgodnie z D1 to pytanie A/B/C do właściciela, nie warunek zamknięcia tematu. Test „failed session creation” dokumentuje ten stan.
3. Trailery (ustalenie 3, nit): commit 0d69127f5 ma trailery dosłownie z dispatchu: `Co-Authored-By: Claude <noreply@anthropic.com>` oraz `Claude-Session: …`, bez nazwy modelu. Sam dispatch jest sprzeczny: BRAMKA mówi „wyłącznie Co-Authored-By”, a lista trailerów wymaga także Claude-Session. Zastosowano listę trailerów. Wskazówka o atrybucji w kontekście sesji prosiła o nazwę modelu („Claude Haiku 5.5”); nie zastosowano jej, bo dispatch i dział rozstrzygają format. Commity 9e4d4dc9b, 6c9369f39, 1b08d9e60, eea8e275b nie zostały przepisane. Rozstrzyga Operator przed integracją.
4. Ustalenie 4 (pytanie A/B/C o ekran błędu tworzenia sesji w PYTANIA-OTWARTE): nie sprawdzano, poza zakresem tej rundy. Wymaga kontroli §0c albo człowieka.
5. Zerowanie `flow` w onStart (sukces i błąd) nadal nieobserwowalne z UI (D3, przyjęte bez testu). Mutacja tych linii nie jest wykrywana.
6. Harnessy Chromium działają na lokalnym Playwrightcie z /opt/node-tools, nie na przypiętej wersji 1.63.0 z CI. Jak w r1, niezweryfikowane.
7. Test „po nakładce” używa atrapy kreatora z fixture, a nie prawdziwego newGameFlow.ts (jak w r1). Ukrycie display:none spełnia D2.

RUNDY: 2/5

NASTĘPNY KROK: Evaluator r2 (11-evaluator-r2.md) na commicie 0d69127f5: ponowna weryfikacja mutacji K1, K2, M1, M3, bramek i pokrycia ścieżek. Potem Final Control r2. Decyzje o trailerach i o ekranie błędu należą do Operatora i właściciela.

DEPLOY/PUSH: NIE WYKONANO
