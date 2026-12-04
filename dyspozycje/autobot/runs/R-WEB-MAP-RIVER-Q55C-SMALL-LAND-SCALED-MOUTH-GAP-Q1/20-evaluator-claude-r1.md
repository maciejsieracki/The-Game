# 20-evaluator-claude — R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1
GOAL: (a) odstęp ujść zależny od wielkości lądu, 7 dla dużych; (b) pełny układ rzek na większych małych lądach.
ZMIANY-COMMIT: oceniany kandydat 9f0115ad03b14de01bb4a473d870c498b0839ae3 (baza 839d7e7de). Allowlista (git diff --name-only): 10-matrix-raw.jsonl, 10-operator-claude.md (runs/<ID>), gra/src/map/gen-helpers.ts, gra/src/map/riverGenSwitch.ts, gra/tools/river-mouth-gap-scaled-test.cjs, gra/tools/river-q55c-measure.cjs. Wszystko w allowliście; brak gra/data, WERSJE.md, gra-robocza, rust-port. Brak osłabionych testów (istniejące testy rzek nietknięte; zmieniono tylko 5 miejsc stałego limitu 7 w generatorze).

TESTY (własny przebieg Evaluatora, npm ci --ignore-scripts, node 22):
- tsc --noEmit: 0 błędów.
- logic 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0.
- river-mouth-gap-scaled-test: 9 pass / 0 fail (B1: 0 łamań z 81 lądów 8..56; INFO lądy 57+ >7: 0).
- river-coast-streams-q47b-test 12/0; river-mouth-gap-enforce-test 4/0; river-sea-buffer-test 9/0.
- MUTACJA własna (czerwień): w gen-helpers.ts wszystkie 5 wywołań maxMouthGapForLandSize w generatorze podmienione na stały mainRiverCoastMouthMaxGapForDims (7) -> river-mouth-gap-scaled-test: B1 FAIL "łamań: 19 z 81", WYNIK 8 pass / 1 fail. Po przywróceniu pliku zielono. Test dowodowy jest czuły na generator (red-first Operatora brakował, tu uzupełniony).
- NIE ZMIERZONO: map-gen-regression-test (wolny), pomiar czasu vs r5 na tej samej maszynie, powtórzenie macierzy pomiarów Operatora.

ZARZUTY
1. (cel b niespełniony) riverGenSwitch.ts + 10-operator-claude.md §WYNIK(b): pełny układ rzek na małych lądach NIE wprowadzony; zmierzone T8..T40 = 0/0/0 główne/średnie/dopływy, bo blokuje go bilans 1:4:16 (enforceRiverTreeParentRatio), nie próg. Kryterium binarne dispatchu (próg zdefiniowany z uzasadnieniem) niespełnione; Operator słusznie zwrócił DECISION_REQUIRED (zmiana reguły gry), ale połowa GOAL czeka na rundę 2 po decyzji właściciela.
2. (martwy kod w produkcji) riverGenSwitch.ts: setRiverTreeMinMassOverride/riverTreeMinMass z domyślnym 57 — override używany tylko przez narzędzie pomiarowe; zachowanie gry bez zmian (próg 57 w generateRiverTree). Do decyzji, czy zostawić, jeśli (b) pójdzie inną drogą.
3. (zakres testu) river-mouth-gap-scaled-test.cjs B1 asertuje tylko lądy 8..56; dla 57+ "<=7" jest tylko INFO, a dispatch żądał "dla dużych <=7". Pokrywa to osobno river-mouth-gap-enforce-test (stały 7, 4/0) — luka częściowa, nie regresja.
4. (interpretacja "proporcjonalnie") gen-helpers.ts maxMouthGapForLandSize: wzór round(7·√(size/57)), nie liniowy; właściciel napisał "proporcjonalnie do wielkości lądu". Operator uzasadnił √ i wymienił wzór w założeniach, ale nie zaznaczył jawnie odejścia od dosłownej liniowości (liniowo: ląd 8 -> 1, min 2). Do potwierdzenia przez właściciela. Skutek: ląd 8 -> 3, 20 -> 4, 40 -> 6.
5. (pomiary niekompletne) 10-operator-claude.md: brak pomiaru czasu vs r5 (+15%), brak "Ziemi" 168x120 w tabeli baza/r5/nowa, LEG tylko na ziarnie 42, wyspy r5 z FAKTY.md, nie z własnego biegu; Operator oznaczył NIE ZMIERZONO uczciwie.
6. (kosmetyka) gen-helpers.ts ok. l.11943: osierocony komentarz "/** Minimalna masa lądu (heksy), na której zakładamy drzewo. */" nad komentarzem o progu (stała usunięta).

BLOKADY: brak techniczny.
RUNDY: ocena rundy 1/5 Operatora; Evaluator r1.
NASTĘPNY KROK: Obrona -> Final Control. Część (a) gotowa do integracji po FC (kandydat na 839d7e7de; konflikt z SEED1ND/RIVSLOW/RIVQ56A w gen-helpers.ts rozwiązuje orkiestrator). Część (b) wymaga decyzji właściciela (ABC) i rundy 2.
UWAGI-DLA-ORKIESTRATORA: pytanie do właściciela o (b): słabszy bilans drzewa dla małych lądów vs tryb legacy dla lądów poniżej progu vs tylko krótkie rzeki.
DEPLOY/PUSH: NIE WYKONANO
