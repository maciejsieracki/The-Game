# 19-evaluator-r3: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: niezależna ocena R3 (commit ef0cd661365f7a6a78df8fcb084c8e50557add36, gałąź claude-wip/d6-produkcja-kolejka) względem dispatchu (00-dispatch.md, z poprawką cc25db9d: kolejka budowy tylko dla budynków), pinu web 07d2fbd72 i allowlisty. Bez zmian kodu, bez commitów, bez push/merge/PR.
ZMIANY/COMMIT: brak zmian przez Evaluatora. Oceniany diff ca6f9fad..ef0cd661 (15 plików), wszystkie w allowliście: `rust-port/engine/src/bridge.rs` (4 warianty komend + gałęzie adaptera), `domain/mod.rs` (1 linia), `domain/playable.rs` (pole `postep_budynkow_usuniete_by_city`, błędy, metody komend, settery scenariusza), nowy `domain/player_production.rs` (616 linii), `tests/bridge_contract.rs` (tylko nowe rodzaje komend), `tests/p6_produkcja_kolejka.rs`, `tests/p6_produkcja_kolejka_vectors.rs`, `tests/p6_produkcja_kolejka_vectors/{gen.mjs,vectors.json}`, raporty w katalogu runu. Brak zmian w `gra/`, `rust-port/client/`, `src-tauri/`, `WERSJE.md`, brak plików przypadkowych. `git diff --check ca6f9fad..ef0cd661`: czysto.

TESTY (świeży worktree --detach na ef0cd661, usunięty po ocenie; CARGO_TARGET_DIR wspólny, usunięty po bramkach):
- `cargo test --test p6_produkcja_kolejka --test p6_produkcja_kolejka_vectors --test bridge_contract`: p6_produkcja_kolejka 13/13 passed, vectors 1/1 passed, bridge_contract 34/34 passed.
- `cargo test --no-fail-fast` (engine, toolchain 1.97.0): 605 binarek, 4850 passed, 0 failed, EXIT 0 (zgodne z raportem operatora).
- `cargo clippy --all-targets -- -D warnings`: 1.97.0 EXIT 0; 1.100.1 (CI) EXIT 0.
- `cargo fmt --check`: 1.97.0 EXIT 0; 1.100.1 EXIT 0.
- Regeneracja wektorów: `gen.mjs` uruchomiony na `gra/src/game/production.ts` z pinu 07d2fbd72 (`git show`, bez edycji) daje plik `vectors.json` BIT W BIT identyczny z commitowanym. Wektory nie są ręcznie edytowane.
- Bramka `client` nie uruchomiona: `rust-port/client/` nie zmieniony, a grep nie znajduje w nim wyczerpującego `match` po `EngineCommand` (tylko konstrukcje i komentarze), więc nowe warianty go nie łamią.

## Ocena kryteriów końca (K1-K6)

K1 PASS. Tabela w `player_production.rs:4-12` zgodna z pinem: `addItem` 6454 (`buildingTypeQueued` 6457, kanał `jednostka` 6468), `cancelQueueItem` 6314, `enqueue` 1435 (`kind!=='budynek'` 1439), `withdrawBankedBuildingProgress` 1537, `bankRemovedBuildingProgress` 1514, `dequeue` 1681, `promoteToFront` 1862, `setPaused` 2107, `setCityProduction` main.ts 5185, `sanitizeProductionQueue` 5123, przyciski `Wstrzymaj/Wznów` 9000-9007, `↑` 9005-9013. Różnice rzędu 1-2 linii są uwagą stylu, nie wadą.

K2 PASS. Komendy `EnqueueCityProduction`, `RemoveCityProduction`, `PromoteCityProduction`, `SetCityProductionPaused` w `bridge.rs` (adapter CivEngine i Mock), kształt JSON istniejących komend bez zmian, `bridge_contract` zielony (34/34).

K3 PASS. Wektory: 10 scenariuszy, 383 kroki, każdy krok to komenda silnika (`enqueue_city_production`, `remove_city_production`, `promote_city_production`, `set_city_production_paused`), porównanie kolejki, postępu frontu, `wstrzymana` i zbankowanego postępu co do bitu (`to_bits`). Ścieżka usunięcia pozycji czołowej z postępem i ponownego dodania jest pokryta (scenariusze z `front_progress`). Postęp frontu jest wstawiany settera scenariusza (`set_city_production_front_progress_for_scenario`), bo produkcja gracza nie ma jeszcze fazy postępu (D6-17); jest to jawnie opisane w kodzie i raporcie.

K4 PASS. `assert_refused` porównuje cały `PlayableState` przed i po odmowie. Pokryte: cudze miasto (`ProductionCityNotOwned`), nieistniejące (`ProductionCityNotFound`), jednostka (`ProductionUnitNotBuildable`), indeks poza kolejką przy usunięciu i przeniesieniu, duplikat w kolejce, nieznana technologia, już zbudowany, brak surowca. Pole `koszt` z JSON jest ignorowane (test `client_cost_field_is_ignored_and_refused_items_stay_refused`).

K5 PARTIAL (patrz ustalenie 1). Test `new_game_queue_survives_save_load_and_advance_turn` działa na zwykłej nowej grze (`PlayableGame::new` + `found_first_city(None)`), ale wykonuje tylko jedną komendę: enqueue `palac`. Pauza, usunięcie, zapis/odczyt po nich i `advance_turn` na zwykłej grze nie są sprawdzone. Pozostałe komendy są sprawdzone tylko na grze z ustawionymi technologiami, zapasem i postępem przez settery scenariusza. `advance_turn` nie zmienia kolejki gracza jest sprawdzone (w obu testach).

K6 PASS z notatkami. Usterka z R1 (cichy default `"Wojownik"` w `alive_unit_type_names`) jest usunięta: `player_production.rs:296-301` używa `base_type_id(u.kind)`. Luki wypisane przez operatora w K6 pkt 1-8 (`10-operator-r1.md`) są jawne. Pkt 3 (epoka), pkt 7 (tie-break id miast) i pkt 5 (cuda) są niezweryfikowane lub poza zakresem; patrz ustalenia 3, 4.

Zakres i allowlista: PASS. Nie zmieniono `production_queue.rs`, `production_units.rs`, `city_capture_apply.rs`, `save_load.rs`. Każda zmiana w plikach wspólnych to krótkie wywołanie lub nowy wariant.

Dodatkowe sprawdzenia kodu: odmowa nie mutuje stanu przed walidacją (każda komenda najpierw waliduje, potem pisze); zwrot surowców przy usunięciu idzie przed `dequeue`, jak w webie; zapis postępu usuwanego budynku nadpisuje poprzedni wpis (jak `bankRemovedBuildingProgress`); pusta mapa postępu nie trafia do zapisu. Koszt budynku jest statyczny (`buildingStockCost(def)`), tak jak w webie (`buildingStockCostForItem`, `cityPanel.ts:6282`).

## Ustalenia

1. `rust-port/engine/tests/p6_produkcja_kolejka.rs:458-482` (test `new_game_queue_survives_save_load_and_advance_turn`): K5 wymaga komend, zapisu i odczytu na zwykłej nowej grze. Test wykonuje tylko enqueue `palac`. Poprawka: na tej samej zwykłej grze dopisać pauzę (`set_city_production_paused(true)`), zapis/odczyt i sprawdzenie flagi; usunięcie `palac` (budynek bez kosztu surowcowego, zapas bez zmian), zapis/odczyt i sprawdzenie pustej kolejki. Przeniesienie na początek wymaga dwóch pozycji, a na zwykłej grze dozwolony jest tylko `palac`, więc należy to zapisać jako ograniczenie w raporcie, nie omijać ustawieniami. Kategoria: test-coverage, ważność: realna wada w zakresie (defenseNeeded=true), nieblokująca.

2. `rust-port/engine/src/domain/player_production.rs:1-16` (nagłówek modułu i tabela K1): brak wzmianki, że ścieżka „Ulepsz” (`addItem(..., {upgrade:true})`, `ui/cityPanel.ts:6531`, lista `ups` `cityPanel.ts:9259-9331`) jest poza tym tematem. Port odrzuca ulepszenie poziomu budynku już zbudowanego (`ProductionItemNotAllowed`), a web je dopuszcza (`addItem` pomija sprawdzenie `built` przy `upgrade`). Poprawka: jawnie zapisać w module i raporcie, że ulepszenia poziomów należą do D6-21 ULEPSZENIA-BUDOWA-SILNIK, a K4 „już zbudowana” dotyczy tylko zwykłego „Buduj”. Nie zmienia to kodu tego tematu.

3. `rust-port/engine/src/domain/player_production.rs:307-310` (`owner_difficulty`, `building_cost_pace`, `owner_epoch`): web bierze epokę z `empireEpochForOwner` (`gra/src/main.ts:2419`, dla człowieka `playerStateByHuman.era`), pace z `player.buildingCostPace ?? 'niski'` (`main.ts:9391`), trudność z `_menuDifficulty`. Port używa funkcji AI. Operator sam oznaczył to jako „założenie zgodności, nie weryfikowane” (`10-operator-r1.md` K6 pkt 3). Poprawka: asercja w teście, że `owner_epoch` gracza równa się `era` z webu w tej samej grze, albo wpis luki do wyjaśnienia przed FC. Nieblokujące (wpływ na listę dozwolonych pozycji wymaga epoki, a w nowej grze wynik jest zgodny z epoką 1).

4. `rust-port/engine/src/domain/player_production.rs:369` (`id: c.id.get().to_string()`): tie-break przy poborze i zwrocie zapasu między miastami porządkuje po ciągu id (`building_costs.rs:762`, `:809`). Web używa `'city'+n` z numeracją 0-based (`gra/src/game/cities.ts:1334-1348`), port 1-based. Dla gracza z co najmniej 10 miastami kolejność rozdziału zapasu może się różnić (np. web „city9” > „city10”, port „10” < „11”). To zależność D6-12, już wpisana przez operatora. Nie dotyczy kolejki, tylko zapasu miast. Nieblokujące, pre_existing dependency.

5. `rust-port/engine/tests/p6_produkcja_kolejka.rs:105` i `:118`: komentarze podają wartości „z danych pinu (`building-stock-costs.json`)”. Ten plik to tabela pochodna portu (`rust-port/engine/data/derived/building-stock-costs.json`), nie dane pinu. Surowe wartości web w `gra/data/buildings.json` to targowisko drewno 30 i palisada drewno 60, podwojone przez FALA2 ×2 (`gra/src/game/building-stock-cost.ts:87`), co daje 60 i 120. Poprawka: poprawić opis źródła w komentarzach. Nit.

## Stan otwartych decyzji (poza oceną Evaluatora)

- Zarzut 5 z Final Control R2 (parytet bramki oblężniczej w `playable.rs` ok. 2156-2192) pozostaje DECYZJĄ CZŁOWIEKA, bez zmiany w kodzie. Nie oceniano go tutaj.
- Zależność D6-12 (rozjazd id miast) i D6-17 (liczba tur do końca produkcji): otwarte, poza tematem; nie symulowano postępu.

BLOKADY: brak blokad technicznych. Bramki zielone. Brak zmian w `gra/`.

RUNDY: 3/5
NASTĘPNY KROK: Obrona R4 na tym samym ID: ustalenia 1 i 2 (realne, w zakresie) oraz opcjonalnie 3-5 (nieblokujące). Po Obronie ponowna ocena Evaluatora tylko dla ustaleń 1-2, potem Final Control. Decyzja człowieka w zarzucie 5 przed READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
