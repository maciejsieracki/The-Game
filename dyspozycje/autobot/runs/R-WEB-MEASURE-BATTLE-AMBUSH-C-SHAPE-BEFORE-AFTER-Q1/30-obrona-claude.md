STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1
GOAL: zmierzyć, jak strefa rozstawienia zastawiającego w kształcie C (kandydat ed46bfefe) zmienia bitwę z zasadzki względem bazy 1a571aee1; wynik: pomiar wykonany kompletnie (64/64), ale wpływ samej strefy C NIE został wykazany (patrz niżej).

ODPOWIEDZI NA ZARZUTY:
1. Brak pomiaru bazy — PRZYJMUJĘ. Uzupełniono: pomiary/base-ambush.json, 32/32 zapytań, 0 błędów.
2. Niepełne kandydat (15/32) — PRZYJMUJĘ. Uzupełniono: pomiary/cand-ambush.json, 32/32. Ziarna 1–8 w obu składach, amb=def i amb=none.
3. Blokada „2–2,5 h” sprzeczna z danymi — PRZYJMUJĘ. Zmierzony czas ścienny jednej bitwy: baza 3,9–11,6 s, kandydat 3,0–9,2 s. Całe 64 bitwy zmieściły się w jednej rundzie.
4. Para nie izolowana — PRZYJMUJĘ (ujawnione). 1a571aee1 nie jest przodkiem ed46bfefe (wspólny przodek 886a4736a); gra/src różni się o 11 plików, +511/−67, w tym battleScene.ts +474. Wynik NIE jest czystym efektem strefy C. Brak kontroli „baza z C” — nie zrobiono (poza zakresem tej rundy, NIE ZMIERZONO).
5. Rozstawienie C nie zweryfikowane — PRZYJMUJĘ, i wynik jest istotny: start[] (side,q,r) jest IDENTYCZNY w bazie i kandydacie dla wszystkich 32 zapytań (0 różnic). Zatem w tym harnessie strefa rozstawienia zastawiającego nie zmienia pozycji startowych. Nie wykazano, że AI-zastawiający rozstawia się w C; geometria na kratkach NIE ZWERYFIKOWANA. Minimalna odległość startowa (minGap) w agregacji: A 5 vs 5 (amb=def), B 4 vs 4.
6. Brak K1-harness.md, tabeli K4, wniosku — PRZYJMUJĘ. Dodano: K1-harness.md, tabela K4 poniżej, wniosek poniżej.

TABELA K4 (n=8 ziaren, amb=def = zasadzka; amb=none = bez fazy rozstawienia):
| scenariusz | tryb | drzewo | med. rund [min–max] | wygrywa zastawiający | wygrywa zaskoczony | nierozstrzygnięte | śr. ocalali zastaw./zask. |
|---|---|---|---|---|---|---|---|
| A piechota vs piechota | amb=def | baza | 17 [14–21] | 6 | 2 | 0 | 7,13 / 2,25 |
| A piechota vs piechota | amb=def | kandydat | 15,5 [13–17] | 8 | 0 | 0 | 11,38 / 0,00 |
| A piechota vs piechota | amb=none | baza | 18,5 [14–20] | 3 | 5 | 0 | 3,00 / 5,25 |
| A piechota vs piechota | amb=none | kandydat | 15 [11–17] | 3 | 4 | 1 | 5,25 / 6,13 |
| B konnica+łuk vs piechota | amb=def | baza | 5 [5–5] | 8 | 0 | 0 | 13,75 / 0,00 |
| B konnica+łuk vs piechota | amb=def | kandydat | 6 [4–8] | 8 | 0 | 0 | 13,75 / 0,00 |
| B konnica+łuk vs piechota | amb=none | baza | 5 [4–7] | 8 | 0 | 0 | 8,13 / 0,00 |
| B konnica+łuk vs piechota | amb=none | kandydat | 6 [4–6] | 8 | 0 | 0 | 7,38 / 0,00 |

Źródło: pomiary/ambush-summary.json (agg-ambush.cjs). Surowe dane: pomiary/base-ambush.json, pomiary/cand-ambush.json. Pozycje startowe identyczne w 32/32 par.

WNIOSEK W JĘZYKU GRY (ostrożny):
- W scenariuszu piechota przeciw piechocie zasadzka po zmianie wygląda na nieco skuteczniejszą w tych ośmiu ziarnach: zastawiający wygrał 8 z 8 zamiast 6 z 8, a zaskoczony obrońca nie wygrał ani razu zamiast dwa razy; zastawiający kończy z większą liczbą ocalałych (11,4 vs 7,1). Różnica liczby wygranych przy n=8 nie jest statystycznie istotna (test Fishera p ok. 0,47), a pozycje startowe są identyczne — więc obserwowana różnica NIE jest dowodem działania strefy C; może wynikać z 11 innych zmienionych plików (battleScene.ts +474).
- W scenariuszu konnica+łucznicy wynik jest identyczny w bazie i kandydacie (zastawiający wygrywa 8/8, zaskoczony 0/8); różnica median rund 5 vs 6 mieści się w rozrzucie.
- Gracz może zauważyć, że zasadzka działa, ale tego pomiar tej rundy NIE rozstrzyga w kwestii kształtu C.

NIE ZMIERZONO: geometria C na kratkach (ambushCShapeAllowed); skutek strefy C przy izolowanej parze (kontrola baza + sama strefa C); poziom trudności i suwaki inne niż maksimum; liczba ziaren >8.

ZMIANY/COMMIT: wyłącznie dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1/ (K1-harness.md, 30-obrona-claude.md, pomiary/base-ambush.json, pomiary/cand-ambush.json, pomiary/ambush-summary.json). Kod gry nietknięty.
TESTY: 64/64 bitew zakończone (finished=true), 0 błędów strony, 0 błędów wykonania; pozycje startowe 32/32 identyczne; agregacja agg-ambush.cjs bez błędów.
BLOKADY: geometria C nie zweryfikowana (kontrola kratek); para nieizolowana (11 plików gra/src); brak kontroli „baza + sama strefa C”.
RUNDY: 2/5 (runda obrony po r1 Operatora).
NASTĘPNY KROK: Evaluator/FC: ocenić, czy wniosek o zasadzce jest dopuszczalny przy identycznych pozycjach; kolejny temat ma być izolowany (baza z samą strefą C) i z kontrolą kratek.
DEPLOY/PUSH: NIE WYKONANO
