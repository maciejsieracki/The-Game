# 20-evaluator-claude — R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (Evaluator, runda 1/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A — dokładać krótkie rzeki do morza na dużych lądach, aż pokrycie wnętrz wróci do dawnego poziomu (>5 pól ≤4%, średnia ≤1,6) przy limicie odstępu ujść 7.
ZMIANY-COMMIT: oceniany kandydat 67121a7f7 (baza 21dcf8f42). Allowlista OK: gen-helpers.ts, river-interior-coverage-measure.cjs, river-interior-coverage-test.cjs, 10-operator-claude.md (4 pliki, wszystkie w allowliście). Brak osłabionych istniejących testów (żaden istniejący test nie zmieniony). Brak zmian logiki gry poza zakresem (faza pokrycia tylko dla mas 57+; refaktor commitShortStream zachowuje logikę).

TESTY (odtworzone samodzielnie, detached 67121a7f7, surowe wyjście):
- npx tsc --noEmit: exit 0.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6 pass/0 fail.
- river-mouth-gap-scaled 10/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 12/0; river-sea-buffer 9/0; river-tree-proportion 88/0.
- river-interior-coverage-test: 13 pass / 6 fail (odtworzone identycznie jak u Operatora): FAIL B2 kontynenty 777 (1,992); FAIL B2 ziemia 42 (1,898); FAIL B1 ziemia 7 (12,67%); FAIL B2 ziemia 7 (2,57); FAIL B1 ziemia 777 (14,29%); FAIL B2 ziemia 777 (2,637). A (0 łamań) 3/3 na Ziemi i zielone na Kontynentach; C determinizm PASS.
- Własna mutacja dowodowa: nie była potrzebna do wykazania czułości — test jest czerwony na kandydacie; czerwony→zielony NIE osiągnięty, więc dowód nietautologiczności nie ma czego chronić.

ZARZUTY:
1. gra/tools/river-interior-coverage-test.cjs (B1/B2, ziemia 7/777 i 42, kontynenty 777): kryterium binarne (c) dispatchu niespełnione — test dowodowy czerwony (6 z 19 asercji), cel pokrycia (≤4% lądu >5 pól, średnia ≤1,6) NIE osiągnięty na „Ziemi” dla żadnego z 3 ziaren (3,96–14,29%; średnia 1,90–2,64) ani na Kontynentach 777 (śr. 1,99). Dowód: powyższe surowe wyjście.
2. gra/src/map/gen-helpers.ts (pętla pokrycia po `isLargeMass`, `RIVER_INTERIOR_EXTRA_ROUNDS=24`, `commitShortStream`): GOAL niespełniony — na Ziemi faza dokłada tylko 1–3 rzeki (Ziemia 7: 102→103 ścieżek, >5 pól 12,67%→12,67%). Przyczyna nie zdiagnozowana (Operator: „NIE ZMIERZONO”); zachowany limit długości 8 i zakaz drzew głównych (treeHalo) blokują dojście do wnętrz; pętla kończy się `if (!placedHere) break`.
3. 10-operator-claude.md / kryterium (b): brak uczciwego pomiaru czasu generowania na Ziemi (≤ +25% mediany) — „NIE ZMIERZONO”; dla Kontynentów tylko 2 przeplatane pary. Pomiar rivers=medium nie wykonany (dispatch: high i medium).
4. Raport Operatora: bramki (logic itd.) zadeklarowane „NIE ZMIERZONO” — sam je zmierzyłem (zielone), więc brak jest tylko po stronie raportu; test tematu (river-interior-coverage-test.cjs) obejmuje tylko kontynenty i ziemię na rivers=high, bez „wysp” i bez medium, mimo że dispatch je wymienia w pomiarach.
5. Dispatch punkt (4): kryterium (b) tabela baza vs nowa nie zawiera liczby pól wody ani czasu fazy riversFill dla żadnego wiersza (brak kolumn).

UWAGI-DLA-ORKIESTRATORA: Operator słusznie zwrócił DECISION_REQUIRED (zmiana długości krótkich rzek / dopuszczenie wejścia na pola drzew głównych / cel częściowy). Pytanie do właściciela wg ZASAD ABC i turnieju C-018 — do redakcji przez orkiestratora; ten Evaluator tylko wskazuje, że bez takiej decyzji kod nie osiągnie celu. Kandydat nie szkodzi (0 łamań limitu ujść, istniejące testy rzek zielone, determinizm OK) i poprawia Kontynenty 42/7 oraz Wyspy.

RUNDY: 1/5
NASTĘPNY KROK: Final Control / orkiestrator — decyzja właściciela (wariant dla Ziemi), potem runda 2 Operatora.
DEPLOY-PUSH: NIE WYKONANO
