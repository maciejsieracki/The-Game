# FINAL CONTROL r1: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223
GOAL: Ocena wytworu e5607a7ee2cfab99323b5010b9c8ef8e22b4d8e4 (gałąź claude-wip/d6-produkcja-kolejka) względem dispatchu, zarzutów 1-9 i odpowiedzi 1-9, pin web 07d2fbd72f758705f8e1d59cc4968027ffbafe75. Kryteria K1-K6 i bramki zmierzone ponownie.
ZMIANY/COMMIT: brak zmian w repo wykonanych przez FC; kod i testy bez modyfikacji. Stan badany: e5607a7e (merge-base z ca6f9fad2 potwierdzony). Diff względem bazy: 12 plików, wszystkie w allowliście (rust-port/engine/src/bridge.rs, domain/mod.rs, domain/playable.rs, domain/player_production.rs, tests/bridge_contract.rs, tests/p6_produkcja_kolejka*.rs, tests/p6_produkcja_kolejka_vectors/{gen.mjs,vectors.json}, dyspozycje/.../R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223/**). Zero zmian w gra/ i src-tauri/. Świeży worktree FC (detached, e5607a7e) usunięty na końcu. Ten raport zapisany poza gałęzią tematu, bez commitu.
TESTY:
- cargo test (engine, --no-fail-fast, toolchain 1.97.0, CARGO_BUILD_JOBS=2, osobny CARGO_TARGET_DIR): EXIT 0; 605 binarek testowych; 4850 passed, 0 failed, 2 ignored.
  - p6_produkcja_kolejka: 13/13 ok (w tym new_game_queue_survives_save_load_and_advance_turn, scenario_banked_progress_survives_save_load_and_advance_turn, refused_commands_leave_the_state_unchanged, client_cost_field_is_ignored_and_refused_items_stay_refused, bridge_adapters_share_the_queue_contract, removing_a_front_with_progress_banks_it_and_readding_restores_it, queue_commands_change_the_queue_in_web_order).
  - p6_produkcja_kolejka_vectors: 1/1 ok.
  - bridge_contract: 34/34 ok.
- Toolchain 1.100.1 (CI), podzbiór: p6_produkcja_kolejka 13/13, p6_produkcja_kolejka_vectors 1/1, bridge_contract 34/34, EXIT 0. Pełny test engine na 1.100.1 NIE uruchomiony (koszt czasu; zob. BLOKADY).
- cargo clippy --all-targets -- -D warnings: EXIT 0, 0 ostrzeżeń.
- cargo fmt --check: EXIT 0.
- git diff --check ca6f9fad2..e5607a7e: EXIT 0.
- gen.mjs (Node v22.24.0) uruchomiony na production.ts z pinu (git show 07d2fbd72:gra/src/game/production.ts do katalogu poza repo): wynik cmp IDENTYCZNY z vectors.json.
- Wektory: 10 scenariuszy, 383 kroki (enqueue 125, remove 83, promote 69, pause 40, front_progress 66); 30 kroków odrzuconych (indeks poza kolejką); 10 usunięć pozycji czołowej przy postępie > 0.
BLOKADY:
- Tabela K1 w raporcie tematu i lista danych brakujących K6 w raporcie nie są mierzone: katalog raportów jest poza zakresem tej roli (patrz K1 i K6 niżej).
- Pełny test engine na toolchainie 1.100.1 nie uruchomiony w tej rundzie (zmierzony podzbiór z bridge_contract i testami p6). Nie ma sygnału o czerwieni, ale bramka CI nie jest zamknięta.
- client (rust-port/client) nie dotknięty diffem; testy client nie uruchamiane.
- Brak działań przeglądarkowych (zgodnie z zakresem D6; nie dotyczy tego tematu).
RUNDY: 1/5. Ostatni werdykt: brak (pierwsza runda FC). Decyzja wymagana: punkt 3 poniżej (blokada bitwy oblężniczej), bez wpływu na integrację.

## 1. Kryteria końca (K1-K6) zmierzone na e5607a7e

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 Tabela web dla czterech akcji z liniami i skutkami ubocznymi | git show 07d2fbd72 + grep: enqueue production.ts:1435; bankRemovedBuildingProgress :1514 (w zakresie 1503-1530 z dispatchu); withdrawBankedBuildingProgress :1537; dequeue :1681; promoteToFront :1862; setPaused :2107; pole wstrzymana :191; sanitizeBuildQueue :1557; availableProduction :1006. main.ts: sanitizeProductionQueue :5123, stripLegacyUnitsFromPracaQueue :5168, setCityProduction :5185, setProduction :30825 i :44562. cityPanel.ts: cancelQueueItem :6314, addItem (~6454-6474), promote :8855/:8863, pauza :9005. | Spełnione co do wskazań kodu. Tabela w raporcie tematu: NIE ZMIERZONE (raport poza zakresem roli). |
| K2 Komendy mostu: dodanie, usunięcie, przeniesienie na początek, wstrzymanie i wznowienie; kształt JSON bez zmian; bridge_contract zielony | bridge.rs:80-90 (EnqueueCityProduction, RemoveCityProduction, PromoteCityProduction, SetCityProductionPaused{paused: bool}; wstrzymanie i wznowienie to jedna komenda z paused); dispatch w bridge.rs:1656-1674 i :1887-1919. git diff --numstat bridge.rs: 74+ / 0-; bridge_contract.rs tylko dopisuje 4 pozycje (24->28) i ich próbki. bridge_contract 34/34 ok (1.97.0 i 1.100.1). | Spełnione. |
| K3 Wektory z kodu pinu, generator .mjs, stan po każdej akcji, równy co do bitu | gen.mjs na production.ts z git show 07d2fbd72: cmp z vectors.json IDENTYCZNY. Test vectors_from_pinned... wykonuje komendy silnika (enqueue/remove/promote/pause/front_progress) i porównuje kolejkę, postęp (to_bits), wstrzymanie i zbankowany postęp. | Spełnione. |
| K4 Odmowy bez zmiany stanu: obce miasto, nieistniejące miasto, indeks poza kolejką, pozycja niedozwolona (technologia, zbudowana, w kolejce), jednostka; listę wylicza silnik; klient nie podaje kosztu | refused_commands_leave_the_state_unchanged ok: porównanie całego PlayableState przed/po przy każdej z odmów (obce miasto, nieistniejące 999999, jednostka Wojownik, remove i promote poza zakresem, duplikat stolarnia, brak technologii garncarnia, zbudowane targowisko, brak zapasu palisada). client_cost_field_is_ignored... ok. Lista dozwolonych: player_available_items (player_production.rs) z reguł. | Spełnione. |
| K5 Test na zwykłej nowej grze (PlayableGame::new + found_first_city(None)); komendy, zapis, odczyt, advance_turn; kolejki AI bez zmian | new_game_queue_survives_save_load_and_advance_turn ok: asercja buildable == ["palac"], enqueue, save/load, advance_turn bez zmiany kolejki i postępu. Kolejki AI: git diff playable.rs = 189+/1- (jedna usunięta linia to rozszerzony import); brak zmian w ai_*.rs. | Spełnione. |
| K6 Wypisanie danych, których sesja nie ma, zamiast cichego defaultu | grep pin: placedImprovements i hasKopalniaNaZlozuZelaza występują w production.ts tylko w deklaracjach :496 i :503, availableProduction ich nie czyta, więc brak wymaganych danych. Cichy default znaleziony: player_production.rs:300 (fallback "Wojownik", patrz ustalenie F-2). civ_matrix (unwrap_or_default) czyta stałe wbudowane (parse_civ_matrix_params) i nie dotyczy brakujących danych. Lista brakujących danych w raporcie tematu: NIE ZMIERZONE (raport poza zakresem roli). | Spełnione co do kodu z notą F-2. Wpis w raporcie: NIE ZMIERZONE. |

Bramki i granice:
- Allowlista: git diff --name-only zawiera wyłącznie rust-port/engine/** i dyspozycje/**. Zero zmian w gra/ i src-tauri/.
- Izolacja: merge-base e5607a7e z ca6f9fad2 potwierdzony; baza zgodna z dispatchem.
- Brak wypchnięcia, merge, PR i brak uruchomienia natywnej aplikacji Tauri po stronie FC.

## 2. Werdykty zarzutów 1-9

| # | Werdykt | Ustalenie (co sprawdzono na stanie repo i pinie) |
|---|---|---|
| 1 | NAPRAW (wykonane) | Potwierdzone w kodzie: nowy test new_game_queue_survives_save_load_and_advance_turn (p6_produkcja_kolejka.rs ok. 369-402) używa tylko PlayableGame::new + found_first_city(None), asercja buildable == ["palac"]. Stary test przemianowany na scenario_banked_progress_... (ok. 328-329). Oba zielone na 1.97.0 i 1.100.1. Opis K5 w raporcie: nie zweryfikowany (poza zakresem). |
| 2 | NAPRAW (tekst raportu, kod bez zmian) | Zarzut trafny. Pin: buildingResourceGateMet (building-resource-gate.ts ok. 208-220) ignoruje _activeLabels; empireLabelSatisfied (ok. 176-186) sprawdza tylko built i stock. production.ts czyta placedImprovements i hasKopalniaNaZlozuZelaza tylko w deklaracjach :496 i :503. Rust building_resource_gate_met ignoruje _active_labels. Komentarz player_production.rs:240-246 zgodny z kodem. Raport ma oznaczać to jako parytet, nie jako lukę. |
| 3 | DO DECYZJI CZŁOWIEKA (nieblokujące) | Pin: cityPanel.ts nie sprawdza stanu bitwy przy addItem, cancelQueueItem, promote, pauzie. Blokada bitwy istnieje w isWorldMapUnitMode (main.ts 6733-6744, isBattleSceneOpen) i w tickerach (main.ts ok. 37805, 37820, 38093). Nie zweryfikowano w kodzie, czy panel miasta jest osiągalny podczas nakładki bitwy (wymaga przeglądarki, poza zakresem). Rust: ensure_no_siege_battle w enqueue, remove, promote i set_paused (playable.rs:2156, 2171, 2181, 2192), odmowa przed mutacją. Strażnik jest ściślejszy niż web. Do decyzji: czy panel produkcji ma być zablokowany w bitwie oblężniczej (parytet ścisły), czy dopuszczony. Nie ma testu tego strażnika (start_siege_storm wymaga sceny oblężenia). |
| 4 | NAPRAW (tekst raportu) | Zawężenie GOAL poprawne: sanitizeBuildQueue (production.ts:1557) dla kolejki bez jednostek zwraca kopię; filtr cudów wonderGateOk nie ma czego usuwać, bo rust-port/engine/data/buildings.json ma 0 trafień __wonder__ (zmierzone). Numer linii błędny: wonderGateOk jest w main.ts:4176, nie 4022 (sanitizeProductionQueue :5123 i setCityProduction :5185 zgodne). |
| 5 | NAPRAW (tekst raportu, kod bez zmian) | Zarzut trafny. Odpowiedź zawiera fałszywe uzasadnienie: "porządek tekstowy = porządek dziesiętnych numerów" jest nieprawdziwe ("city10" < "city9", "10" < "9"). Zgodność wynika wyłącznie z równości ciągów id, a te NIE są równe (patrz F-1). Numer linii: player_production.rs:369 (nie 368). Sortowania: building_costs.rs:760-762 i 807-809 (js_str_cmp, :323) vs building-stock-cost.ts:266-270 (a.id < b.id). Zależne od D6-12 (DATA-ID-B). |
| 6 | NAPRAW (wykonane) | playable.rs:2231 używa HUMAN_OWNER_ID.unsigned_abs(); import w playable.rs:31; brak literału insert(1 w nowych plikach. Zarzut wskazywał linię 2228, a tam jest self.state; poprawna linia to 2231. |
| 7 | NAPRAW (wykonane) | assert_refused (p6_produkcja_kolejka.rs ok. 126-137) porównuje błąd i cały PlayableState przed i po każdej odmowie; wszystkie odmowy objęte testem refused_commands_leave_the_state_unchanged (zielony). |
| 8 | ODDAL (informacja, bez poprawki) | Setter playable.rs:2268 (zarzut podawał 2265, odpowiedź poprawnie 2268). Użycia: gen.mjs ok. 111-115 i :61; testy p6_produkcja_kolejka.rs:97 i :333; vectors test :146. Brak EngineCommand dla postępu, więc to wyłącznie ścieżka testowa. Zależność od D6-17 zapisana. |
| 9 | ODDAL (informacja, bez poprawki) | git grep w repo (poza dyspozycje/): cztery nowe komendy i enqueue_city_production trafiają tylko w rust-port/engine (bridge.rs, playable.rs, bridge_contract.rs). Brak trafień w src-tauri i gra/. bridgeTypes.ts istnieje: src-tauri/frontend-v2/src/controller/bridgeTypes.ts. Poza allowlistą, osobny temat przed UI. |

## 3. Ustalenia FC (nowe, poza zarzutami)

F-1 (dotyczy zarzutu 5, realny rozjazd, pod D6-12). Web: foundCity id = 'city' + cities.length (gra/src/game/cities.ts:1348, :1386), czyli 0-based. Rust: next_city_id = max + 1 (rust-port/engine/src/domain/playable/first_city.rs:159-169), czyli 1-based. Sortowanie zapasu (web: a.id < b.id; Rust: js_str_cmp na Rust id) daje różne kolejności, gdy miasta mają zrównany zapas tego samego surowca i indeksy przechodzą przez granicę cyfr. Przykład, miasta o indeksach 8, 9, 10 (sprawdzone skryptem): web [city10, city8, city9]; Rust ["10", "11", "9"], czyli kolejność [10, 8, 9] vs [9, 10, 8]. Skutek: inny rozkład zapasu między miastami (suma puli bez zmian). Sortowanie jest we współdzielonym building_costs.rs, więc rozjazd dotyczy też AI, nie tylko nowej ścieżki gracza. Dispatch dopuszcza wpis w raporcie bez zmiany kodu w tym temacie; wpis musi opisywać warunek i rozjazd, nie zgodność.

F-2 (nit, nieblokujący). player_production.rs:300 używa .unwrap_or_else(|| "Wojownik") dla wpisu bez type_id. Wg playable.rs:577-581 None oznacza typ startowy (base_type_id), nie Wojownika. Skutek dziś zerowy: alive_unit_type_names wpływa tylko na reguły jednostek (production_units.rs ok. 2664-2675), a kolejka gracza zawiera wyłącznie budynki (player_buildable_building_ids filtruje Budynek), i Wojownik nie ma flagi Super-jednostka (units.json: '—'). Dla K6 to cichy default; do poprawy w kolejnym temacie (base_type_id albo pominięcie wpisu).

F-3 (nota). Zarzut 4 w odpowiedzi: zapis "stan kolejki po każdej komendzie jest taki sam jak w webie" jest prawdziwy tylko dla kolejek bez cudów i bez legacy jednostek, zgodnie z zawężeniem. Legacy jednostka z zapisu nie jest sanityzowana w Rust; to poza zakresem i zapisane w odpowiedzi.

## 4. Werdykt

PASS-WITH-NOTES. Kod spełnia kryteria K2-K5 i K6 co do kodu, wszystkie zmierzone testy i bramki są zielone (1.97.0 pełny, 1.100.1 podzbiór), wektory są odtwarzalne z pinu, zakres jest w allowliście. Wady są w tekście raportu: fałszywe uzasadnienie w odpowiedzi 5 i zły numer linii w odpowiedzi 4. Nie wymagają zmiany kodu, ale muszą być poprawione przed integracją, więc defenseNeeded=true.

Wymagane poprawki tekstu (Obrona):
1. Odpowiedź 5 i sekcja K6 pkt 7: usunąć zdanie "porządek tekstowy = porządek dziesiętnych numerów"; zapisać warunek (równość ciągów id) i otwarty rozjazd 0-/1-based (F-1) jako zależność D6-12, z przykładem [city10, city8, city9] vs ["10", "11", "9"]; numer linii player_production.rs:369.
2. Odpowiedź 4 i sekcja GOAL: wonderGateOk to main.ts:4176, nie 4022.
3. Zarzut 3: oznaczyć jako DO DECYZJI CZŁOWIEKA (ścisła blokada bitwy oblężniczej vs osiągalność panelu w nakładce bitwy). Nie blokuje integracji.
4. Opcjonalnie, w tym temacie lub w D6-12 / D6-17: F-2 (fallback "Wojownik" w player_production.rs:300) dopisać do K6 jako cichy default bez wpływu na wynik.

Nieblokujące, do zapisania: K1 i lista K6 w raporcie tematu nie zostały zmierzone (poza zakresem roli); pełny test engine na 1.100.1 nie uruchomiony.

NASTĘPNY KROK: Obrona (r2) wprowadza poprawki tekstu 1-2 i zapis 3-4 w raporcie tematu; kod bez zmian. Następnie orkiestrator po zakończeniu gałęzi przechodzi do integracji (nie FC). Brak wymogu ponownego pełnego testu, o ile kod pozostaje na e5607a7e.
DEPLOY/PUSH: NIE WYKONANO
