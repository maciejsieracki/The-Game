STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-SHOW-QUANTITY-Q1 (Evaluator, runda 1/5, Sonnet)
GOAL: Sól/Koń/Żelazo z „×N" także „×0" w audiencji i ofertach; brak dwóch wpisów tego samego surowca.
ZMIANY/COMMIT: oceniany kandydat a82d49d08 (kod: 7ea3bfb9a; baza b3275e04b, potomek potwierdzony). Allowlista: git diff --name-only = diplomacy-goods.ts (tylko komentarz), diplomacyAudience.ts, diplomacyGoodsLabel.ts, resource-zero-mark-test.cjs, salt-horse-iron-quantity-display-test.cjs (nowy), raport operatora — w całości w allowliście. Brak zmian logiki gry poza etykietami.
TESTY (własne, surowe wyjście, ustawienia max nie dotyczą — testy etykiet bez suwaków):
 tsc --noEmit: tylko eventViewport.ts:38 TS2488 (znany). logic 213/213; tech-tree 20/0; research 33/0; combat 6/6; unit-replace 21/21; diplomacy-test 149/0; diplomacy-goods-kat 18/0; diplomacy-resource-trade-pick 13/0; resource-zero-mark 19/0; trade-iron-ore-separate-key 18/0; wiki-rules-text-guard GREEN 18/0; salt-horse-iron-quantity-display 15/0; ai-test 297/0.
 Własna mutacja: priceableGoodOptionLabel(...).replace(/ ×0$/,'') (powrót ukrycia ×0) → salt-horse 12/3 FAIL, resource-zero-mark 14/5 FAIL (czerwone, wykrywa); mutacja cofnięta, drzewo czyste.
 Osłabienia testów: brak — zmieniono oczekiwania sol/kon/zelazo na „×0" (zgodnie z dispatchem); usunięte asercje helpera goodsCategoryDisplayLabel (helper usunięty); 2 asercje kolizji rudy przepisane pod RUDASPLIT (poza GOAL, ale w allowliście i jawnie opisane).
ZARZUTY: patrz lista w zwrocie (1–5).
 1. GOAL „brak dwóch wpisów" NIESPEŁNIONY: katalog ma pozycję dostępową (surowiec_boolean: sol, kon) i ilościową (surowiec_ilosc: sol, kon, zelazo) — dropdown ofert (main.ts priceableTradableGoodOptions ~3928 + quantityTradableGoodOptions ~3954) pokazuje Sól/Koń dwukrotnie przy zapasie >0. Operator słusznie nie usunął (dispatch: DECISION_REQUIRED), ale temat jest przez to nie dokończony; wymaga decyzji A/B (A: obie pozycje; B: tylko ilościowa, znika typ „dostęp do surowca" dla Soli/Konia).
 2. Skutek uboczny: pozycja dostępowa (boolean) dostała etykietę „Sól ×0"/„Sól ×N" (main.ts:3936 -> priceableGoodOptionLabel), co sugeruje ilość przy dostępie; przy zapasie 0 pojawia się „Sól ×0" jako oferowalny dostęp. Do rozstrzygnięcia razem z pkt 1.
 3. Nieaktualny komentarz main.ts ~3934–3935 („surowiec dostępowy (Sól/Koń/Żelazo) bez ×0") sprzeczny z nowym zachowaniem (main.ts w allowliście „miejsca etykiet", nie poprawiono).
 4. Luka testowa: nowy test sprawdza tylko funkcje etykiet na wejściach syntetycznych; nie ma asercji renderu audiencji (goodsCategoriesHtml/esc(g)) ani składu dropdownu z main.ts, a wykrycie duplikatu to tylko wypis MEASURE (bez asercji); NIE ZMIERZONO w UI.
 5. K5 (pomiar AUTO 60 tur ≥2 ziarna, baza vs kandydat) i K1 na żywo NIE ZMIERZONO przez operatora (powód: dysk); ja też nie mierzyłem (zmiana tylko prezentacyjna; ai-test 297/0 i diplomacy-test 149/0 jako pośredni dowód).
BLOKADY: DECISION_REQUIRED (pkt 1–2) do orkiestratora/właściciela.
RUNDY: 1/5
NASTĘPNY KROK: Final Control; decyzja o duplikacie; poprawka komentarza main.ts.
DEPLOY/PUSH: NIE WYKONANO
