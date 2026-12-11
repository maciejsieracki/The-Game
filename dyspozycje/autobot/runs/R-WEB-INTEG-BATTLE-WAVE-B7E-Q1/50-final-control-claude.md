STATUS: PASS-WITH-NOTES
DOMAIN: GAME (integracja bez zmian kodu gra/ w rundach obrony)
TEMAT: R-WEB-INTEG-BATTLE-WAVE-B7E-Q1
GOAL: niezależny werdykt końcowy dla kandydata 37e907335 (baza 816513445 + merge main 118dbc683)
ZMIANY-COMMIT: kandydat 37e907335; `git merge-base --is-ancestor 816513445 37e907335` = tak. Diff 816513445..37e907335 w gra/: tylko gen-helpers.ts oraz testy river-*/medium-river (z main 118dbc683) + gra-robocza/WERSJE (z main); reszta to raporty runs/. Allowlista zachowana. git diff --check 223c96a7a..37e907335 czysto.
OCENA ZARZUTÓW: (1) trailing whitespace - naprawione w obronie, ODDAL/zamknięte. (2) brak q90-test i battle-ambush-c-shape-test - mapowanie na battle-manual-q90-player-no-doctrine-test i battle-ambush-c-shape-deploy-test zasadne; uruchomiłem je sam (zielone). ODDAL. (3) UI/main.ts w diffstat vs 118dbc683 - zarzut chybiony: pliki pochodzą z linii kandydata B7D; wkład merge = gen-helpers + testy rzek. ODDAL.
TESTY (własny przebieg w worktree, HEAD=37e907335, npm ci exit 0): tsc --noEmit exit 0; logic-test 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat-test OK; unit-power 6/0; units-battle-rules-data 76/0; unit-descriptions-hybrid 98/0; wiki-rules-text-guard 30+8 PASS; diplomacy-coalition 35/0; zelazo-gate 24/24; q90-player-no-doctrine exit 0; ambush-c-shape-deploy 50 OK/0 FAIL; battle-manual-order-strike exit 0, MUTATE=swallow exit 1 (czerwony, zgodnie); engagement-lock OK; cavalry-melee-exception OK; manual-melee-manual-mode exit 0; full-move-strike 9/9, mutacje 4/4; neverrout-hold 67/0; line-advance-uniform PASS; autobatch-engaged-target-priority OK. Testy przeglądarkowe i vite build: NIE URUCHOMIONO w FC (polegam na wynikach operatora r1: exit 0; kod gra/ niezmieniony od tego czasu). Testy map/rzek: NIE URUCHAMIANO (zgodnie z dispatchem). Poziom maksymalny suwaków: nie dotyczy tych testów.
BLOKADY: brak. Przedistniejące czerwone ids-leak-audit i entity-card-contract nieuruchamiane, bez zmian.
RUNDY: FC 1; łącznie z operatorem i obroną 3 z 5
NASTĘPNY KROK: integracja orkiestratora (ff/merge do main) po sprawdzeniu, że 37e907335 jest potomkiem origin/main.
DEPLOY/PUSH: NIE WYKONANO
