STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (D3-39)
GOAL: Karta budynku we froncie pokazuje wartości (koszty, utrzymanie, efekt poziomu, obrona) z reguł silnika, zgodne z webem na pinie 07d2fbd72, zamiast MOCK_BUILDING_CARD_RULES.
ZMIANY/COMMIT: Gałąź claude-wip/d3-karta-budynku, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-karta. Commity w kolejności:
  - 57fde8a59b — krok (a): moduł widoku silnika, DTO i walidacja w view-model, wektory z weba (352 przypadki), rejestracja targetu.
  - dc7a2cdf7a — krok (b): komenda mostu GetBuildingCardRules, testy kontraktu Rust, typy frontu (bridgeTypes.ts, commands.ts, viewmodel/types.ts, typetest).
  - (SHA poprawki) — poprawka języka wg bramki check-new-code-en: komentarz "Brak..." i identyfikator `miasto` po angielsku.
  - (SHA raportu) — ten plik.
  Krok (c) (front: produkcyjny dostawca wartości, usunięcie mocka ze ścieżki produkcyjnej) NIE wykonany, patrz BLOKADY. Allowlista: nie dotknięto gra/, WERSJE.md, playbook.json, reguł D6; nie użyto git add -A.
TESTY:
  Silnik i kontrakt (wszystko zielone):
  - tests/building_card_web_vectors (cargo test --locked): 4/4. 352 przypadki z kodu weba na pinie 07d2fbd72 (generator tests/building_card_gen_web_vectors.mjs; 17 budynków, poziomy, tempo x trudność, właściciel, bez miasta). Porównanie bit w bit dla wszystkich pól karty.
  - Mutacja: wzór poziomu `baza + przyrost*(n-1)` zmieniony na `baza + przyrost*n` w economy_upkeep_p2 -> test wektorów CZERWONY (FAILED); przywrócono, diff pusty.
  - bridge_contract (cargo test --locked --test bridge_contract): 67/67 (w tym nowy get_building_card_rules_dispatch_is_read_only_and_answers_the_rules).
  - suite_guard: 7/7 (rejestracja targetu).
  - Pełny cargo test -p civ-engine --no-fail-fast (przed ostatnią rejestracją targetu i poprawkami komentarzy): 5927 passed, 0 failed, 53 binarki.
  - view-model: cargo test --no-fail-fast: wszystkie binarki zielone.
  - client: cargo test --no-fail-fast: 144 passed, 0 failed, 6 binarek. renderer: cargo test --no-fail-fast: 856 passed, 0 failed, 130 binarek.
  - clippy (cargo +1.100.1 clippy --all-targets -- -D warnings): view-model OK, civ-engine OK (ostatni przebieg po wszystkich zmianach: OK).
  - cargo +1.88.0 check --locked (civ-engine): OK. Uwaga: bez --all-targets (pełne MSRV jest w CI).
  - src-tauri: cargo check --lib: OK. client i renderer: cargo check --all-targets: OK.
  - engine_inputs (renderer/tools/web_compare): cargo fmt --all --check OK; cargo clippy --locked --all-targets -- -D warnings OK.
  - rustfmt --check: OK dla nowych plików i bridge.rs.
  Front (src-tauri/frontend-v2):
  - npm run typecheck OK; typecheck:harness OK; npm run check OK (wszystkie weryfikatory: pin-copies, repin-ui2/ui3/r4-exclusions, port-completeness).
  - node --test: 862 testów w 89 plikach: 856 pass, 0 fail, 6 skipped (skipped były w stanie wyjściowym; po ostatnich zmianach w TS wykonano typecheck i check).
  - harness:i18n OK, harness:i18n:mutate OK, harness:newgame-rust-path OK (24 przypadki, 0 niespełnionych), node --test tools/check-frontend-ci-paths.test.mjs 11/11.
  Kontrakt/bramki:
  - node tests/bridge_contract.cjs --handlers-only: PASS (bez próbki zachowania Tauri).
  - tools/i18n/check-new-code-en.mjs (zakres commitów): 0 trafień blokujących po poprawce; 7 ostrzeżeń nieblokujących (istniejący typ MiastoParams, nazwy plików).
  - git diff --check: czysto.
  NIE uruchomiono (świadomie): bramki --pelne z tools/bramki-przed-push.mjs w całości (gpu3d-lokalnie, bridge-contract-cjs w pełnym trybie z probą Tauri), harness mapy-dużej (Chromium, tylko CI), pliki CI tylko dla Windows/MSRV all-targets. Uruchomiono ręcznie ich odpowiedniki z listy powyżej.
BLOKADY:
  1. Krok (c) front NIE wykonany (kryterium 3 i część kryterium 1 NIE spełnione). Stan: src-tauri/frontend-v2/src/controller/entityCardRules.ts nadal ma domyślnego dostawcę MOCK_BUILDING_CARD_RULES (provider = () => MOCK); src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:197 wywołuje buildingCardRules(...) synchronicznie. Wywołujący produkcyjny src-tauri/frontend-v2/src/ui/cityPanel/k05b-karty.ts:365-381 (buildBuildingDetailCardViaEntityCard) też jest synchroniczny i nie ma dostępu do mostu. Kontrakt P5.4-Z5 (cache per stan, transport NIE_ZMIERZONO) wymaga wybrania jednego z dwóch sposobów: (a) prefetch odpowiedzi get_building_card_rules dla budynków panelu przy otwarciu miasta (controller/cityPanelMount.ts już wysyła get_city_panel i może dołożyć to zapytanie), albo (b) asynchroniczne dobudowanie karty po odpowiedzi. Przy każdym wariancie: brak wartości w cache ma pokazać jawny stan (nie zera z mocka), a tools/repin-r4-exclusions.json musi odzwierciedlić zmianę tekstu adaptera (verify-repin-r4-exclusions pilnuje tej treści). Nie jest to błąd kompilacji; to ograniczenie synchronicznego kontraktu w warstwie legacy.
  2. Kryterium 4 w literze: tests/bridge_contract.cjs sprawdza wyłącznie listę handlerów Tauri (EXPECTED_TAURI_HANDLERS). Nowa komenda idzie przez jeden handler `engine_command`, więc nie ma osobnego wpisu w .cjs. Wpis w rust-port/engine/tests/bridge_contract.rs jest. Decyzja: czy kontrakt JS ma listować komendy silnika (wymagałoby to zmiany modelu kontraktu, nie tylko listy) czy uznajemy wpis w .rs za spełnienie.
  3. Luka civBonusy (nazwana w DTO gaps, GAP_CIV_BONUSY): koszt pracy liczony bez bonusów cywilizacji. Web przekazuje cityState.civBonusy (produkcyjnie z K05B cfg.getCivBonusy), a katalog budynków (era_building_catalog) też liczy z pustymi markerami. Kandydat D6: markery civ_matrix w zapytaniu o kartę. Do zamknięcia w rundzie 3 razem z (c), albo jako świadoma luka.
  4. Zmiana procesu (do akceptacji): tests/suites/generate.py dostał wpis MANUAL_STANDALONE dla nowego targetu building_card_web_vectors (angielski powód), bo generator dopisuje moduły do g01..g12 i te linie zawierają polskie słowa, które bramka języka liczy jako dodane. Wygenerowany blok Cargo.toml i README są zgodne (generate.py --check: OK).
RUNDY: 2/10. Zużyte: 2 (runda 1: BLOCK bez zmian; runda 2: ta). Ostatni werdykt: brak (runda 2 nie była jeszcze przekazana Final Control). Decyzja wymagana: TAK, w zakresie pkt 1 i 2 (sposób prefetch/async dla karty; forma kontraktu bridge_contract.cjs). Pkt 3 i 4 wymagają tylko akceptacji.
NASTĘPNY KROK: Runda 3: (c) front: wybrany wariant prefetch lub async; cache w controller/entityCardRules.ts z jawnym stanem "brak danych" zamiast zer; MOCK zostaje tylko w testach/harnessie, nie w ścieżce produkcyjnej; w buildingAdapter.ts poprawka zadowolenia na zadowolenieAtDisplayLevel/zadowolenieScale (dziś front formatuje Szczęście z baza/przyrost, czyli inaczej niż web); aktualizacja tools/repin-r4-exclusions.json; testy node dla adaptera z dostawcą z cache; następnie bramki frontu i pełny tools/bramki-przed-push.mjs --pelne. Potem Operator/Evaluator/Final Control; integracja i deploy dopiero po osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO

## Szczegóły techniczne

### Stan wejściowy i styk z D3-38
- Pin web: 07d2fbd72. Źródło wartości: gra/src/ui/entityCards/buildingAdapter.ts @ 07d2fbd72 (wywołania 1:1 w generatorze wektorów).
- Katalog statyczny D3-38 (a2b1ee7a68, rust-port/engine/src/domain/static_catalog_view.rs) niesie `buildings` jako surowy JSON i nie zawiera pól karty. DTO karty nie powiela stałych danych (baza, przyrost, koszt bazowy, nazwy, koszt_surowce surowo). Zwraca wyłącznie wartości zależne od poziomu, trudności, tempa i stanu sesji. Yields na poziomie są zależne od poziomu, więc są w odpowiedzi.

### Pola DTO (civ_view_model::BuildingCardRulesDto, JSON camelCase)
- yieldAtDisplayLevel, yieldScale: buildingEffectAtLevel dla 7 kluczy plonu (praca, pieniadz, zywnosc, nauka, kultura, zadowolenie, obrona).
- zadowolenieAtDisplayLevel, zadowolenieScale: silnik buildingHappinessAtLevel (ryczałt +1 i przyrost), null/pusta gdy budynek nie daje Szczęścia albo skala płaska. Pole dodane względem pierwotnego kształtu TS, bo front dziś formatuje Szczęście z baza/przyrost (rozjazd z webem).
- mnoznikRole, cumulativeMnoznik: mnoznikRoleForBuildingId, cumulativeMnoznikForBuildingId (combat::unit_building_bonuses).
- structuralDefenseLine: buildingStructuralDefenseBonusLine z wartością z miasto-params.json.
- workCost: itemCost(budynek, poziom 1) -> building_work_cost_web z tempem i trudnością sesji; bez civBonusy (luka).
- stockCost: buildingStockCost w kolejności koszt_surowce (drewno, kamien, cegla).
- upkeepGold, upkeepResources: buildingUpkeep i buildingResourceUpkeep z poziomem utrzymania jak w adapterze (hasCity ? displayLevel : 1) i ratio z econ-params dla trudności. UWAGA: komentarz w TS typie mówił "buildingUpkeep(def, 1)"; liczymy wg adaptera (poziom wyświetlany), bo to zachowanie weba.
- resourceLabels: stockResourceLabel dla kluczy stockCost i upkeepResources.
- gaps: ["civBonusy"].
- Mapy są uporządkowane (własny typ OrderedNumberMap z serializacją jako obiekt JSON), bo kolejność wypisu surowców jest częścią treści karty.

### Źródła funkcji silnika (bez drugiej kopii reguł)
- turn_economy::economy_upkeep_p2 (buildingEffectAtLevel, buildingUpkeep, buildingResourceUpkeep, read_building_resource_upkeep_ratio)
- economy_yield::building_happiness_at_level
- production_units::item_cost, building_structural_defense_bonus_line, structural_defense_param_key
- building_costs::p6_7b (building_stock_cost, stock_resource_label, PaceInput) i building_costs::repin_b2::building_work_cost_web
- combat::unit_building_bonuses (mnoznik)
- playable::replace_difficulty_of (etykiety trudności sesji: "Normalny" i klucz "normal" są akceptowane; nieznana wartość to błąd, nie zgadywanie)

### Most
- EngineCommand::GetBuildingCardRules { building_id, display_level, has_city, owner_id }; odpowiedź BridgeResponse.buildingCardRules obok result; read-only (bez StateChanged); nieznany budynek = engine_rejected; wynik przechodzi validate_building_card_rules.
- Trudność i tempo nie są w zapytaniu: pochodzą z state.params sesji (zgodnie z kryterium "zależy od trudności/tempa sesji").

### Zmiany w plikach (kompletne, z allowlisty)
- rust-port/view-model/src/building_card.rs (nowy), rust-port/view-model/src/lib.rs
- rust-port/engine/src/domain/building_card_view.rs (nowy), rust-port/engine/src/domain/mod.rs
- rust-port/engine/src/bridge.rs, rust-port/engine/tests/bridge_contract.rs
- rust-port/engine/tests/building_card_web_vectors.rs, building_card_web_vectors.json, building_card_gen_web_vectors.mjs (nowe)
- rust-port/engine/Cargo.toml (blok generowany), rust-port/engine/tests/suites/generate.py (wpis MANUAL_STANDALONE), rust-port/engine/tests/suites/README.md (generowany)
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts, entityCardRules.ts (tylko pola MOCK), src-tauri/frontend-v2/src/viewmodel/types.ts
- dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231/14-operator-r2.md (ten raport)
- Plik .target/ (CARGO_TARGET_DIR tematu) usunięty po bramkach.

### Uwagi procesowe
- Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com> oraz Claude-Session, zgodnie z dispatchem (bez nazwy modelu).
- Dispatch nie zawierał nowych ustaleń FC do naprawy (runda 2 po BLOCK rundy 1).
