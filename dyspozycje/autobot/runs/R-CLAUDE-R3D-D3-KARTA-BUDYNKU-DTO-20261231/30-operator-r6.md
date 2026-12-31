# R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 — raport Operatora, runda 6

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
BAZA RUNDY: 7fa398274e (9cb64ae8e7 + dispatch r6).

## ZMIANY/COMMIT

Commity: 89c7289b98a8b27b52ecb86a25a6b7322c1ad841 (poprawka), d3f2e248c8b5be6a5c7598919e4eadc39f01e6aa (angielskie dane testu i komentarz), oraz commit tego raportu.

1. Raporty w runs/: na starcie rundy drzewo było czyste (`git status`: nothing to commit), więc nie było niezacommitowanych raportów.
2. Karta poza panelem (ścieżki od src-tauri/frontend-v2/):
   - `src/controller/entityCardRules.ts`: brak wpisu w pamięci podręcznej uruchamia pobranie tego jednego zapytania `get_building_card_rules`; po odpowiedzi wpis trafia do pamięci, a w karcie podmieniane są tylko sekcje `yield`, `cost-build`, `cost-upkeep`. Zmiana sesji gry usuwa wpisy. Brak odpowiedzi silnika = zostaje „—”, następne otwarcie pyta ponownie.
   - `src/controller/buildingCardRedraw.ts` (nowy): podmiana sekcji przez te same `buildEntityCardData` i `renderEntityCard`.
   - `src/controller/cityPanelHost.ts`: `createCityPanelHost` (wołane raz z main.ts:365) instaluje źródło (generacja sesji, `send`, podmiana).
   - `src/controller/cityPanelMount.ts`: prefetch panelu używa tej samej funkcji `requestBuildingCardRules`.
   - Mechanizm siedzi w odczycie reguł, przez który przechodzi adapter, więc obejmuje każde wejście; pinowanych renderer.ts, techDiscoveryNotice.ts ani miejsc wywołań nie zmieniano.
3. Martwe `civBonusy` usunięte: `buildingAdapter.ts` (pole, komentarz, import `CivBonusLiteDto`), `viewmodel/types.ts` (`BuildingCardStateDto`), `k05b-karty.ts` (linia w `cityState` i lokalny typ).
   - `tools/dom-harness/verify-k05b-copies.mjs`: nowa lista `REMOVED_PIN_LINES` z jednym wpisem (blok 7639-7667, linia `civBonusy: cfg.getCivBonusy?.(ownerId),`); linia musi wystąpić w pinie dokładnie raz, reszta bloku nadal bajtowo równa pinowi.
   - `tools/repin-r4-exclusions.json`: buildingAdapter.ts 147 -> 144 wyłączeń, nowe portSha256/portBytes; suma w `verify-repin-r4-exclusions.test.mjs` 2360 -> 2357.
   - `civBonusy` w k05a, k06b i legacy fallbacku zostały: są czytane.

## TESTY

Nowy plik `src/controller/buildingCardOnOpen.test.mjs` (8/8), panel miasta nie jest w nim otwierany. Wejścia: dialog, inline, hover, link „poprzedni poziom” z karty budynku, link z karty technologii, karta boczna powiadomienia o technologii (z przyciskiem zamknięcia), oraz odczyt z pamięci i nowa sesja, oraz brak odpowiedzi.
Mutacje: usunięcie wywołania `fetchOnOpen` -> 0 pass / 8 fail; wyłączenie instalacji źródła w `createCityPanelHost` -> 0 pass / 8 fail. Pliki przywrócone.

Bramki (logi: scratchpad/r6-gates/):

| Bramka | Wynik |
|---|---|
| front `tsc --noEmit` | EXIT 0 |
| `npm run check` | EXIT 0 |
| `node --test` (frontend-v2, po ostatniej zmianie) | EXIT 0, 871 pass, 0 fail |
| `npm run harness:i18n` | EXIT 0 |
| `verify-k05b-copies.mjs` (pin 9b019a7d8) | VERIFY K05B: OK |
| `bramki-przed-push.mjs --base 9cb64ae8e7 --pelne` | EXIT 1: czerwona tylko i18n-kod-en (3 literały w nowym teście, 1 komentarz w types.ts); zielone: git-diff-check, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs (`node tests/bridge_contract.cjs`) |
| `bramki-przed-push.mjs --base 9cb64ae8e7` (po poprawce, commit d3f2e248c8) | EXIT 0, szybkie zielone, w tym i18n-kod-en |

Długich bramek (gpu3d, bridge_contract) nie powtarzano po poprawce d3f2e248c8 (dane testu i komentarz). Poprawkę zapisano, gdy trwała gpu3d-lokalnie.
Rust bez zmian w tej rundzie, więc nie uruchamiano osobno cargo test, fmt, clippy ani check 1.88.0.
Tylko CI (nie uruchomione): frontend-v2.yml (harness mapa-duza, newgame), tauri-gpu3d.yml, tauri-windows.yml, msrv.yml.

4. Harness c4 i repin-ui2d (porównanie drzewa tej rundy z bazą 71ea20b1aa):
   - `npm run harness:c4 -- --pin-dir <git archive edb8fb56>`: EXIT 1 po obu stronach, różnic=213, jsdomErrors=75; `diff` posortowanych linii RÓŻNICA pusty.
   - `npm run harness:repin-ui2d -- --web-dir <git archive 07d2fbd72>`: EXIT 1 po obu stronach, różnic=357; `diff` linii z „różnic” pusty. W kopii weba w scratchpadzie utworzono puste katalogi `gra/src/audio/utwory/*`.
   - Nie naprawiano.

## UWAGI dla Evaluatora

- Wyjątek w `verify-k05b-copies.mjs` to świadome odejście bramki kopii od „bajtowo = pin” o jedną linię.
- Karta czekająca na wartości jest rozpoznawana po „—” w koszcie budowy i atrybucie `data-rules-wait`. Gdyby w jednym zadaniu JS powstały dwie karty tego samego budynku z różnym stanem i obie bez wpisu, obie dostałyby wartości pierwszego zapytania. Żadne obecne wejście tak nie robi.
- Kryterium 1 sprawdzono w jsdom z atrapą silnika, nie w przeglądarce ani w natywnej aplikacji.

BLOKADY: brak. Znane czerwone na bazie: harness c4 i repin-ui2d.
RUNDY: 6/10
NASTĘPNY KROK: Evaluator i Final Control rundy 6 (ten sam ID).
DEPLOY/PUSH: NIE WYKONANO
