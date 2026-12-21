STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-PM-DISPLAYNAME-B-20261221
GOAL: front używa state.ownerLabels zamiast „Miasto-państwo <id>”
ZMIANY/COMMIT: src-tauri/frontend-v2/src/ui/rivalsPanel.ts (typ ownerLabels, ownerLabelsFromState z walidacją runtime, label 1:1 bez drugiego sufiksu, zapasowa nazwa dla starych stanów), src/controller/saveLoad.test.mjs (+2 testy, zaktualizowane asercje :176). Commit: patrz zwrot.
WEB (pin 07d2fbd72): ownerDiploLabel main.ts:10500, użycia m.in. :3948,:6066,:6812,:8333,:8415,:8447,:10761,:11674,:12113,:13153,:18742,:18920 (dymki, komunikaty, listy dyplomacji).
USTALENIE: diploListHud.ts i diplomacyPanel.ts to bajtowe kopie pinu (verify-pin-copies, manifest) i dostają nazwę od wołającego (rel.civ / civName); w froncie nie ma jeszcze wołającego budującego te dane z DTO, jedyne miejsce „Miasto-państwo ${id}” było w rivalsPanel.ts:78. Kopii nie zmieniono (złamałoby manifest). Kiedy powstanie wołający, ma przekazać ownerLabels[].label.
TESTY PRZED: typecheck OK; saveLoad.test 11/11; test:i18n 6/6 (po dodaniu locales do sparse).
TESTY PO: typecheck OK; saveLoad.test 13/13; test:i18n 6/6; npm run check OK (niezgodnych=0); git diff --check czysto. Brak skryptu npm test (nie istnieje).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
