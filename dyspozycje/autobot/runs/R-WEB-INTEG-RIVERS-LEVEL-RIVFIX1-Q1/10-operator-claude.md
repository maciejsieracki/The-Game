STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1 (runda 2/5, baza e007954341f0e4b7dc56a8bbd3fbaefe08249725 = origin/main F1010)
GOAL: scalić kandydat rzek 502f6108b z main F1010 (merge --no-ff), odświeżyć piny map-lakes-end-test z dowodem, dodać test niezmiennika sierot rzek z dowodem mutacji; komplet bramek zielony poza znaną czerwienią.

ZMIANY/COMMIT:
- 2d5245c2f: merge --no-ff 502f6108b0aafc578c5f40bba11d751e4bae4ce9 na bazie e00795434 (F1010). Konflikty: brak. gra/ w scaleniu: 4 pliki kandydata (gra/src/map/gen-helpers.ts, gra/tools/map-gen-hash-identity-test.cjs, gra/tools/river-interior-coverage-test.cjs, gra/tools/river-level-density-test.cjs). Pliki F1010 (units.json, diplomacy-locks.ts, main.ts, improvement-build.ts, stadnina-iron-adjacency-test) nietknięte przez merge.
- Commit 2 (po merge, ten sam branch): gra/tools/map-lakes-end-test.cjs (3 piny BASE_RIVER 3287/497/f43965fd -> 3725/626/b5d4a2e3, komentarz); gra/tools/river-orphan-flags-test.cjs (nowy); runs/R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1/ (raporty, dowody).
- Dowód pinów: runs/.../pin-refresh-proof.md (test na samym kandydacie 502f6108b daje 3725/626/b5d4a2e3; 22 PASS reszty).
- Dowód mutacji: runs/.../mutation-proof.md — NIE OSIĄGNIĘTO (patrz BLOKADY).
- Nie zmieniano kodu gry poza scaleniem. Nie ruszano RIVER_MAX_ATTEMPTS, F×1,55, poziomu Mało.
- Pliki przypadkowo zmodyfikowane przez test newgame-defaults (evidence/*.png) przywrócone git checkout, nie są w commicie.

TESTY (surowe wyniki, /tmp/rivfix1/gates/SUMMARY.txt; baza zmierzona NIE na main, tylko wynik scalenia):
- tsc --noEmit: EXIT=2, 13× error TS7006 — wszystkie w src/ui/newGameFlow.ts (ZNANA CZERWIEŃ, identyczna z opisem dispatchu; 0 błędów poza newGameFlow).
- logic-test EXIT=0; tech-tree-test 20/0; research-test 33/0; unit-replace-test EXIT=0 (OK); combat-test 6/6; units-battle-rules-data-test 76/0; map-lakes-no-ships-test 40/0; naval-water-access-gate-test 40/0.
- newgame-defaults-test: EXIT=1 (ZNANA CZERWIEŃ .adv-lbl, zgodnie z dispatchem).
- medium-river-test 29/0; river-always-created-test 15/0; river-best-effort-no-all-or-nothing-test 22/0; river-sea-buffer-test 9/0; river-mouth-gap-enforce-test 4/0; river-path-adjacency-test 17794/0; river-tree-proportion-test 72/0 (dispatch podawał 56/0 — wynik obserwowany 72/0, nie odnotowano różnicy w dispatchu, zaznaczam wprost).
- river-grid-coverage-test: 13 pass / 4 fail (ZNANA CZERWIEŃ, zgodnie z dispatchem).
- river-interior-coverage-test 99/0.
- river-orphan-flags-test (nowy): 11/0 po scaleniu i pinach, Kontynenty/Pangea/Wyspy × ziarna 42/7/123 × Normalnie/Dużo. Czas ok. 12 min (dispatch: < 120 s — NIE spełnione, udokumentowane).
- map-lakes-end-test: 25/0 (EXIT=0) po odświeżeniu pinów. Przed odświeżeniem na scaleniu 22/3 (3 FAIL = tylko piny rzek).
- map-gen-hash-identity-test: EXIT=0, HASH-IDENTITY PASS, 20 linii OK, 0 FAIL/mismatch.
- river-level-density-test: 231 pass / 0 fail (WYNIK).
- map-gen-regression-test: pierwszy przebieg EXIT=124 (limit 3000 s, nie skończył się). Ponowny przebieg (limit 7000 s, ten sam kod): EXIT=0; „0 tras bez ujścia (14296/14296)”, „0 main bez REALNEGO morza (7910/7910)”, „0 sierot sieci rzecznej: PASS (0)”, „dopływy z junction: PASS”, „determinizm: PASS (hash 35b12fc)”, „poprawność generatora: PASS (0 twardych naruszeń)”; ostrzeżenia wydajności 2 (standard 84,09 s > 7 s; duża 396,28 s > 15 s) — ten sam rodzaj WARN co na bazie wg r1; pierwszy przebieg z limitem 3000 s zakończył się EXIT=124 z powodu czasu, nie błędu.
- vite build (npx vite build --outDir /home/user/vb-rivfix1-out --emptyOutDir): EXIT=0, built in 13.07 s (poza repo; nie użyto npm run build).
- Pomiar czasu generatora (Pangea 168×120): NIE ZMIERZONO w tej rundzie (dispatch: nie powtarzać; r1 +0,6%).

BLOKADY:
1. Dowód mutacji testu river-orphan-flags-test NIE osiągnięty: po wyłączeniu wszystkich 3 wywołań clearUnreachedRiverFlags test daje 0 sierot na 18 konfiguracjach (Ziemia, Wyspy, Kontynenty, Pangea, 168×120 i 84×60, ziarna 7/42/123). Wszystkie logi: /tmp/rivfix1/mutation-orphan*.log, /tmp/rivfix1/sweep-mut.log. Kryterium „test czerwony po mutacji” nie spełnione. Logi i wynik mutacji w gates-r2/ i pliku mutation-proof.md. Decyzja orkiestratora: zaakceptować test jako strażnika bez dowodu mutacji albo wymusić konfigurację, w której clear ma efekt (nie znaleziona w tej rundzie).
2. Bramka map-gen-regression-test trwa ok. 75–110 min (sekcja „Sieć rzek”, „duża” 396 s) i przy limicie 3000 s padła EXIT=124; zmierzona w drugim przebiegu EXIT=0 (patrz TESTY).
3. Test river-orphan-flags-test trwa ok. 12 min, nie < 120 s jak w dispatchu.

RUNDY: 2/5 (r1 FAIL, wynik r2 w tym raporcie).
NASTĘPNY KROK: orkiestrator decyduje o blokadzie 1 (dowód mutacji) i o bramce regression; po decyzji FC powtarza hash-identity 20/20 i level-density 231/0 samodzielnie (wykonane tutaj, wyniki powyżej).
DEPLOY/PUSH: NIE WYKONANO

LOGI: dyspozycje/autobot/runs/R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1/gates-r2/ (SUMMARY.txt i logi bramek, bez linii [civ]); pin-refresh-proof.md; mutation-proof.md.
