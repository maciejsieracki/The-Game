STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1
GOAL: niezalezna ocena kandydata 885096e5a (merge 4c22b3204 = main 269880848 + 502f6108b + raport Operatora r1 BLOCK); baza 2698808482daa1ed4381ff1feb2965320bacafce.
ZMIANY/COMMIT: allowlista OK: diff 269880848..885096e5a w gra/ = gen-helpers.ts, map-gen-hash-identity-test.cjs, river-interior-coverage-test.cjs, river-level-density-test.cjs (dokladnie 4 pliki kandydata); reszta to raporty runs/ rzek i raport Operatora. is-ancestor OK dla bazy i 502f6108b. Zmian poza zakresem nie znaleziono.
TESTY (wlasny przebieg Evaluatora, surowe wyjscie):
- tsc --noEmit: EXIT=2, 13 bledow TS7006, wszystkie w newGameFlow.ts (jak na main wg Operatora; nie regresja, ale bramka czerwona).
- map-gen-hash-identity-test: 20/20 OK, HASH-IDENTITY: PASS, EXIT=0.
- river-level-density-test: 231 pass / 0 fail. river-always-created 15/0. river-sea-buffer 9/0. river-mouth-gap-enforce 4/0. medium-river 29/0. river-interior-coverage 99/0. map-lakes-no-ships 40/0. naval-water-access-gate 40/0.
- map-lakes-end-test: kandydat EXIT=1, 22 PASS / 3 FAIL (rzeki: liczba hexow 3725 vs baza 3287; sciezek 626 vs 497; hash b5d4a2e3 vs f43965fd). Baza 2698808482 (osobny worktree): 25 PASS / 0 FAIL. NOWA CZERWIEN potwierdzona.
- Mutacja wlasna: zakomentowanie obu wywolan clearUnreachedRiverFlags (gen-helpers.ts l.9158 i l.13681): river-level-density-test nadal 231/0, river-interior-coverage-test nadal 99/0 (path-adjacency i best-effort przekroczyly moj limit czasu, bez wyniku). Mutacja przezyla.
- Nie odtworzone przeze mnie (limit czasu/zasobow): logic/tech-tree/research/unit-replace/combat, map-gen-regression, river-tree-proportion, world-detail-coast-river, river-grid-coverage, newgame-defaults, units-battle-rules-data, vite build, pomiar czasu. Wyniki Operatora dla nich przyjete tylko jako deklaracje.
ZARZUTY:
1. map-lakes-end-test czerwony na kandydacie (3 FAIL na pinach BASE_RIVER), zielony na bazie; kryterium dispatchu "komplet bramek zielony poza znana czerwienia identyczna jak na main" niespelnione. Wymaga decyzji orkiestratora (odswiezenie pinow w osobnym temacie vs zatrzymanie).
2. Pomiar czasu Pangea 168x120 Normalnie 3+3: NIE ZMIERZONO (dispatch zakazuje konczyc bez pomiaru lub jawnego NIE ZMIERZONO; jawnie oznaczone, ale kryterium kompletu niespelnione).
3. world-detail-coast-river-test bez wyniku (EXIT=124) na scaleniu i bazie; porownanie ze znana czerwienia 48 nie wykonane.
4. tsc --noEmit czerwony (13 bledow newGameFlow.ts); dispatch wymaga tsc, a kryterium nie dopuszcza go wprost jako znanej czerwieni.
5. Testy dowodowe nie lapia mutacji: wylaczenie clearUnreachedRiverFlags przechodzi river-level-density-test (231/0) i river-interior-coverage-test (99/0); deklarowana naprawa rzek-sierot po tej stronie nie jest udowodniona testem.
6. newgame-defaults-test czerwony na main i scaleniu (pre-existing, strict mode '.adv-lbl'); nie regresja, odnotowane.
UWAGI: origin/main poszedl dalej (e00795434) wzgledem bazy 269880848; przed integracja potrzebny re-merge i re-weryfikacja. Nie osłabiono testow; odswiezenie hashy w hash-identity bylo czescia kandydata rzek (20/20 zielone).
BLOKADY: zarzuty 1-4.
RUNDY: Evaluator dla rundy 1/5.
NASTEPNY KROK: Operator r2 po decyzji o pinach map-lakes-end; dluzszy przebieg world-detail i pomiar czasu; re-merge na aktualny main.
DEPLOY/PUSH: NIE WYKONANO
