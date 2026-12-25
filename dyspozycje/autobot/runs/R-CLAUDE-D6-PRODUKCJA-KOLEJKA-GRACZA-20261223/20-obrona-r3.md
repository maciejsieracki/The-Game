# 20-obrona-r3: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, część a)
GOAL: odpowiedź na zarzuty 1-5 Evaluatora R3 (baza ef0cd661, pin web 07d2fbd72), naprawa zarzutów trafnych i dowody bramek. Zakres tematu bez zmian: kolejka budowy gracza przez silnik (dodanie, usunięcie, przeniesienie na początek, wstrzymanie/wznowienie), stan kolejki zgodny z webem. Zmiana wyłącznie testowa i dokumentacyjna (komentarze, nagłówek modułu, rozszerzenie testu K5); zachowanie silnika bez zmian.
ZMIANY/COMMIT:
- `rust-port/engine/tests/p6_produkcja_kolejka.rs`:
  - `new_game_queue_survives_save_load_and_advance_turn` (l.462-540): na zwykłej nowej grze (bez scenariusza) dopisane kroki K5. `set_city_production_paused(city, true)` (l.498), asercja `wstrzymana == Some(true)`, zapis i odczyt z asercją flagi i kolejki `["palac"]`, `advance_turn` z zachowaniem flagi (l.520). `remove_city_production(city, 0)` (l.524, `palac`: `koszt_surowce = None` w `gra/data/buildings.json` @07d2fbd72, więc bez kosztu surowcowego), asercja pustej kolejki przed zapisem, po zapisie i odczycie (l.533), flaga zachowana po usunięciu i odczycie. Asercja po `advance_turn` przed pauzą: komunikat zmieniony na „before the pause step below”.
  - Ograniczenie na zwykłej grze, zapisane w doc testu (l.465-466): ⇈ (promote) wymaga dwóch pozycji, więc na zwykłej grze nie jest wykonalne; przenoszenie na początek pokryte przez `queue_commands_change_the_queue_in_web_order` (scenariusz).
  - Komentarze źródła kosztów (l.105-107 dla targowiska, l.120-122 dla palisady): surowe wartości z `gra/data/buildings.json` (targowisko drewno 30, palisada drewno 60), podwojone przez FALA2 ×2 (`building-stock-cost.ts`, `buildingStockCost`), wartość w tabeli pochodnej `rust-port/engine/data/derived/building-stock-costs.json`. Asercje (60, 120) bez zmian.
- `rust-port/engine/src/domain/player_production.rs`: tylko komentarze i nagłówek modułu (l.17-33: zakres ulepszeń, luka epoki, pace, trudność, tie-break), komentarz przy wywołaniach `owner_epoch`/`owner_difficulty`/pace (l.324-326), komentarz przy `id:` w `owner_stock_rows` (l.389-391). Zero zmian kodu wykonawczego.
- Ten raport: `dyspozycje/autobot/runs/R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/20-obrona-r3.md`.
- Commit w gałęzi `claude-wip/d6-produkcja-kolejka` na bazie ef0cd661 (SHA w polu `commit` wyniku). Diff kodu względem ef0cd661: 2 pliki kodu + ten raport. Nie dotknięto: `building_costs.rs`, `playable.rs`, `turn_war_*`, `bridge.rs`, `rust-port/client/`, `gra/`, `src-tauri/`.
- Nie dodano `gen-err.txt` (nieśledzony plik sprzed rundy) ani `.target/` (katalog bramek, usunięty po bramkach).

TESTY (końcowy stan kodu; CARGO_TARGET_DIR w worktree, CARGO_BUILD_JOBS=2):
- `cargo test --test p6_produkcja_kolejka --test p6_produkcja_kolejka_vectors` (1.97.0): p6_produkcja_kolejka 13 passed (w tym `new_game_queue_survives_save_load_and_advance_turn ... ok` po rozszerzeniu), vectors 1 passed.
- Pełny `cargo test --no-fail-fast` (engine, 1.97.0, raz po zmianach): 605 binarek, 4850 passed, 0 failed, EXIT 0 (w tym `bridge_contract`). Uwaga procesowa: pierwszy przebieg w tle został przerwany limitem czasu tła (30 min) bez wyniku; powtórzony z limitem 2 h, wynik jak wyżej.
- `cargo clippy --all-targets -- -D warnings` (1.97.0): EXIT 0.
- `cargo +1.100.1 clippy --all-targets -- -D warnings` (1.100.1, CI): EXIT 0.
- `cargo fmt --check` (1.97.0) i `cargo +1.100.1 fmt --check`: EXIT 0.
- `git diff --check`: EXIT 0.
- Bramka `client`: pominięta, `rust-port/client/` i `bridge.rs` nie zmienione.
- Test K5 przeszedł bez poprawek silnika: flaga wstrzymania i kolejka przeżywają zapis, odczyt i `advance_turn`, a usunięcie `palac` opróżnia kolejkę po zapisie i odczycie.

BLOKADY:
- Brak blokad technicznych ani bramek czerwonych.
- Zarzut 3, luka epoki człowieka: wpisana jako luka w kodzie i raporcie (nie naprawiana). Naprawa wymaga stanu awansu epoki gracza, czyli D6-36 AWANS-EPOKI, poza zakresem tematu.
- Zarzut 4, tie-break rozdziału zapasu: zależność D6-12. Naprawa wymaga zmiany `building_costs.rs`, którego nie ma w allowlistze tego tematu.
- Ulepszenia poziomów budynków: poza zakresem tego tematu, D6-21 ULEPSZENIA-BUDOWA-SILNIK.
- Zarzut R2-5 (parytet bramki oblężniczej, `playable.rs` l.2156, 2171, 2181, 2192): DO DECYZJI CZŁOWIEKA, bez zmian w tym przebiegu (jak w R2).
- Liczba tur do końca produkcji: nie symulowana, zależność D6-17 (zgodnie z dispatchem).
- Promote (⇈) na zwykłej grze: ograniczenie testowe opisane w doc testu, nie blokada.

RUNDY: 3/5
NASTĘPNY KROK: ponowna ocena Evaluatora (po obronie R3) i Final Control na tym samym ID. Decyzje człowieka: zarzut R2-5 (oblężenie) przed READY_FOR_DEPLOY. Luki wpisane do dalszych tematów: epoka człowieka (D6-36), tie-break zapasu (D6-12), ulepszenia (D6-21).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — test K5 rozszerzony na zwykłej nowej grze. Dowód: `rust-port/engine/tests/p6_produkcja_kolejka.rs:498` (`set_city_production_paused(city, true)`), asercja `wstrzymana == Some(true)` po ustawieniu, po zapisie i odczycie (l.~500-512) oraz po `advance_turn` (l.520); `:524` (`remove_city_production(city, 0)`, `palac` bez kosztu surowcowego), asercje pustej kolejki przed zapisem, po odczycie (l.533) i zachowania flagi (l.~535-540). Wynik: `new_game_queue_survives_save_load_and_advance_turn ... ok`. Ograniczenie promote (dwie pozycje) zapisane w doc testu (l.465-466) i w tym raporcie.

2. PRZYJMUJĘ — ścieżka Ulepsz poza zakresem zapisana w nagłówku modułu `rust-port/engine/src/domain/player_production.rs:19-22`: ulepszenia poziomów (`addItem` z `upgrade: true`, `ui/cityPanel.ts:6531`; lista `ups` `cityPanel.ts:9259-9331`, przycisk `buildLabel: 'Ulepsz'`, `cityPanel.ts:9331`) należą do D6-21 ULEPSZENIA-BUDOWA-SILNIK. Port odrzuca ulepszenie zbudowanego budynku: `available_production` dostaje `built_building_ids` (`player_production.rs:332`), odmowa `ProductionItemNotAllowed` (`player_production.rs:473`). Wiersz K4 „już zbudowana” zawężony do zwykłego `Buduj` w tym samym nagłówku (l.22). Bez zmiany zachowania.

3. PRZYJMUJĘ — część o epoce jest trafna i wpisana jako luka (wariant „wpis luki przed FC” z zarzutu). Dowody: web `empireEpochForOwner` dla człowieka zwraca `playerStateByHuman.get(id).era` (`gra/src/main.ts:2419-2422`), a era rośnie po awansie badań (`reconcilePlayerEraFromResearch`, `main.ts:2522`, zapis `player.era = next`, `main.ts:2532`). Port: `owner_epoch` (`ai_turn_core.rs:384`) → `empire_epoch_for_owner` → człowiek = `DerivedFromStartEra` (`turn_war_epoch.rs:128`), czyli epoka startu, statycznie. Ta luka była już udokumentowana w `turn_war_inputs.rs:100` („LUKA: epoka STATYCZNA”), a teraz jest też w nagłówku modułu (l.23-26) i przy wywołaniu (`player_production.rs:324-326`). Asercji „owner_epoch == era z webu w tej samej grze” nie dodano: port nie ma stanu awansu epoki człowieka (awans = D6-36), a web nie jest uruchamiany w teście, więc asercja nie miałaby oparcia. Zarzut „funkcja AI”: `owner_epoch` ma w doc port `empireEpochForOwner` (`ai_turn_core.rs:382-383`), a `owner_difficulty` (`ai_turn_purchase.rs:146`) obsługuje człowieka i AI; sama lokalizacja modułu nie jest błędem.
   - Pace: ZGODNE co do źródła. Port `state.params.advanced.building_cost_pace` (`player_production.rs:328`); web `player.buildingCostPace = params.advanced?.buildingCostPace ?? 'niski'` (`main.ts:44499`) i getter dla panelu `getBuildingCostPace` (`main.ts:9391`).
   - Trudność: źródło ZGODNE. Dla człowieka (nie miasto-państwo) `owner_difficulty` zwraca poziom gry z `params.difficulty` (`playable.rs:125`); web `getDifficulty: () => _menuDifficulty` (`main.ts:9392`). Mapowania etykiet menu nie sprawdzano osobno.

4. PRZYJMUJĘ jako stan faktyczny, naprawa poza zakresem tematu, udokumentowana w kodzie. Dowody: web `id: 'city' + cities.length` (`gra/src/game/cities.ts:1348`, 0-based); port `next_city_id` = max + 1 (`rust-port/engine/src/domain/playable/first_city.rs:159-169`, 1-based); tie-break rozdziału zapasu po `js_str_cmp(id)` (`rust-port/engine/src/domain/building_costs.rs:762` i `:809`). Już przy 10 miastach porządek leksykograficzny się rozjeżdża: web `city0..city9` daje kolejność 0,1,...,9, a port `"1","10","2",...,"9"` odpowiada indeksom 0,9,1,...,8. Naprawa wymaga zmiany `building_costs.rs`, którego nie ma w allowlistze tematu (zależność D6-12). W kodzie dopisany komentarz przy `id:` w `owner_stock_rows` (`player_production.rs:389-392`). Dotyczy zapasu, nie kolejki; `building_costs.rs` nietknięte.

5. PRZYJMUJĘ — opis źródła poprawiony w obu miejscach (`p6_produkcja_kolejka.rs:105-107` i `:120-122`). Dowody: surowe `gra/data/buildings.json` @07d2fbd72: targowisko `koszt_surowce.drewno = 30`, palisada `koszt_surowce.drewno = 60`; podwojenie FALA2 ×2 w `gra/src/game/building-stock-cost.ts` (`buildingStockCost`, komentarz l.87), daje 60 i 120; tabela pochodna `rust-port/engine/data/derived/building-stock-costs.json` (`meta`: „wartosci startowe rozwiniete z regul weba”). Komentarze wskazują teraz łańcuch surowe → FALA2 ×2 → tabela pochodna. Asercje 60 i 120 bez zmian, przechodzą (13 passed). Przy okazji: komentarz stolarni „25 x FALA2 x2” zgodny z danymi (`stolarnia` drewno 25 surowo).

## Uwagi do Evaluatora

- Zarzuty 3 i 4 mają w kodzie wpisy luk zamiast poprawki zachowania; dwa z nich zależą od innych tematów (D6-36, D6-12), co jest zapisane w BLOKADY.
- Zarzut 1 wymagał testu, który przeszedł bez zmian w silniku; to potwierdza, że K5 na zwykłej grze działa dla flagi i usunięcia.
- Commit i raport tworzą jeden commit w gałęzi tematu; nie wykonano push, merge, PR ani deploy.
