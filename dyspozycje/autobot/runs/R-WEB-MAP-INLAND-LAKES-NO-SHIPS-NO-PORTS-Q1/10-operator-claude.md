# R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 — Operator, runda 2/5 (Claude)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro (woda zamknięta w lądzie) daje słodką wodę, ale NIE jest morzem: bez portu, statków, łodzi rybackich i rajdów morskich (Q131=C). Runda 2 domyka zaokrętowanie, szlak morski handlu, rajdy i szlak wojny AI.
BAZA: ad3dc40fd (origin/main, refs/keep/LAKES5-r1-cand)

## ZMIANY / COMMIT
- 6308a164e (kod + testy): gra/src/game/embarkation.ts, gra/src/game/trade-routes.ts, gra/src/game/barbarians.ts, gra/src/game/warAllInCapital.ts, gra/src/main.ts, gra/tools/map-lakes-no-ships-test.cjs
- 75fc7c178 (inwentaryzacja): runs/R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1/inwentaryzacja.md (pkt 15–21)
- Zmiany w kodzie:
  - embarkation.ts: `moveCostFnFor(..., lake?)` daje Infinity na heksach jeziora; nowy `openSeaEmbarkMoveCost(map)`; `applyEmbarkStateAfterMove` nie zaokrętowuje na jeziorze; `nearestFreeWaterHex` wybiera tylko morze otwarte.
  - main.ts `moveCostFnForUnit` przekazuje `getLakeHexSet(map)`.
  - trade-routes.ts: szlak morski (BFS, komponenty, sąsiedzi wejścia) pomija jezioro (`seaPassableFor(map)`).
  - barbarians.ts: 3× `firstStep` używa `openSeaEmbarkMoveCost(map)`.
  - warAllInCapital.ts: `distanceField` i `navMoveCost` nie wchodzą na jezioro.
- Nie zmieniano: gra/data, generatora map, wzorców map-gen-hash-identity.

## TESTY
- Inwentaryzacja: zrobiona (pkt 15–21 w inwentaryzacja.md). Pkt 20 (auto-improvements) NIE DOTYCZY: to liczenie heksów terytorium, nie gate żeglugi.
- map-lakes-no-ships-test.cjs: 30 pass / 0 fail na kandydacie (sekcje A–I z r1 + nowe J–N: zaokrętowanie, stan po ruchu, powrót rajdów, openSeaEmbarkMoveCost, szlak handlu morskiego; każda z kontrolą pozytywną dla morza).
  - BAZA ad3dc40fd: 5 FAIL w nowych sekcjach (czerwono) — potwierdzone.
  - MUTACJA (usunięty zakaz jeziora w moveCostFnFor): 1 FAIL — wykrywa.
- tsc --noEmit: 0 błędów.
- Bramki zielone (rc=0): logic-test (PASS), tech-tree-test 20/0, research-test 33/0, unit-replace-test (PASS), combat-test (PASS), map-lakes-end-test 25/0, freshwater-access-test 37/0, river-sea-buffer-test 9/0, naval-water-access-gate-test 40/0, water-access-port-vs-mill-test ALL PASS, fishing-boats-666-test 26/0, trade-sea-bonus-requires-port-test 30/0, barbarians-test 213/0.
- Brak pliku `units-battle-rules-data-test.cjs` w gra/tools — pominięty (nie istnieje w tej bazie).
- world-density-test: 30 pass / 1 FAIL „rzeki sum (≥5%)” — ZNANA czerwień sprzed zmiany (zgodnie z dispatchem, nie naprawiana).
- map-gen-hash-identity-test: FAIL 17 / OK 3 na kandydacie. TEN SAM wynik na bazie ad3dc40fd (FAIL 17 / OK 3). Skróty map są IDENTYCZNE między bazą a kandydatem (diff 20/20 linii) — zmiana nie dotyka generatora. Czerwień jest PRZEDISTNIEJĄCA na bazie; wzorców NIE odświeżano (nie ma powodu: mapy się nie zmieniły).
- vite build --outDir /home/user/vb-lakes5-build (poza repo): OK, rc=0.
- NIE ZMIERZONO: zachowania w przeglądarce/UI; ruchu statków osobnym testem (pkt 15d — jezioro niepołączone z oceanem, wniosek z topologii); zachowania AI w pełnej grze (pkt 21); pełnej partii z rajdami na jeziorze.

## BLOKADY
- Brak blokad technicznych. Decyzje gry: nie zgłaszam DECISION_REQUIRED — Q131=C rozstrzyga, że jezioro nie jest żeglowne; przyjęto zakaz zaokrętowania i szlaku morskiego na jeziorze.
- Znana czerwień: world-density „rzeki sum” (przedistniejąca) i hash-identity 17 FAIL (przedistniejąca na bazie).

## RUNDY
2/5. Runda 1: FC PASS-WITH-NOTES (kod: freshwater.ts isOpenSeaHex, barbarians.ts, main.ts, improvement-build.ts, hexContextTooltip.ts).

## UWAGI-DLA-ORKIESTRATORA
- Pkt 21 (AI): w ai.ts nie ma osobnej logiki „nadmorskiej” (grep: brak isCoastal/naval). Ruch AI morski idzie przez moveCostFnForUnit i warAllInCapital — obie ścieżki są już lake-aware. Brak testu zachowania AI w pełnej grze — do osobnego tematu, jeśli właściciel chce pewności.
- Galera (statek): nie może się zaokrętować i startuje tylko z portu (bramka pkt 6); jezioro nie ma połączenia wodnego z oceanem, więc szlak statku go nie obejmie. Test ruchu statku nie został napisany.
- Hash-identity: czerwień 17 przedistniejąca na bazie ad3dc40fd; osobny temat diagnostyczny (ref-hashe nie pasują do środowiska), nie w zakresie tego tematu.

## NASTĘPNY KROK
FC (Sonnet) na commitach 6308a164e i 75fc7c178 — sprawdzić zgodność z inwentaryzacją i wynikami; pozycja AI (pkt 21) jako PASS-WITH-NOTES, jeśli FC uzna test ruchu statku za zbędny.

DEPLOY/PUSH: NIE WYKONANO
