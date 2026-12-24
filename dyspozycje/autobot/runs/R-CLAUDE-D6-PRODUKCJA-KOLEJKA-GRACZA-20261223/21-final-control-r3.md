# 21 — FINAL CONTROL, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: Gracz przez komendy silnika dodaje do kolejki własnego miasta budynek dozwolony w webie, usuwa pozycję, przenosi ją na początek i wstrzymuje albo wznawia produkcję; stan kolejki po każdej komendzie jest taki sam jak w webie (pin 07d2fbd72) i przetrwa zapis oraz odczyt.
ZMIANY/COMMIT: Brak zmian przez FC (bez commitu, bez pusha). Weryfikowany stan: commit d8bb503abcd6959aa322d789e859ed6fefc87630, gałąź claude-wip/d6-produkcja-kolejka. Merge-base z ca6f9fad2b288587bd24e13ab0dce5d711013239 zgodny. Zakres diff: 16 plików, wszystkie w allowliście (rust-port/engine/src/bridge.rs, domain/mod.rs, domain/playable.rs, domain/player_production.rs, tests/bridge_contract.rs, tests/p6_produkcja_kolejka.rs, tests/p6_produkcja_kolejka_vectors.rs, tests/p6_produkcja_kolejka_vectors/{gen.mjs,vectors.json}, dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/**). Brak zmian w gra/, WERSJE.md, rust-port/client, production_queue.rs, production_units.rs, city_capture_apply.rs, save_load.rs.
TESTY: patrz sekcja 2 (pełny cargo test 4850 passed, 0 failed, 2 ignored; clippy 1.97.0 i 1.100.1 exit 0; fmt --check 1.97.0 i 1.100.1 exit 0; git diff --check exit 0).
BLOKADY: Brak twardej blokady. Jedna luka K6 (ustalenie 1) wymaga poprawki dokumentacji przed integracją. Dwie decyzje dla człowieka (sekcja 5).
RUNDY: 3/5 (zużyte 3, pozostałe 2)
NASTĘPNY KROK: Obrona runda 4 wyłącznie dokumentacyjna (ustalenia 1-2 obowiązkowe, 3-6 opcjonalne), bez zmian kodu wykonawczego i bez dotykania gra/. Potem krótki re-check FC tylko diffu dokumentacji i pełna bramka testów przy zmianie plików Rust (komentarze i nagłówki nie wymagają ponownego pełnego testu, ale orkiestrator decyduje).
DEPLOY/PUSH: NIE WYKONANO

---

## 0. Zakres i metoda

- Worktree FC: /tmp/claude-0/s/681008379446/scratchpad/fc--KOLEJKA-GRACZA-20261223-r3 (detached, d8bb503a). Usunięty po bramkach wraz z katalogiem target. Logi bramek zostały w /tmp/claude-0/s/681008379446/scratchpad/ (fc-r3-test.log, fc-r3-clippy.log, fc-r3-clippy1100.log, fc-r3-fmt1100.log).
- Kryteria K1-K6 pobrano z 00-dispatch.md (identyczny w d8bb503 i w gałęzi). Plik 00-dispatch.md nie zawiera dopisków rund. Pliki rund (10/12/14/16/18/20) i katalog raportów nie były czytane, zgodnie z zasadą FC. Jeśli dopiski rund istnieją wyłącznie w tych plikach, orkiestrator musi wskazać je osobno; ta kontrola mierzy kryteria z dispatchu i z treści zarzutów oraz odpowiedzi.
- Pin web 07d2fbd72 czytany wyłącznie przez git show. Pełny SHA pinu: 07d2fbd72f758705f8e1d59cc4968027ffbafe75 (git rev-parse zgodny).
- Nie uruchamiano natywnej aplikacji Tauri. Client crate nie był dotknięty, więc nie był wymagany.

## 1. Tabela kryteriów końca (K1-K6)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela web kompletna dla czterech akcji, z liniami i skutkami ubocznymi | Odczyt `git show 07d2fbd72:gra/src/...` pod każdą linię tabeli w nagłówku player_production.rs (l.1-35). Zgodne: production.ts enqueue 1435, bankRemovedBuildingProgress 1514, withdrawBankedBuildingProgress 1537, dequeue 1681, promoteToFront 1862, setPaused 2107, availableProduction 1006, sanitizeProductionQueue 5123, setCityProduction 5185. cityPanel.ts addItem 6454-6474, cancelQueueItem 6314-6323, Wstrzymaj/Wznów 9000-9007, przycisk promote ok. 8855. Zakres nagłówka pokrywa enqueue, dequeue, promote, pause, sanityzację, bramki availableProduction i duplikat. | Spełnione. Nit: tabela nie wymienia strzałki ↑ dla indeksu >=2 (moveQueueItem w cityPanel.ts ok. 8863-8866). To piąta akcja poza zakresem dispatchu; wpisać jednym zdaniem (ustalenie 3). |
| K2: komendy mostu dodanie, usunięcie, przeniesienie, wstrzymanie i wznowienie; kształt JSON pozostałych komend bez zmian; bridge_contract zielony | `git diff ca6f9fa..d8bb503 -- rust-port/engine/src/bridge.rs tests/bridge_contract.rs`: tylko dodane warianty EnqueueCityProduction, RemoveCityProduction, PromoteCityProduction, SetCityProductionPaused oraz ramiona match w obu adapterach; COMMAND_KINDS 24 -> 28. Wznowienie = paused:false, pokryte w p6_produkcja_kolejka.rs:155. `cargo test --no-fail-fast` (engine): bridge_contract 34 passed, 0 failed; bridge_adapters_share_the_queue_contract ok; client_cost_field_is_ignored_and_refused_items_stay_refused ok. | Spełnione |
| K3: wektory z generatora .mjs z kodu pinu, bez ręcznej edycji, stan po każdej akcji i po ciągach, równy co do bitu | `git archive 07d2fbd72 gra/src | tar -x -C <katalog poza repo>`; `node rust-port/engine/tests/p6_produkcja_kolejka_vectors/gen.mjs <katalog> 07d2fbd72f758705f8e1d59cc4968027ffbafe75 > out.json`; `cmp out.json vectors.json` -> BYTE_IDENTICAL. Test `vectors_from_pinned_web_match_engine_commands_bit_for_bit` ok (porównanie to_bits, p6_produkcja_kolejka_vectors.rs:168-186; 10 scenariuszy, 383 kroki). Jedyny setter poza komendami to set_city_production_front_progress_for_scenario, jawnie dozwolony przez K3 jako scenariusz testowy. | Spełnione. Nit: komentarz generatora podaje availableProduction :1032, właściwa linia w pinie to 1006. |
| K4: odmowy bez zmiany stanu (cudze, nieistniejące miasto, indeks poza kolejką, pozycja niedozwolona, jednostka); lista dozwolonych liczona przez silnik; klient nie podaje kosztu | Test `refused_commands_leave_the_state_unchanged` ok (assert_refused porównuje cały stan przed i po). Pokryte: ProductionCityNotOwned, ProductionCityNotFound, ProductionUnitNotBuildable, ProductionQueueIndexOutOfRange (remove i promote), ProductionItemNotAllowed (duplikat, brak technologii, zbudowany), ProductionInsufficientStock. Test `client_cost_field_is_ignored_and_refused_items_stay_refused` ok (pole koszt w JSON pomijane). Lista dozwolonych: player_available_items -> available_production. | Spełnione. Uwaga: bramka bitwy oblężniczej ensure_no_siege_battle na czterech komendach nie figuruje w K4 ani w nagłówku (ustalenie 2). |
| K5: test na zwykłej nowej grze (PlayableGame::new, found_first_city(None)): komendy, zapis, odczyt, identyczna kolejka; advance_turn nie zmienia kolejki gracza; kolejki AI bez zmian | Test `new_game_queue_survives_save_load_and_advance_turn` ok. Sekwencja: enqueue palac, save/load, advance_turn, pause save/load, advance_turn, remove palac, save/load. Promote niemożliwe na zwykłej grze (jedna dozwolona pozycja); ograniczenie zapisane w komentarzu testu, linie 465-466. Kolejki AI: diff nie dotyka plików ai_turn_*; pełny cargo test 4850 passed, 0 failed. | Spełnione |
| K6: luka danych reguły dozwolonych pozycji wypisana dokładnie (pole webu, brak w stanie), bez cichej wartości domyślnej | Epoka, pace, trudność i tie-break są wypisane w nagłówku (l.23-33). Nie są wypisane: ownerResearchedTechs. Port: player_available_items czyta techs przez `.map(...).unwrap_or_default()` (player_production.rs:279-284). `stores.researched_techs_by_owner` zapisywany jest tylko przez scenariusz testowy i przez AI (ai_turn_research), a PlayableState nie symuluje badań człowieka (playable.rs, doc PlayableStores; ai_turn_research.rs:14-18). Web: ownerResearchedTechs (main.ts:4092), start pusty (playerState.ts:143, main.ts:45295). Raport operatora (sekcja K6) nie był czytany zgodnie z zasadą FC. | Niespełnione w kodzie (ustalenie 1). Wymaga wpisu w nagłówku i w raporcie. |

Bramki (poza K1-K6):

| Bramka | Pomiar | Wynik |
|---|---|---|
| cargo test --no-fail-fast (engine, toolchain 1.97.0 = domyślny, CARGO_BUILD_JOBS=2) | 4850 passed, 0 failed, 2 ignored; EXIT=0; p6_produkcja_kolejka 13 passed; p6_produkcja_kolejka_vectors 1 passed; bridge_contract 34 passed | Zielona |
| cargo clippy --all-targets -- -D warnings | 1.97.0: EXIT=0. 1.100.1: EXIT=0 | Zielona |
| cargo fmt --check | 1.97.0 (domyślny, rustfmt 1.9.0 zgodny z rustc 1.97.0): EXIT=0. 1.100.1: EXIT=0 | Zielona |
| git diff --check ca6f9fa..d8bb503 | EXIT=0 | Zielona |
| Allowlista i granice | Wszystkie 16 zmienionych plików w allowliście; brak zmian w gra/ i WERSJE.md; brak zmian w client | Zielona |

Kryteria niemierzalne w tej rundzie: brak. Liczba tur do końca zależna od D6-17 nie ma pola w kodzie, więc nie jest mierzalna i nie powinna tam być; zapis tej zależności należy do raportu operatora (ustalenie 6).

## 2. Rozstrzygnięcie zarzutów

1. NAPRAW (zweryfikowane). Test K5 rozszerzony na zwykłej nowej grze: set_city_production_paused(true) z zapisem i odczytem (l.498-514), advance_turn (l.516-520), remove_city_production(0) dla palac, który nie ma kosztu surowcowego (`koszt_surowce` brak w buildings.json @07d2fbd72), asercje pustej kolejki przed zapisem i po odczycie (l.524-537). Ograniczenie promote zapisane w komentarzu testu (l.465-466). Test zielony.

2. NAPRAW (zweryfikowane). Nagłówek modułu (l.19-22) jednoznacznie wyłącza ścieżkę Ulepsz z zakresu i wskazuje D6-21. Web: w addItem gałąź `if (!opts?.upgrade)` pomija sprawdzenie „już zbudowany” (cityPanel.ts, addItem, ok. 6454-6474), a lista ups i etykieta 'Ulepsz' są w cityPanel.ts (ok. 9259-9331). Port odrzuca ulepszenie zbudowanego budynku przez built_building_ids i ProductionItemNotAllowed. Wiersz K4 „już zbudowana” zawężony do zwykłego Buduj. Bez zmiany kodu wykonawczego.

3. ODDAL (luka udokumentowana, zależność D6-36 / D6-18). Potwierdzone:
   - Web: empireEpochForOwner dla człowieka = playerStateByHuman.get(id).era (main.ts:2419-2421), era rośnie po awansie badań (reconcilePlayerEraFromResearch, main.ts:2522-2532).
   - Port: owner_epoch (ai_turn_core.rs:384) -> owner_era_facts (turn_war_inputs/turn_war_epoch) daje człowiekowi epokę startu jako DerivedFromStartEra (turn_war_epoch.rs:128). Funkcja research_step_inner w player.rs, która awansuje era, nie jest podłączona do PlayableState. Żadna komenda nie wywołuje badań człowieka, więc porównanie „owner_epoch == era z webu w tej samej grze” nie jest w tym temacie wykonalne. Luka jest wpisana w nagłówku (l.26), przy wywołaniu (player_production.rs:324-330) i w KNOWN_GAPS (turn_war_inputs.rs:100).
   - Pace: zgodne co do źródła. Web: player.buildingCostPace = params.advanced.buildingCostPace (main.ts:44499), getter getBuildingCostPace (main.ts:9391). Port: params.advanced.building_cost_pace (player_production.rs:327).
   - Trudność: zgodne co do źródła. Web getter getDifficulty: () => _menuDifficulty to main.ts:9394 (odpowiedź podaje 9392, przesunięcie, patrz ustalenie 4). Port: owner_difficulty -> params.difficulty (playable.rs:125). Mapowania etykiet menu nie sprawdzono osobno, zgodnie z odpowiedzią.
   - Zarzut „funkcja AI”: owner_epoch ma w dokumentacji wskazanie na empireEpochForOwner (ai_turn_core.rs:382-383). Lokalizacja w module AI nie jest błędem.

4. ODDAL (zależność D6-12, poza allowlistą). Potwierdzone:
   - Web: id miasta = 'city' + cities.length (cities.ts:1348), czyli 0-based, city0..cityN-1.
   - Port: next_city_id = max + 1 (first_city.rs:159-169), czyli 1-based.
   - Tie-break rozdziału zapasu: js_str_cmp(id) w building_costs.rs:762 i :809 (poza allowlistą).
   - Rozjazd kolejności względem webu zaczyna się od 10 miast (port: "1","10","2"... ; web: city0..city9 są w porządku liczbowym).
   - Komentarze: player_production.rs l.31-33 i l.389-391.
   - Wpływ ogranicza się do zapasu przy równych stanach zapasu między miastami gracza. Stan kolejki nie zależy od tego tie-breaku. Nowy kod (enqueue) przez deduct_building_stock_cost_across_cities dziedziczy rozjazd, więc decyzję o akceptacji do D6-12 pozostawiono człowiekowi (sekcja 5).

5. NAPRAW (zweryfikowane). Komentarze testu (p6_produkcja_kolejka.rs:105-107 i :120-122) poprawione. Surowe gra/data/buildings.json @07d2fbd72: targowisko drewno 30, palisada drewno 60. FALA2 x2 w building-stock-cost.ts (ok. l.87) daje 60 i 120. Tabela rust-port/engine/data/derived/building-stock-costs.json: targowisko koszt_surowce 60 (baza 30), palisada koszt_surowce 120 (baza 60), zgodnie z komentarzem. Asercje 60 i 120 przechodzą. Nit (ustalenie 5): silnik liczy koszt wzorem (building_costs p6_7b), a tabela jest porównywana w tests/p6_7b_tables.rs; komentarz może to doprecyzować.

## 3. Ustalenia do obrony (w kolejności ważności)

1. [ważne, dokumentacja, K6] Nagłówek rust-port/engine/src/domain/player_production.rs (l.23-33) i komentarz przy player_available_items (l.270-285) nie wypisują luki ownerResearchedTechs. Należy dopisać:
   - pole webu: ownerResearchedTechs(ownerId) (main.ts:4092), zbiór zbadanych technologii gracza, start pusty (playerState.ts:143, main.ts:45295);
   - stan portu: stores.researched_techs_by_owner, puste w stanie produkcyjnym; port nie symuluje badań człowieka (playable.rs doc PlayableStores; ai_turn_research.rs:14-18); dopóki nie ma D6-18, odczyt przyjmuje pusty zbiór przez unwrap_or_default (player_production.rs:279-284);
   - skutek: w sesji produkcyjnej gracz może dodać wyłącznie budynki bez wymagania technologii (w nowej grze: palac, jak w teście), a reszta pozostaje niedostępna do D6-18;
   - ten sam wpis w sekcji K6 raportu. Bez zmiany kodu wykonawczego.
2. [ważne, dokumentacja i test, K4] Bramka ensure_no_siege_battle (playable.rs:2028), wywoływana w enqueue/remove/promote/pause (playable.rs:2157, 2172, 2182, 2193), nie jest w nagłówku, w K4 ani w testach. Web: scena bitwy oblężniczej jest modalna (main.ts:36940-37024, bs.play), a addItem, cancelQueueItem, promoteToFront i setPaused nie mają bramki oblężenia (jedyna bramka oblężenia dotyczy rekrutacji: cityPanel.ts:8610). Należy dopisać uzasadnienie w nagłówku i w K4; opcjonalnie test odmowy w czasie bitwy.
3. [nit, K1] Nagłówek: jedno zdanie, że strzałka ↑ dla indeksu >=2 (moveQueueItem, cityPanel.ts ok. 8863-8866) jest poza zakresem.
4. [nit, cytowania] bridge.rs (doc EnqueueCityProduction): `ui/cityPanel.ts:6449` powinno być 6454 (addItem). Odpowiedź na zarzut 3: getDifficulty `main.ts:9392` powinno być 9394. gen.mjs (komentarz): availableProduction `:1032` powinno być 1006.
5. [nit] Komentarze testu p6_produkcja_kolejka.rs:105-107 i :120-122: doprecyzować, że silnik liczy koszt wzorem, a tabela derived jest parity-checked w p6_7b_tables.rs.
6. [nit, raport] Zależność D6-17 (brak liczby tur do końca) zapisać w raporcie operatora zgodnie z dispatchem. W kodzie jest tylko przy scenariuszu w playable.rs:2262.

## 4. Potwierdzone bez zastrzeżeń

- Allowlista i granice: diff tylko w rust-port/engine i w katalogu runs tematu; brak zmian w gra/, WERSJE.md, client.
- Zmiany w bridge.rs i playable.rs są addytywne. Logika produkcji gracza siedzi w nowym module player_production.rs, zgodnie z dispatchem.
- Zapis: nowe pole postep_budynkow_usuniete_by_city ma serde(default) i skip_serializing_if pustej mapy, więc stare zapisy się wczytują, a zapis bez usunięć nie zmienia.
- Odmowy zmieniają stan wyłącznie przez porównanie całego stanu w teście.
- Brak sugestii samooszukiwania: testy wydają komendy silnika; setter scenariusza dla postępu frontu jest jawnie dozwolony przez K3.

## 5. Decyzje dla człowieka (DO DECYZJI CZŁOWIEKA)

A. Czy temat wchodzi do integracji przed D6-18 (ZASADY-NAUKA-PARYTET)? W sesji produkcyjnej gracz nie zdobywa technologii, więc dozwolone są wyłącznie budynki bez wymagania technologii. To świadoma luka portu, nie błąd tego tematu, ale decyzja o kolejności należy do orkiestratora.
B. Czy akceptować rozjazd tie-breaku zapasu między miastami (zarzut 4, zależność D6-12) do czasu domknięcia D6-12? Wpływa tylko na zapas przy równych stanach i od 10 miast.

Nie ma obowiązkowej decyzji o zarzutach 1, 2 i 5: rozstrzygnięte przez NAPRAW i zweryfikowane. Zarzut 3 jest ODDANY z dokumentacją luki, zgodnie z odpowiedzią obrony.

## 6. Podsumowanie werdyktu

PASS-WITH-NOTES. Kod jest zgodny z pinem w zakresie zbadanym przez kryteria K1-K5 (testy zielone, wektory regenerują się bit w bit z pinu). Kryterium K6 jest niespełnione tylko w dokumentacji: brak wypisania luki ownerResearchedTechs. To wymaga poprawki dokumentacji w kolejnej rundzie (defenseNeeded=true). Nie stwierdzono fałszywych tez w odpowiedziach obrony.
