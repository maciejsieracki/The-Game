# R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1 — raport Operatora, obrona (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1 (okno przedbitewne barbarzyńskie przykrywa Menu gry, Zapisz nieklikalne przy 1280x720 i 1366x768)
GOAL: potwierdzić na żywo i naprawić w warstwie UI; kryterium binarne (a): Zapisz osiągalny i klikalny przy otwartym oknie na 3 rozmiarach, z testem czerwonym na bazie i zielonym po poprawce.
BAZA: kandydat a674b83ec (raport r1 na 554a62e45); checkout --detach a674b83ec, poprawka w tym samym worktree.

## Odpowiedź na zarzuty Evaluatora
1. Kryterium binarne niespełnione (brak poprawki z testem i brak pomiarów) — PRZYJMUJĘ. Wykonano: poprawka w gra/src/ui/gamePauseMenu.ts, nowy test gra/tools/battle-window-save-menu-measure.cjs (tryb BWM_ASSERT=1), czerwony na bazie 554a62e45/a674b83ec i zielony po poprawce. Kryterium (a) spełnione, (b) nie dotyczy.
2. Brak pomiaru live — PRZYJMUJĘ. Pomiar wykonany: npm ci w gra/, build vite do /tmp/bobr-obrona-build (baza) i /tmp/bobr-obrona-build2 (poprawka), Chromium (CHROME_PATH=/opt/pw-browsers/chromium-1243), elementFromPoint i klik myszą na 3 rozmiarach.
3. Przerzucenie decyzji do ABC mimo wskazania w DODATKU — PRZYJMUJĘ. Zgodnie z DODATKIEM przyjęto zasadę „gracz ma móc zapisać grę z menu tak jak w innych oknach” i wykonano wyrównanie kolejności warstw. Nie zadawano pytania ABC.

## Zmiana (ZMIANY-COMMIT)
- gra/src/ui/gamePauseMenu.ts: dodana reguła CSS `body:has(.pb-overlay) .civ-pause{z-index:9950;}` (+komentarz). Reguła bazowa `.civ-pause{...z-index:480;}` pozostaje bez zmian (test tools/load-fail-toast-zindex-test.cjs: 15 passed, 0 failed).
- Efekt: gdy okno przedbitewne (.pb-overlay, z-index 9900, usuwane w preBattle.ts L294 po zamknięciu) jest w DOM, menu pauzy jest nad nim, a nie pod nim. Okno bitwy (z-index 9999) pozostaje nad menu.
- Logika bitwy, zapisu i AI, gra/data: bez zmian. Brak zmian w aiCmdResume.
- Nowe pliki: gra/tools/battle-window-save-menu-measure.cjs; dowody w runs/.../dowody/ (JSON pomiarów BASE i FIX, zrzuty menu 1280x720 i 1366x768 przed/po).

## Pomiary (liczby z surowego result.json)
Scenariusz: Rzymianie, male Kontynenty, seed 4242, poziom maksymalny jak w runnerze #241 (Trudny, koszty jednostek Wysoki, kultura trudna, dyplomacja trudna, barbarzyńcy trudny, rzeki Dużo=high, civTypesCount 14). Inscenizacja: setPlayerGranary(0) i spawnAiUnits(0,40) (jak w #241). Przed pre-bitwą odrzucono oferty dyplomatyczne AI przez Audiencję (klik gracza), zastosowano grantPlayerGold(2000) przy bramce samego skarbca (jak w #241). Okno przedbitewne pojawiło się w turze ok. 23 (preBattleOpen=true, sceneOpen=false).

Kryterium: Menu osiągalne przyciskiem; po kliknięciu Menu menu się otwiera; Zapisz w menu osiągalny i po kliku otwiera „Zapisz grę”.

| Stan | Rozmiar | BAZA a674b83ec: Menu klik / Zapisz hit | POPRAWKA: Menu klik / Zapisz hit / dialog |
|---|---|---|---|
| przedbitewne otwarte | 1280x720 | TAK / NIE (element: DIV .pb-bd) | TAK / TAK / TAK |
| przedbitewne otwarte | 1366x768 | TAK / NIE (element: SPAN .pb-ter) | TAK / TAK / TAK |
| przedbitewne otwarte | 1920x1080 | TAK / TAK | TAK / TAK / TAK |
| po rozstrzygnięciu (kontrola) | 1280x720 / 1366x768 / 1920x1080 | TAK / TAK (x3) | TAK / TAK / TAK (x3) |

Wynik testu: BASE = RED_SAVE_NOT_REACHABLE (niedostępne: battle-open 1280x720, 1366x768). FIX = GREEN_SAVE_REACHABLE_ALL_SIZES (pageerror 0, 404 0).
Zrzuty obejrzane (Read): BASE 1280x720 — karta „Broni się” zasłania środek menu i Zapisz grę; BASE 1920x1080 — Zapisz grę widoczna, ale przyciemniona pod scrimem; FIX 1280x720 — menu w pełnej jasności, Zapisz grę klikalna, karta przedbitewna pod menu.

## Uwagi do decyzji (dla orkiestratora)
- Efekt poprawki: przy 1280x720 i 1366x768 menu z Wczytaj/Rozpocznij nową grę/Przejdź do menu głównego staje się klikalne przy otwartym oknie przedbitewnym. Przy 1920x1080 te przyciski były już klikalne przed poprawką (elementFromPoint TAK), więc poprawka wyrównuje zachowanie między rozmiarami, nie otwiera nowej ścieżki. Wczytanie gry w trakcie okna przedbitewnego nie było testowane (poza zakresem). Czy taki wczytanie/Nowa gra w tym oknie ma być dozwolone — pytanie do właściciela, jeśli to ma znaczenie w grze.
- Stan „okno bitwy w trakcie” (sceneOpen, z-index 9999) NIE_ZMIERZONO: pomiar przeprowadzono w stanie przedbitewnym, a pre-bitwa została rozstrzygnięta AUTO bez otwarcia sceny. Statycznie (battleScene.ts L2904–2915) warstwa sceny to pełnoekranowy overlay 9999, który zasłania HUD (Menu w HUD, z-index 310), więc poprawka tej warstwy nie zmienia (menu jest pod 9999, zgodnie z zamiarem).
- Zapis z okna przedbitewnego w turze AI: NIE ZMIENIANO (zgodnie z dispatchem). Obserwacja: okno przedbitewne ma własny przycisk ZAPISZ („Zapisz dostępny przed bitwą”); to pokrywa się z zapisem z menu. Czy snapshot zapisuje aiCmdResume — nie sprawdzono, poza zakresem, opisane jako ryzyko.
- Limit maksimum: poziom maksymalny przyjęty jak w #241; civTypesCount 14 i rzeki „Dużo” (high) — interpretacja „rivers=9” nierozstrzygnięta (jak w #241). Barbarzyńcy trudny ustawiony, odczytu zwrotnego nie zrobiono.
- Haki stanu: grantPlayerGold(2000) (1 raz na turę bramki skarbca), setPlayerGranary, spawnAiUnits — jak w #241; to zapis stanu testowego, nie zmiana gry.

## TESTY
- node --check tools/battle-window-save-menu-measure.cjs: OK.
- BWM_ASSERT=1 na BASE (/tmp/bobr-obrona-build): RED_SAVE_NOT_REACHABLE, exit 3, assertFailures: battle-open 1280x720, battle-open 1366x768.
- BWM_ASSERT=1 na FIX (/tmp/bobr-obrona-build2): GREEN_SAVE_REACHABLE_ALL_SIZES, assertFailures [], pageerror 0, 404 0.
- tools/load-fail-toast-zindex-test.cjs: 15 passed, 0 failed (po poprawce).
- git diff --check: OK.
- Build: vite build do /tmp (npm run build/dev nieużyte).

## BLOKADY
Brak blokady merytorycznej. NIE_ZMIERZONO: stan sceneOpen (okno bitwy w trakcie); wczytanie gry w oknie przedbitewnym.

## RUNDY
2/5 (runda 1: BLOCK a674b83ec; runda 2 = ta obrona, z poprawką).

## NASTĘPNY KROK
Evaluator (SONNET) weryfikuje test czerwony/zielony i zrzuty; FC; orkiestrator decyduje o uwagach (wczytanie w oknie przedbitewnym, sceneOpen).

## DEPLOY/PUSH: NIE WYKONANO
