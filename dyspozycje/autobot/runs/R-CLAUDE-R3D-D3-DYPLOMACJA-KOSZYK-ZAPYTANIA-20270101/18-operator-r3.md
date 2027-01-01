STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101 (D3-41)
GOAL: Runda 3 wg 20-dispatch-r3.md: walidacja stron koszyka przez most (zakres po rozstrzygnieciu), komplet tabeli K1 (bez NIE_ZMIERZONO), lista dla D6 (LUKA-01/02), kontrakt dla D2 (LUKA-03), lista kluczy i18n dla D5 (LUKA-04). Kod tematu nie byl zmieniany w tej rundzie (rund 2 commit 57497ee817 + 05f1a9be82 pozostaja tipem kodu).
ZMIANY/COMMIT: Jedyna zmiana: ten raport (18-operator-r3.md) w runs/. Baza kodu: 57497ee817 (gałąź claude-wip/d3-koszyk, lokalnie, bez push). Zadne pliki gra/, rust-port/, src-tauri/ nie zmienione. Zarzuty rundy 2 sa odpowiedziane w 16-obrona-r2.md; ta runda uzupelnia tabele K1 i listy D6/D2/D5.

## 1. Zadanie 1 (niezacommitowane raporty)
git status w worktree przed runda: czysto. Raporty 11-evaluator-r1.md, 13-final-control-r1.md, 15-evaluator-r2.md sa juz w commicie 5b0314387 (dispatch r3). Nic do dopisania.

## 2. Tabela K1 (pin 07d2fbd72, sciezki gra/src/...; port = stan na 57497ee817)
| # | regula / funkcja weba | plik:linia (pin) | port | stan |
|---|---|---|---|---|
| K1-01 | validateTradeBasketSides (gift/trade/treaty) | game/diplomacy-trade-validation.ts:15 (reasony :22, :30) | domain/diplomacy_basket_validation.rs; bridge.rs:220 (EngineCommand::ValidateTradeBasketSides), bridge.rs:1503 basket_validation_for; view-model/src/basket_validation.rs | JEST (most + DTO), zapytanie mostu tak |
| K1-02 | isCurrencyProposalForbiddenDuringWar | game/diplomacy-war-gates.ts:48 | domain/diplomacy_war_gates.rs | JEST w domenie, BRAK zapytania mostu (D2/D6) |
| K1-03 | stripWithdrawnResourceAccessItems | game/diplomacy-proposals.ts:445 | domain/diplomacy.rs:3071 strip_withdrawn_resource_access_items | JEST w domenie, BRAK zapytania mostu |
| K1-04 | proposalHasResourceAccess | game/diplomacy-proposals.ts:436 | domain/diplomacy.rs:2497 has_resource_access | JEST w domenie, BRAK zapytania mostu |
| K1-05 | diplomacyNormalizeSurowiecIlosc | game/diplomacy-value-catalog.ts:344 (zakres 343-354) | domain/diplomacy.rs:2015 normalize_resource_quantity | JEST w domenie, parytet NIE zweryfikowany, BRAK zapytania mostu |
| K1-06 | diplomacyHandelSurowiecKrok (krok 10/1) | game/diplomacy-value-catalog.ts:321 (zakres 320-322) | brak (grep handel_surowiec_krok w rust-port: 0 trafien) | BRAK -> D6 (LUKA-D3-41-02) |
| K1-07 | diplomacySumPn (wycena strony koszyka w PW) | game/diplomacy-value-catalog.ts:478 | domain/diplomacy.rs:2086 sum_basket_pn, :2153 sum_basket_pn_with_options | CZESCIOWO w domenie (korekta: runda 2 pisala „brak portu”, to bylo bledne); parytet (miasto cityPn/cityWeight, level, tempo) NIE zweryfikowany; BRAK zapytania mostu -> D6 + D2 |
| K1-08 | resolveProposalPn (wycena stron propozycji PN) | game/diplomacy-pn-engine.ts:236 (sumy :251, :255) | domain/diplomacy.rs:2189, :2195 (sum_basket_pn_with_options) | CZESCIOWO; parytet do weryfikacji -> D6 |
| K1-09 | computeQuickDealBasket (SZYBKA UMOWA) | game/diplomacy-pn-engine.ts:407 | brak | BRAK -> D6 (LUKA-D3-41-02) |
| K1-10 | balanceGiveItemsToFairMin („Wyrownaj”) | game/diplomacy-ai-offer-balance.ts:677 | brak | BRAK -> D6 (LUKA-D3-41-02) |
| K1-11 | basketSummary (podsumowanie koszyka handlu/daru; web: summaryHtml) | ui/diplomacyTradeBasket.ts:2057 (wycena stron: sumBasketPn :214-221; opcje PN: basketPnOpts :194-212; tempo: resolveTempo :190-192) | brak skladania podsumowania w silniku; domena K1-07 tylko czesciowo | BRAK -> D6 (LUKA-D3-41-01) + kontrakt D2 |
| K1-12 | treatyBasketSummary (podsumowanie traktatu; web: treatySummaryHtml) | ui/diplomacyTradeBasket.ts:1110 | brak | BRAK -> D6 (LUKA-D3-41-01). Uwaga: w web nie ma funkcji o nazwie treatyBasketSummary; nazwa z atrapy TS. |
| K1-13 | walidacja czasu umowy (tryb z czasem trwania) | ui/diplomacyTradeBasket.ts:1357, :1385 | brak (validate_trade_basket_sides obejmuje tylko strony) | BRAK -> decyzja D6/D2 (nie wchodzi do validate_trade_basket_sides bez zmiany kontraktu) |
| K1-14 | kolejnosc walidacji formularza koszyka (bramka wojny przed stronami) | ui/diplomacyTradeBasket.ts:1310 (validateBasketForm), :1333, :1362/:1365, :1370 | brak po stronie silnika; kolejnosc opisana w sekcji D2 | do przekazania D2 |
| K1-15 | wariant „miasto” w wycenie koszyka (basketPnOpts actionId) | ui/diplomacyTradeBasket.ts:2555-2561 (basketActionId), :194-212 | czesciowo (ProposalPnOptions), nie zmierzone w diplomacy_basket.rs | NIE_ZWERYFIKOWANE w tej rundzie -> D6 |

Zakres „tempo gry i trudnosc strony w wycenie”: web przekazuje tempo (resolveTempo, ui:190) i difficulty (basketPnOpts, ui:194-212) do diplomacySumPn. Port przyjmuje opcje w sum_basket_pn_with_options (diplomacy.rs:2153); parytet wartosci nie mierzony w tej rundzie.

## 3. Walidacja stron przez most (zakres rundy 3)
Stan kodu bez zmian od rundy 2, potwierdzony przez grep i testy:
- bridge.rs:220 EngineCommand::ValidateTradeBasketSides; bridge.rs:1022 pole basket_validation; bridge.rs:1320 handler (adapter bez sesji zwraca blad); bridge.rs:1503 basket_validation_for.
- Zwrot walidacji jest kluczem i18n (diplomacy_basket_validation.rs:38-39), nie tekstem web.
- Test kontraktu: rust-port/engine/tests/bridge_contract.rs (validate_trade_basket_sides_answers_over_the_bridge_without_changing_state), wynik rundy 2: 71 passed.
- Frontend: diplomacyQueries.ts NIE podlaczone (decyzja LUKA-D3-41-03 przeniesiona do D2). Atrapa rzuca jawny blad „brak”, nie zwraca valid:true.

## 4. Kontrakt dla D2 (LUKA-D3-41-03, transport koszyka — DECYZJA D2, nie tego tematu)
- Komenda: `validate_trade_basket_sides`. Wejscie (snake_case, bridge.rs:220): `mode` (trade|gift|treaty), `give_items`, `receive_items` (BasketItemDto[]).
- Odpowiedz: pole `basketValidation` w BridgeResponse (bridge.rs:1022), ksztalt `{ valid: boolean, reason?: klucz i18n }` (view-model/src/basket_validation.rs, camelCase). Klucze: diplomacy.basket.gift_needs_give_item, diplomacy.basket.trade_needs_any_item (patrz sekcja 6, D5).
- TS: typ w bridgeTypes.ts (wariant EngineCommand, builder validateTradeBasketSides, BasketSidesValidationBridgeDto), pole basketValidation w commands.ts. Typy sprawdzone: bridgeTypes.typetest.ts (z rundy 2).
- Kolejnosc wywolan (wg web validateBasketForm, ui:1310): 1) bramka wojny dla waluty (isCurrencyProposalForbiddenDuringWar, ui:1333; w porcie K1-02 bez mostu), 2) czas umowy (ui:1357/1385, poza komenda), 3) walidacja stron (ui:1362/1365 -> validate_trade_basket_sides), 4) wycena PN stron (ui:1370, sumBasketPn -> K1-07 bez mostu), 5) podsumowanie (K1-11, bez mostu).
- Zapytanie synchroniczne vs asynchroniczny invoke: do rozstrzygniecia przez D2 (propozycja: koszyk czeka na wynik i przechowuje go per stan koszyka, jak w obronie r2). Do czasu decyzji diplomacyQueries.ts rzuca jawny blad „brak”.
- Stan „brak” w DTO nie jest dopuszczalny jako wartosc domyslna (valid:true zabronione).

## 5. Lista dla D6 (reguly gameplayu bez portu lub do weryfikacji; nie implementowane w tym temacie)
- D6-A handelSurowiecKrok — gra/src/game/diplomacy-value-catalog.ts:321-322. Brak w porcie.
- D6-B computeQuickDealBasket (szybka umowa) — gra/src/game/diplomacy-pn-engine.ts:407 (typy QuickDealInput/QuickDealResult nie mierzone). Brak w porcie.
- D6-C balanceGiveItemsToFairMin (wyrownanie) — gra/src/game/diplomacy-ai-offer-balance.ts:677. Brak w porcie.
- D6-D podsumowanie koszyka handlu/daru — gra/src/ui/diplomacyTradeBasket.ts:2057 (summaryHtml), skladowe :214-221 (sumBasketPn), :194-212 (basketPnOpts). Port: tylko sumy czesciowe (diplomacy.rs:2086, :2153).
- D6-E podsumowanie traktatu — gra/src/ui/diplomacyTradeBasket.ts:1110 (treatySummaryHtml). Brak.
- D6-F wycena PN stron: gra/src/game/diplomacy-value-catalog.ts:478 (diplomacySumPn; pozycje miasto cityPn/cityWeight, level, tempo) vs port diplomacy.rs:2086/2153. Parytet do weryfikacji i ewentualnego domkniecia.
- D6-G normalizacja ilosci surowca: gra/src/game/diplomacy-value-catalog.ts:344-354 vs domain/diplomacy.rs:2015. Parytet do weryfikacji.
- D6-H czas umowy w formularzu koszyka: gra/src/ui/diplomacyTradeBasket.ts:1357, :1385 (tekst z maxTurns). Brak w silniku.
- D6-I wojenna bramka waluty (domena JEST, brak mostu): gra/src/game/diplomacy-war-gates.ts:48. Do podpiecia (D2 lub osobny temat).
- Korekta zapisow rundy 2: w 14-operator-r2.md zrodla stripWithdrawn/proposalHasResourceAccess byly 418-420/409-415; poprawne na pinie to 445 i 436 (potwierdzone w 16-obrona-r2.md).

## 6. Lista dla D5 (LUKA-D3-41-04, klucze i18n; teksty z weba, PL zrodlowe, EN to propozycja do zatwierdzenia)
| klucz portu (stabilny, diplomacy_basket_validation.rs:38-39) | PL z weba (plik:linia, pin 07d2fbd72) | EN (propozycja) |
|---|---|---|
| diplomacy.basket.gift_needs_give_item | „Dodaj co najmniej jedną pozycję do daru” — gra/src/game/diplomacy-trade-validation.ts:22 | „Add at least one item to the gift” |
| diplomacy.basket.trade_needs_any_item | „Dodaj co najmniej jedną pozycję w „Co oddaję” lub „Co dostaję”” — gra/src/game/diplomacy-trade-validation.ts:30 | „Add at least one item to “I give” or “I receive”” |
| (poza portem, D2/D6 — bez klucza w tym temacie) czas umowy | „Wybierz czas umowy od 1 do {maxTurns} tur” — gra/src/ui/diplomacyTradeBasket.ts:1357 i :1385 | „Choose a deal duration from 1 to {maxTurns} turns” |

Schemat kluczy: w repo nie znaleziono kluczy kropkowych w locales/. Istniejacy schemat to Fluent: locales/pl/ui-diplomacy.ftl i locales/en/ui-diplomacy.ftl (identyfikatory w stylu dash, np. dabe-*, dtbt-*); dopuszczenia w tools/i18n/kod-en-dopuszczenia.tsv. D5 decyduje nazwy zgodne ze schematem. Zmiana nazwy klucza w Rust wymaga aktualizacji testu reason_keys_are_stable_i18n_keys (diplomacy_basket_validation.rs, ok. linii 157-165) i jest poza zakresem tego tematu bez decyzji. Tekst PL nie istnieje jeszcze w locales/ (grep na pinie i w worktree: 0 trafien).

## 7. Integracja origin (zadanie 3 dispatchu) — NIE WYKONANO, DECYZJA
- git fetch origin rust-port-wip/civ3-claude-20261220: wykonany (origin head 22d98831fd).
- Suchy test konfliktow: git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220 -> rc=0, bez konfliktow (tree 24da99963faa037258a0bb3603dc66c3a53301b1). Worktree nie zmieniony.
- Merge --no-ff NIE wykonany: CLAUDE.md (Bariery krytyczne) mowi, ze Operator nie integruje. Wymagana decyzja orkiestratora, czy merge ma byc wykonany przez Operatora, czy przez integracje.

## 8. Bramki (ta runda)
- npx tsc --noEmit (src-tauri/frontend-v2): rc=0.
- npm run check: rc=0 (verify-port-completeness: src=307, z_odpowiednikiem_w_webie=123, bez_wpisu=0, wyjatkow=1; verify-repin-*: niezgodnych=0).
- node --test src/controller/*.test.mjs: 311 pass, 0 fail.
- Bramki cargo (fmt/clippy/check/engine --lib/bridge_contract.cjs) NIE powtorzone w tej rundzie: kod nie zmienil sie od rundy 2 (ostatni wynik bridge_contract.cjs PASS, 16-obrona-r2.md, w tym engine 71/71 i civ_desktop_lib 1/1). CARGO_TARGET_DIR nie byl tworzony w tej rundzie; nic do usuniecia.
- git diff --check: do wykonania przed commitem (patrz sekcja commit).

## 9. Luki (nazwane)
- LUKA-D3-41-01 (wycena PN, podsumowanie koszyka i traktatu): D6 (D6-D, D6-E, D6-F). Czesciowa domena istnieje (diplomacy.rs:2086/2153), brak mostu i parytetu.
- LUKA-D3-41-02 (szybka umowa, wyrownanie, krok surowca): D6 (D6-A, D6-B, D6-C).
- LUKA-D3-41-03 (transport koszyka sync vs async): przeniesiona do D2 wg dispatchu r3; kontrakt w sekcji 4.
- LUKA-D3-41-04 (klucze i18n): D5; lista w sekcji 6.
- LUKA-D3-41-05 (diplomacyQueries.ts): atrapa z jawnym „brak”; podlaczenie po decyzji D2.
- LUKA-D3-41-06 (czas umowy, kolejnosc bramek): D6/D2, sekcje 5 (D6-H) i 4.
- LUKA-D3-41-07 (merge origin): decyzja orkiestratora, sekcja 7.

## 10. Kryteria dispatchu (stan po rundzie 3)
- K1: SPELNIONE (brak NIE_ZMIERZONO; parytety oznaczone jawnie jako do weryfikacji).
- K2 (zapytania przez most, test kontraktu): SPELNIONE dla validate_trade_basket_sides (rundy 2); podlaczenie TS przeniesione do D2 wg dispatchu.
- K3: testy kodu bez zmian od rundy 2; mutacja z rundy 2 (gift give/receive) ponownie nie powtarzana.
- K4: front (tsc, npm run check, testy kontrolera) zielone w tej rundzie; cargo z rundy 2; merge nie wykonany (sekcja 7).

TESTY: tsc rc=0; npm run check rc=0; node --test 311/0; merge-tree rc=0 bez konfliktow (suchy test).
BLOKADY: (1) decyzja orkiestratora: merge origin (sekcja 7) — sprzecznosc dispatchu z CLAUDE.md; (2) D2: transport sync/async (LUKA-03); (3) D5: nazwy kluczy zgodne ze schematem Fluent (LUKA-04); (4) D6: LUKA-01/02 i parytety D6-F/G.
RUNDY: 3/10
NASTEPNY KROK: Decyzja orkiestratora w sprawie merge origin/rust-port-wip/civ3-claude-20261220 (suchy merge czysty). Potem Evaluator r3 z tym samym ID; Final Control po nim. Transport koszyka (D2) i klucze (D5) poza tym tematem.
DEPLOY/PUSH: NIE WYKONANO
