STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-HEAL-STUCK-PREBATTLE-FLUSH-NOT-CLEAR-Q1
GOAL: healStuckDeferredPreBattleQueueOnEndTurnAttempt() nie kasuje zaległej kolejki odłożonych bitew bez wcześniejszego pokazania jej (flush), a zaległy atak nie znika po cichu.
BAZA: origin/main 7b6d0abd0d0e105ce507f4edff687d90a8fcfdc2 (detach). Kandydat: commit wskazany w polu sha odpowiedzi operatora.

ZMIANY/COMMIT (allowlista):
- gra/src/main.ts, wyłącznie ciało healStuckDeferredPreBattleQueueOnEndTurnAttempt() i jego komentarz:
  (a) N2: `if (battleUiResolving) return;` przed flushem (bitwa rozstrzyga się teraz; nie flushujemy i nie czyścimy, finally wznowi kolejkę);
  (b) `if (endTurnInProgress) return;` po fladze flushu: w trakcie tury świata flush jest pominięty (jak dotąd), a czyszczenie też, bo kolejkę wznawia finally endActiveHumanTurn(); wcześniej 8-sekundowy zegar mógł tu wyczyścić zaległą bitwę po cichu;
  (c) `if (!hasPendingAutoPreBattle()) return;` przed oldestPendingAutoPreBattleAgeMs(): clear tylko gdy kolejka po flushu nadal jest niepusta;
  (d) poprawiony komentarz „kolejka faktycznie martwa” (teraz: martwa = po flushu nadal stoi >8 s bez ekranu).
- gra/tools/endturn-heal-flush-not-clear-q1-test.cjs (nowy): pin tekstowy ciała funkcji (kolejność: strażnik bitwy < flush < strażnik tury świata < sprawdzenie niepustości < clear; zachowane zerowanie aiTurnAwaitingBattle/aiCmdResume).
- dyspozycje/autobot/runs/R-WEB-ENDTURN-HEAL-STUCK-PREBATTLE-FLUSH-NOT-CLEAR-Q1/10-operator-claude.md (ten raport).
- Bez zmian: ui/preBattle.ts, battleScene.ts, gra/data, package.json.

ODSTĘPSTWO OD DISPATCHU (do oceny orkiestratora): dispatch zakłada, że flush brakuje przed clear. W bazie flush (flushDeferredPreBattleSafely('healStuck')) już istnieje i poprzedza clear, gdy nie trwa tura świata. Realne luki były dwie: (1) gałąź endTurnInProgress z clear bez flushu; (2) brak strażnika battleUiResolving (N2). Flush NIE został wywołany bezwarunkowo, bo komentarz w kodzie (flush w trakcie tury byłby błędny) wymaga pominięcia flushu w trakcie tury świata; zamiast tego pomijamy też clear.

TESTY:
- Pin nowy, baza (main z 7b6d0abd0): pass=7 fail=5 (CZERWONY). Kandydat: pass=12 fail=0 (ZIELONY).
- Mutacja 1 (usunięty strażnik endTurnInProgress): pass=10 fail=2 (CZERWONY). Mutacja 2 (usunięty strażnik battleUiResolving): pass=10 fail=2 (CZERWONY).
- endturn-battle-deadlock-exec-test.cjs: pierwsza wersja kandydata (strażnik bitwy wstawiony między dwie linie needle mutanta M5) zregresowała (needle nie występował). Poprawiono przez przeniesienie strażnika przed linię flushu. Po poprawce: 80 pass, 0 fail (baza: exit 0).
- heal-stale-blockers-pending-battle-test.cjs: 23 pass, 0 fail (kandydat po poprawce).
- endturn-battle-deadlock-test.cjs: zielony (przed poprawką położenia strażnika).
- Batch 21 testów dotykających healStuck/flush/clear (tools/*.cjs): zielone poza: 8 skryptami pomiarowymi/live (ai-ai-treaty-live-proof-wiring-run, ai-cult-rel-measure-run, ai-economy-measure-run, aibal2-measure-run, aiempty-bisect-run-nns, endturn-t57-repro, grace15fx-run, plrrevolt-run; timeout 200 s, NIE są bramką testową, wynik NIE ZMIERZONO); load-game-blockers-exec-test (exit 1 na bazie i kandydacie, przedistniejące); nondet-clock-forced/probe (exit 2 na bazie i kandydacie, przedistniejące).
- Pełny ponowny przebieg batcha po poprawce położenia strażnika NIE wykonany (zmiana tylko położenia; exec-test i heal-stale po poprawce zielone).
- Bramki referencyjne (kandydat przed poprawką położenia, logika nieruszana): logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6; wszystkie EXIT=0.
- tsc --noEmit: 1 błąd (src/ui/eventViewport.ts:38 TS2488), IDENTYCZNY na bazie (przedistniejący); brak nowych błędów w main.ts.
- npm run build/dev/export-data NIE uruchamiane (zakaz). node_modules z npm ci --ignore-scripts (poza git).

NIE ZMIERZONO: skutek na żywo (bitwa pokazana w przeglądarce po 8 s przy zamkniętym ekranie). Pokryte harnessem exec-test (scenariusze B/D/E/I, flush-first), nie w Chromium.

BLOKADY: brak. Zmiana gry (main.ts) wymaga Evaluatora i Final Control przed integracją.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET): weryfikacja pin-testu, mutacji i exec-testu; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
