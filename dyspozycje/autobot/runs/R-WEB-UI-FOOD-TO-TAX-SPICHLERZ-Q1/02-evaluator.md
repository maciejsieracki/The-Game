STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1
EVALUATOR: niezależny przegląd gałęzi `codex/food-tax-granary`
BAZA: `origin/main 9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc`
KANDYDAT: `7569d7065d0089d4ff964aaadaa45eb21a10d924` (1 commit ponad bazę)

WERYFIKACJA:
- `renderPracaSection` zawiera konwersję Pracy na Podatek; formularza Żywności już tam nie ma.
- `renderSpichlerzCentralnySection` wywołuje `renderFoodTaxConvertSection()`.
- Formularz zachowuje bramkę Targowiska, aktywne `ownerId`, odczyt bieżącego zapasu i kursu, podgląd, potwierdzenie, submit oraz po-submit odświeżenie zapasu, limitu, przycisku i podglądu. Hooki silnika i kurs nie zostały zmienione w commicie.
- Test zawiera asercje lokalizacji formularzy i zachowania powyższych elementów; sprawdza także mutacje bramki, limitu, kursu, zapisu zapasu i kolejki podatku.

TESTY:
- Kandidatowy `gra/tools/food-to-tax-conversion-test.cjs`, z plikiem UI pobranym dokładnie z commitu kandydata i zależnościami zgodnymi z bazą: **75 PASS / 0 FAIL**.
- `node node_modules/typescript/bin/tsc --noEmit` z kandydatowym `empireDetailPanel.ts` w lekkim scratch tree i kompletnym źródłem projektu podlinkowanym z checkoutu: **exit 0**.
- Operator zapisał `git diff --check: PASS`; nie stwierdziłem problemu w przeglądanym patchu.

OGRANICZENIA:
- Nie wykonano live Chromium/obrazu PRZED-PO ani interakcji w przeglądarce; wymaga koordynacji orkiestratora zgodnie z dispatch.
- Nie wykonywałem integracji ani deployu.

WERDYKT: PASS-WITH-NOTES. Zmiana spełnia kryteria funkcjonalne w przeglądzie i testach automatycznych; do domknięcia pozostaje uzgodniona weryfikacja wizualna Chromium.
