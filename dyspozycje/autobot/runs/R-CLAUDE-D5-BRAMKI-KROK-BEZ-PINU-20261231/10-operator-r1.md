# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231
GOAL: Poz. 188: strażnik K2 w tools/bramki-przed-push.test.mjs ma czerwienieć, gdy z łańcucha bramki zniknie krok CI bez --pin-dir (np. run-k09a-deps; mutacja C z FC P10). Bez osłabiania istniejących testów.

ZMIANY/COMMIT: allowlista tools/**, katalog runu. Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-kbp, gałąź claude-wip/d5-kbp (baza 3356ee9635, dispatch 4da23f4491). Pliki:
- tools/bramki-przed-push.test.mjs: nowy strażnik `harnessStepGaps` i testy `K2 harness: every CI dom-harness step is run by a local gate chain of its workflow, or is a justified exception` oraz `K2 harness guard: ...` (test fixture: brakujący krok, uzasadniony wyjątek, martwy wyjątek, wyjątek bez powodu). Strażnik obejmuje WSZYSTKIE kroki CI z wpisem odstępstwa uruchamiającym skrypt `tools/dom-harness/run-*.mjs`, nie tylko --pin-dir. Istniejące testy bez zmian.
- tools/bramki-przed-push.map.json: nowy klucz `wyjatkiHarness` w wpisie frontend-v2.yml: jawny, uzasadniony wyjątek `node tools/dom-harness/run-tile-yield.mjs` (krok tile-yield wymaga Chromium/Playwright z joba CI; ten sam powód, który już jest w rozbieznosci). Wyjątek jest testowany: martwy wyjątek czerwieni.
- dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-KROK-BEZ-PINU-20261231/10-operator-r1.md (ten raport).
Commit: SHA w polu summary wywołania (po commicie).

TESTY:
- PRZED (bez zmian kodu), mutacja C: z polecenia bramki frontend-v2-harnesy-kb usunięto `node tools/dom-harness/run-k09a-deps.mjs &&` (kopia mapy, cofnięta przez cp). Wynik: rc=0, 79/79 pass. Luka potwierdzona: K2 zielony mimo zniknięcia kroku CI.
- PO, czysta mapa: rc=0, 81/81 pass (79 + 2 nowe).
- PO, mutacja C: rc=1, 80 pass / 1 fail. Czerwony test: `K2 harness: every CI dom-harness step...`, komunikat: `frontend-v2.yml: CI step "node tools/dom-harness/run-k09a-deps.mjs" runs a harness that no local gate chain of this workflow runs`. Mapa po mutacji przywrócona (cmp ok).
- K3: `node --test` na wszystkich 25 plikach tools/**/*.test.mjs: rc=0, 880/880 pass, 0 fail (ok. 33 s wall, 33 s user). Log: /tmp/claude-0/s/978716030049/scratchpad/kbp-k3.log
- `git diff --check`: czysto.
- Nie uruchamiano cargo (zmiany tylko w tools/), więc CARGO_TARGET_DIR nie powstał i nie było czego usuwać. Nie uruchamiano natywnej aplikacji Tauri, nie zmieniano gra/.
- Pomiary czasu: testy pliku bramki ok. 2,0 s wall / 1,5 s user PRZED i PO (ta sama maszyna, równoległe tematy jak w dispatchu).

BLOKADY: brak. Zakres świadomie ograniczony do kroków uruchamiających skrypt dom-harness (tak jak opisuje GOAL). Kroki CI bez skryptu dom-harness (np. cargo audit, check-web-pins-ci, tauri GPU, msrv) nie są objęte tym strażnikiem; pozostają pod istniejącym testem K2 (dopasowanie tekstowe do odstępstwa z powodem) i nie są zmieniane w tej rundzie.

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (r1) weryfikuje K1–K3 na commicie w claude-wip/d5-kbp; potem Final Control. Bez integracji, merge, PR i push.

DEPLOY/PUSH: NIE WYKONANO
