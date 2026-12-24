# FINAL CONTROL R2: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223
GOAL: Gracz przez komendy silnika dodaje do kolejki własnego miasta budynek dozwolony w webie, usuwa pozycję, przenosi ją na początek i wstrzymuje albo wznawia produkcję; stan kolejki po każdej komendzie jest taki sam jak w webie (pin 07d2fbd72) i przetrwa zapis oraz odczyt.
ZMIANY/COMMIT: FC nie zmienia kodu i nie commituje. Badany stan: e2586af33200399094508fec1d77654afad05a11 (claude-wip/d6-produkcja-kolejka), merge-base z ca6f9fad2b288587bd24e13ab0dce5d711013239. Zakres: 14 plików, wszystkie w allowliście (bridge.rs, domain/mod.rs, playable.rs, domain/player_production.rs, tests/bridge_contract.rs, tests/p6_produkcja_kolejka*.rs, tests/p6_produkcja_kolejka_vectors/**, katalog runs). Brak zmian w gra/, gpu3d, renderer, client ani w DTO. Worktree FC (detached, e2586af3) usunięty po weryfikacji.
TESTY: patrz sekcja 2 (kryteria K1-K6) i sekcja 2b (bramki).
BLOKADY: patrz sekcja 3 (kryteria, których FC nie zmierzył w pełni). Zarzut 5 wymaga decyzji właściciela.
RUNDY: 2/5
NASTĘPNY KROK: Defense R2 usuwa rozbieżność opisu w playable.rs:2138-2140 (pkt A niżej); potem ponowna bramka FC. Decyzja właściciela w zarzucie 5. Integracja dopiero po READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Zakres i metoda

- Świeży worktree FC: /tmp/claude-0/s/681008379446/scratchpad/fc--KOLEJKA-GRACZA-20261223-r2 (detached e2586af3), usunięty na końcu.
- Web: wyłącznie `git show` / `git archive` z pinu 07d2fbd72; nic w gra/ nie zmieniono.
- Zlecenie (dispatch) nie zawiera dopisków rund: kryteria końca to K1-K6 z treści `00-dispatch.md` na gałęzi.
- Katalogu raportów (runs) FC nie czyta. Dlatego tabela K1 z artefaktu operatora nie jest mierzona (sekcja 3).

## 2. Tabela kryteriów końca (pomiar na e2586af3)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: zakotwiczenia linii webu dla czterech akcji i ich skutków | `git show 07d2fbd72:gra/src/ui/cityPanel.ts` linie 6454-6474 (addItem: duplikat, zbudowany, koszt stolarny, `enqueue`; brak warunku oblężenia), 6314-6323 (cancelQueueItem: zwrot surowców, `dequeue`), 9003-9007 (setPaused). `gra/src/game/production.ts`: 1435 enqueue, 1681 dequeue, 1862 promoteToFront (indeks <1 albo >=len = kopia), 2107 setPaused, 191 wstrzymana. `gra/src/main.ts`: 5168 stripLegacyUnitsFromPracaQueue, 5185 setCityProduction, 30825 i 44562 setProduction. Wszystkie kotwice istnieją; numery zgodne z dispatchem lub przesunięte o 1-3 wiersze (np. 5168 vs „ok. 5165”, 5185 vs „ok. 5184”). | spełnione |
| K1b: kompletność tabeli operatora (wiersz na akcję, skutki uboczne) | Nie mierzalne przez FC: tabela jest w artefakcie operatora w katalogu raportów, którego FC nie czyta (zakaz w zleceniu). | nie da się zmierzyć (sekcja 3) |
| K2: komendy add, remove, promote, pause/resume; kształt JSON reszty bez zmian; bridge_contract zielony | `git diff ca6f9fad..e2586af3 -- rust-port/engine/src/bridge.rs`: 74 linie, wyłącznie dodane (`+`), cztery nowe warianty `EngineCommand` (EnqueueCityProduction, RemoveCityProduction, PromoteCityProduction, SetCityProductionPaused). bridge_contract.rs: jedyna zmiana w istniejącym kodzie to rozmiar tablicy COMMAND_KINDS 24 -> 28 oraz 4 nowe wpisy i próbki. `cargo test --test bridge_contract`: wynik ok (34 passed). Test `every_command_serializes_with_its_wire_kind_and_round_trips`: ok. | spełnione |
| K3: wektory z generatora .mjs z kodu pinu, bez ręcznej edycji, bit po bicie, w tym usunięcie frontu z postępem i ponowne dodanie | Uruchomiono `node rust-port/engine/tests/p6_produkcja_kolejka_vectors/gen.mjs <WEB_ROOT> 07d2fbd72...` (WEB_ROOT = `git archive 07d2fbd72 gra/src`, Node v22.24.0). Wynik porównany `cmp` z zatwierdzonym vectors.json: BYTE-IDENTICAL. `cargo test --test p6_produkcja_kolejka_vectors`: 1 passed (10 scenariuszy, 383 kroki, porównanie `to_bits`). W wektorach jest 10 zdarzeń usunięcia pozycji czołowej z postępem > 0. Ponowne dodanie z zachowaniem 17.5 jest w teście `removing_a_front_with_progress_banks_it_and_readding_restores_it` (passed). | spełnione |
| K4: odmowy bez zmiany stanu (cudze, nieistniejące miasto, indeks poza kolejką, pozycja niedozwolona w webie, jednostka) | `cargo test --test p6_produkcja_kolejka`: `refused_commands_leave_the_state_unchanged` (obce miasto, miasto 999999, jednostka, remove i promote poza kolejką, duplikat, nieznana technologia, już zbudowany, brak surowca) porównuje cały PlayableState przed i po. `client_cost_field_is_ignored_and_refused_items_stay_refused`: passed. W wektorach 30 kroków odrzucanych, zgodnych z przyjęciem przez silnik. | spełnione |
| K5: nowa gra (PlayableGame::new + found_first_city(None)), zapis, odczyt, identyczna kolejka; advance_turn nie zmienia kolejki gracza; kolejki AI bez zmian | `new_game_queue_survives_save_load_and_advance_turn`: passed (palac, save_json, load_json, advance_turn). `scenario_banked_progress_survives_save_load_and_advance_turn`: passed. Kolejki AI: brak dedykowanej asercji w nowych testach. Pośrednio: pełny `cargo test` 4850 passed; diff nie dotyka ścieżek AI (ai_turn_*). | spełnione (AI tylko pośrednio, nit B) |
| K6: jeśli reguła dozwolonych pozycji potrzebuje danych, których sesja nie ma, wypisać je wprost | Porównanie wejść `availableProduction` (pin) z portem: `placedImprovements` i `hasKopalniaNaZlozuZelaza` nie są czytane przez availableProduction (w production.ts tylko typy, linie 496 i 503). `empireActiveResourceLabels` jest ignorowane przez `buildingResourceGateMet` (`building-resource-gate.ts:211`, parametr `_activeLabels`), więc `None` w porcie jest zgodne. `civBonusy` jest czytane w pinie przy koszcie (`buildingWorkCost`, production.ts ok. 1087), poza regułą dozwolonych pozycji; patrz sekcja 3 (koszt). Komentarz parytetu w player_production.rs:240-245 opisuje te same wnioski. | spełnione dla reguły dozwolonych pozycji; koszt poza zakresem (sekcja 3) |

### 2b. Bramki (z dispatchu, pomiar FC)

- `cargo test --no-fail-fast` (civ-engine, toolchain 1.97.0, CARGO_BUILD_JOBS=2, bez debug info): 605 binarek, 4850 passed, 0 failed, 2 ignored, 0 ostrzeżeń kompilacji, EXIT=0.
- `cargo fmt --check` (rustfmt 1.9.0): exit 0.
- `git diff --check ca6f9fad..e2586af3`: exit 0.
- `cargo clippy --all-targets -D warnings`: NIE uruchomiono w tej rundzie (koszt czasu; nie jest kryterium K1-K6). Nie mam pomiaru.
- Toolchain 1.100.1 (CI): NIE uruchomiono. Nie mam pomiaru.

## 3. Kryteria, których FC nie zmierzył w pełni (z powodem)

1. K1b (kompletność tabeli web operatora): tabela jest w artefakcie operatora w katalogu raportów, którego FC nie czyta zgodnie z zleceniem. Zmierzone zostały tylko kotwice (K1a).
2. Zgodność `koszt` pozycji z webem (civBonusy w pinie vs cost_markers z macierzy cywilizacji w porcie): dispatch wyłącza koszt z porównania wektorów (K3 „koszt nie jest porównywany”). Nie zmierzone w tej rundzie. Do potwierdzenia w D6-17 / p6_8b.
3. Clippy i toolchain 1.100.1: nie uruchomione (patrz 2b).

## 4. Zarzuty 1-5: orzeczenia FC

**1. NAPRAW.** Fallback `"Wojownik"` zniknął. Obecnie `player_production.rs:300`: `.unwrap_or_else(|| base_type_id(u.kind).to_owned())`. Import `base_type_id` jest w player_production.rs:39. `base_type_id` (playable.rs:681-685) zwraca "Wojownik" dla jedynego wariantu `PlayableUnitKind::Warrior`, więc wartość się nie zmienia. Pełny cargo test: 4850 passed.

**2. NAPRAW.** Asercje zapasu są w tests/p6_produkcja_kolejka.rs: drewno 1000 (linia 93), po stolarni 950 (linia 96), przeniesienie bez zmiany (linie 118-122), zwrot kosztu przy usunięciu pozycji 1 (linie 128-133), pauza i wznowienie bez zmiany (linie 147-151), zwrot kosztu stolarni przy usunięciu frontu (linie 180-182), przywrócenie zapasu przy ponownym dodaniu (linie 187-191). Numery linii zgodne z odpowiedzią. Oczekiwania są niezależne od wyniku silnika: stolarnia to drewno 25 (`gra/data/buildings.json`, epokaWejscia 1, mnożnik ery 1) razy R_STAWKI_FALA2_MULT = 2 (`gra/src/game/r-stawki-strojenie.ts:9`), czyli 50; 1000 - 50 = 950. Zwrot jest wyprowadzony z delt silnika. Historii „830 vs 950” nie da się odtworzyć z drzewa. Obecne oczekiwania są jednak zgodne z pinem, więc poprawka jest uzasadniona. Nit: koszty targowiska (60) i palisady (120) są sprawdzane tylko jako delty, bez bezwzględnych asercji.

**3. NAPRAW.** Logika czterech setterów przeniesiona do `pub(crate)` funkcji w player_production.rs (blok 538-616). W playable.rs zostały publiczne cienkie wrappery (ok. 2225-2274). Diff playable.rs: 176 linii dodanych, 0 usuniętych. bridge.rs nie ma do setterów EngineCommand, zgodnie z odpowiedzią. Uzasadnienie „cfg(test) nie wchodzi w grę” jest poprawne: testy integracyjne kompilują bibliotekę bez cfg(test). Uwaga o imporcie HUMAN_OWNER_ID: w bazie ca6f9fad ani w e2586af3 nie ma tego importu w playable.rs, więc to dotyczy stanu pośredniego i nie ma wpływu na wynik.

**4. ODDAL.** Zarzut jest prawdziwy jako stan faktyczny. Potwierdzone: `gra/src/game/cities.ts:1348` i `:1386` (`'city' + cities.length`, indeks 0-based); `rust-port/engine/src/domain/playable/first_city.rs:159-169` (max + 1, 1-based); tie-break po id w `building_costs.rs` (ok. 752-760 i 800-812); `gra/src/game/building-stock-cost.ts:266-270` (sort po id). Nie wymaga poprawki w tym temacie: zależność D6-12 jest udokumentowana w dispatchu jako niebloker, a testy tematu są jednomiastowe (`game_with_city`). Warunek z zarzutu jest spełniony: w kodzie i testach tematu nie znalazłem twierdzenia o zgodności rozkładu zapasu wielomiastowego (grep „wielomiast|rozkład|parytet” w player_production.rs i p6_produkcja_kolejka.rs). Zastrzeżenie na przyszłość: komendy tematu (enqueue, remove) wywołują rozkład zapasu między miastami, więc przy grze wielomiastowej rozbieżność tie-break będzie widoczna w grze. Trzeba to pokryć przed D6-12 lub w jego ramach.

**5. DO DECYZJI CZŁOWIEKA.** Fakty zweryfikowane. W pinie addItem (cityPanel 6454-6474), cancelQueueItem (6314-6323) i setPaused (9003-9007) nie mają warunku oblężenia. `isCityUnderSiege` w cityPanel występuje przy rekrutacji (8485, 8610). Dodatkowo w main.ts jest w 4442, 4645, 4815, 4929 i 39811, czyli przy rekrutacji i przy ukończeniu jednostki, nie w kolejce budynków. Odpowiedź „tylko przy rekrutacji” jest więc merytorycznie poprawna. W porcie `ensure_no_siege_battle` (playable.rs:2028-2033) sprawdza aktywną bitwę oblężniczą (`siege_battle`), czyli warunek inny niż web `isCityUnderSiege`. Wywołania w czterech nowych komendach: 2156, 2171, 2181, 2192 (potwierdzone). Decyzja, czy zostawić ścisły parytet z bitwą, czy usunąć bramkę, należy do właściciela.

## 5. Ustalenia dodatkowe FC

**A. (ważne, do naprawy przed integracją) Opis w kodzie przeczy zachowaniu.** playable.rs:2138-2140 (doc `player_buildable_building_ids`) mówi: „bez kosztu i bez ukrywania pozycji zablokowanych surowcem”. Kod robi odwrotnie: player_production.rs:320 ustawia `show_resource_gated_buildings: false`, a production_units.rs:3031-3038 pomija pozycje, których bramka nie jest spełniona, gdy flaga jest false. Zachowanie portu jest zgodne z walidacją webu (AI i walidacja używają `buildableProduction` bez flagi, cityPanel.ts:9262-9264), a widok webu pokazuje takie pozycje wyszarzone i z nieaktywnym przyciskiem (cityPanel.ts:8231 `canBuild = buildingCanBuildNow(...)`, przycisk Buduj: 6477-6480 `btn.disabled = !canAct`, klik ignorowany przy `!canBuild` w 6492-6520). Poprawka: zastąpić frazę zdaniem „pozycje zablokowane brakiem surowca etykietowego są pomijane (jak walidacja webu bez showResourceGatedBuildings); widok webu pokazuje je wyszarzone”. Nie zmienia to zachowania.

**B. (nit) Test K5 i asercje.** W `new_game_queue_survives_save_load_and_advance_turn` komentarz mówi „progress and pause flag”, a test nie ustawia pauzy. Absolutne koszty targowiska i palisady nie są asercjonowane (patrz zarzut 2). Kolejki AI nie mają dedykowanej asercji (patrz K5).

**C. (nit, scenariusz) `set_city_production_front_progress_for_scenario`** ustawia postęp także przy pustej kolejce, czego web nie dopuszcza (postęp należy do frontu). Setter służy wyłącznie testom, a generator nie wysyła tej akcji przy pustej kolejce. Brak wpływu na produkcję.

**D. (info) Setery scenariusza są publiczne na PlayableGame.** Jest to ten sam wzorzec co `set_human_treasury` i nie są osiągalne z bridge. Nie ma nowej powierzchni ataku.

## 6. Werdykt

PASS-WITH-NOTES. Zarzuty 1, 2 i 3 są naprawione i zweryfikowane. Zarzut 4 jest odrzucony w tym temacie z udokumentowaną zależnością D6-12. Zarzut 5 wymaga decyzji właściciela. K2-K6 są spełnione, a K1 w części mierzalnej (kotwice webu) również. Ustalenie A to realna, mała wada opisu w kodzie i wymaga poprawki w kolejnej rundzie, dlatego defenseNeeded = true. Nie ma wad logiki ani naruszeń granic: gra/ nietknięte, allowlista zachowana, testy zielone (4850 passed).

DEPLOY/PUSH: NIE WYKONANO
