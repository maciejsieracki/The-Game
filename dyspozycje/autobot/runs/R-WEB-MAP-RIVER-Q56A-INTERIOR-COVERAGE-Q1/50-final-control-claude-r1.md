STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1
GOAL: Q56=A: dokładać krótkie rzeki do morza na dużych lądach, aż pokrycie wnętrz wróci do dawnego poziomu (>5 pól <=4%, średnia <=1,6), przy limicie ujść 7.
ZMIANY/COMMIT: kandydat 4fea4b076e6c5c37470452ae634435ac8a5716d3; merge-base --is-ancestor 21dcf8f42 -> TAK. git diff --stat vs 21dcf8f42: 5 plików (+543/-35): gen-helpers.ts, river-interior-coverage-measure.cjs, river-interior-coverage-test.cjs, 10-operator-claude.md, 30-obrona-claude.md. Allowlista zachowana (brak zmian w gra/data, WERSJE.md, innych gra/src). Kod gry w obronie bez zmian.
TESTY (własne, surowe wyjście, kandydat 4fea4b076):
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0
- river-mouth-gap-scaled 10/0; river-mouth-gap-enforce 4/0; river-coast-streams-q47b 12/0; river-sea-buffer 9/0
- river-tree-proportion: NIE DOCZEKANO wyniku w czasie rundy (maszyna mocno obciążona); wynik Obrony 88/0 niezweryfikowany przeze mnie
- river-interior-coverage-test (test dowodowy): 13 pass / 6 fail — ODTWORZONE.
  FAIL B2 kont.777 1,992; FAIL B2 ziemia 42 1,898 (B1 3,96% pass); FAIL B1 ziemia 7 12,67% + B2 2,57; FAIL B1 ziemia 777 14,29% + B2 2,637.
  PASS: A (0 łamań limitu ujść) wszędzie; C determinizm; kont. 42 i 7 oba progi.
Poziomy: rivers=high (maksimum wg testu), udział lądu 0,3.
OCENA ZARZUTÓW:
1 (test czerwony, cel nieosiągnięty) — NAPRAW: kryterium (c) wymaga zielonego testu; jest czerwony na Ziemi i kont. 777. Obrona słusznie uznała to za nienaprawialne bez decyzji o zmianie zasad, ale to NIE zmienia faktu niespełnienia kryterium binarnego.
2 (brak dojścia na Ziemi, przyczyna niezdiagnozowana) — NAPRAW: Operator/Obrona nie ustaliły, czy blokuje limit długości 8 / treeHalo; to praca diagnostyczna, nie decyzja właściciela. Dopiero po diagnozie wiadomo, czy potrzebna decyzja (np. luzowanie limitu długości).
3 (brak pomiaru czasu <=+25% i rivers=medium) — NAPRAW: kryterium (b) niespełnione; wymagany pomiar na maszynie nieobciążonej.
4 (wyspy/medium bez asercji) — ODDAL (uwaga): bramki ogólne zmierzone zielone; uzupełnić przy rundzie 3.
5 (tabela bez pól wody i czasu riversFill) — ODDAL (uwaga), uzupełnić razem z pomiarem z pkt 3.
WERDYKT: FAIL. Kryteria binarne (b) i (c) niespełnione; (a),(d),(e) spełnione (0 łamań limitu ujść, narzędzie i raport są). Regresji w bramkach referencyjnych brak.
BLOKADY: (1) cel pokrycia na Ziemi/kont. 777 nieosiągnięty; (2) przyczyna niezdiagnozowana; (3) czas generowania i medium NIE ZMIERZONO.
RUNDY: FC po rundzie 2/5.
NASTĘPNY KROK: runda 3/5 do TEGO SAMEGO ID (Operator): najpierw diagnoza, dlaczego pętla pokrycia dokłada 1-3 rzeki na Ziemi (limit długości 8, treeHalo, zapamiętane nieudane próby); jeśli cel wymaga poluzowania zasad rzeki (np. dłuższe krótkie rzeki) — wtedy DECISION_REQUIRED z jednym zdaniem konfliktu per wariant dla orkiestratora; pomiar czasu na nieobciążonej maszynie, medium i wyspy. Nie integrować.
UWAGI-DLA-ORKIESTRATORA: worktree FC nie miał node_modules — użyto dowiązania do node_modules innego worktree (tylko odczyt). Równolegle na maszynie działają ciężkie pomiary (ai-economy 60 tur), co zawyża czasy.
DEPLOY/PUSH: NIE WYKONANO
