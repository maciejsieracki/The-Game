STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-BLOCK-FIX-Q1
GOAL: Q62=A — koniec tury (klawisz N, hak, advanceSeat, triggerPlayerEndTurn) zablokowany przy otwartej audiencji, karcie technologii lub panelu armii; po zamknięciu okna działa.
ZMIANY/COMMIT: oceniany kandydat d46307873031638e6de02aadfa3aab33b2cf266c (baza f3379986cc879ebed7022e76209f78ea4fa477a4). Allowlista OK: `git diff --name-only` = gra/src/main.ts (+16, tylko canPlayerInitiateEndTurn), gra/tools/endturn-battle-deadlock-exec-test.cjs, runs/.../10-operator-claude.md. Brak zmian gra/data, WERSJE.md, innych plików gra/src. Zmiana logiki gry = 3 bramki na końcu canPlayerInitiateEndTurn (priorytety starych blokad bez zmian). Ten raport: commit tylko pliku 20-evaluator-claude.md.

TESTY (własne przebiegi Evaluatora, wszystkie na kandydacie; node_modules podlinkowany z innego worktree, usunięty po pracy):
- tsc --noEmit: exit 0.
- logic-test 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0 (wszystkie exit 0).
- ai-test: 297 passed, 0 failed (exit 0).
- save-block-pre-capital-test: PASS=26 FAIL=0; save-block-ai-attack-window-test: REAL_FAIL=0 MUTANT_FAIL=0.
- vite build (binarka vite, outDir poza repo, /tmp): exit 0, "built in 1m 49s".
- endturn-battle-deadlock-exec-test: KANDYDAT 71 pass / 0 fail. Ten sam plik testowy na main.ts z bazy f3379986c: 65 pass / 6 fail — czerwone dokładnie [M advanceSeat|triggerPlayerEndTurn / audience|techNotice|armyMerge] "tura NIE kończy się" (6 asercji); kontrole bez okna i "po zamknięciu kończy" zielone na bazie (brak deadlocku na bazie, jak oczekiwano).
- Własna mutacja na realnym main.ts (usunięcie każdej z trzech bramek osobno): każda daje 69 pass / 2 fail (scenariusz M wykrywa), po przywróceniu main.ts zielony. Mutanty testowe [M-MUT] x3 zielone w pliku testu.
- Diff testu: dodane scenariusze [M]/[M-MUT]; jedyna zmiana istniejącego kodu testu to źródło mutanta F-M4 (teraz nakładane na main.ts bez trzech nowych bramek, bo bramka audiencji maskowała osłabienie klauzuli kolejki w C2). Treści asercji istniejących nietknięte (usunięte linie w diffie: 1, `const M4 = replaceOnce(MAIN_FIXED,`); F-M4 nadal wykrywany (71/0). Uzasadnienie przyjęte, osłabienia nie stwierdzono.
- NA ŻYWO (Chromium /usr/bin/google-chrome, bundle kandydata ze statycznego vite build + bundle z sondą armii z endturn-modal-live-army.vite.config.cjs, ?playtest=mapa&civTest=1&civSeed=4242, probe2 rozszerzony o fazę zamknięcia okna; pliki robocze usunięte z worktree, poza repo):
  12 przebiegów {control, audience, tech, army} x {key N, hook endTurn(), click}:
  * control key/hook/click: tura 1 -> 2 (kończy), 0 pageerror.
  * audience key/hook/click: modalOpenVerified true, turnRead1=turnRead2=1 (2 odczyty po 3 s) — NIE kończy; po kliknięciu .civ-diplo-aud-back okno zamknięte, N/hook/klik -> tura 2 (brak deadlocku).
  * tech key/hook: NIE kończy (tura 1, 2 odczyty), karta otwarta; zamknięcie przyciskiem tdn-entity-close, potem kończy (2). tech click: klik myszą trafia w nakładkę i zamyka kartę (techOpen=false po kliknięciu), tura 1 — zgodne z MODALKEY (klik nie kończy tury); kolejny klik kończy.
  * army key/hook: NIE kończy (tura 1), panel otwarty; "Zostaw osobno" zamyka, potem kończy. army click: klik zamyka panel (nakładka), tura 1; potem kończy.
  * 0 pageerror w 12 przebiegach.
- 8-turowy przebieg zwykłej gry (live-harness-endturn.cjs z origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0, advanceTurn x8, seed 4242): advanced=true w turach 1..8 (1->9), obsłużone tylko 2 bitwy w t2; w logu konsoli tylko "blocked: preBattleOpen" i "blocked: endTurnInProgress" (istniejące, jak na bazie), ŻADNEGO nowego "blocked: otwarta audiencja/karta/panel"; bez zawieszenia.
- Analiza statyczna auto-przejść: canPlayerInitiateEndTurn jest wołane tylko z endActiveHumanTurn, advanceSeat (ścieżki gracza) i jako quiet z UI/hooków; nie ma go w ścieżkach AI/healStuck/zegara kolejki — blokada działa tylko przy otwartym oknie, a każde z trzech okien ma przycisk zamknięcia (potwierdzone live). Obawa z raportu Operatora (AI-tura zatrzymana) nie potwierdzona.
- Max poziom (zasada testowania): pomiary nie dotyczą suwaków/trudności; poziom maksymalny nie ma zastosowania.

ZARZUTY (wszystkie niskiej wagi, nie blokujące):
1. gra/tools/endturn-battle-deadlock-exec-test.cjs, scenariusz [M]: asercje sprawdzają blokadę (endTurnCalls, canPlayerInitiateEndTurn=false), ale NIE sprawdzają wywołania hintEndTurnBlocked/komunikatu dla gracza; kolejność gałęzi hintu (audiencja, panel armii, karta technologii) pozostaje bez pokrycia testem. Komunikatu na żywo też nie odczytano w tych przebiegach (NIE ZMIERZONO); kod: hintEndTurnBlocked ma już gałęzie po polsku dla wszystkich trzech okien (main.ts ~:44065-44076), wołane z endActiveHumanTurn/advanceSeat po odrzuceniu.
2. Mutacje [M-MUT] w pliku testu używają tylko wejścia advanceSeat (nie triggerPlayerEndTurn); pokrycie triggerPlayerEndTurn wynika z asercji [M] na kandydacie i z mojej własnej mutacji (2 czerwone = oba wejścia), więc luka tylko formalna.
3. Raport Operatora 10-operator-claude.md deklaruje ai-test/save-block/vite build/live jako NIE ZMIERZONO — Evaluator zmierzył wszystko (powyżej), więc dla FC dowodem są liczby z tego raportu.

BLOKADY: brak.
RUNDY: 1/5. Werdykt końcowy nie jest wydawany przez Evaluatora; ocena Evaluatora: PASS-WITH-NOTES.
NASTĘPNY KROK: Obrona (HAIKU) / Final Control (SONNET).
DEPLOY/PUSH: NIE WYKONANO
