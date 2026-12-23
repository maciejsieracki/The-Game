STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: Gracz przez komendy silnika dodaje do kolejki własnego miasta budynek dozwolony w webie (pin 07d2fbd72), usuwa pozycję, przenosi ją na początek i wstrzymuje albo wznawia produkcję; stan kolejki po każdej komendzie jest taki sam jak w webie i przetrwa zapis oraz odczyt. Jednostki w kolejce budowy są odrzucane.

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

K4 — ODMOWY BEZ ZMIANY STANU (test refused_commands_leave_the_state_unchanged + replay): obce miasto (ProductionCityNotOwned), nieistniejące miasto (ProductionCityNotFound), jednostka (ProductionUnitNotBuildable), indeks poza kolejką przy usuwaniu i przeniesieniu (ProductionQueueIndexOutOfRange), duplikat w kolejce i technologia nieznana (ProductionItemNotAllowed), już zbudowany (ProductionItemNotAllowed), brak surowców w puli (ProductionInsufficientStock, stan łącznie z zapasem porównany z przed-stanem). Przy odmowie porównywany jest cały PlayableState.

K5 — NOWA GRA (test new_game_queue_survives_save_load_and_advance_turn): PlayableGame::new + found_first_city(None); kolejka i zbankowany postęp identyczne po save_json/load_json; advance_turn nie zmienia identyfikatorów ani pozycji kolejki gracza. Kod AI (ai_turn_core, ai_turn_exec, ai_turn_purchase) nietknięty; pełny zestaw testów zielony, więc kolejki AI nie zmieniły zachowania.

K6 — DANE, KTÓRYCH SESJA NIE MA (wypisane wprost, bez cichych wartości domyślnych):
1. Aktywny dostęp do surowców: web `productionCtxForCity` przekazuje `activeResourceLabels` (cfg.getResourceAccess, :9098-9101) i `empireActiveResourceLabels` (:9102). Port `building_resource_gate_met` przyjmuje argument `_active_labels` i go ignoruje (building_costs.rs:1093-1102); `available_production` przekazuje do niej tylko zapas i zbudowane budynki imperium. Skutek: budynki z wymaganiem „Dostęp do X w imperium (aktywne źródło lub zapas)” (kamieniarski, kuznia, garncarnia, cegielnia, spichlerz, mennica, kuznia_zelaza, wielka_kuznia, wielka_odlewnia) są dopuszczane tylko zapasem w magazynie państwa. Kierunek błędu: ODMOWA pozycji, którą web pokazuje przy aktywnym źródle (zaniżenie), nigdy dopuszczenie pozycji zabronionej. Ta sama luka dotyczy AI (wspólny port).
2. `placedImprovements` i `hasKopalniaNaZlozuZelaza` (web :9111-9112): brak w `ProductionAvailabilityCtx` portu, więc bramki oparte na ulepszeniach i kopalniach (np. dostęp do żelaza dla kuźni żelaza, dane z `wymagania` w buildings.json) nie są czytane po żadnej stronie (AI też nie). Ten sam kierunek błędu co punkt 1 (zaniżenie); wymaga osobnego tematu.
3. Epoka gracza: `owner_epoch` (ta sama funkcja co AI) zamiast `cfg.getEpoch(owner)` — założenie zgodności, nie weryfikowane w tym temacie.
4. Mapa: `cityHasCoastOrRiver` = isCoastalCity || hasFreshwaterAccess, `cityHasRiver` = isHexNearRiver — policzone w player_production.rs z BuildMap stanu (port 1:1 z definicji webu). Stan mapy ma tylko teren „woda”, więc rozróżnienie morze/plytkie morze nie występuje (oba jako woda).
5. Cuda: sanityzacja kolejki weba (`wonderGateOk`, filterQueue z forfeitedPostep) poza zakresem; komenda nie wykonuje sanityzacji (zwrotu Pracy cudu). Brak wykluczenia cudów w tej komendzie — do zrobienia z tematem cudów.
6. Postęp i ETA: brak. Kolejka gracza nie zyskuje Pracy w turze (advance_turn jej nie rusza, K5). Liczba tur do końca zależy od D6-17 — nie symulowano postępu ani nie wpisano zastępczej liczby.
7. Zapas wielomiastowy: tie-break przy pobieraniu/zwrocie surowców między miastami sortuje po id; web używa id tekstowego, Rust dziesiętnego id miasta. Różnica możliwa tylko przy ≥2 miastach o tym samym zapasie; do weryfikacji w D6-17.

BLOKADY:
- Brak blokad dla tego etapu.
- Zależność: liczba tur do końca budowy i zapas wielomiastowy — D6-17.
- Poza allowlistą (osobny temat przed UI): src-tauri/frontend-v2/src/controller/bridgeTypes.ts i bridgeTypes.typetest.ts nie znają 4 nowych rodzajów komend (`enqueue_city_production`, `remove_city_production`, `promote_city_production`, `set_city_production_paused`). Typetest nie jest częścią cargo; UI nie korzysta z tych komend w tym etapie.

RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: brak).
NASTĘPNY KROK: Evaluator (weryfikacja K1–K6 względem pinu 07d2fbd72 i listy luk K6, w tym decyzja, czy luka 1 (aktywny dostęp do surowców) jest akceptowana w tym temacie, czy ma być osobnym tematem), następnie Final Control, integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
