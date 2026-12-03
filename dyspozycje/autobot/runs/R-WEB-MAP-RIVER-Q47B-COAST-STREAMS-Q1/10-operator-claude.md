# 10-operator-claude (runda 5/5) — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1

STATUS: W TOKU (raport wczesny; uzupełniany kolejnymi commitami)
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
BAZA/KANDYDAT: 46aac1e4a7308346cbcd637dc339688185329a92

## Wyniki wczesne

### (3) Pangea nieregularna — baza 4aadd3f01 vs kandydat (5 seedów, standardowy 168x120, rivers medium)
Runner: gra/tools/river-network-sections.cjs (sekcja pangea). Metryki kształtu (masy, dominująca, bboxFill, coast/sqrtA) są IDENTYCZNE na bazie i kandydacie dla wszystkich 5 seedów:
seed 42: bboxFill 0,883, coast 4,130 FAIL; 123: 0,881 / 4,219 FAIL; 777: 0,876 / 4,122 FAIL; 7: 0,866 / 4,488 OK; 2026: 0,874 / 4,148 FAIL.
WNIOSEK: FAIL 4/5 seedów jest PRZEDISTNIEJĄCY (baza 4aadd3f01 daje ten sam wynik), NIE regresja kandydata (rzeki nie zmieniają terenu lądu). Próg bboxFill<0,87 / coast>3,72 niezmieniony.

### (1) Asercja regresyjna G w river-coast-streams-q47b-test.cjs
Dodana: 0 sierot na 3 mapach 168x120 z B (kontynenty s42, ziemia s7, pangea s7; rivers medium) + G0 (>=1 krótka rzeka B na lądzie 57+). Wynik zielony: 12 pass / 0 fail (sieroty 0/0/0; krótkie 57+: 47/22/9).
