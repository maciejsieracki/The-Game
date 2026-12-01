STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-FOOD-TO-TAX-SPICHLERZ-Q1
GOAL: Przenieść ręczny formularz konwersji Żywności → Podatek z panelu Praca do Spichlerza i zostawić konwersję Pracy w Pracy.
BAZA: `9c67e2e7037861cf6b953dc3c83bf0a2bb45b9bc` (`origin/main`), izolowana gałąź `codex/food-tax-granary`.
ZMIANY:
- `gra/src/ui/empireDetailPanel.ts`: usunięto formularz Żywności z `renderPracaSection`; wydzielono go do `renderFoodTaxConvertSection()` i wywołano wewnątrz `renderSpichlerzCentralnySection`. Zachowane: bramka `canConvertOwnerFoodToTax(ownerId)` (wymóg Targowiska), odczyt na żywo zapasu i kursu, podgląd, potwierdzenie, submit dla aktywnego właściciela, oraz odświeżenie zapasu, limitu, wyłączenia przycisku i podglądu po submit. Hook silnika i wspólna kolejka podatku nietknięte.
- `gra/tools/food-to-tax-conversion-test.cjs`: aktualizowano asercje lokalizacji; dodano asercje, że formularz pracy pozostaje w Pracy, formularz Żywności renderuje się w Spichlerzu, a wpisanie/zmiana/submit i odświeżenie po konwersji pozostają.
TESTY:
- `TMPDIR=/dev/shm/food-tax-tmp node tools/food-to-tax-conversion-test.cjs` (`gra/`): **75 PASS / 0 FAIL**, w tym mutacje logiki oraz asercje panelu.
- `node node_modules/typescript/bin/tsc --noEmit` (`gra/`): **exit 0**.
- `git diff --check`: PASS.
NIE_ZMIERZONO: scenariusz live w Chromium oraz obraz PRZED/PO; zgodnie z dispatchiem wymaga koordynacji orkiestratora. Pierwsze uruchomienie testu na `/tmp` nie powiodło się przez ENOSPC; ponowienie z własnym `TMPDIR` w `/dev/shm` przeszło.
DEPLOY: NIE WYKONANO.
NASTĘPNY KROK: niezależny Evaluator sprawdza allowlistę, diff, nowy kontrakt lokalizacji, zachowanie standardowych inputów i odświeżenia.
