STATUS: FAIL
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-B5-AND-SWEEP-B7-Q1
GOAL: (1) merge B5 do kandydata B7 - zrobione w r1 (fb72ee0f0); (2) bramki headless - zrobione w r1; (3) pelny sweep battle-* baza vs zintegrowany; (4) build testowy vite poza repo; obrona: odpowiedz na 6 zarzutow Evaluatora.
ZMIANY/COMMIT:
- c829cbb0a: gra/tools/battle-manual-q90-player-no-doctrine-test.cjs (test-only): nowy przypadek 5 (reczna bitwa, zamkniety mur, bezczynny strzelec gracza) + flaga --mutate-siege-side. Poza sciśle zdefiniowana allowlista dispatchu (dopuszczal tylko poprawki oczekiwan) - do akceptacji orkiestratora.
- Galaz autobot-wip/INTEG-B7B5-r1 utworzona i ustawiona na commit tego raportu (nad c829cbb0a).
- Kod gry NIE zmieniony: gra/src bez zmian wzgledem fb72ee0f0.
- Brak push, brak deployu, brak zmian WERSJE.md i gra-robocza.
TESTY:
(a) tsc --noEmit (gra/): rc=2, jeden znany blad src/ui/eventViewport.ts(38,24) TS2488 (dlug bazy, dozwolony przez dispatch).
(b) Sweep: 91 plikow battle-*-test.cjs. Kolumna baza = 886a4736a (git archive), uruchomiona TYLKO dla czerwieni zintegrowanego (zgodnie z dispatchem); NZ = nie zmierzono. Kazdy test: node tools/<plik>, HOTSEAT_CHROME_PATH=/usr/bin/google-chrome, CHROME_PATH=/usr/bin/google-chrome, timeout 120 s; testy przekraczajace 120 s ponowione z limitem 580 s.
   Zintegrowany, przebieg 120 s: rc=0: 74; rc=124: 12; rc=1: 2; rc=2: 3.
   Po ponowieniu 580 s: rc=0 dla 6 z 12 timeoutow (patrz tabela). Pozostale 6 rc=124 - NIE ZMIERZONO przy 580 s (rc=124 na obu drzewach przy 120 s).
   NOWA CZERWIEN (zielony na bazie, czerwony na zintegrowanym):
     * battle-defeat-survivor-retreat-browser-test.cjs: rc=1. Dowod: log 'FAIL case { siege: false, mode: skip, seed: 1 }'. Zintegrowany vs baza: loserOnMap 0 vs 5; loserSurvivorsExported 0 vs 5; loserRetreatDistances [] vs [2,2,2,2,2]; zwyciezca obronca w obu. Oczekiwanie testu: przegrani z HP>0 stoja 2 hexy dalej. Przyczyna NIE ZBADANA w glebi. Hipoteza: regula zwarcia z B2 (BATLOCK, Q107=A: rozbita jednostka w zwarciu zwykle ginie). Jesli tak, zmiana jest zamierzona, a oczekiwanie testu wymaga decyzji orkiestratora/wlasciciela, nie Operatora.
     * battle-manual-melee-browser-test.cjs: rc=1. Dowod: 'Expected real production infantry HP loss in both doctrines': attackInfantryStrikes 3, attackInfantryHpLossEvents 0; chargeInfantryStrikes 2, chargeInfantryHpLossEvents 1 (log i paired-attack-charge-trace.json). Baza: rc=0. Przyczyna NIE ZBADANA w glebi; w zintegrowanym cios w trybie steady nie daje utraty HP przy 3 trafieniach - zmiana zachowania w trybie recznym. Naprawa wymaga zmiany logiki bitwy, ktora dispatch wyklucza z tego tematu.
   Nowe testy B7 bez pliku w bazie (nie regresja): battle-after-strike-test (rc=124 przy 120 s -> rc=0 przy 580 s, 238 s); battle-pursuit-ally-claim-test (rc=124 -> rc=0, 194 s).
   Zielone po ponowieniu 580 s (baza: 124 lub 0): battle-collision-arbitration-test (rc=0, 298 s; baza 124 przy 120 s); battle-damage-colors-live-test (rc=0, 130 s; baza 0); battle-pursuit-move-behavior-test (rc=0, 118 s; baza 0); battle-skip-equals-auto-resolve-test (rc=0, 192 s; baza 124 przy 120 s).
   Rc=2 na obu drzewach (harness/srodowisko, nie nowe): battle-large-return-live-test, battle-manual-full-roster-pointer-live-test, battle-manual-orders-live-open-tile-deterministic-test.
   Rc=124 na obu drzewach przy 120 s, NIE ZMIERZONO przy 580 s: battle-manual-control-multicycle-live-test, battle-manual-melee-live-test, battle-manual-queued-order-lifecycle-live-test, battle-pace-equal-line-live-test, battle-side-colors-3d-live-test, battle-skip-siege-parity-live-test (ten ostatni wg dispatchu >500 s).
(c) Natural (battle-natural-chariot-r5-test, battle-natural-near-range-r6-test): rc=0. Skrypty to sondy pomiarowe BEZ asercji i BEZ linii PASS/FAIL (zapisuja JSON FINAL). Kryterium werdyktu nie istnieje w skrypcie - werdykt NIE wystawiony. Dane FINAL: chariot finished=false, round 5 (limit 6 rund); near-range round 4, busy=false, cel hp 38, strzelec ammo 11.
   "Unexpected token '<'" x3: ZBADANE. Serwer testu zwraca index.html na KAZDE zadanie (createServer -> pipe index.html). Zapis zadan z przebiegu: /?playtest=bitwa-duza, /audio-pack-1.js, /audio-pack-2.js, /audio-pack-3.js, /favicon.ico. Trzy pakiety audio dostaja HTML -> SyntaxError x3. Artefakt harnessu, nie blad gry.
(d) Build testowy vite: npx vite build --outDir /home/user/vb-b7-out --emptyOutDir -> rc=0, built in 13.02 s (index.html 17 894 kB; audio-pack-1..3.js). Katalog /home/user/vb-b7-out usuniety po sprawdzeniu.
(e) Test Q90 zmieniony w tej rundzie: kod rc=0 ('passed', przypadek 5 zielony); mutacja --mutate-siege-side rc=1 (AssertionError: 'reczna przy murze: bezczynny strzelec gracza strzela do celu w zasiegu (warunek strony Q90)'). Mutacja usuwa warunek !(this._manualMode && this._isPlayerSide(ru.side)) z doctrineAuto w _performSiegeManualOrder (battleScene.ts ok. l. 19772) - ten sam warunek, ktorego nie wykrywal test przed zmiana.
ODPOWIEDZI NA ZARZUTY EVALUATORA:
 1. PRZYJETY. Pelny sweep wykonany (91 plikow, tabela ponizej). Ujawnil 2 NOWE czerwienie na zintegrowanym - patrz BLOKADY.
 2. PRZYJETY. Build testowy wykonany (rc=0), poza repo, katalog usuniety.
 3. PRZYJETY. Galaz autobot-wip/INTEG-B7B5-r1 utworzona na commit tego raportu.
 4. PRZYJETY I ZBADANY. Natural: brak kryterium w skrypcie (werdykt NIE wystawiony). 'Unexpected token <' = artefakt harnessu (zapis zadan w (c)).
 5. PRZYJETY I POPRAWIONY. Dodano przypadek 5 (c829cbb0a); mutant teraz CZERWONY (dowod (e)). Zmiana w pliku testu poza dispatchowa allowlista - do akceptacji orkiestratora.
 6. PRZYJETY. Przypadki 120 s ponowione z limitem 580 s: 6 zielonych, 6 NIE ZMIERZONO przy 580 s (dane w (b)).
BLOKADY:
 (a) NOWA CZERWIEN 2 testow (battle-defeat-survivor-retreat-browser-test, battle-manual-melee-browser-test) - przyczyna nieustalona; kod bitwy NIE naprawiany (zakaz zmian logiki w dispatchu). Decyzja orkiestratora: czy zamierzone (Q107=A / regula zwarcia) - wtedy zmiana oczekiwan testu wymaga decyzji wlasciciela; czy regresja - osobny temat naprawczy.
 (b) 6 testow live rc=124 NIE ZMIERZONO przy 580 s (wymienione w (b)).
 (c) Werdykt natural-chariot-r5 / natural-near-range-r6 - brak kryterium w skrypcie (do zdefiniowania przez orkiestratora, jesli maja byc bramka).
 (d) Baza (886a4736a) NIE uruchomiona dla 74 testow zielonych na zintegrowanym - kolumna baza = NZ.
RUNDY: 2/5 (obrona r1 -> obrona r2 = ta runda; bez zmian logiki gry).
NASTEPNY KROK: orkiestrator: (1) rozstrzygnac 2 nowe czerwienie (zamierzone -> decyzja wlasciciela i zmiana oczekiwan testu; regresja -> osobny temat naprawczy przed FC); (2) zaakceptowac lub odrzucic zmiane testu Q90 (c829cbb0a). Nie integrowac ani deployowac na podstawie tego raportu.
DEPLOY/PUSH: NIE WYKONANO

TABELA SWEEPU (plik | baza 886a4736a | zintegrowany 120 s | zintegrowany 580 s dla timeoutow; '-' = nie ponawiano):
| plik | baza | zintegrowany 120 s | zintegrowany 580 s |
|---|---|---|---|
| battle-after-strike-test.cjs | brak pliku w bazie | rc=124 | rc=0 |
| battle-attack-dir-per-selection-test.cjs | nie uruchomiono | rc=0 | - |
| battle-attack-move-order-test.cjs | nie uruchomiono | rc=0 | - |
| battle-attack-move-pointer-test.cjs | nie uruchomiono | rc=0 | - |
| battle-banner-retreat-overlap-live-test.cjs | nie uruchomiono | rc=0 | - |
| battle-cap-500-test.cjs | nie uruchomiono | rc=0 | - |
| battle-cavalry-flank-default-test.cjs | nie uruchomiono | rc=0 | - |
| battle-cavalry-front-flank-placement-test.cjs | nie uruchomiono | rc=0 | - |
| battle-cavalry-melee-exception-mutation-test.cjs | nie uruchomiono | rc=0 | - |
| battle-cavalry-melee-exception-test.cjs | nie uruchomiono | rc=0 | - |
| battle-collision-arbitration-test.cjs | rc=124 | rc=124 | rc=0 |
| battle-collision-manual-unselected-test.cjs | nie uruchomiono | rc=0 | - |
| battle-commander-star-reset-test.cjs | nie uruchomiono | rc=0 | - |
| battle-commander-star-test.cjs | nie uruchomiono | rc=0 | - |
| battle-damage-colors-live-test.cjs | rc=0 | rc=124 | rc=0 |
| battle-damage-colors-test.cjs | nie uruchomiono | rc=0 | - |
| battle-damage-labels-no-overlap-test.cjs | nie uruchomiono | rc=0 | - |
| battle-dead-unit-disappearance-browser-test.cjs | nie uruchomiono | rc=0 | - |
| battle-dead-unit-disappearance-test.cjs | nie uruchomiono | rc=0 | - |
| battle-dead-unit-e2e-browser-test.cjs | nie uruchomiono | rc=0 | - |
| battle-dead-units-removed-test.cjs | nie uruchomiono | rc=0 | - |
| battle-defeat-retreat-blocked-direction-test.cjs | nie uruchomiono | rc=0 | - |
| battle-defeat-survivor-retreat-browser-test.cjs | rc=0 | rc=1 | - |
| battle-defeat-survivor-retreat-two-hex-test.cjs | nie uruchomiono | rc=0 | - |
| battle-deploy-cavalry-flanks-test.cjs | nie uruchomiono | rc=0 | - |
| battle-doctrine-live-r3-test.cjs | nie uruchomiono | rc=0 | - |
| battle-doctrine-live-r4-test.cjs | nie uruchomiono | rc=0 | - |
| battle-engagement-lock-mutation-test.cjs | nie uruchomiono | rc=0 | - |
| battle-engagement-lock-test.cjs | nie uruchomiono | rc=0 | - |
| battle-first-strike-stop-hint-behavior-test.cjs | nie uruchomiono | rc=0 | - |
| battle-first-strike-stop-hint-test.cjs | nie uruchomiono | rc=0 | - |
| battle-flank-close-formation-test.cjs | nie uruchomiono | rc=0 | - |
| battle-flee-manual-test.cjs | nie uruchomiono | rc=0 | - |
| battle-flee-move-half-test.cjs | nie uruchomiono | rc=0 | - |
| battle-flee-speed-parity-test.cjs | nie uruchomiono | rc=0 | - |
| battle-formation-rules-test.cjs | nie uruchomiono | rc=0 | - |
| battle-full-move-strike-test.cjs | nie uruchomiono | rc=0 | - |
| battle-hp-display-test.cjs | nie uruchomiono | rc=0 | - |
| battle-hud-tempo-minimap-live-test.cjs | nie uruchomiono | rc=0 | - |
| battle-hybrid-salvo-mutation-test.cjs | nie uruchomiono | rc=0 | - |
| battle-hybrid-salvo-test.cjs | nie uruchomiono | rc=0 | - |
| battle-initial-placement-runtime-test.cjs | nie uruchomiono | rc=0 | - |
| battle-large-mixed-doctrine-matrix-test.cjs | nie uruchomiono | rc=0 | - |
| battle-large-return-live-test.cjs | rc=2 | rc=2 | - |
| battle-line-advance-uniform-browser-test.cjs | nie uruchomiono | rc=0 | - |
| battle-line-advance-uniform-test.cjs | nie uruchomiono | rc=0 | - |
| battle-loot-test.cjs | nie uruchomiono | rc=0 | - |
| battle-manual-choice-contract-test.cjs | nie uruchomiono | rc=0 | - |
| battle-manual-control-multicycle-live-test.cjs | rc=124 | rc=124 | - |
| battle-manual-full-roster-pointer-live-test.cjs | rc=2 | rc=2 | - |
| battle-manual-melee-browser-test.cjs | rc=0 | rc=1 | - |
| battle-manual-melee-live-test.cjs | rc=124 | rc=124 | - |
| battle-manual-orders-full-move-test.cjs | nie uruchomiono | rc=0 | - |
| battle-manual-orders-live-open-tile-deterministic-test.cjs | rc=2 | rc=2 | - |
| battle-manual-orders-routing-test.cjs | nie uruchomiono | rc=0 | - |
| battle-manual-q90-player-no-doctrine-test.cjs | nie uruchomiono | rc=0 | - |
| battle-manual-queued-order-lifecycle-live-test.cjs | rc=124 | rc=124 | - |
| battle-melee-attack-doctrine-test.cjs | nie uruchomiono | rc=0 | - |
| battle-minimap-side-colors-test.cjs | nie uruchomiono | rc=0 | - |
| battle-mode-choice-labels-test.cjs | nie uruchomiono | rc=0 | - |
| battle-mode-save-reload-contract-test.cjs | nie uruchomiono | rc=0 | - |
| battle-natural-chariot-r5-test.cjs | nie uruchomiono | rc=0 | - |
| battle-natural-near-range-r6-test.cjs | nie uruchomiono | rc=0 | - |
| battle-neverrout-hold-test.cjs | nie uruchomiono | rc=0 | - |
| battle-pace-equal-line-live-test.cjs | rc=124 | rc=124 | - |
| battle-pace-latch-test.cjs | nie uruchomiono | rc=0 | - |
| battle-player-always-blue-live-test.cjs | nie uruchomiono | rc=0 | - |
| battle-player-always-blue-test.cjs | nie uruchomiono | rc=0 | - |
| battle-pursuit-ally-claim-test.cjs | brak pliku w bazie | rc=124 | rc=0 |
| battle-pursuit-move-behavior-test.cjs | rc=0 | rc=124 | rc=0 |
| battle-ranged-approach-regression-test.cjs | nie uruchomiono | rc=0 | - |
| battle-ranged-mounted-doctrine-test.cjs | nie uruchomiono | rc=0 | - |
| battle-retreat-limit-browser-test.cjs | nie uruchomiono | rc=0 | - |
| battle-retreat-limit-test.cjs | nie uruchomiono | rc=0 | - |
| battle-roster-test.cjs | nie uruchomiono | rc=0 | - |
| battle-routed-pursued-destroyed-test.cjs | nie uruchomiono | rc=0 | - |
| battle-save-disabled-live-test.cjs | nie uruchomiono | rc=0 | - |
| battle-save-disabled-test.cjs | nie uruchomiono | rc=0 | - |
| battle-side-colors-3d-live-test.cjs | rc=124 | rc=124 | - |
| battle-side-colors-3d-test.cjs | nie uruchomiono | rc=0 | - |
| battle-siege-machines-walls-mutation-test.cjs | nie uruchomiono | rc=0 | - |
| battle-siege-machines-walls-test.cjs | nie uruchomiono | rc=0 | - |
| battle-siege-nearby-units-join-test.cjs | nie uruchomiono | rc=0 | - |
| battle-skip-equals-auto-resolve-test.cjs | rc=124 | rc=124 | rc=0 |
| battle-skip-siege-parity-live-test.cjs | rc=124 | rc=124 | - |
| battle-skip-siege-parity-test.cjs | nie uruchomiono | rc=0 | - |
| battle-standoff-two-warriors-test.cjs | nie uruchomiono | rc=0 | - |
| battle-summary-annihilation-test.cjs | nie uruchomiono | rc=0 | - |
| battle-summary-test.cjs | nie uruchomiono | rc=0 | - |
| battle-tempo-minimap-brand-test.cjs | nie uruchomiono | rc=0 | - |
| battle-undeployed-units-test.cjs | nie uruchomiono | rc=0 | - |
