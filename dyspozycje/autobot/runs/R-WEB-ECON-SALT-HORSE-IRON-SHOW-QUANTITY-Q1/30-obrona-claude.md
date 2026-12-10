STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-SHOW-QUANTITY-Q1 (SALTFIX, Q122=B, obrona r1, Operator HAIKU 5.5)
GOAL: w liście dóbr (audiencja) i w ofertach negocjacji Sól, Koń i Żelazo mają „×N" z rzeczywistą ilością, także „×0"; gracz nie widzi dwóch wpisów tego samego surowca.
ZMIANY/COMMIT: baza a82d49d08 (kandydat). Zmienione ścieżki: gra/src/main.ts (tylko komentarz), gra/tools/salt-horse-iron-quantity-display-test.cjs (dodany strażnik źródła). Logika gry, katalogi, filtry i kupno bez zmian.

ODPOWIEDZI NA ZARZUTY EVALUATORA (c262a03b4):

Zarzut 1 (duplikat dwóch wpisów Soli/Konia): ODRZUCAM z dowodem, że wpisy dostępowe (surowiec_boolean) nie docierają do gracza.
  - main.ts:22157-22158 podaje priceableTradableGoodOptions(...) wyłącznie jako pola ourResourceOptions/theirResourceOptions do computeQuickDealBasket (Szybka umowa).
  - gra/src/game/diplomacy-pn-engine.ts:414-416 deklaruje te pola, ale computeQuickDealBasket ich nie czyta (w funkcji używane są tylko pola ...QuantityResourceOptions).
  - gra/src/ui/diplomacyTradeBasket.ts:3233-3234 ustawia ourResourceOptions/theirResourceOptions na [] w kontekście koszyka.
  - gra/src/ui/diplomacyTradeBasket.ts:191 i :1547: typ surowiec_boolean („Dostęp do surowca") jest WYCOFANY z listy typów koszyka negocjacji (SUROW-TERYT).
  Wniosek: w grze gracz widzi dla Soli i Konia tylko pozycję ilościową (×N). Duplikat istnieje w indeksie katalogu (MEASURE: access_boolean [sol,kon], quantity_ilosc [sol,kon,zelazo]), ale nie w UI. Dlatego usunięcie pozycji dostępowej nie zmienia dostępnych typów umów i nie wymaga decyzji właściciela; nie usuwam jej (zakaz zmiany katalogu poza zakresem). Zastrzeżenie: brak pomiaru na żywo w przeglądarce (patrz zarzut 5).

Zarzut 2 (etykieta „Sól ×0" przy pozycji dostępowej): ODRZUCAM z tym samym dowodem co zarzut 1. Etykieta priceableGoodOptionLabel trafia tylko do pola nieczytanego przez computeQuickDealBasket i nie jest renderowana. Literalna reguła GOAL nie dotyczy niewidocznego wpisu. Zmiana etykiety nie zmienia gry.

Zarzut 3 (nieaktualny komentarz w main.ts ~3934–3935): PRZYJMUJĘ, poprawione. Komentarz mówi teraz, że Sól/Koń/Żelazo mają „×N" także „×0" (formatTradeGoodDisplayLabel). Ścieżka: gra/src/main.ts (blok priceableTradableGoodOptions).

Zarzut 4 (luka testowa): PRZYJMUJĘ CZĘŚCIOWO.
  - Dodane asercje źródłowe w gra/tools/salt-horse-iron-quantity-display-test.cjs: (a) brak goodsCategoryDisplayLabel/NO_COUNT_DISPLAY_LABELS w diplomacyAudience.ts i diplomacyGoodsLabel.ts; (b) render kategorii używa esc(g) w goodsCategoriesHtml. Wynik: 17 pass / 0 fail.
  - NIE ZROBIONE: test renderu w Node. Moduł diplomacyAudience.ts importuje DOM i audio, więc nie da się go zbundlować w teście węzłowym. Luka renderu audiencji pozostaje otwarta.
  - Wykrywanie duplikatu to nadal wypis MEASURE, bez asercji; po odpowiedzi na zarzut 1 nie wymaga asercji.

Zarzut 5 (K5 AUTO 60 tur i K1 na żywo nie zmierzone): PRZYJMUJĘ jako NIE ZMIERZONO w tej rundzie. Powód: wolne miejsce na dysku / wynosi 3,4 GB, poniżej progu 4 GB dla tematów web (zasady orkiestratora 5 i 5a). Zmiana dotyczy wyłącznie etykiet i nie zmienia logiki AI (ai-test 297/0 w poprzedniej rundzie). Pomiar AUTO na maksimum i pomiar na żywo nadal do wykonania przy wolnym dysku.

ZMIANY W TEJ RUNDZIE:
  - gra/src/main.ts: komentarz priceableTradableGoodOptions poprawiony (zarzut 3).
  - gra/tools/salt-horse-iron-quantity-display-test.cjs: strażnik źródła (zarzut 4).
  - Niezmienione: diplomacyGoodsLabel.ts, diplomacyAudience.ts, diplomacy-goods.ts, diplomacy-value-catalog.ts.

TESTY:
  - node tools/salt-horse-iron-quantity-display-test.cjs: 17 pass / 0 fail (po npm ci --ignore-scripts w gra/).
  - tsc --noEmit: NIE URUCHOMIONO w tej rundzie (zmiana w main.ts tylko komentarz).
  - Pozostałe bramki z rundy 1 (resource-zero-mark, diplomacy-test 149/0, ai-test 297/0 itd.) NIE powtórzone; zmiana w tej rundzie nie dotyka kodu wykonywalnego.
  - K5 AUTO 60 tur: NIE ZMIERZONO (dysk 3,4 GB < 4 GB).
  - K1 na żywo w przeglądarce: NIE ZMIERZONO (dysk).
  - Poziom maksymalny: nie dotyczy testów etykiet i strażnika źródła (brak suwaków).

BLOKADY: K5 i K1 na żywo wymagają wolnego dysku ≥4 GB. Brak testu renderu audiencji w Node (DOM/audio).
RUNDY: 2/5 (poprzedni werdykt: Evaluator r1 — zarzuty 1–5; w tej rundzie 1 i 2 odrzucone z dowodem, 3 i 4 przyjęte częściowo, 5 przyjęty jako NIE ZMIERZONO).
NASTĘPNY KROK: Final Control (Sonnet) na commit wskazany w polu sha. Orkiestrator decyduje, czy K5/K1 są wymagane przed READY_FOR_DEPLOY (po zwolnieniu dysku).
DEPLOY/PUSH: NIE WYKONANO
