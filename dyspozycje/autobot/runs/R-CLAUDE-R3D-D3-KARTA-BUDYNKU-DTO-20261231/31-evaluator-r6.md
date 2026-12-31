# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Evaluatora, runda 6

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
OCENIANY COMMIT: e9f7d849faca5947eb61ab5c2311a44595d144a5 (baza rundy 7fa398274e)

## ZMIANY/COMMIT

Bez zmian w kodzie i bez commita; dodany tylko ten raport. Przeczytany cały diff rundy (7fa398274e..e9f7d849fa): 12 plików, wszystkie w src-tauri/frontend-v2/src, src-tauri/frontend-v2/tools i runs/ tego ID. Allowlista zachowana; gra/, WERSJE.md, playbook.json i Rust bez zmian. Stopki mają "Co-Authored-By: Claude <noreply@anthropic.com>" bez nazwy modelu.

## TESTY (własny świeży worktree)

| Bramka | Wynik |
|---|---|
| npm ci | EXIT 0 |
| tsc --noEmit | EXIT 0 |
| npm run check | EXIT 0 |
| npm run harness:i18n | EXIT 0 |
| node --test (91 plików *.test.mjs) | EXIT 0, 871 pass, 0 fail |
| node tests/bridge_contract.cjs | EXIT 0, "bridge contract tests: PASS" |
| node tools/bramki-przed-push.mjs --base 9cb64ae8e7 | EXIT 0 (szybkie zielone; długich i tylko-CI ten tryb nie uruchamia) |
| git diff --check | EXIT 0 |
| verify-k05b-copies (pin 9b019a7d8) | VERIFY K05B: OK |
| npx vite build | EXIT 0 |
| harness:c4 (edb8fb56), głowa i 71ea20b1aa | oba EXIT 1, różnic=213, jsdomErrors=75, linie RÓŻNICA identyczne |
| harness:repin-ui2d (07d2fbd72), głowa i 71ea20b1aa | oba EXIT 1, różnic=357, linie identyczne (w kopii weba utworzone puste katalogi utwory/*) |

Cargo test, fmt, clippy i check 1.88.0 nie były uruchamiane: runda nie zmienia Rusta (dispatch wymaga ich tylko przy zmianie Rusta). Natywnej aplikacji nie uruchamiano.

Mutacje w buildingCardOnOpen.test.mjs (pliki przywrócone):
- usunięte wywołanie fetchOnOpen: 0 pass / 8 fail;
- wyłączona instalacja źródła w createCityPanelHost: 0 pass / 8 fail;
- wyłączone redraw: 0 pass / 8 fail;
- usunięte syncGeneration w fromCache: 7 pass / 1 fail.
createCityPanelHost jest wołane w main.ts:365.

## KRYTERIA

1. Żadne wejście nie pokazuje „—” po pobraniu: PRAWDA dla obecnych wejść (dialog, inline, hover, link poprzedniego poziomu, link z karty technologii, karta boczna powiadomienia). Sprawdzone w jsdom z atrapą silnika.
2. Bramki: PRAWDA (tabela). harness c4 i repin-ui2d czerwone identycznie na bazie, nienaprawiane zgodnie z dispatchem.
3. Komentarze i nazwy testów po angielsku: PRAWDA (i18n-kod-en zielona, diff przeczytany).

Martwe civBonusy: usunięte z buildingAdapter.ts, types.ts i k05b-karty.ts; wyjątek REMOVED_PIN_LINES jest wąski (jedna dokładna linia, jedno wystąpienie).

Dane wejściowe silnika (cywilizacja właściciela, trudność, tempo) są w trakcie sesji stałe, więc pamięci wypełnionej przy otwarciu nie trzeba czyścić po turze. To wniosek z lektury kodu, nie z testu.

## USTALENIA

1. src-tauri/frontend-v2/src/controller/entityCardRules.ts:105-111 (claimCards, wołane w 130): karta może dostać liczby z INNEGO stanu. claimCards przejmuje każdą widoczną kartę tego budynku z „—” bez atrybutu data-rules-wait, niezależnie od stanu, z którym ją zbudowano.
   Odtworzone tymczasowym testem (usunięty):
   - karta miasta (hasCity=true, poziom 3), silnik nie odpowiada, karta zostaje z „—”; potem otwarty podgląd (hasCity=false): obie karty pokazują 7, czyli wartość podglądu w karcie miasta L3;
   - dwie karty w jednym zadaniu JS (miasto L1 i podgląd): obie pokazują 101, czyli podgląd dostaje wartość miasta (drugi przypadek Operator opisał sam).
   Zasięg: drugi przypadek nie ma dziś wejścia; pierwszy wymaga odmowy silnika albo błędu transportu, gdy karta zostaje na ekranie. Waga niska, ale zamiast jawnego braku pojawia się zła liczba, wbrew regule z nagłówka modułu.
   Oczekiwana poprawka: wiązać kartę z jej własnym zapytaniem. Np. po nieudanym pobraniu zostawić na karcie znacznik jej klucza (ponowne przejęcie tylko przy tym samym kluczu), a w mikrozadaniu przejmować tylko kartę powstałą dla tego wywołania. Dodać test obu scenariuszy, czerwony bez poprawki.

## BLOKADY

Brak. Znane czerwone na bazie: harness c4 i repin-ui2d.

RUNDY: 6/10
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
