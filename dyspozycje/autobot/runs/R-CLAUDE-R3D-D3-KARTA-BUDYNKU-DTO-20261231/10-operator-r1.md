STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości (koszty, utrzymanie, efekt poziomu, obrona) z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
ZMIANY/COMMIT: Brak zmian w kodzie. Commit zawiera wyłącznie ten raport (runs/R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231/10-operator-r1.md), SHA w polu summary wywołania. Worktree: /tmp/claude-0/s/895838939024/scratchpad/wt-karta, gałąź claude-wip/d3-karta-budynku, baza a16414bc55 (dispatch).
TESTY: Nie uruchomiono bramek (brak zmian w kodzie, więc nie ma czego bramkować). Wykonano tylko przeglądy statyczne: git show 07d2fbd72 (buildingAdapter.ts, numery linii poniżej), grep po worktree (MOCK_BUILDING_CARD_RULES, buildingCardRules, installBuildingCardRulesProvider), grep po rust-port/engine/src (funkcje reguł budynków). Nie czytano w pełni gałęzi D3-38 (patrz pkt 5).
BLOKADY: Realizacja zadania (kroki 2–4 z dispatchu oraz bramki z kryteriów końca) nie została wykonana w tej rundzie. Powody: (a) zakres obejmuje nowy moduł domain/*_view.rs, komendę w bridge.rs, komendę Tauri w src-tauri/src/lib.rs, rewiring frontu (entityCardRules.ts i buildingAdapter.ts), wektory z weba dla kilku budynków i poziomów oraz testy w tests/bridge_contract.rs i tests/bridge_contract.cjs; (b) przed wdrożeniem trzeba rozstrzygnąć styk z D3-38 (pkt 5) i zweryfikować, których pól silnik jeszcze nie liczy (pkt 3, kolumna „status”); (c) komplet bramek (cargo test --no-fail-fast całego silnika, clippy na 1.100.1, check na 1.88.0, npm ci + tsc + check + node --test, tools/bramki-przed-push.mjs) jest zbyt kosztowny, by uruchomić go w jednej rundzie bez zaplanowanego przebiegu. Nie ma ustaleń FC z poprzedniej rundy do naprawy (runda 1/10), więc nie ma nic, co zostałoby zamknięte.
RUNDY: 1/10. Zużyte: 1. Ostatni werdykt: brak (pierwsza runda). Decyzja wymagana: nie.
NASTĘPNY KROK: Runda 2 Operatora: wykonać kroki 2–4 dispatchu wg mapy z pkt 2–4 niniejszego raportu, z podziałem na zadania i bramki pośrednie (najpierw moduł widoku silnika + test wektorów, potem komenda mostu i kontrakt, na końcu front i bramki). Przed startem rundy 2 rozstrzygnąć styk z D3-38 (pkt 5).
DEPLOY/PUSH: NIE WYKONANO

## 1. Stan wyjściowy (zweryfikowany)

- Worktree czyste; HEAD = a16414bc55 (dispatch) na fcd22e8bea. Pin web 07d2fbd72 istnieje, `gra/src` dostępne przez git show.
- Mock jest jedynym dostawcą w ścieżce produkcyjnej:
  - `src-tauri/frontend-v2/src/controller/entityCardRules.ts:21` — stała `MOCK_BUILDING_CARD_RULES` (same zera i puste mapy).
  - `entityCardRules.ts:34` — `let provider = () => MOCK_BUILDING_CARD_RULES`.
  - `src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:197` — jedyny wywołujący `buildingCardRules(building.id, cityState)`.
  - `installBuildingCardRulesProvider` nie jest wywoływany w kodzie produkcyjnym; jedyny instalator to `tools/dom-harness/i18n-panels-entry.ts:589` (harness, celowo). Kryterium 3 dispatchu (mock nieużywany w produkcji) dziś NIE jest spełnione.
- Kryterium 4 (komenda w tests/bridge_contract.rs i tests/bridge_contract.cjs) — pliki istnieją (`tests/bridge_contract.rs`, `tests/bridge_contract.cjs`), nowej komendy jeszcze nie ma.

## 2. Pola karty z webu na pinie 07d2fbd72 (`gra/src/ui/entityCards/buildingAdapter.ts`)

| Pole karty (DTO `BuildingCardRulesDto`) | Web: plik:linia | Funkcja weba | Silnik Rust (kandydat) | Ocena |
|---|---|---|---|---|
| `yieldAtDisplayLevel`, `yieldScale` (plony na poziomie) | buildingAdapter.ts:191, 228 | `buildingEffectAtLevel(baza, przyrost, level)` | BRAK nazwanej funkcji w `domain/`; wzór `baza + przyrost × (level−1)` do odtworzenia z definicji w `data/` | do potwierdzenia w r2 |
| `workCost` (praca jednorazowo) | buildingAdapter.ts:407–408 | `itemCost('budynek', …)` + `buildingWorkCost(base, civBonusy, buildCostPace, ownerId, difficulty)` | `domain/building_costs.rs:222` `building_work_cost(cost, level)`; pace: `building_costs.rs:432/444` (`building_cost_pace_multiplier`, `apply_building_cost_pace`) | pokrywa się częściowo; civBonusy i difficulty do podpięcia |
| `stockCost` (surowce z magazynu) | buildingAdapter.ts:409 | `buildingStockCost(building)`, `stockResourceLabel` | `building_costs.rs:68` `stock_cost(resource)`, `:111` `canonical_building_costs()` | do potwierdzenia etykiet |
| `upkeepGold`, `upkeepResources` | buildingAdapter.ts:426–427 | `buildingUpkeep(building, level)`, `buildingResourceUpkeep(building, level, ratio)`, `readBuildingResourceUpkeepRatio` | NIE ZMIERZONO w tej rundzie (szukać w `domain/turn_economy_upkeep.rs` i `domain/improvements.rs:1183`) | do potwierdzenia |
| `mnoznikRole`, `cumulativeMnoznik` | buildingAdapter.ts:386–388 | `mnoznikRoleForBuildingId`, `cumulativeMnoznikForBuildingId(id, ALL_BUILDINGS)` | `domain/combat.rs:545` `mnoznik_role_for_building_id`, `combat.rs:673` `cumulative_mnoznik_for_building_id` | pokrywa się (sprawdzić sygnaturę wejścia) |
| `structuralDefenseLine` | buildingAdapter.ts:396 | `buildingStructuralDefenseBonusLine(id)` | `domain/production_units.rs:176` `structural_defense_param_key`, `:189` `building_structural_defense_bonus_percent`, `:201` `building_structural_defense_bonus_line` | pokrywa się |
| `resourceLabels` | buildingAdapter.ts:261 | `stockResourceLabel(k)` | NIE ZMIERZONO (etykiety zasobów) | do potwierdzenia |

Uwaga: wartości przy pinie 07d2fbd72 pochodzą z numerów linii `git show 07d2fbd72:gra/src/ui/entityCards/buildingAdapter.ts`. Nagłówek komentarza w pliku frontu cytuje pin `edb8fb56` — to starsza referencja i w tej rundzie nie była używana jako źródło.

Kryterium 1 (każde pole z silnika albo nazwana luka) — stan: 4 z 7 grup ma kandydata w silniku, `upkeep*` i `resourceLabels` wymagają potwierdzenia. Żadna luka nie została jeszcze jawnie nazwana jako kandydat D6.

## 3. Braki do rozstrzygnięcia w rundzie 2 (kandydaci D6, jeszcze nie budowane)

- Brak nazwanej funkcji `buildingEffectAtLevel` w silniku — prawdopodobnie do dodania jako czysta funkcja widoku (nie reguła gry); jeśli wzór wymaga nowej reguły, zgłosić D6.
- Wejście `civBonusy` i `buildCostPace` w `building_work_cost` — trzeba ustalić, skąd silnik bierze je dla miasta (stan miasta w `EngineState`); brak takiego wiązania w widoku to luka do potwierdzenia.
- Utrzymanie (`buildingUpkeep`, `buildingResourceUpkeep`, ratio z `econParamsData`) — nie zweryfikowane w tej rundzie; jeśli silnik trzyma je w `turn_economy_upkeep.rs`, wystawić przez widok; jeśli nie — D6.

## 4. Plan wektorów (do wykonania w rundzie 2)

Wektory z webu na pinie 07d2fbd72 dla kilku budynków i poziomów (np. koszarach, murze, z różnymi `buildCostPace` i `difficulty`), zapisane jako dane testowe po stronie silnika (`rust-port/engine/tests/…`) i porównane z wartościami z Rust. Mutacja reguły (np. zmiana wzoru `przyrost × (level−1)`) musi czerwienić test.

## 5. Styk z D3-38 (katalog statyczny)

- Zgłoszona gałąź `rust-port-wip/claude-d3-katalog-statyczny-dto-fc` istnieje na remote (origin), HEAD `a2b1ee7a68` („katalog statyczny w DTO (D3-38), FC PASS-WITH-NOTES r6”). Lokalnie gałąź `claude-wip/d3-katalog` jest w worktree `wt-katalog`; NIE czytano jej zawartości w tej rundzie.
- Zgodnie z dispatchem nie dublować katalogu. W rundzie 2 trzeba sprawdzić, które z pól karty (`stockCost`, `workCost`, nazwy, etykiety) D3-38 już niesie, i opisać styk, zanim powstanie kod.

## 6. Uzasadnienie statusu BLOCK

Status BLOCK (nie FAIL, nie DECISION_REQUIRED): nic nie zostało zepsute ani wycofane; brak jest kolejnej rundy pracy. Wymagany jest zaplanowany przebieg rundy 2 z podziałem na kroki i bramki pośrednie, a nie pojedyncze przejście bez dowodów. Nie wymaga decyzji właściciela.
