# 00-dispatch — R-CLAUDE-FIELD-POWER-C-20261221 (front, jednoczęściowy domknięcie B, SONNET)

GOAL: żywy konsument `fetchFieldPower` (controller/fieldPower.ts, merge 1f988bc46): gdy gracz zaznacza heks z jednostką/stosem
(hexSelection.ts / hexInfoPanel.ts z MAPA-KLIK) albo pokazuje się tooltip jednostki (hexContextTooltip.ts:670 czyta u.fieldPower),
front pobiera moc pola z silnika (jedno wywołanie dla wszystkich id stosu) i karmi nią panel/tooltip — zamiast MOCK/harness. Prezentacja jak web
(pin 07d2fbd72, gra/src/ui/hexContextTooltip.ts ok. :827-857). Obsługa błędu (komunikat, bez crasha), brak wywołań przy pustym heksie.
Plus nit FC B: nagłówek controller/bridgeTypes.ts „20 wariantów” → 21.
Test .test.mjs: zaznaczenie heksu z 2 jednostkami → 1 wywołanie get_field_power z obu id, wynik w DOM/modelu panelu; harness newgame bez nowych różnic.
Allowlista: src-tauri/frontend-v2/src/** i testy. Bez zmian w rust-port/.
Bramki: npx tsc --noEmit, *.test.mjs, npm run check, harness:newgame, git diff --check. node_modules = symlink.
Bez pushu, PR, merge, deploy.
