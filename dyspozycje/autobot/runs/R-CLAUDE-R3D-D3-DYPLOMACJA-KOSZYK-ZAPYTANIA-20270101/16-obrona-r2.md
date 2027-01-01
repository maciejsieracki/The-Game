STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101 (D3-41)
GOAL: Obrona rundy 2 (poprawka kodu Operatora wg zarzutów 1-7 Evaluatora r2, 15-evaluator-r2.md). Cel końcowy tematu: wycena, walidacja stron, szybka umowa i wyrównanie koszyka liczone przez most, nie przez atrapę. W tej rundzie: zarzuty 1, 2, 3, 4, 5, 6 rozstrzygnięte (PRZYJMUJĘ z dowodem, ODRZUCAM nie użyto). Otwarte wyłącznie: transport koszyka (LUKA-D3-41-03, decyzja właściciela) oraz luki D6 (LUKA-D3-41-01/02).
ZMIANY/COMMIT: Baza tej rundy: a147e9c196 (kod 05f1a9be82). Zmiany obrony w commicie na gałęzi claude-wip/d3-koszyk (lokalnie, bez push), wyłącznie w allowliście: src-tauri/frontend-v2/src/controller/bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, diplomacyQueries.ts, diplomacyQueries.test.mjs (nowy), runs/.../16-obrona-r2.md. Pliki 11-evaluator-r1.md, 13-final-control-r1.md, 15-evaluator-r2.md pozostają nieśledzone i NIE są w commicie. Rust (rust-port/*) w tej rundzie NIE zmieniany. SHA: patrz pole commit wyniku (commit obrony na gałęzi tematu).

ODPOWIEDZI NA ZARZUTY

1. PRZYJMUJĘ. Tabela K1 uzupełniona o plik:linia na pinie 07d2fbd72 (git show/git grep), zmierzone:
   - computeQuickDealBasket: gra/src/game/diplomacy-pn-engine.ts:407 (port: BRAK, LUKA-D3-41-02).
   - balanceGiveItemsToFairMin: gra/src/game/diplomacy-ai-offer-balance.ts:677 (port: BRAK, LUKA-D3-41-02).
   - diplomacySumPn: gra/src/game/diplomacy-value-catalog.ts:478; wycena stron w pn-engine: gra/src/game/diplomacy-pn-engine.ts:251, :255 (port: BRAK, LUKA-D3-41-01).
   - diplomacyHandelSurowiecKrok: gra/src/game/diplomacy-value-catalog.ts:321 (port: BRAK, LUKA-D3-41-02).
   - diplomacyNormalizeSurowiecIlosc: gra/src/game/diplomacy-value-catalog.ts:344 (port: JEST w domenie, BRAK zapytania mostu).
   - isCurrencyProposalForbiddenDuringWar: gra/src/game/diplomacy-war-gates.ts:48 (JEST w domenie, BRAK zapytania mostu).
   - stripWithdrawnResourceAccessItems: gra/src/game/diplomacy-proposals.ts:445 (JEST w domenie, BRAK zapytania mostu).
   - proposalHasResourceAccess: gra/src/game/diplomacy-proposals.ts:436 (JEST w domenie, BRAK zapytania mostu).
   - validateTradeBasketSides: gra/src/game/diplomacy-trade-validation.ts:15 (JEST, most + DTO).
   - basketSummary / treatyBasketSummary: NIE_ZMIERZONO NA PINIE. Dowód: git grep -i "basketSummary|treatyBasketSummary|basketPreview|computeBasketSummary|fairMinPn" na 07d2fbd72 w gra/src/*.ts nie daje funkcji o tych nazwach (jedyny trafiony „BasketSummary” to RecruitBasketSummary, gra/src/game/empire-recruit-plan.ts:125, to inna reguła). Źródło wyceny podsumowania trzeba wskazać w kolejnej rundzie albo zgłosić jako D6; nie wymyślam pliku:linia.
   - Korekta poprzedniej tabeli: numery 418-420 i 409-415 z 14-operator-r2.md były błędne dla pinu 07d2fbd72; poprawne to 445 i 436 (powyżej).

2. PRZYJMUJĘ. Atrapa nie zwraca już valid:true dla żadnego wejścia. Dowód: src-tauri/frontend-v2/src/controller/diplomacyQueries.ts, createMockDiplomacyQueries:
   - validateTradeBasketSides rzuca Error „frontend-v2: validateTradeBasketSides = brak (LUKA-D3-41-03, DECISION_REQUIRED: synchroniczne zapytanie vs asynchroniczny invoke mostu)”.
   - basketSummary rzuca Error „... = brak (LUKA-D3-41-01 ...)” zamiast stałego validation: { valid: true }.
   - usunięta nieużywana stała relation (obowiązkowe dla tsc).
   Podłączenie do mostu w TS NIE wykonane: wymaga decyzji właściciela o transporcie (sync vs async invoke, pamięć podręczna), więc jest to DECISION_REQUIRED (LUKA-D3-41-03). Nie wstawiono żadnej reguły w TS (P5.13).
   Dowód testowy: src-tauri/frontend-v2/src/controller/diplomacyQueries.test.mjs, 3 testy zielone (assert.throws na validateTradeBasketSides i basketSummary dla wejść [] i [ITEM]).

3. PRZYJMUJĘ. Typ TS nowej komendy dodany zgodnie z rust-port/engine/src/bridge.rs (EngineCommand::ValidateTradeBasketSides, pola snake_case mode/give_items/receive_items) i rust-port/view-model/src/basket_validation.rs (BasketSidesValidationDto, camelCase):
   - bridgeTypes.ts: wariant { kind: 'validate_trade_basket_sides'; mode: BasketTradeModeBridge; give_items: BasketItemDto[]; receive_items: BasketItemDto[] } w unii EngineCommand; pole basketValidation?: BasketSidesValidationBridgeDto w odpowiedzi; builder validateTradeBasketSides(...); typ BasketSidesValidationBridgeDto = { valid: boolean; reason?: string }.
   - commands.ts: basketValidation?: BasketSidesValidationBridgeDtoT w BridgeResponse (ten sam kształt co diploList/fieldBattle).
   - bridgeTypes.typetest.ts: dopisany wariant do RUST_COMMAND_KINDS (30 rodzajów), próbki CommandSamples dla validate_trade_basket_sides, _CmdValidateTradeBasketSides, _BasketSidesValidationDto, basketValidation w dwóch typach odpowiedzi.
   Dowód: npx tsc --noEmit w src-tauri/frontend-v2: rc=0 (po wcześniejszym rc=2 z brakującym wariantem w typetest, naprawionym).

4. PRZYJMUJĘ JAKO ZALEŻNOŚĆ FRONTU (drugi wariant zarzutu). Klucze diplomacy.basket.gift_needs_give_item i diplomacy.basket.trade_needs_any_item NIE są dodawane w tej rundzie. Dowód: grep -rl „gift_needs_give_item|trade_needs_any_item” locales → 0 trafień (słownik PL to locales/pl/*.ftl w korzeniu repo). Słownik jest POZA allowlistą dispatchu (allowlista dla src-tauri: controller/ i testy; tools/i18n/kod-en-dopuszczenia.tsv to plik dopuszczeń, nie słownik). Nazwane jako LUKA-D3-41-04: front musi dodać tłumaczenia przed podpięciem komponentu. Nie wymyślam tekstu bez zgody właściciela na rozszerzenie allowlisty.

5. PRZYJMUJĘ. Bramki uruchomione w worktree (npm ci w src-tauri/frontend-v2 rc=0):
   - npx tsc --noEmit: rc=0.
   - npm run check: rc=0 (ostatni przebieg po typetest; obejmuje verify-port-completeness: src=307 z_odpowiednikiem_w_webie=123 bez_wpisu=0 wyjątków=1, verify-pin-copies, verify-repin-*: niezgodnych=0).
   - node --test src/controller/*.test.mjs: 311 passed, 0 failed (w tym 3 nowe z diplomacyQueries.test.mjs).
   - node tests/bridge_contract.cjs (CARGO_TARGET_DIR prywatny, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0): PASS. Zawiera: civ-engine tests/bridge_contract.rs 71 passed, 0 failed; civ_desktop_lib (src-tauri) 1 passed, 0 failed; „frontend contract: PASS”; „tauri shell behavioral probe: PASS”; „bridge contract tests: PASS”.
   - Bramki Rust nie uruchamiano ponownie: ta runda nie zmienia rust-port/*. Poprzednie wyniki (cargo fmt/clippy/check, engine 285 --lib, view-model) pozostają z rundy 2 Operatora.
   - Worktree .target usunięty; tymczasowe kopie gate’a w /tmp (the-game-bridge-contract-tauri-*, civ-engine-bridge-*) usunięte.

6. PRZYJMUJĘ (potwierdzone). Zmiana derive Eq (EngineCommand, BridgeRequest) nie psuje src-tauri: bridge_contract.cjs kompiluje i testuje civ_desktop_lib (log: „Running unittests src/lib.rs (…civ_desktop_lib…)”, 1 passed, 0 failed). Dodatkowo grep po src-tauri/src: brak porównań == / != i brak HashMap/HashSet/BTree na EngineCommand, BridgeRequest, BridgeResponse (jedyne użycia to konstrukcja i przekazanie przez funkcje/closure, np. src-tauri/src/gpu3d/map_block_tests.rs:42, window_keys.rs:557 `const START: EngineCommand`).

7. Zgodne z dispatchem, bez zmian: ODNOTOWANE (Evaluator potwierdził). Nie wymaga odpowiedzi poza potwierdzeniem; reguła engine/most bez zmian w tej rundzie.

DECYZJA WŁAŚCICIELA (wymagana, nie rozstrzygam sam):
- LUKA-D3-41-03 (DECISION_REQUIRED): zapytania koszyka w diplomacyQueries.ts są synchroniczne (ZAŁOŻENIE P5.6-Z5), a most Tauri jest asynchroniczny (invoke). Trzeba wybrać: (a) koszyk czeka na odpowiedź mostu i przechowuje wynik w pamięci podręcznej per stan koszyka, albo (b) inna forma. Bez tej decyzji podłączenie TS do validateTradeBasketSides nie jest bezpiecznie wykonalne; atrapa rzuca jawny błąd „brak”.
- LUKA-D3-41-04 (zależność frontu): dodanie tłumaczeń kluczy diplomacy.basket.* do locales/pl/*.ftl wymaga rozszerzenia allowlisty albo osobnego tematu frontu.
- LUKA-D3-41-01 (wycena PN, podsumowanie koszyka, źródło basketSummary nieustalone na pinie) i LUKA-D3-41-02 (szybka umowa, wyrównanie, krok surowca): zakres D6 lub osobna runda.

BLOKADY: Brak blokad dla zakresu obrony. Otwarte: LUKA-D3-41-03 (decyzja), LUKA-D3-41-04 (zależność frontu), LUKA-D3-41-01/02 (D6). Pełne bramki src-tauri testów (poza bridge_contract.cjs) i bramki Rust nie uruchamiane w tej rundzie (brak zmian Rust).

TESTY (dokładne wyniki): tsc rc=0; npm run check rc=0; node --test src/controller/*.test.mjs: 311/311 pass; bridge_contract.cjs: PASS (engine 71/71, civ_desktop_lib 1/1, frontend contract PASS, tauri shell probe PASS); git diff --check: czysto.

RUNDY: 2/10
NASTĘPNY KROK: (1) Właściciel rozstrzyga LUKA-D3-41-03 (transport koszyka: sync vs async). (2) Po decyzji: podłączenie validateTradeBasketSides w diplomacyQueries.ts przez most i test; dodanie kluczy i18n (po rozszerzeniu allowlisty). (3) Evaluator r3 i Final Control po nowym wytworze.
DEPLOY/PUSH: NIE WYKONANO
