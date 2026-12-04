STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-EXEC-TEST-TECHNOTICE-GATE-COVERAGE-Q1
GOAL: asercja exec-testu blokady końca tury przy otwartej karcie technologii; mutacja M3 czerwieni test.
ZMIANY/COMMIT: kandydat b5c152d45ee13c435d98f8f69d9b922b947ba069; potomek bazy 50a63036 (merge-base --is-ancestor: TAK). git diff --stat: 3 pliki, +72/-2: gra/tools/endturn-battle-deadlock-exec-test.cjs (+6/-2, odporność needle M8), runs/.../10-operator-claude.md, runs/.../30-obrona-claude.md. Allowlista zachowana; gra/src i gra/data bez zmian.
TESTY (własne, na b5c152d45, gra/ npm ci):
- exec-test końca tury: 54 pass, 0 fail, EXIT 0.
- M3b (usunięta linia main.ts:44153 w healStuck, tymczasowo, przywrócona): 52 pass, 2 fail (FAIL [J], FAIL [J2]); [F-M8] ok; brak wyjątku harnessu.
- tsc --noEmit: EXIT 0. logic-test 213/213. tech-tree 20/0. research 33/0 ALL GREEN. ai-unit-replace-same-rules 45/0 (dispatch zakładał 21; liczba z surowego wyjścia). combat 6/6. unit-power-test 6/0.
- Grep: isTechDiscoveryNoticeOpen w main.ts tylko :36116, :44057 (hint), :44153 (healStuck), :51224; canPlayerInitiateEndTurn (od :43962) NIE zawiera bramki karty technologii. Mutacja M3 nie istnieje; scenariusz [L] byłby czerwony na bazie.
OCENA ZARZUTÓW: (1) harness M3b: NAPRAW wykonana w obronie, zweryfikowana (brak wyjątku) -> zamknięty. (2) scenariusz dla bramki healStuck: obrona trafnie odrzuca, J/J2 już ją pokrywają (czerwone po M3b, zmierzone) -> ODDAL. (3) brak surowego wyjścia: uzupełnione tu i w obronie -> ODDAL.
BLOKADY: kryterium binarne (>=56/0, czerwień po M3) niespełnione z powodu rozbieżności założenia z kodem gry: canPlayerInitiateEndTurn/advanceSeat nie blokuje końca tury przy otwartej karcie technologii (blokada tylko w warstwie DOM; skrót klawiaturowy ją omija). Kandydat BŁĄD-GRY; decyzja o zamierzeniu należy do właściciela (ABC). Część testowa (odporność harnessu + pokrycie healStuck przez J) jest poprawna i bezpieczna.
RUNDY: 2/5 (FC po rundzie 2).
NASTĘPNY KROK: orkiestrator: (a) zintegrować b5c152d45 jako domknięcie części testowej (tests-only) i założyć temat BŁĄD-GRY "koniec tury skrótem przy otwartej karcie technologii" z [L]; albo (b) zamknąć jako NIE_DOTYCZY z uwagą o DOM. Pytanie do właściciela (język gry): czy po odkryciu technologii gracz ma móc zakończyć turę klawiszem, zanim zamknie kartę?
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- BLOCK dotyczy kryterium z dispatchu (zależnego od decyzji o grze), nie jakości kandydata: kod testu jest poprawny i może być zintegrowany jako tests-only.
