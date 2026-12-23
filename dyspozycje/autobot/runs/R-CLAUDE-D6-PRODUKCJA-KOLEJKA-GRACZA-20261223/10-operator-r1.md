STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
KOREKTA R2 (14-operator-r2.md): K6 pkt 7 poprawiony (usunięte fałszywe zdanie o porządku id, rozjazd 0-/1-based otwarty, foundCity w cities.ts:1334/1348), dodany K6 pkt 8 (cichy default „Wojownik”), GOAL z wonderGateOk main.ts:4176.
KOREKTA PO OBRONIE R1 (12-obrona-r1.md): opisy K4, K5, K6 pkt 1, 2 i 7 poprawione w tym pliku; liczby testów z sekcji TESTY są sprzed obrony, aktualne są w 12-obrona-r1.md.
GOAL: Gracz przez komendy silnika dodaje do kolejki własnego miasta budynek dozwolony w webie (pin 07d2fbd72), usuwa pozycję, przenosi ją na początek i wstrzymuje albo wznawia produkcję; stan kolejki po każdej komendzie jest taki sam jak w webie (dla kolejek bez cudów i bez legacy jednostek; sanityzacja weba, `wonderGateOk` w pinie main.ts:4176, poza zakresem, zob. K6 pkt 5) i przetrwa zapis oraz odczyt. Jednostki w kolejce budowy są odrzucane.

ZMIANY/COMMIT:
Gałąź: claude-wip/d6-produkcja-kolejka (worktree /tmp/claude-0/s/681008379446/scratchpad/d6-prod). Baza: ca6f9fad. SHA końcowego commita jest w polu `commit` wyniku strukturalnego (nie w tym pliku, bo plik jest częścią commita).
Allowlista (wszystkie pliki mieszczą się w allowliście dispatchu):
- rust-port/engine/src/domain/player_production.rs (NOWY): komendy kolejki gracza, lista dozwolonych pozycji, pobór i zwrot surowców, bank postępu.
- rust-port/engine/src/domain/mod.rs: rejestracja modułu.
- rust-port/engine/src/domain/playable.rs: pole stanu `postep_budynkow_usuniete_by_city` (web `city.postepBudynkowUsuniete`, serde default, pomijane gdy puste; wrapper `PlayableBankedBuildingProgress` z `impl Eq` wg wzorca `PlayableCityProduction`); 6 wariantów `PlayableError`; metody `PlayableGame::{enqueue_city_production, remove_city_production, promote_city_production, set_city_production_paused, player_buildable_building_ids}`; settery scenariusza testowego (jak `set_human_treasury`): `set_human_researched_techs_for_scenario`, `set_city_stock_for_scenario`, `set_city_built_buildings_for_scenario`, `set_city_production_front_progress_for_scenario`.
- rust-port/engine/src/bridge.rs: 4 warianty `EngineCommand` + ramiona w `CivEngineAdapter` i `MockEngineAdapter`. Kształt JSON pozostałych komend bez zmian.
- rust-port/engine/tests/bridge_contract.rs: `COMMAND_KINDS` 24 -> 28, `command_index`, próbki `every_command`.
- rust-port/engine/tests/p6_produkcja_kolejka.rs (NOWY): 6 testów (K2, K4, K5).
- rust-port/engine/tests/p6_produkcja_kolejka_vectors.rs (NOWY): replay wektorów (K3).
- rust-port/engine/tests/p6_produkcja_kolejka_vectors/gen.mjs (NOWY): generator wykonujący kod pinu; vectors.json (NOWY, wygenerowany tym generatorem).
- dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/10-operator-r1.md (NOWY).
Poza allowlistą: nic nie zmieniono (gra/, gpu3d, DTO/render, mapgen, renderer, UI, rust-port/client, src-tauri nietknięte).

POMIAR PRZED / PO:
- PRZED: EngineCommand = 24 warianty, żadnego wariantu kolejki; kolejka gracza nie do zmiany komendą; `available_production` używany tylko dla AI (`ai_turn_core::allowed_set`) i testów.
- PO: 4 nowe komendy (28 wariantów), 7 testów własnych (6 + replay wektorów), 383 kroki wektorów w 10 scenariuszach.
- Próba na zwykłej nowej grze (PlayableGame::new + found_first_city(None)): lista dozwolonych budynków stolicy = [palac] (bez technologii budynki epoki 1 są niedostępne; zgodne z regułami webu: stolarnia wymaga „Obróbka drewna”, palac jest tylko w stolicy, dom_starszyzny i garnizon tylko poza stolicą).

TESTY:
- `cargo clippy --all-targets -- -D warnings` (1.97.0): exit 0 (przed i po ostatniej zmianie, która była tylko komentarzem).
- `cargo +1.100.1 clippy --all-targets -- -D warnings` (CI): exit 0.
- `cargo test --no-fail-fast` (engine, 1.97.0, pełny zestaw, 603 cele testowe): exit 0; łącznie 4849 testów passed, 0 failed (start 14:45:34, koniec 16:39:00 UTC).
- Celowane na 1.100.1: `bridge_contract` 34/34 passed; `p6_produkcja_kolejka` 12/12 passed (6 własnych + 6 testów wbudowanych w bridge.rs przez #[path]); `p6_produkcja_kolejka_vectors` 1/1 passed.
- `rustup run 1.100.1 rustfmt --check` na nowych plikach: czysto. `tests/bridge_contract.rs` przechodzi `rustfmt --check` bez zmian. `playable.rs` został sformatowany rustfmt 1.100.1; jego diff jest w całości dodatni (185 wstawień, 0 usunięć), więc istniejący kod nie został przeformatowany.
- `git diff --check`: OK.
- client: nie dotknięty; w rust-port/client nie ma wyczerpującego dopasowania do EngineCommand (sprawdzone grepem), więc nie wymagał zmian.
- Katalog `.target` po bramkach usunięty.

K1 — TABELA WEB (pin 07d2fbd72), akcja gracza -> UI -> setProduction -> production.ts -> skutki uboczne:
| akcja | ui/cityPanel.ts | main.ts | game/production.ts | skutki uboczne |
|---|---|---|---|---|
| dodaj budynek | addItem 6454-6474 (buildingTypeQueued 6457; już zbudowany 6459; canAffordBuildingStock 6464 -> return; deductBuildingStockCostAcrossCities 6466) | setProduction 44562 / 30825 -> setCityProduction 5185 -> sanitizeProductionQueue 5123 | enqueue 1435 (kolejka pusta: postep +banked; niepusta: item z postep=banked; withdrawBankedBuildingProgress 1537 KONSUMUJE wpis) | pobór surowców z puli państwa; sanityzacja (wonderGateOk, zwrot Pracy legacy) |
| usuń (dowolny indeks) | cancelQueueItem 6314-6323 (refundBuildingStockCostAcrossCities 6320 przed usunięciem; dequeue 6322) | jw. | dequeue 1681 (bankRemovedBuildingProgress 1514 przed usunięciem; front traci SWÓJ postep, nowy front odzyskuje swój zbankowany) | zwrot surowców budynku do puli; zapis postępu usuwanego budynku w postepBudynkowUsuniete (nadpisuje poprzedni) |
| na początek | przycisk ⇈ 8855 (dowolny idx>=1); ↑ przy idx 1 8863 -> promoteToFront | jw. | promoteToFront 1862 (postęp zbankowany NA schodzącym itemie, wraca z wchodzącego) | brak zmiany sumy Pracy |
| wstrzymaj / wznów | przycisk 9000-9007 -> setPaused | jw. | setPaused 2107 (wstrzymana = paused) | brak; postęp i kolejka zachowane |
| dodaj jednostkę | addItem gałąź jednostka 6468-6469: return (brak pozycji) | — | enqueue 1439 i insertAtFront 1951 odrzucają kind !== 'budynek' | odmowa, stan bez zmian |
Bramki dozwolonych pozycji (availableProduction, production.ts 1006): epoka, technologia, lokalizacja (stolica/region), prerekwizyty budynkowe, wymagany surowiec (ukrywany gdy brak zapasu i brak źródła), duplikat w kolejce (buildingTypeCommitted), już zbudowany (chyba że upgrade), zablokowany przez silniejszy mur (isWallTierBlockedByStrongerWall, 851-865; w tym też w generatorze wektorów). Silnik wylicza listę sam (available_production z kontekstem z danych stanu); klient podaje tylko rodzaj i id, koszt liczy silnik (test: pole `koszt` z JSON jest pomijane).

K2 — KOMENDY MOSTU (JSON):
- {"kind":"enqueue_city_production","city_id":1,"item_kind":"budynek","id":"stolarnia"} (pole `item_kind`, bo `kind` jest tagiem serde)
- {"kind":"remove_city_production","city_id":1,"index":0}
- {"kind":"promote_city_production","city_id":1,"index":1}
- {"kind":"set_city_production_paused","city_id":1,"paused":true}
bridge_contract zielony (34/34, w tym próbki każdej komendy i kontrola `command_index`/`COMMAND_KINDS`). Oba adaptery (CivEngineAdapter i MockEngineAdapter) dają ten sam komunikat błędu i ten sam stan (test `bridge_adapters_share_the_queue_contract`).

K3 — WEKTORY: rust-port/engine/tests/p6_produkcja_kolejka_vectors/gen.mjs wykonuje z pinu 07d2fbd72 (wycięte po nazwie z gra/src/game/production.ts): enqueue, dequeue, promoteToFront, setPaused, bankRemovedBuildingProgress, withdrawBankedBuildingProgress, forfeitedProgressForIndex, dropFrontItem, buildingTypeQueued, isWallTierBlockedByStrongerWall. Sekwencje: 10 scenariuszy, 383 kroki (enqueue 125, remove 83, promote 69, pause 40, ustawienie postępu frontu 66); 30 kroków z indeksem poza kolejką (oczekiwane odrzucenie bez zmiany stanu). Replay w Rust wykonuje KOMENDY silnika (nie wpis do city_prod) i porównuje po każdym kroku: kolejkę w kolejności, postęp frontu (bit w bit, to_bits), wstrzymana, zbankowany postęp budynków oraz to, czy komenda została przyjęta. Koszt pozycji nie jest porównywany (liczy go available_production; osobne wektory p6_8b). Ustawienie postępu frontu, technologii, zapasu i zbudowanych budynków jest przez jawne settery scenariusza (produkcja gracza nie ma jeszcze postępu w turze, D6-17). Test sprawdza, że każdy id z puli jest w liście dozwolonych silnika.

K4 — ODMOWY BEZ ZMIANY STANU (test refused_commands_leave_the_state_unchanged z helperem `assert_refused`, który porównuje cały PlayableState przed i po KAŻDEJ odmowie, + replay wektorów): obce miasto (ProductionCityNotOwned), nieistniejące miasto (ProductionCityNotFound), jednostka (ProductionUnitNotBuildable), indeks poza kolejką przy usuwaniu i przeniesieniu (ProductionQueueIndexOutOfRange), duplikat w kolejce i technologia nieznana (ProductionItemNotAllowed), już zbudowany (ProductionItemNotAllowed), brak surowców w puli (ProductionInsufficientStock). Odmowa w trakcie bitwy oblężniczej (SiegeBattleInProgress): cztery nowe komendy wołają `ensure_no_siege_battle()` (playable.rs, metody enqueue/remove/promote/set_paused); nie ma testu (wywołanie bitwy wymaga pełnej sceny oblężenia). Web panelu produkcji nie sprawdza stanu bitwy, ale nakładka sceny bitwy przykrywa mapę świata (`main.ts:6733-6744`, `battle/battleSceneOpen.ts`), co daje parytet pośredni; zob. 12-obrona-r1.md pkt 3.

K5 — NOWA GRA (test new_game_queue_survives_save_load_and_advance_turn): WYŁĄCZNIE PlayableGame::new(StartGameParams::default()) + found_first_city(None), bez ustawień scenariusza; enqueue `palac` (jedyna pozycja dozwolona w nowej grze, sprawdzona `player_buildable_building_ids`); kolejka i zbankowany postęp (pusty) identyczne po save_json/load_json; po advance_turn wpis kolejki miasta gracza (kolejka, postęp, wstrzymana) bez zmian. Test z zapisem zbankowanego postępu (ustawienia scenariusza: technologie, zapas, postęp frontu) to osobny test `scenario_banked_progress_survives_save_load_and_advance_turn`. Kod AI (ai_turn_core, ai_turn_exec, ai_turn_purchase) nietknięty; pełny zestaw testów zielony przed obroną, więc kolejki AI nie zmieniły zachowania.

K6 — DANE, KTÓRYCH SESJA NIE MA (wypisane wprost, bez cichych wartości domyślnych):
1. (NIE jest różnicą wobec pinu, korekta po obronie R1) Aktywny dostęp do surowców: web `productionCtxForCity` przekazuje `activeResourceLabels` (cfg.getResourceAccess, :9098-9101) i `empireActiveResourceLabels` (:9102), ale web `buildingResourceGateMet` (gra/src/game/building-resource-gate.ts:209-220) ignoruje `_activeLabels` i sprawdza tylko `empireBuiltIds` i `empireStock` (`empireLabelSatisfied`, :176-186). Port `building_resource_gate_met` (building_costs.rs:1093-1102) robi to samo, więc zachowanie jest zgodne z pinem. Budynki z wymaganiem „Dostęp do X w imperium” dopuszczane są zapasem w magazynie państwa lub zbudowanym budynkiem, tak jak w webie. Wymagałoby to zmiany webu, nie portu.
2. (NIE jest różnicą wobec pinu, korekta po obronie R1) `placedImprovements` i `hasKopalniaNaZlozuZelaza` (web :9111-9112) są przekazywane w ctx, ale web `availableProduction` (gra/src/game/production.ts:1006-) ich nie czyta: w całym gra/src pola występują tylko w deklaracji ctx (production.ts:496, :503) i w przekazaniu z main.ts:41188 oraz cityPanel.ts:9111-9112. Port ich nie czyta, zgodnie z webem. Pozycja nie wymaga osobnego tematu z tego powodu.
3. Epoka gracza: `owner_epoch` (ta sama funkcja co AI) zamiast `cfg.getEpoch(owner)` — założenie zgodności, nie weryfikowane w tym temacie.
4. Mapa: `cityHasCoastOrRiver` = isCoastalCity || hasFreshwaterAccess, `cityHasRiver` = isHexNearRiver — policzone w player_production.rs z BuildMap stanu (port 1:1 z definicji webu). Stan mapy ma tylko teren „woda”, więc rozróżnienie morze/plytkie morze nie występuje (oba jako woda).
5. Cuda: sanityzacja kolejki weba (`wonderGateOk`, filterQueue z forfeitedPostep) poza zakresem; komenda nie wykonuje sanityzacji (zwrotu Pracy cudu). Brak wykluczenia cudów w tej komendzie — do zrobienia z tematem cudów.
6. Postęp i ETA: brak. Kolejka gracza nie zyskuje Pracy w turze (advance_turn jej nie rusza, K5). Liczba tur do końca zależy od D6-17 — nie symulowano postępu ani nie wpisano zastępczej liczby.
7. Zapas wielomiastowy: tie-break przy pobieraniu/zwrocie surowców między miastami sortuje po id (web: `js_str_cmp` po id, Rust: building_costs.rs:762 i 809). Format id miasta w webie (pin 07d2fbd72): `foundCity` (gra/src/game/cities.ts:1334, id w linii 1348) i `foundCityAt` (cities.ts:1369, id w linii 1386) nadają `'city' + cities.length`, czyli numeracja 0-based. Port nadaje id jako `c.id.get().to_string()` (player_production.rs:369), a `domain/playable/first_city.rs:159-169` numeruje miasta 1-based (max+1). Zgodność tie-breaku wymaga równości ciągów id dla tego samego miasta; dziś NIE jest spełniona: rozjazd 0-/1-based jest OTWARTY. Przykład: web [city10, city8, city9] vs Rust ["10","11","9"] dla miast o indeksach 8, 9, 10 przy równym zapasie. Sam tekstowy porządek NIE jest dowodem zgodności (zdanie o równości porządków tekstowego i dziesiętnego było fałszywe: „city10” < „city9”, „10” < „9”). Rozjazd dotyczy rozkładu zapasu, nie sumy puli; zależność: D6-12 (DATA-ID-B) i D6-17.
8. Cichy default w `alive_unit_type_names` (player_production.rs:300): wpis `economy.units` bez `type_id` dostaje literał `"Wojownik"` (`unwrap_or_else`). Wg playable.rs:579-581 i 2437 brak type_id oznacza typ startowy `base_type_id(kind)`. Wpływ na wynik dziś oceniony jako pomijalny (Final Control), ale nieprzetestowany: wymaganie budynku na typ jednostki mogłoby zostać spełnione fałszywie. Plan: zamienić na `base_type_id(u.kind)` albo pominąć wpis; zaplanować poprawkę. Kod nie zmieniony w R2 (nit zgodnie z dispatchem).

BLOKADY:
- Brak blokad dla tego etapu.
- Zależność: liczba tur do końca budowy i zapas wielomiastowy — D6-17.
- Poza allowlistą (osobny temat przed UI): src-tauri/frontend-v2/src/controller/bridgeTypes.ts i bridgeTypes.typetest.ts nie znają 4 nowych rodzajów komend (`enqueue_city_production`, `remove_city_production`, `promote_city_production`, `set_city_production_paused`). Typetest nie jest częścią cargo; UI nie korzysta z tych komend w tym etapie.

RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: brak).
NASTĘPNY KROK: Evaluator (weryfikacja K1–K6 względem pinu 07d2fbd72 i listy luk K6, w tym decyzja, czy luka 1 (aktywny dostęp do surowców) jest akceptowana w tym temacie, czy ma być osobnym tematem), następnie Final Control, integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
