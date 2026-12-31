# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Obrony, runda 6

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
BAZA: e9f7d849faca5947eb61ab5c2311a44595d144a5.

## ODPOWIEDZI

1. PRZYJMUJĘ. Oba scenariusze odtworzone nowymi testami, czerwonymi bez poprawki, i naprawione w d5e07ad02a48a3bc9cadda544a28f13ea2365b88.

## ZMIANY/COMMIT

Commit d5e07ad02a48a3bc9cadda544a28f13ea2365b88 (z raportem Evaluatora 31-evaluator-r6.md), potem commit tego raportu. Ścieżki od src-tauri/frontend-v2/.

- `src/controller/entityCardRules.ts`: usunięte `claimCards` i mikrozadanie (przejmowanie kart z „—”). Nowa `buildingCardRulesWaitMarker` (linia 156) daje karcie budowanej bez wartości znacznik `<template data-rules-wait="generacja|klucz">` (linia 161). Po odpowiedzi podmieniane są tylko karty z tym samym znacznikiem (linie 129-130). Po nieudanym pobraniu znacznik zostaje, więc następne otwarcie tego samego zapytania wypełni także starą kartę. Karta z innym stanem nie jest ruszana.
- `src/ui/entityCards/buildingAdapter.ts` (linie 41 i 379): znacznik dołączany do SVG medalionu, czyli powstaje razem z tą konkretną kartą. Jest pusty, gdy wartości są w pamięci albo zainstalowany jest inny dostawca reguł (harnessy). `renderer.ts` bez zmian.
- `src/controller/buildingCardOnOpen.test.mjs`: dwa testy (linie 180 i 193). Usunięta jedna asercja o atrybucie `data-rules-wait` na elemencie karty, bo atrybutu na karcie już nie ma.
- `tools/repin-r4-exclusions.json`: buildingAdapter.ts 144 -> 147 wyłączeń (nowe portSha256/portBytes); suma w `verify-repin-r4-exclusions.test.mjs` 2357 -> 2360.

## TESTY

Czerwone bez poprawki (stare `entityCardRules.ts` i `buildingAdapter.ts`, nowe testy): buildingCardOnOpen.test.mjs 8 pass / 2 fail (testy 9 i 10). Z poprawką razem z buildingCardRules.test.mjs: 17/17.

| Bramka | Wynik |
|---|---|
| `tsc --noEmit` | EXIT 0 |
| `npm run check` | EXIT 0 |
| `node --test` (src i tools) | EXIT 0, 879 testów, 873 pass, 0 fail, 6 skip |
| `npm run harness:i18n` | EXIT 0 |
| `node tests/bridge_contract.cjs` | EXIT 0, PASS |
| `verify-k05b-copies.mjs --pin-dir` (9b019a7d8) | EXIT 0, VERIFY K05B: OK |
| `npx vite build` | EXIT 0 |
| `git diff --check` | EXIT 0 |
| `bramki-przed-push.mjs --base e9f7d849fa` (po commicie) | EXIT 0, szybkie zielone |
| `harness:c4` (edb8fb56) | EXIT 1, różnic=213, jsdomErrors=75 (liczby jak na bazie) |
| `harness:repin-ui2d` (07d2fbd72) | EXIT 1, różnic=357 (liczba jak na bazie) |

- W c4 i repin-ui2d porównałem tylko liczby z raportami Operatora i Evaluatora, nie linie różnic.
- `bramki-przed-push` w trybie szybkim nie uruchamia gpu3d-lokalnie, frontend-v2-testy-node ani bridge-contract-cjs. Dwie ostatnie uruchomiłem ręcznie (tabela). gpu3d nie uruchomiono.
- Tylko CI (nie uruchomione): frontend-v2.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml.
- Rust bez zmian, więc nie uruchamiano cargo test, fmt, clippy ani check 1.88.0 osobno.
- Sprawdzenie w jsdom z atrapą silnika, nie w przeglądarce ani w natywnej aplikacji.
- Odstępstwo od reguły dispatchu: vite build oraz harness c4 i repin-ui2d szły równolegle z cargo uruchomionym przez bridge_contract.cjs (limit czasu narzędzia przeniósł tamto polecenie w tło). Wyniki są jak w tabeli.

BLOKADY: brak. Znane czerwone na bazie: harness c4 i repin-ui2d.
RUNDY: 6/10
NASTĘPNY KROK: Final Control rundy 6.
DEPLOY/PUSH: NIE WYKONANO
