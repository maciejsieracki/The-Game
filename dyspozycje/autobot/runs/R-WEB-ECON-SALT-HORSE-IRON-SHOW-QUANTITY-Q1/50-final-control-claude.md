STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-SHOW-QUANTITY-Q1
GOAL: Sól/Koń/Żelazo pokazywane jak towary sztukowe ("×N", także "×0"), bez dwóch wpisów tego samego surowca widocznych dla gracza.
ZMIANY/COMMIT: kandydat a761524e7 (potomek b3275e04b, merge-base --is-ancestor OK). Diff: diplomacy-goods.ts (komentarz), main.ts (komentarz), diplomacyAudience.ts (esc(g) zamiast helpera), diplomacyGoodsLabel.ts (usunięty helper ukrywający ×0), resource-zero-mark-test.cjs, nowy salt-horse-iron-quantity-display-test.cjs, raporty 10/30. Allowlista zachowana.
TESTY (własne, z surowego wyjścia, na a761524e7):
- salt-horse-iron-quantity-display-test: 17 pass / 0 fail
- resource-zero-mark-test: 19 pass / 0 fail
- ai-test: 297 passed / 0 failed; diplomacy-test: 149 passed / 0 failed
- tsc --noEmit: 1 błąd (eventViewport.ts:38, NodeListOf iterator) w pliku niezmienionym przez kandydata; zero błędów w plikach zmienionych
- brak odwołań do goodsCategoryDisplayLabel w src/tools poza strażnikiem testu
- Pozostałe bramki referencyjne nie uruchamiane: zmiana wyłącznie prezentacyjna, bez wpływu na logikę.
OCENA ZARZUTÓW:
1. Duplikat Sól/Koń (access+quantity): ODDAL (uwaga). Potwierdzone: priceableTradableGoodOptions trafia do ourResourceOptions/theirResourceOptions (main.ts:22157), których computeQuickDealBasket nie renderuje; koszyk UI ustawia je na [] (diplomacyTradeBasket.ts:3233) i wycofuje typ surowiec_boolean (WITHDRAWN_BASKET_ACCESS_TYPES). giveResourceOptions/receiveResourceOptions w kontekście modala nie mają konsumenta w src poza deklaracją. Gracz widzi tylko pozycję ilościową; DECISION_REQUIRED zbędne.
2. Etykieta "Sól ×0" w pozycji dostępowej: ODDAL, ten sam dowód (nierenderowana).
3. Nieaktualny komentarz: naprawiony w kandydacie (main.ts).
4. Luka testowa: ODDAL (uwaga): asercje źródłowe dodane; test renderu w Node niemożliwy (DOM/audio). Luka jawna.
5. K5 (AUTO 60 tur) i K1 (przeglądarka): NIE ZMIERZONO (dysk ~2 GB < 4 GB). Zmiana czysto prezentacyjna; pośredni dowód: ai-test i diplomacy-test zielone. Zalecane sprawdzenie wizualne po deployu na ROBOCZĄ.
BLOKADY: brak
RUNDY: FC 1/5
NASTĘPNY KROK: integracja orkiestratora (a761524e7 -> main), bramki, READY_FOR_DEPLOY; opcjonalnie K1 wizualnie przy wolnym dysku.
UWAGI-DLA-ORKIESTRATORA: pre-existing błąd tsc w eventViewport.ts (poza zakresem); dysk ~2 GB wolnego.
DEPLOY/PUSH: NIE WYKONANO
