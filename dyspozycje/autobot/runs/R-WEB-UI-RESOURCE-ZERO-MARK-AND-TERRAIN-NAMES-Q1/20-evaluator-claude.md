STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1
GOAL: bez mylącego ×0 przy surowcach dostępowych; nazwy terenów spójne (K1).
ZMIANY/COMMIT: oceniany kandydat 4b4cd0c0e vs baza 12af286086543d03a22202a9352ae11223c0d8c1. Pliki: 10-operator-claude.md, gra/src/game/diplomacy-goods.ts, gra/src/main.ts, gra/tools/resource-zero-mark-test.cjs.
TESTY (własne, na 4b4cd0c0e): tsc: tylko znany eventViewport.ts:38; resource-zero-mark 6/0; diplomacy-goods-kat 18/0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; wiki-rules-text-guard 18 PASS/0 FAIL. Mutacje: usunięcie 'sol' z NO_COUNT_LABEL_KEYS -> test czerwony (4 pass/2 fail); usunięcie 'zelazo' -> test NADAL ZIELONY (6/0).
ZARZUTY:
1. Allowlista naruszona: gra/src/game/diplomacy-goods.ts i gra/src/main.ts nie są w allowliście (gra/src/ui/**, diplomacy-display.ts, tools/*, runs/**); raport operatora twierdzi "allowlista zachowana" (nieprawda).
2. Brak dowodu dla Żelaza: 'zelazo' w NO_COUNT_LABEL_KEYS, ale test nie ma przypadku Żelaza; mutacja usunięcia 'zelazo' przeżywa.
3. K1 (tabela miejsce|obecne|oczekiwane dla nazw terenów, zadanie #201) niewykonana; połowa GOAL (nazwy terenów) niezrealizowana.
4. K5 (render w headless Chromium) niewykonany; brak potwierdzenia w UI.
5. Raport operatora PASS-WITH-NOTES mimo niewykonanych K1/K5.
6. Zakres "dostępowych" (sol/kon/zelazo) to założenie z komentarza; Złoto/Węgiel/Brąz niezweryfikowane.
UWAGI: kolizja klucza 'ruda' (Ruda żelaza/Ruda) zgłoszona przez operatora, poza zakresem, niezweryfikowana.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Operator r2: test dla Żelaza, K1/K5, albo decyzja orkiestratora o poszerzeniu allowlisty o diplomacy-goods.ts i main.ts.
DEPLOY/PUSH: NIE WYKONANO
