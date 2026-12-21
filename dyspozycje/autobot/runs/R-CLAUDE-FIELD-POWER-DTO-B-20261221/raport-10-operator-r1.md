STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-FIELD-POWER-DTO-B-20261221
GOAL: front korzysta z komendy mostu GetFieldPower -> BridgeResponse.fieldPower (typy zawężone, walidacja runtime, test z atrapą silnika)
ZMIANY/COMMIT: src-tauri/frontend-v2/src/controller/{bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, fieldPower.ts (nowy), fieldPower.test.mjs (nowy)}; commit w claude-wip/field-power-b (SHA w odpowiedzi strukturalnej)
TESTY: PRZED: tsc 0, 10+ plików *.test.mjs wszystkie fail 0, npm run check 0, harness:newgame nieoczekiwane=0. PO: tsc 0; 17 wyników "fail 0" (w tym nowy fieldPower.test.mjs 4/4), npm run check 0, harness:newgame nieoczekiwane=0 nieaktualne=0 (124 oczekiwane, bez nowych różnic), git diff --check 0.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
NOTATKI: (1) Tooltip (hexContextTooltip.ts:670) już czyta u.fieldPower (FieldPowerDto z P5.6) — placeholder „Moc pola” nie istnieje, więc tooltip bez zmian; typetest dowodzi, że UnitFieldPowerDto['power'] == UnitContextTooltipInput['fieldPower']. (2) Brak żywego konsumenta w apce (tooltip karmią dziś tylko harnessy/MOCK); podpięcie fetchFieldPower do wyboru jednostki to osobny temat. (3) Wg webu moc liczona per jednostka, bez sumy stosu — nie dodano sumowania. (4) hexInfoPanel.ts komentarz o „Moc pola” dotyczy kafla (TILE-YIELD-DTO), poza zakresem.
