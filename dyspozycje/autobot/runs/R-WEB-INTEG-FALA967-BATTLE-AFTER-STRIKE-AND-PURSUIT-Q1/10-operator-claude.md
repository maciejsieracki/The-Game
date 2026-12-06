# R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-INTEG-FALA967-BATTLE-AFTER-STRIKE-AND-PURSUIT-Q1
GOAL: kandydat „FALA bitewna" = origin/main (64c151a51…) + reguła ruchu po ciosie (Q64=A z modyfikacją właściciela) + poprawka pościgu PURSUIT_REPLAN (Q67=A) + fixtury testów; zakres wyłącznie gra/src/battle/battleScene.ts oraz testy/narzędzia gra/tools/battle-*.
ZMIANY/COMMIT: kod gry: commit `16a640023` (23 pliki, +1404/−53; zgodnie z dispatchem, `git apply --3way` bez konfliktów). Zakres commita: `gra/src/battle/battleScene.ts` + 22 pliki `gra/tools/battle-*` (testy i narzędzia). Brak zmian w gra/data, WERSJE.md, runs/** innych tematów. Ancestry: `origin/main 64c151a512bb4b64c1f6d36bb8d4fd2ae4dae0c6` jest przodkiem `16a640023` (OK). Commit raportu: czubek gałęzi detached (SHA podany w polu `sha` wyniku). Fakt: `git diff --check` nie uruchomiono po zastosowaniu (NIE ZMIERZONO; zalecane w Evaluatorze).
TESTY:
- Bramki (3), kandydat `16a640023`, `gra/` z `npm ci --ignore-scripts`:
  - tsc --noEmit: exit 0.
  - logic-test: LOGIC OK 213/213, rc 0.
  - tech-tree-test: 20 pass / 0 fail, rc 0.
  - research-test: PASSED 33 / FAILED 0, rc 0.
  - unit-replace-test: rc 0 (wszystkie [OK]).
  - combat-test: COMBAT TEST 6/6 pass, rc 0.
  - unit-power-test: 6 pass / 0 fail, rc 0.
  - ai-test: 297 passed / 0 failed, rc 0.
  - vite build (poza repo, `node ./node_modules/vite/bin/vite.js build --outDir <scratchpad>/build-cand`): built OK, rc 0 (index.html 15 411 kB).
- Pełny zestaw (4): 86 plików `gra/tools/battle-*-test.cjs` + `auto-battle-*-test.cjs`, baza `64c151a51` (eksport `git archive` do scratchpadu, node_modules dowiązany) vs kandydat `16a640023`, po 1 przebiegu na drzewo (2 równoległe strumienie), timeout 600 s na plik. Surowe logi i tabela: scratchpad `logs-base/`, `logs-cand/`, `tab-base.tsv`, `tab-cand.tsv`.
  - Nowe czerwone (zielony na bazie, czerwony na kandydacie): **0**.
  - Czerwone na bazie, zielone na kandydacie: 6 (battle-large-mixed-doctrine-matrix-test, battle-manual-melee-browser-test, battle-natural-near-range-r6-test, battle-neverrout-hold-test, battle-skip-equals-auto-resolve-test; battle-neverrout-hold: baza 57/1 FAIL, kandydat 64/0). Dwa testy są nowe w kandydacie (battle-after-strike-test, battle-pursuit-ally-claim-test): na bazie nie istnieją (rc 1, brak pliku), na kandydacie zielone.
  - Czerwone na obu: battle-collision-arbitration-test (29 ok / 1 FAIL „piechota ustepuje lucznikowi (0 > 0)" — identycznie na bazie, przedistniejące), battle-large-return-live-test (rc 2), battle-manual-control-multicycle-live-test (rc 1), battle-manual-full-roster-pointer-live-test (rc 2), battle-manual-orders-live-open-tile-deterministic-test (rc 2), battle-manual-queued-order-lifecycle-live-test (rc 1), battle-manual-melee-live-test (baza: rc 124 = timeout 600 s; kandydat: rc 1 — patrz BLOKADY).
- Flaky battle-flee-move-half-test (5 powtórzeń na kandydacie, `node tools/battle-flee-move-half-test.cjs`): rc 0 we wszystkich; FAIL 0 we wszystkich; liczba linii PASS: 76, 76, 76, 76, 79. Różnica to dodatkowy blok „[konnica vs piechota ziarno 8] Warrior (def#3..#5)" obecny tylko w przebiegu 5 — asercje warunkowe zależne od tego, czy w danym przebiegu zachodzi ucieczka (zmienność przebiegu, nie błąd). Wniosek: flaky w liczbie asercji, bez czerwieni; NIE zbadano przyczyny źródłowej (czy Date.now/kolejność). Dotyczy pytania z dispatchu: „zmienność liczby asercji zależna od ucieczki" — potwierdzone na poziomie zachowania testu, nie zbadano RNG.
- Tryb ręczny (5): z tabeli (4) — battle-flee-manual-test 16 PASS / rc 0 na obu; battle-manual-choice-contract-test, battle-manual-orders-full-move-test, battle-manual-orders-routing-test: rc 0 na obu; battle-manual-melee-browser-test: baza rc 1 → kandydat rc 0. Pozostałe tryby ręczne-live: czerwone na obu (rc 1/2) albo timeout na bazie. Pomiary ręczne dodatkowe (sondy poza tabelą) NIE ZMIERZONO w tej rundzie.
- Podsumowanie kryterium: KRYTERIUM BINARNE spełnione (kod tylko w zakresie, bramki zielone, build OK, 0 nowych czerwonych, raport zacommitowany).

BLOKADY:
- battle-manual-melee-live-test: na bazie timeout (600 s, rc 124), na kandydacie FAIL rc 1 („Browser errors during active doctrine battle: Unexpected token '<'" ×3). Komunikat „Unexpected token '<'" występuje też na bazie (8 wystąpień w logu bazy, 12 w kandydacie) — wspólny problem harnessu/środowiska (bundle ładuje się, canvas jest), nie regresja kandydata. Nierozstrzygnięte.
- Testy `*-live` mierzą czas rzeczywisty (rc 1/2 i timeouty na obu drzewach); NIE ZMIERZONO ich wyniku jako dowodu regresji.
- Runda nie uruchamiała wariantu „maksymalnego poziomu" dla suwaków (testy bitewne nie czytają suwaków; brak wskazania poziomu maksymalnego w tym temacie — NIE ZMIERZONO, do decyzji Evaluatora).
- Ubocznie: testy zapisują dowody do `dyspozycje/autobot/runs/**` w drzewie roboczym; przed commitem przywrócono je (`git checkout`/`git clean` na `dyspozycje/` i `gra/shots/`). Commitowany jest wyłącznie kod gry i ten raport.

RUNDY: 1/5 (ostatni werdykt: brak — pierwsza runda Operatora)
NASTĘPNY KROK: Evaluator (Sonnet) — przegląd diffu `16a640023` (battleScene.ts +171) pod kątem reguły po ciosie i pościgu; weryfikacja 6 testów czerwony→zielony pod kątem tego, że sprawdzały stare zachowanie; decyzja o battle-manual-melee-live-test (harness vs błąd gry); Final Control po FAIL/PASS.
DEPLOY/PUSH: NIE WYKONANO

## Tabela (4): pełny zestaw battle-* i auto-battle-* — baza 64c151a51 vs kandydat 16a640023
Format: exit (czas s). Status: ok/ok = zielony na obu; czerwony->zielony = poprawa; czerwony/czerwony = przedistniejące na obu.

| plik | baza | kandydat | status |
|---|---|---|---|
| auto-battle-active-roster-event-test | 0 (0s) | 0 (0s) | ok/ok |
| auto-battle-loss-audit-test | 0 (0s) | 0 (0s) | ok/ok |
| auto-battle-power-test | 0 (0s) | 0 (0s) | ok/ok |
| auto-battle-przewaga-monotonicznosc-test | 0 (1s) | 0 (1s) | ok/ok |
| auto-battle-py-vs-ts-parytet-test | 0 (0s) | 0 (0s) | ok/ok |
| auto-battle-simultaneous-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-after-strike-test | brak pliku (rc 1) | 0 (273s) | nowy test, zielony |
| battle-attack-dir-per-selection-test | 0 (0s) | 0 (1s) | ok/ok |
| battle-attack-move-order-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-attack-move-pointer-test | 0 (60s) | 0 (59s) | ok/ok |
| battle-banner-retreat-overlap-live-test | 0 (50s) | 0 (48s) | ok/ok |
| battle-cap-500-test | 0 (31s) | 0 (31s) | ok/ok |
| battle-cavalry-flank-default-test | 0 (3s) | 0 (2s) | ok/ok |
| battle-cavalry-front-flank-placement-test | 0 (1s) | 0 (2s) | ok/ok |
| battle-collision-arbitration-test | 1 (451s) | 1 (456s) | czerwony/czerwony (29/1, przedistn.) |
| battle-collision-manual-unselected-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-commander-star-reset-test | 0 (2s) | 0 (1s) | ok/ok |
| battle-commander-star-test | 0 (0s) | 0 (1s) | ok/ok |
| battle-damage-colors-live-test | 0 (154s) | 0 (149s) | ok/ok |
| battle-damage-colors-test | 0 (1s) | 0 (0s) | ok/ok |
| battle-damage-labels-no-overlap-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-dead-unit-disappearance-browser-test | 0 (19s) | 0 (21s) | ok/ok |
| battle-dead-unit-disappearance-test | 0 (0s) | 0 (1s) | ok/ok |
| battle-dead-unit-e2e-browser-test | 0 (129s) | 0 (125s) | ok/ok |
| battle-dead-units-removed-test | 0 (0s) | 0 (1s) | ok/ok |
| battle-defeat-retreat-blocked-direction-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-defeat-survivor-retreat-browser-test | 0 (29s) | 0 (125s) | ok/ok |
| battle-defeat-survivor-retreat-two-hex-test | 0 (1s) | 0 (0s) | ok/ok |
| battle-deploy-cavalry-flanks-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-doctrine-live-r3-test | 0 (109s) | 0 (113s) | ok/ok |
| battle-doctrine-live-r4-test | 0 (68s) | 0 (69s) | ok/ok |
| battle-flank-close-formation-test | 0 (0s) | 0 (1s) | ok/ok |
| battle-flee-manual-test | 0 (79s) | 0 (75s) | ok/ok |
| battle-flee-move-half-test | 0 (31s) | 0 (62s) | ok/ok (flaky liczba PASS 76/79) |
| battle-flee-speed-parity-test | 0 (31s) | 0 (32s) | ok/ok |
| battle-formation-rules-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-full-move-strike-test | 0 (90s) | 0 (90s) | ok/ok |
| battle-hp-display-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-hud-tempo-minimap-live-test | 0 (154s) | 0 (153s) | ok/ok |
| battle-initial-placement-runtime-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-large-mixed-doctrine-matrix-test | 1 (8s) | 0 (9s) | czerwony->zielony |
| battle-large-return-live-test | 2 (118s) | 2 (115s) | czerwony/czerwony |
| battle-line-advance-uniform-browser-test | 0 (46s) | 0 (40s) | ok/ok |
| battle-line-advance-uniform-test | 0 (39s) | 0 (34s) | ok/ok |
| battle-loot-test | 0 (0s) | 0 (1s) | ok/ok |
| battle-manual-choice-contract-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-manual-control-multicycle-live-test | 1 (229s) | 1 (218s) | czerwony/czerwony |
| battle-manual-full-roster-pointer-live-test | 2 (64s) | 2 (61s) | czerwony/czerwony |
| battle-manual-melee-browser-test | 1 (23s) | 0 (18s) | czerwony->zielony |
| battle-manual-melee-live-test | 124 timeout (600s) | 1 (534s) | czerwony/czerwony (patrz BLOKADY) |
| battle-manual-orders-full-move-test | 0 (1s) | 0 (0s) | ok/ok |
| battle-manual-orders-live-open-tile-deterministic-test | 2 (107s) | 2 (108s) | czerwony/czerwony |
| battle-manual-orders-routing-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-manual-queued-order-lifecycle-live-test | 1 (295s) | 1 (292s) | czerwony/czerwony |
| battle-melee-attack-doctrine-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-minimap-side-colors-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-mode-choice-labels-test | 0 (27s) | 0 (21s) | ok/ok |
| battle-mode-save-reload-contract-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-natural-chariot-r5-test | 0 (114s) | 0 (104s) | ok/ok |
| battle-natural-near-range-r6-test | 1 (0s) | 0 (41s) | czerwony->zielony |
| battle-neverrout-hold-test | 1 (98s) | 0 (95s) | czerwony->zielony (baza 57/1, kandydat 64/0) |
| battle-pace-equal-line-live-test | 0 (251s) | 0 (264s) | ok/ok |
| battle-pace-latch-test | 0 (2s) | 0 (1s) | ok/ok |
| battle-player-always-blue-live-test | 0 (89s) | 0 (99s) | ok/ok |
| battle-player-always-blue-test | 0 (1s) | 0 (0s) | ok/ok |
| battle-pursuit-ally-claim-test | brak pliku (rc 1) | 0 (318s) | nowy test, zielony |
| battle-pursuit-move-behavior-test | 0 (145s) | 0 (157s) | ok/ok |
| battle-ranged-approach-regression-test | 0 (84s) | 0 (86s) | ok/ok |
| battle-ranged-mounted-doctrine-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-retreat-limit-browser-test | 0 (36s) | 0 (38s) | ok/ok |
| battle-retreat-limit-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-roster-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-routed-pursued-destroyed-test | 0 (24s) | 0 (23s) | ok/ok |
| battle-save-disabled-live-test | 0 (114s) | 0 (97s) | ok/ok |
| battle-save-disabled-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-side-colors-3d-live-test | 0 (186s) | 0 (162s) | ok/ok |
| battle-side-colors-3d-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-siege-nearby-units-join-test | 0 (1s) | 0 (0s) | ok/ok |
| battle-skip-equals-auto-resolve-test | 1 (230s) | 0 (191s) | czerwony->zielony (baza: B4/B5/B6 seed 7 FAIL) |
| battle-skip-siege-parity-live-test | 0 (584s) | 0 (571s) | ok/ok |
| battle-skip-siege-parity-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-standoff-two-warriors-test | 0 (1s) | 0 (1s) | ok/ok |
| battle-summary-annihilation-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-summary-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-tempo-minimap-brand-test | 0 (0s) | 0 (0s) | ok/ok |
| battle-undeployed-units-test | 0 (1s) | 0 (0s) | ok/ok |

Podsumowanie tabeli (4): 0 nowych czerwonych; 6 czerwony->zielony (testy na bazie sprawdzały stare zachowanie w kilku przypadkach — uzasadnienie do weryfikacji przez Evaluatora: neverrout-hold, skip-equals-auto-resolve, natural-near-range-r6, large-mixed-doctrine-matrix, manual-melee-browser); 2 nowe testy zielone; 8 czerwonych przedistniejących na obu (w tym 1 timeout na bazie).

## Tabela (5): tryb ręczny (z sweepu, bez dodatkowych sond)
| test | baza | kandydat |
|---|---|---|
| battle-flee-manual-test | rc 0, 16 PASS | rc 0, 16 PASS |
| battle-manual-choice-contract-test | rc 0 | rc 0 |
| battle-manual-orders-full-move-test | rc 0 | rc 0 |
| battle-manual-orders-routing-test | rc 0 | rc 0 |
| battle-manual-melee-browser-test | rc 1 | rc 0 |
| battle-manual-control-multicycle-live-test | rc 1 | rc 1 |
| battle-manual-full-roster-pointer-live-test | rc 2 | rc 2 |
| battle-manual-orders-live-open-tile-deterministic-test | rc 2 | rc 2 |
| battle-manual-queued-order-lifecycle-live-test | rc 1 | rc 1 |
| battle-manual-melee-live-test | timeout 600 s | rc 1 (browser console) |

Pomiar „manual-*" w gra/tools (manual-battle-rng-determinism, manual-rebalance-owner-era, manual-road-city-drag) NIE uruchamiano — poza zakresem dispatchu (sondy trybu ręcznego bitwy to tabela powyżej).

UWAGI-DLA-ORKIESTRATORA: brak znalezisk poza zakresem. Przy kolejnym przebiegu warto ustawić dłuższy timeout dla battle-manual-melee-live-test lub naprawić wspólny błąd „Unexpected token '<'" w harnessie live (występuje na obu drzewach).
