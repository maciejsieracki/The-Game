STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1 (zadanie #252), obrona r1 (Operator Haiku)
GOAL: (a) w kategoriach „Dobra handlowe" bez „×0" przy surowcach dostępowych (Sól, Koń, Żelazo); „×N" zostaje przy ilościowych; (b) poprawne nazwy terenów (K1).
ZMIANY/COMMIT: kandydat 4b4cd0c0e cofnięty poza allowlistę (diplomacy-goods.ts, main.ts wracają do 12af28608). Poprawka przeniesiona do allowlisty: gra/src/ui/diplomacyGoodsLabel.ts (nowy, helper goodsCategoryDisplayLabel: zdejmuje „ ×0" tylko dla Sól/Koń/Żelazo), gra/src/ui/diplomacyAudience.ts (goodsCategoriesHtml używa helpera), gra/tools/resource-zero-mark-test.cjs (13 asercji). Indeks dóbr (ilosc, filtry oferty, kupno) bez zmian.
TESTY:
- resource-zero-mark-test: 13 pass / 0 fail. Mutacja (usunięcie 'Żelazo' z zestawu): 11 pass / 2 fail, czyli test wykrywa brak Żelaza.
- diplomacy-goods-kat-test: PASS 18 FAIL 0.
- wiki-rules-text-guard-test: 18 PASS, 0 FAIL.
- logic-test: LOGIC OK (213/213). unit-replace-test: 21/21. tech-tree-test: 20/0. research-test: ALL GREEN. combat-test: NIE URUCHAMIANO w tej rundzie (zmiana UI nie dotyka bitwy; brak wyniku).
- tsc --noEmit: jedyny błąd = znany eventViewport.ts:38 (TS2488). Nowych błędów brak.
- NIE ZMIERZONO: K5 render w headless Chromium (listy dóbr w ofertach/audiencji). Nie wykonano w tej rundzie.
BLOKADY:
- ZARZUT 3 / K1 (nazwy terenów): NIE ZROBIONO. Brak tabeli miejsce|obecne|oczekiwane dla wszystkich widoków. Dowód stanu: gra/src/map/terrain-names.ts (TEREN_TABLE, labelPl) jest już jednym źródłem etykiet PL. Widoki z kluczem ASCII (np. „Wybrzeze” w gra/src/ui/minimapHud.ts:138, gra/src/ui/hud.ts:383, gra/src/battle/battle-terrain.ts:271) wymagają przeglądu w osobnym temacie. Część drugą GOAL uznaję za niezrealizowaną, stąd STATUS BLOCK.
- ZARZUT 6 (zakres surowców): PRZYJMUJĘ. Zakres zostaje sol/kon/zelazo (wg komentarza). Złoto, Węgiel, Brąz nie zweryfikowane w tej rundzie — NIE ZMIERZONO.
- ZARZUT 6 (kolizja klucza 'ruda'): PRZYJMUJĘ jako nierozstrzygnięte. LABEL_TO_ASCII_KEY w gra/src/game/diplomacy-goods.ts mapuje „Ruda żelaza” i „Ruda” na 'ruda'. Nie zweryfikowano w grze, czy obie pozycje mogą być aktywne równocześnie. Plik poza allowlistą.
- ZARZUT 1 (allowlista): PRZYJMUJĘ — poprawka przeniesiona w obrębie allowlisty (patrz ZMIANY).
- ZARZUT 1 (dropdown ofert): w gra/src/main.ts:3931 etykieta oferty („Sól ×0”) pozostaje, bo plik jest poza allowlistą. Ta część GOAL wymaga decyzji orkiestratora: rozszerzenie allowlisty o main.ts i diplomacy-goods.ts albo osobny temat.
- ZARZUT 2 (test żelaza): PRZYJMUJĘ, naprawione (asercje dla Żelaza + mutacja).
- ZARZUT 4 (K5 render): PRZYJMUJĘ, nie wykonano — NIE ZMIERZONO.
- ZARZUT 5 (bramki): PRZYJMUJĘ, uruchomiono powyższe bramki; combat-test NIE URUCHOMIONO w tej rundzie.
RUNDY: 2/5 (obrona r1 po FAIL Evaluatora; ten wpis = runda obrony)
NASTĘPNY KROK: orkiestrator decyduje: (a) zaakceptować część goods (Sól/Koń/Żelazo w kategoriach) jako osobny PASS-WITH-NOTES i wydzielić K1 terenów oraz dropdown main.ts do nowego tematu; albo (b) rozszerzyć allowlistę o gra/src/main.ts i gra/src/game/diplomacy-goods.ts i wtedy Operator zamknie dropdown w r3. Evaluator powinien ponownie przejrzeć ten commit.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: (1) kandydat błędu 'ruda' (Ruda żelaza / Ruda dzielą klucz) — poza tym tematem, wymaga weryfikacji w grze; (2) node_modules w worktree z npm ci --ignore-scripts (nie commitowane); (3) K1 terenów i K5 do osobnego tematu.
