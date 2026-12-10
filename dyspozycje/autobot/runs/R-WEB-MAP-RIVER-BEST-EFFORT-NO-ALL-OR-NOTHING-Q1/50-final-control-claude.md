STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: znieść zasadę "wszystko albo nic" w generatorze rzek (cele parametrów bez zmian, najlepszy osiągalny wynik, hierarchia ujść, <=3 próby)
ZMIANY/COMMIT: kandydat eda60c5fc; baza 3f5cbc0a1 jest jego przodkiem (merge-base --is-ancestor = tak). Poza runs/** zmienione tylko gra/src/map/gen-helpers.ts, gra/tools/river-best-effort-no-all-or-nothing-test.cjs, gra/tools/river-tree-proportion-test.cjs (wszystkie w allowliście). gra/tools/medium-river-test.cjs nie występuje w git diff (przywrócony do bazy, zarzut 2 usunięty).
TESTY (surowe, własny przebieg na eda60c5fc, sekwencyjnie, load ok. 1):
  - tsc --noEmit: exit 0
  - logic-test 213 (ostatnia linia PASS), tech-tree 20/0, research 33/0, unit-replace OK, combat OK, unit-power 6/0
  - river-best-effort-no-all-or-nothing: 23 pass / 0 fail
  - river-sea-buffer: 8 pass / 1 fail
  - river-mouth-gap-enforce: 3 pass / 1 fail (kontynenty s42: złe masy 14, worst 20)
  - river-interior-coverage: 19 pass / 79 fail
  - NIE_ZMIERZONO: map-gen-regression, river-grid-coverage, river-tree-proportion --quick, medium-river-test; baza interior 98/0 przyjęta z dispatchu i Evaluatora, nie odtworzona.
OCENA ZARZUTÓW:
  1 interior: NAPRAW. Wariant z r4 (97/1) został w obronie usunięty, ale obecnie interior = 19/79 wobec bazy 98/0 (potwierdzone własnym przebiegiem). Pass->fail jest twardym FAIL wg dispatchu r4, a skala jest większa niż w zarzucie.
  2 allowlista medium-river-test: ODDAL (naprawione).
  3 osłabione asercje medium: ODDAL co do osłabiania (przywrócone). Obrona podaje 31/7 wobec bazy; nie mierzyłem, wchodzi do blokady nr 1.
  4 short->sea bez ECHO: ODDAL (wariant usunięty), ale ceną są regresje sea-buffer, mouth-gap i interior.
  5 test hierarchii vs mutacja M1: ODDAL (sekcja 11 dodana, 23/0 potwierdzone).
BLOKADY:
  - interior-coverage: 98/0 -> 19/79.
  - river-sea-buffer 8/1 i river-mouth-gap-enforce 3/1; dispatch r4 wymagał 9/0 i 4/0 (zadanie 1 r4 niewykonane).
  - river-tree-proportion --quick 49/7 wg obrony (wymagany zielony).
  - Brak decyzji właściciela (DECISION_REQUIRED 1-4 z raportu Operatora); bez niej kod nie przejdzie bramek.
RUNDY: 4/5; werdykt FC r4 = FAIL
NASTĘPNY KROK: orkiestrator zadaje ABC właścicielowi (krótki ciek do morza A/B/C; minimalna długość średniej i 3 hex suchego lądu vs 2 hex; limit 1,35x przy DUŻO; przepisanie asercji proportion), potem runda 5/5. Nie deployować kandydata.
DEPLOY/PUSH: NIE WYKONANO
