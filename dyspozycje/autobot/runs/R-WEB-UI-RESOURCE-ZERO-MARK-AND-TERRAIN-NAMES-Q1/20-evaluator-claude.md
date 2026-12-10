STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1
GOAL: ocena kandydata 365a5f4fb (baza be5c12797) - dropdown ofert bez "x0" przy surowcach dostepowych; dokonczenie GOAL r2 (NO_COUNT, kolizja 'ruda', nazwy terenow, render K5).
ZMIANY/COMMIT: allowlista: git diff --name-only be5c12797..365a5f4fb = gra/src/main.ts + runs/<ID>/10-operator-claude.md (w zakresie rozszerzonej allowlisty). Diff main.ts: +import goodsCategoryDisplayLabel, 1 mapowanie etykiety w priceableTradableGoodOptions (id/ilosc bez zmian). Brak osłabionych testów, brak zmian logiki/danych/ekonomii. Raport Evaluatora: ten plik.
TESTY (odtworzone samodzielnie na 365a5f4fb, npm ci --ignore-scripts):
- tsc --noEmit: jedyny blad = znany eventViewport.ts(38,24) TS2488.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0.
- resource-zero-mark-test 13/0; diplomacy-goods-kat-test 18/0; diplomacy-resource-trade-pick-test 13/0; wiki-rules-text-guard 18 PASS/0 FAIL. Wszystkie exit 0.
- MUTACJA WLASNA: w main.ts usunieto owiniecie goodsCategoryDisplayLabel (stan = baza r1). Wynik: resource-zero-mark 13/0, goods-kat 18/0, trade-pick 13/0, tsc bez zmian - czyli ZADEN test nie wykrywa cofniecia jedynej zmiany kodu tej rundy. Mutacja cofnieta (git checkout).
ZARZUTY:
1. Brak testu dowodowego dla jedynej zmiany kodu (main.ts:3936). Mutacja (usuniecie helpera) nie czerwieni zadnej bramki; test resource-zero-mark liczy helper na formatTradeGoodDisplayLabel, nie sama funkcje dropdownu. Wymagany test czerwony->zielony (np. statyczna asercja na zrodle main.ts lub render) - dispatch r2 wymagal "pomiar + test".
2. K5 (render w headless Chromium, maks. ustawienia) NIE WYKONANY - operator sam zapisal NIE ZMIERZONO; dispatch r2 pkt (4) niespelniony. Dropdown nigdy nie zostal zobaczony.
3. Pkt (3) dispatchu r2 (K1: tabela miejsce|obecne|oczekiwane dla nazw terenow, numery linii) niewykonany ("brak czasu"); polowa GOAL (nazwy terenow) niedostarczona.
4. Pkt (2) dispatchu: kolizja klucza 'ruda' (diplomacy-goods.ts:56-57 'Ruda' i 'Ruda zelaza' -> 'ruda') potwierdzona w kodzie, ale nie zmierzona ani nie objeta testem; zgloszona jako DECISION_REQUIRED bez pomiaru wplywu. Weryfikacja zbioru NO_COUNT wzgledem gra/data tez bez pomiaru; status PASS-WITH-NOTES operatora nie odpowiada faktowi, ze 3 z 5 punktow zadania nie zrobiono.
5. (nit) main.ts:3936 duplikuje formatowanie z diplomacy-goods.ts:133 (formatTradeGoodDisplayLabel) zamiast go uzyc - ryzyko rozjazdu; diplomacy-goods.ts byl w allowliscie.
Sprawdzone bez zastrzezen: konsumenci etykiet dropdownu (diplomacyNegotiationModal.ts) uzywaja label tylko do wyswietlenia (esc(o.label)), wybor po id - brak parsowania "x0"; trade-pick nie parsuje etykiet. Surowce z zapasem >0 zachowuja "xN" (test 'Sol x2').
BLOKADY: brak infra (npm ci OK).
RUNDY: ocena r2 (Evaluator).
NASTEPNY KROK: Obrona/FC; zarzuty 1-4 do Operatora (ten sam ID); decyzja o 'ruda'/Zelazo (DECISION_REQUIRED) tylko po pomiarze.
DEPLOY-PUSH: NIE WYKONANO
