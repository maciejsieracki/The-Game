STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-BATTLE-WAVE-B7D-Q1
GOAL: jeden commit scalający 1) SIEGEFIX r3 (baza 5de46826e) 2) DEFSURVASSERT efa1e235f 3) TESTMELEE 8c4f80fcb 4) origin/main 8490ea96e; wikiBundle.json regenerowany skryptem; bramki zielone.
ZMIANY/COMMIT: kandydat 170c54adb (merge --no-ff, detached od bazy 5de46826e). Kolejność: 7f8695cd4 (efa1e235f), 4e6495e79 (8c4f80fcb), 170c54adb (8490ea96e, konflikt tylko w gra/src/data/wikiBundle.json, rozwiązany przez `node gra/tools/bundle-wiki-for-game.cjs`, bez ręcznej edycji JSON). Sprawdzenie: efa1e235f, 8c4f80fcb i 8490ea96e są przodkami 170c54adb. `git diff --stat 5de46826e 170c54adb`: 30 plików, +1561/-211; w gra/: 11 plików. Commit z kodem/raportem: czubek tej gałęzi (raport dołożony osobnym commitem).
TESTY:
- npm ci --ignore-scripts (gra/): exit 0
- tsc --noEmit: exit 0, 0 błędów (oczekiwane 0; błąd eventViewport.ts:38 z B7C nieobecny)
- logic-test: LOGIC OK (213/213), exit 0
- tech-tree-test: 20 pass / 0 fail, exit 0
- research-test: ALL GREEN, exit 0
- unit-replace-test: 21/21, exit 0
- combat-test: exit 0
- unit-power-test: 6 pass / 0 fail, exit 0
- units-battle-rules-data-test: 76 pass / 0 fail, exit 0
- unit-descriptions-hybrid-test: 98 pass / 0 fail, exit 0
- wiki-rules-text-guard-test: 30 PASS, 8 PASS, 0 FAIL, exit 0 (bundle zgodny po regeneracji)
- battle-siege-archers-advance-when-infantry-frozen-test: PASS, exit 0
- battle-autobatch-engaged-target-priority-test: 16 ziaren, wrongTarget 0, exit 0
- battle-engagement-lock-test: 12 scenariuszy, exit 0
- battle-cavalry-melee-exception-test: exit 0
- battle-manual-melee-manual-mode-test: exit 0 (z TESTMELEE)
- battle-ambush-c-shape-deploy-test: 50 OK / 0 FAIL, exit 0
- battle-manual-q90-player-no-doctrine-test: passed, exit 0
- zelazo-gate-test: exit 0
- battle-defeat-survivor-retreat-two-hex-test: 44 pass / 0 fail, exit 0
- battle-defeat-survivor-retreat-browser-test (Chromium): BROWSER PASS, exit 0 (DEFSURVASSERT: zielony)
- battle-manual-melee-browser-test (Chromium): exit 0, errors [] (TESTMELEE: zielony po seedowaniu)
- vite build --outDir poza repo (scratchpad): exit 0, index.html 17,9 MB
NIE ZMIERZONO / ROZBIEŻNOŚCI NAZW:
- battle-ambush-c-shape-test: brak pliku o takiej nazwie; uruchomiono battle-ambush-c-shape-deploy-test (jedyny istniejący).
- zelazo-super-test: brak pliku; uruchomiono zelazo-gate-test.
- q90-test: brak pliku; uruchomiono battle-manual-q90-player-no-doctrine-test.
- Lista testów przeglądarkowych battle-* z B7C: nie znaleziono 10-operator/50-final-control B7C (gałąź autobot-wip/INTEG-B7C-r1 nieobecna w origin). Uruchomiono tylko dwa jawnie wymienione w dispatchu. Pozostałe battle-*-browser NIE ZMIERZONO.
- ids-leak-audit i entity-card-contract .webp: nie uruchamiano (poza listą dispatchu).
- Wynik linii PASS w battle-manual-melee-browser-test: brak jawnej linii PASS w logu; potwierdzone przez exit 0 i errors [].
BLOKADY: brak. Artefakty testów przeglądarkowych (2 pliki w runs/R-BITWA-MANUAL-MELEE-ATTACK-STUCK-Q1/evidence-chromium) zostały nadpisane przez uruchomienie testu i PRZYWRÓCONE do HEAD (poza allowlistą).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator: Evaluator (SONNET) na kandydacie 170c54adb + tym raporcie; decyzja o pokryciu battle-*-browser z listy B7C i o nazwach testów z rozbieżnościami.
DEPLOY/PUSH: NIE WYKONANO
