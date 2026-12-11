STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-BATTLE-WAVE-B7E-Q1
GOAL: integracja kandydata fali bitewnej (816513445 = MANFIX r3, potomek a18ac343f) z origin/main 118dbc683 jednym merge --no-ff; bramki zielone; BEZ deployu i BEZ push.
ZMIANY-COMMIT: merge --no-ff 118dbc683 na bazie 816513445 (HEAD merge, ort, 10 plików z main: gra/src/map/gen-helpers.ts, gra/tools/river-*, medium-river-test, gra-robocza/*, dyspozycje/WERSJE.md; 0 konfliktów, merge-tree exit 0). Ancestry: 816513445 i 118dbc683 są przodkami HEAD; a18ac343f jest przodkiem 816513445 (potwierdzone).
  Uwaga do diffu: `git diff --stat 118dbc683 HEAD` = 179 plików (+11286/-209), NIE wyłącznie fala bitewna: zawiera także gra/src/main.ts, gra/src/ui/cityPanel.ts, gra/src/ui/hexContextTooltip.ts, gra/src/ui/unitInfoCard.ts, gra/src/ui/unitEngineStats.ts, gra/src/ui/entityCards/unitAdapter.ts, docs/encyklopedia/jednostki/*, dyspozycje/autobot/runs/* — pochodzą z linii 816513445 (przodkowie kandydata), nie z merge. Orkiestrator: zweryfikować, czy to oczekiwane.
  wikiBundle.json: `node tools/bundle-wiki-for-game.cjs` nie dał różnicy (bez regeneracji w commicie).
TESTY (surowe wyniki z tego worktree, HEAD = merge):
  - npm ci --ignore-scripts (gra/): exit 0
  - tsc --noEmit: exit 0 (0 błędów)
  - logic-test: LOGIC OK (213/213)
  - tech-tree-test: 20 pass, 0 fail
  - research-test: ALL GREEN
  - unit-replace-test: 21/21 zielone
  - combat-test: All sanity checks passed.
  - unit-power-test: 6 pass, 0 fail
  - units-battle-rules-data-test: 76 pass / 0 fail
  - unit-descriptions-hybrid-test: 98 pass / 0 fail
  - wiki-rules-text-guard-test: 30 PASS, 8 PASS, 0 FAIL
  - diplomacy-coalition-test: 35 PASS / 0 FAIL
  - zelazo-gate-test: 24/24
  - zelazo-super-rzym-grecja-real-render-test: 92 pass, 0 fail
  - q90: odpowiednik battle-manual-q90-player-no-doctrine-test: exit 0 (plik `q90-test` nie istnieje w tools/)
  - battle-ambush-c-shape-test: plik nie istnieje; uruchomiono battle-ambush-c-shape-deploy-test: exit 0
  - battle-manual-order-strike-test: exit 0; MUTATE=swallow: exit 1 (czerwony, zgodnie z oczekiwaniem)
  - battle-engagement-lock-test: OK (12 scenariuszy, 3 bitwy AUTO)
  - battle-cavalry-melee-exception-test: OK (7 bitew AUTO)
  - battle-manual-melee-manual-mode-test: exit 0
  - battle-full-move-strike-test: 9/9, mutacje 4/4
  - battle-neverrout-hold-test: 67 PASS, 0 FAIL
  - battle-autobatch-engaged-target-priority-test: OK (16 ziaren S4b, wrongTarget 0)
  - battle-line-advance-uniform-test: exit 0
  - battle-siege-archers-advance-when-infantry-frozen-test (przeglądarka): PASS (10 sond/fixture, 8 pełnych bitew presetu), exit 0
  - battle-defeat-survivor-retreat-browser-test: BROWSER PASS, exit 0
  - battle-manual-melee-browser-test: exit 0
  - battle-line-advance-uniform-browser-test: exit 0, errors [] 
  - vite build --outDir /home/user/vb-integb7e-out (poza repo): exit 0, built in 13.46 s
  NIE URUCHOMIONO: testy map/rzek (zgodnie z dispatchem: FALA 992 ma własne bramki); ids-leak-audit i entity-card-contract (przedistniejące czerwone, nie naprawiano — nie uruchamiano w tej rundzie).
  NIE ZMIERZONO: poziom maksymalny suwaków (nie dotyczy testów bitewnych w tym zestawie poza domyślnymi konfiguracjami testów).
  Testy zapisują pliki evidence do repo; zmiany te przywrócono (git checkout), drzewo czyste.
BLOKADY: brak. Podpis: merge wykonany zwykłą konfiguracją (bez obejścia podpisu).
RUNDY: 1/5 (werdykt: operator, brak FAIL)
NASTĘPNY KROK: Evaluator (Sonnet) oceni scalenie; orkiestrator: sprawdzić diffstat względem bazy 118dbc683 (pozycja wyżej).
UWAGI-DLA-ORKIESTRATORA: przedistniejące czerwone (ids-leak-audit, entity-card-contract) nie były uruchamiane w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
