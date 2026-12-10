STATUS: BLOCK (częściowo: część (a) GOAL zrobiona i udowodniona; część (b) nazwy terenów i K5 render NIE zrealizowane)
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1 (zadanie #252), obrona r2 (Operator Haiku) po FAIL Evaluatora 365a5f4fb
GOAL: (a) w kategoriach i w dropdownie ofert bez „×0" przy surowcach dostępowych (Sól, Koń, Żelazo); „×N" zostaje przy ilościowych; (b) poprawne nazwy terenów (K1).
ZMIANY/COMMIT: baza 365a5f4fb (kandydat Evaluatora). Zmienione pliki (allowlista r2 + rozszerzenie z DODATKU):
- gra/src/ui/diplomacyGoodsLabel.ts: nowa funkcja `priceableGoodOptionLabel(g)` = goodsCategoryDisplayLabel(formatTradeGoodDisplayLabel(g)); eksport testowalny (zarzut 1 i 5).
- gra/src/main.ts: priceableTradableGoodOptions używa `priceableGoodOptionLabel(g)` zamiast duplikatu formatowania „g.label + ' ×' + g.ilosc" (zarzut 5). `id` i ilość bez zmian.
- gra/tools/resource-zero-mark-test.cjs: 9 nowych asercji dla funkcji używanej przez dropdown + 2 asercje POMIARU kolizji klucza 'ruda' (zarzut 1, 4).
Commit: patrz sekcja DEPLOY/PUSH i sha w raporcie orkiestratora (czubek = commit tej rundy).

ODPOWIEDZI NA ZARZUTY (Evaluator da204aeda, kandydat 365a5f4fb):
1. Brak testu dowodowego dla main.ts:3936 — PRZYJMUJĘ, NAPRAWIONE. Logika dropdownu przeniesiona do testowalnej funkcji `priceableGoodOptionLabel` (ui/diplomacyGoodsLabel.ts); test wywołuje ją na indeksie z tradableGoodsForOwner. DOWÓD RED->GREEN (mutacja: w funkcji zwracane niesformatowane `formatTradeGoodDisplayLabel(g)` bez helpera zdejmującego ×0): wynik `19 pass / 3 fail` (FAIL: „oferta: Sól (zapas 0)", „oferta: Koń (zapas 0)", „oferta: Żelazo (zapas 0)"). Po przywróceniu: `22 pass / 0 fail`. Zarzut „mutacja w main.ts przeżywa" nie dotyczy już kodu main.ts, bo jego jedyną zmianą jest wywołanie tej funkcji; main.ts nie jest testowany bezpośrednio (funkcja domknięta w initie gry).
2. K5 nie wykonany (render dropdownu w headless Chromium) — PRZYJMUJĘ, NIE ZROBIONO. NIE ZMIERZONO: w tej rundzie nie uruchomiono gry (zakaz npm run build/dev w gra/; brak gotowego skryptu live dla panelu negocjacji). Chrome jest dostępny (/usr/bin/google-chrome), ale pomiar na maksymalnych ustawieniach wymaga osobnego tematu live. Wynik wizualny dropdownu NIEZNANY.
3. K1 nazwy terenów (tabela miejsce|obecne|oczekiwane) niezrobione — PRZYJMUJĘ, NIE ZROBIONO. Wstępny rozpoznanie (bez zmian kodu): gra/src/map/terrain-names.ts (TEREN_TABLE, labelPl) jest źródłem etykiet PL; klucze ASCII „Wybrzeze" występują jako klucze map kolorów w gra/src/ui/minimapHud.ts:138 i gra/src/ui/hud.ts:383 (klucze, nie tekst dla gracza — do sprawdzenia, czy gdzieś trafiają do UI), oraz w gra/src/battle/battle-terrain.ts:271 (do przeglądu). Pełna tabela z numerami linii wymaga osobnego tematu (plik poza allowlistą r2). Zalecenie: wydzielić jako nowy temat „nazwy terenów" (#252 część b).
4. Kolizja klucza 'ruda' niezweryfikowana i bez testu — PRZYJMUJĘ, ZMIERZONO (bez zmiany mapowania). POMIAR (tradableGoodsForOwner, activeResourceLabels ['Ruda','Ruda żelaza'], citySurowceSum {ruda:5}): wynik `[{"key":"ruda","label":"Ruda miedzi","ilosc":5}]` — JEDEN wpis; pozycja „Ruda żelaza" nie pojawia się jako osobna oferta, a jej zapas jest czytany z klucza rudy miedzi. Potwierdzone dwoma asercjami POMIARU w teście (stan obecny, pinned do decyzji). Zmiana mapowania zmienia ilości i pulę ofert (maxQty) → DECISION_REQUIRED, nie zmieniano w tej rundzie.
   Wariant A: zostawić (jeden wpis „Ruda miedzi" z zapasem miedzi; „Ruda żelaza" niewidoczna jako osobna oferta; ryzyko: fałszywy zapas żelaza).
   Wariant B: osobny klucz 'ruda_zelaza' w indeksie (osobna oferta i własny zapas; zmiana ofert i kupna rudy żelaza).
5. Nit: duplikacja formatowania w main.ts — PRZYJMUJĘ, NAPRAWIONE: main.ts używa priceableGoodOptionLabel (wewnątrz formatTradeGoodDisplayLabel z game/diplomacy-goods.ts).
6. Zarzut 6 (w ocenie z r2 zakres „dostępowych" = Sól/Koń/Żelazo z komentarza; Złoto/Węgiel/Brąz nieweryfikowane) — PRZYJMUJĘ jako uwagę. Zakres zostaje sol/kon/zelazo (zgodnie z NO_COUNT_DISPLAY_LABELS r1, zaakceptowanym przez FC). Uwaga z danych: econ-params.json handel_surowce ma ceny ilościowe dla sol/kon/zelazo/braz (wg operatora r2), więc klasyfikacja „dostępowy" dla Żelaza/Soli jest sprzeczna z cennikiem — to decyzja o charakterze surowca → DECISION_REQUIRED (nie zmieniano). Złoto/Węgiel: NIE ZMIERZONO w tej rundzie.

TESTY (uruchomione w tej rundzie, surowe wyniki):
- node tools/resource-zero-mark-test.cjs: 22 pass / 0 fail (po mutacji: 19 pass / 3 fail).
- node tools/diplomacy-goods-kat-test.cjs: PASS 18 FAIL 0.
- node tools/diplomacy-resource-trade-pick-test.cjs: 13 passed, 0 failed.
- node tools/wiki-rules-text-guard-test.cjs: GREEN 18 PASS / 0 FAIL.
- npx tsc --noEmit: jedyny błąd = znany src/ui/eventViewport.ts(38,24) TS2488; brak nowych błędów.
- git diff --check: czysto.
- NIE URUCHAMIANO: logic-test, tech-tree, research, unit-replace, combat (zmiana UI prezentacyjna, nie dotyka logiki/bitwy; uruchomić w bramce FC). NIE ZMIERZONO: K5 render.
- Nie uruchamiano npm run build/dev. wikiBundle nie zmieniany. node_modules zainstalowane przez `npm ci --ignore-scripts` (nie commitowane).

BLOKADY:
- GOAL (b) nazwy terenów (K1) — niezrealizowane, wymaga osobnego tematu.
- K5 render w Chromium — NIE ZMIERZONO.
- Decyzje wymagające właściciela (DECISION_REQUIRED): (i) kolizja 'ruda' wariant A/B; (ii) klasyfikacja Żelaza/Soli jako dostępowych vs cennik ilościowy (econ-params handel_surowce).

RUNDY: 2/5 (obrona r2 po FAIL Evaluatora r2 = 365a5f4fb).
NASTĘPNY KROK: Evaluator ponownie ocenia czubek tej rundy (sekcje 1, 5, 6 zamknięte kodem i testem; 2, 3 jawnie NIE ZMIERZONO/NIE ZROBIONO). Orkiestrator decyduje: (a) zaakceptować część (a) jako PASS-WITH-NOTES i wydzielić K1 terenów + K5 do nowego tematu, albo (b) odrzucić temat do czasu K5. Pytania (i),(ii) — DECISION_REQUIRED dla właściciela (wg zasad ABC; wpływ na grę: ile ofert widać i czy Żelazo/Sól są „bez zapasu”).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Zalecany nowy temat: „nazwy terenów" (K1 z tabelą miejsce|obecne|oczekiwane, część b #252) oraz „K5 render dropdownu ofert" (live, maksymalne ustawienia).
- Klucze ASCII w minimapHud.ts:138 / hud.ts:383 sprawdzić, czy trafiają do tekstu dla gracza.
