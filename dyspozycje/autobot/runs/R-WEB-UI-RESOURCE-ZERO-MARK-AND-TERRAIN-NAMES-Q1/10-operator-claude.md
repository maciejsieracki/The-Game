STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1
GOAL: w liście ofert (dropdown wyboru surowca w negocjacjach) nie pokazywać „×0" przy surowcach dostępowych (Sól, Koń, Żelazo), tak jak w kategoriach „Dobra handlowe"; ilości i klucze danych bez zmian.
ZMIANY/COMMIT: baza be5c12797 (r1, origin/main 12af28608). Zmieniony plik: gra/src/main.ts — import goodsCategoryDisplayLabel z ui/diplomacyGoodsLabel; priceableTradableGoodOptions owija etykietę helperem; `id` i ilość bez zmian. Commit: sekcja DEPLOY/PUSH.
TESTY:
- tsc --noEmit: jedyny błąd = znany src/ui/eventViewport.ts(38,24) TS2488.
- node tools/resource-zero-mark-test.cjs: 13 pass / 0 fail.
- node tools/diplomacy-goods-kat-test.cjs: PASS 18 / FAIL 0.
- node tools/diplomacy-resource-trade-pick-test.cjs: 13 passed / 0 failed.
- node tools/wiki-rules-text-guard-test.cjs: GREEN 18 PASS / 0 FAIL.
- NIE ZMIERZONO: render w headless Chromium (K5) — nie wykonano w tej rundzie. Funkcja priceableTradableGoodOptions jest zamknięta w main.ts; test pokrywa helper i indeks, nie sam dropdown.
- Nie uruchamiano npm run build/dev (zakaz). wikiBundle nie zmieniany.
K1 / DANE (ustalenia z kodu, bez zmian):
- Sól, Koń, Żelazo: zapas w indeksie (ilosc = 0 gdy brak), w zbiorze NO_COUNT_DISPLAY_LABELS helpera (decyzja prezentacyjna z r1, zachowana).
- SPRZECZNOŚĆ DANYCH (do potwierdzenia): econ-params.json handel_surowce ma ceny ilościowe dla sol/kon/zelazo/braz (HANDEL_SUROWCE_BLOK w diplomacy-value-catalog.ts), czyli w handlu traktowane jak towary sztukowe, a w UI bez „×0" przy zapasie 0. Brąz (przetworzony) zachowuje „×0" zgodnie z testem. Czy Żelazo jest dostępowe (surowiec_boolean) czy sztukowe to decyzja o charakterze surowca, nie o prezentacji. Rekomendacja: zostawić obecny zbiór (r1 zaakceptowany przez FC) i zgłosić DECISION_REQUIRED, jeśli ma być inaczej.
- KOLIZJA KLUCZA 'ruda': LABEL_TO_ASCII_KEY w gra/src/game/diplomacy-goods.ts mapuje 'Ruda' (miedź) i 'Ruda żelaza' na 'ruda'; tradableGoodsForOwner (pętla po activeResourceLabels z Set seen) emituje tylko pierwszą. Skutek: zapas rudy żelaza jest czytany z klucza rudy miedzi, a pozycja „Ruda żelaza" może być pominięta lub mieć ilość rudy miedzi. Zmiana mapowania zmienia ilości i pulę ofert (maxQty) → DECISION_REQUIRED (nie zmieniano).
  Wariant A: zostawić obecne mapowanie (ilość „Rudy żelaza" = ilość rudy miedzi; ryzyko: fałszywy zapas).
  Wariant B: osobny klucz 'ruda_zelaza' w indeksie (uczciwy zapas; zmiana ofert i kupna rudy żelaza).
- Nazwy terenów (K1, tabela miejsce|obecne|oczekiwane): NIE ZMIERZONO w tej rundzie — brak czasu na pełny przegląd gra/src/ui; do osobnego tematu.
BLOKADY: K5 render nie wykonany; decyzja o Żelazie/rudzie wymaga właściciela; nazwy terenów niezrobione.
RUNDY: 2/5 (ta runda). Ostatni werdykt r1: FC PASS-WITH-NOTES (dostawa częściowa).
NASTĘPNY KROK: FC (Evaluator/Final Control) — ocena zmiany w main.ts i decyzja o rudzie/Żelazie; K5 render w Chromium przed deployem.
DEPLOY/PUSH: NIE WYKONANO
