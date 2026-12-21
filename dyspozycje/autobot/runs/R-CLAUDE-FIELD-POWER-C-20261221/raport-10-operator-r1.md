STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-FIELD-POWER-C-20261221
GOAL: żywy konsument fetchFieldPower przy zaznaczeniu heksa z jednostkami; panel jak web; błąd bez crasha; nit 20->21
ZMIANY/COMMIT: frontend-v2/src: controller/hexFieldPower.ts (nowy), ui/hexInfoPanel.ts (+test), main.ts, bridgeTypes.ts, bridgeTypes.typetest.ts; commit w claude-wip/field-power-c
TESTY: PRZED tsc 0, fieldPower+hexInfoPanel 12/12, harness:newgame nieoczekiwane=0. PO tsc 0, controller/*.test.mjs + hexInfoPanel 82/82, check exit 0, harness:newgame nieoczekiwane=0 (124/6), git diff --check czysto. Nowe testy: 2 jednostki -> 1 wywołanie [1,5] + DOM, pusty heks 0 wywołań, błąd silnika -> komunikat, wpięcie main.ts.
BLOKADY: brak. Tooltip jednostki (hexContextTooltip) nie ma wywołującego w main.ts — konsumentem żywym jest panel kafla; format wspólny (formatFieldPower).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
