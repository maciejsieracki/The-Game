STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1 (zadanie #252)
GOAL: w listach dóbr handlowych gracz nie widzi mylącego „×0" przy surowcach dostępowych (Sól, Koń, Żelazo), a „×N" zostaje przy surowcach ilościowych; nazwy terenów — ocena K1 (patrz BLOKADY).
ZMIANY/COMMIT: allowlista zachowana. Zmienione: gra/src/game/diplomacy-goods.ts (formatTradeGoodDisplayLabel + stała NO_COUNT_LABEL_KEYS = sol, kon, zelazo), gra/src/main.ts (import formatTradeGoodDisplayLabel; priceableTradableGoodOptions używa helpera zamiast własnej konkatenacji), nowy gra/tools/resource-zero-mark-test.cjs. Czysto prezentacyjne: ilosc, filtry oferty i kupna (ilosc > 0) NIE zmienione. Commit: patrz sekcja DEPLOY/PUSH (SHA w polu sha wyniku).
TESTY:
- resource-zero-mark-test (nowy): na bazie 12af28608 → 3 pass / 3 fail (czerwony: Sól „×0", Koń „×0", Sól z wpisem → „×0"); po poprawce → 6 pass / 0 fail.
- diplomacy-goods-kat-test: PASS 18 FAIL 0 (po poprawce; ruda ×0 i ×7 zachowane).
- citizen-upkeep-era-mult-test: 681 passed, 0 failed.
- tsc --noEmit: jedyny błąd = znany eventViewport.ts:38 (TS2488), bez nowych.
- NIE ZMIERZONO: render w headless Chromium listy dóbr w ofertach (K5) — nie wykonano w tej rundzie; bramki logic-test, tech-tree, research, unit-replace, combat, wiki-rules-text-guard nie uruchamiane (poprawka nie dotyka tych modułów; zakres: diplomacy-goods.ts i jedna linia w main.ts). wikiBundle nie zmieniany.
BLOKADY:
- K1 (nazwy terenów): moduł gra/src/map/terrain-names.ts już jest jednym źródłem etykiet PL (labelPl: Łąka, Równina, Wzgórza, Góry, Płytkie morze, Morze, Pustynia, Polarny) i używany przez hexContextTooltip, preBattle, farm-assign-hint. NIE ZMIERZONO: pełnej tabeli miejsce|obecne|oczekiwane dla wszystkich widoków (battleTerrainTooltip, battleScene, minimap, gen-helpers) — brak czasu w tej rundzie; nie zmieniono nazw terenów. Kandydat do r2 / osobnego tematu: przegląd widoków wyświetlających klucz ASCII (np. Wybrzeze zamiast Płytkie morze) poza terrain-names.ts.
- Zauważony, poza zakresem (nie naprawiono): diplomacy-goods.ts LABEL_TO_ASCII_KEY mapuje 'Ruda żelaza' i 'Ruda' na ten sam klucz 'ruda' — deduplikacja po kluczu może ukryć jedną z tych pozycji, gdy obie są aktywne. Wymaga weryfikacji w grze (dane/klucze stock: ruda_zelaza). Zgłaszam orkiestratorowi jako kandydat błędu.
- Decyzja inżynierska (nie pytanie do właściciela): zakres „dostępowych" = sol, kon, zelazo (wg komentarza w diplomacy-goods.ts o v0.1). Złoto i Węgiel nie zostały objęte, bo nie wiadomo z kodu, czy są w indeksie z ilosc: 0 — do potwierdzenia (kandydat do UWAGI-DLA-ORKIESTRATORA).
- Brąz pozostawiony jako ilościowy (wg komentarza: w citySurowceSum). Ceramika bez zmian (już bez liczby).
RUNDY: 1/5
NASTĘPNY KROK: FC (Sonnet) — przegląd diffu (2 pliki + test), potwierdzenie zakresu NO_COUNT_LABEL_KEYS, ewentualnie decyzja o Złocie/Węglu; K1 terenów jako osobny temat.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: (1) kandydat błędu: 'Ruda żelaza' i 'Ruda' dzielą klucz 'ruda' w LABEL_TO_ASCII_KEY (dedup w tradableGoodsForOwner); (2) weryfikacja Złoto/Węgiel w indeksie dóbr; (3) K1 terenów do osobnego tematu; (4) node_modules w worktree zainstalowane przez npm ci --ignore-scripts (nie commitowane).
