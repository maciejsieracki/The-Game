# 00-dispatch — R-CLAUDE-FIELD-POWER-DTO-B-20261221 (implementacja część B, SONNET)

GOAL: front (src-tauri/frontend-v2/src) korzysta z nowej komendy mostu `GetFieldPower { unit_ids }` → `BridgeResponse.fieldPower`
(kontrakt z A1, merge 4667e51a7; raporty dyspozycje/autobot/runs/R-CLAUDE-FIELD-POWER-DTO-A1-20261221/), żeby panel/tooltip jednostki
(hexInfoPanel.ts / hexContextTooltip.ts — sprawdź gdzie dziś jest placeholder „Moc pola”) pokazywał attack/defense/total jak web
(pin 07d2fbd72, gra/src/ui/hexContextTooltip.ts:827-857 — sprawdź ścieżkę `git show`). Typy zawężone i walidowane runtime (bez `as unknown as`),
komenda w commands.ts/transport, test .test.mjs (atrapa silnika: kształt, nieznane id → błąd czytelny), harness newgame bez nowych różnic.
Allowlista: src-tauri/frontend-v2/src/** i testy. Bez zmian w rust-port/.
Bramki: npx tsc --noEmit, wszystkie *.test.mjs, npm run check, harness:newgame (jeśli dostępny), git diff --check. node_modules = symlink, nie instaluj.
Bez pushu, PR, merge, deploy.
