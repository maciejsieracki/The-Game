STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221
GOAL: plan wprowadzenia stabilnych id slug (ASCII, angielskie) dla jednostek, technologii, cywilizacji i innych encji kluczowanych polską nazwą, wraz z migracją sejwu (ECHO F2)
ZMIANY/COMMIT: tylko ten raport (kopia w dyspozycje/autobot/runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/10-operator-r1.md w worktree tematu); kod, dane i gra/ nietknięte
TESTY: nie dotyczy (tylko odczyt). Pomiar PRZED = pomiar PO (brak zmian kodu); liczby poniżej to pomiary skryptowe na drzewie 5c254f436 oraz `git grep` na pinie 07d2fbd72.
BLOKADY: brak. Uwaga: dyspozycje/rust-port/REJESTR-RUST.md (ECHO F2) leży na gałęzi claude/rust-sivvrn, nie na 5c254f436 — treści ECHO F2 nie czytano, przyjęto sformułowanie z dispatchu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem ABC do właściciela (pkt 5), dopiero po odpowiedzi DATA-ID-A/B
DEPLOY/PUSH: NIE WYKONANO

# 1. Inwentarz encji z kluczem = nazwa PL

| Encja | Liczba | Klucz dziś (plik) | Id już istnieje? |
|---|---|---|---|
| Jednostki | 75 | `Jednostka` w engine/data/units.json (jest też `Nazwa EN`, 75/75, ale 2 kolizje po uproszczeniu: Procarz/Procarz (Huaracoc) -> "Slinger", Oszczepnik/Oszczepnik (Estólica) -> "Javelineer"; pozostałe unikalne) | nie |
| Technologie | 32 | `Technologia` w tech.json (`.technologie`) | nie; brak też nazwy EN |
| Cywilizacje | 15 | `Cywilizacja` w civs.json; `ikonaId`/`typCywilizacji` to już slug, ale polski ASCII (grecy, chinczycy, slowianie; `archetyp` bywa inny: rzym, chiny) | częściowo (ikonaId) |
| Budynki | 43 | `id` + `nazwa` w buildings.json | tak, ale polski ASCII (stolarnia) |
| Cuda | w wonders.json | `id` (wyrocznia, hamonga, brama_narodow) + `nazwa` | tak, polski ASCII |
| Surowce | 15 | `Surowiec` w resources.json | nie (do osobnej decyzji) |

Uwaga: precedens w repo i w webie to slugi polskie ASCII (budynki, cuda, ikonaId). Decyzja ECHO F2 mówi o angielskich — to zmienia konwencję, stąd pytanie ABC nr 1.

Miejsca porównań/odwołań po nazwie PL w danych (liczone skryptem po wszystkich 100+ plikach engine/data/**):
- units.json: `Tech` -> nazwa technologii (61), `W zamian za` (50), `Zastąp specjalnie` (16), `Zmiana na` (1), `Kultura` (50) i `Nacja` (35) -> nazwa cywilizacji
- tech.json: `Wymaga (prereq)` (8, tekst, parsowany `parse_prereqs`, player.rs:424)
- civs.json: `Jednostka specjalna` (11) -> jednostka; klucze techów w obiektach (15 kluczy)
- buildings.json `techUnlock` (38), wonders.json `techUnlock` (30) + `nazwa` cywilizacji (15), terrain-improvements.json `tech` (19)
- pliki per-cywilizacja: civ-ai, civ-matrix, civ-params, diplomacy (po 15), society-params (9), city-names-pools (12)
- pliki derived/: research-costs (32 techów), unit-food/unit-gold-costs/unit-gold-states/unit-stock-costs (po 75 jednostek), manpower-params, ruch-jednostek-params, building-cost-params, civ-bonus-matrix-specs, ulepszenia-budowa (pojedyncze)
- Razem: ok. 25 plików danych.

Kod Rust (literały `"Nazwa"`): src engine/view-model/client/renderer = jednostki 75 trafień/18 plików (renderer/src/models/unit_core/routing.rs 43 — tabela UNIT_MODEL_TABLE kluczowana nazwą PL, 77 wierszy; siege_battle_adapter.rs 11), technologie 43/8 (diplomacy.rs 32, victory.rs 4), cywilizacje 23/5 (production_units.rs 10, stone_civ.rs 8). Struktury danych mają `deny_unknown_fields` (575 wystąpień w src/data) — dodanie pola `id` wymaga zmian struktur. Typy runtime: `zbadane`/`researched_techs_by_owner` = `BTreeSet<String>` z nazwami technologii (player.rs:288, playable.rs:971); `civ_type: String` = ikonaId (player.rs:309); `UnitKindDto` = enum (Settler/Warrior/Scout), nie nazwa.

Front (frontend-v2/src): 12 trafień literałów — unitRecruitCard.ts (6), diplomacyTradeBasket.ts (6), empireDetailPanel.ts, technologyAdapter.ts, leaderPortraits.ts (2). Front porównuje głównie przez DTO, więc koszt mały; poza literałami do przejrzenia: wszystkie miejsca wyświetlające nazwę z DTO (po zmianie klucza muszą dostać osobne pole `displayName`).

Web (pin 07d2fbd72, gra/src): tożsamość to nazwa PL — `Unit.typNazwa` = `Jednostka` z units.json (types/unit.ts:48-60), `PlayerState.zbadane: Set<string>` ("Ids (== tech names)", playerState.ts:~93), `civType` = ikonaId (playerState.ts). `stripDiacritics` istnieje, ale służy do porównań ad hoc (production.ts:717-804, civ-bonuses.ts:63, economy-upkeep.ts:820), NIE jest systemem slugów. Web nie ma jednolitego id dla jednostek/technologii.

# 2. Gdzie nazwa trafia do sejwu i wektorów

Sejw: `researched_techs_by_owner` (nazwy tech, PlayableStores), `ResearchState` (zbadane, badana, research_queue, player_research_target_id — nazwy tech), `civ_type` (ikonaId), jednostki sesji i `buildings_by_city` (id budynków), plany marszów/oblężenia mogą nieść typ jednostki. `SaveSnapshot` ma wersję 2 (save_load.rs:86); migracje: save_migrations.rs `migrate_loaded_state` (428 linii) + zapisy web-compat (`web_meta`). Zmiana kluczy = nowa wersja/etap migracji, nie zmiana cicha. Uwaga determinism: `BTreeSet<String>` iteruje alfabetycznie po nazwie PL; po zmianie na id kolejność iteracji ZMIENI SIĘ (np. "Łowiectwo" vs ascii) — dotyczy wszystkich miejsc, gdzie kolejność wpływa na wybór/rng (research pick, cheapest_available, AI). Trzeba to zmierzyć testami przed migracją (ryzyko R2).

Wektory/golden: engine/tests: 483 pliki JSON, 689 MB; 129 plików (209 MB) zawiera jako wartość nazwę jednostki/tech/cywilizacji (litera `"Nazwa"`). Trafienia: jednostki 281 383 w 92 plikach (największe: p6_8e_vectors/economy_upkeep_p2.json 53 897; p6_battle_setup_units_vectors 32 312; p6_unit_replace_cost_vectors 32 280; p6_repin_b2_vectors/unit_money_cost.json 18 883), technologie 119 516 w 36 (p6_8i_vectors/pick.json 71 736; p6_m16_vectors/rules.json 11 413), cywilizacje 13 191 w 49. Testy .rs: jednostki 434 trafień/62 plików (data_compliance.rs 75, p6_repin_unit_replace_data.rs 39, p6_k5loop_wiring_a.rs 32), tech 59/7, civ 53/12. Wektory pochodzą z webu (generatory .mjs na pinie), czyli używają nazw PL — to kontrakt parytetu.

SHA-256 w testach: 45 plików .rs ma strażniki `*_SHA256`/`FILE_SHA`; sprawdzone próbkami (p6_k5loop_wiring_a_pin.rs:38 `PIN_SHA256`, p6_battle_setup_units.rs:35) — hashują TEKST PINU WEBOWEGO i pliki wektorów, nie dane silnika. Wniosek: dodanie `id` do engine/data/*.json nie zmienia tych SHA; zmiana (regeneracja) plików wektorów zmieniłaby, więc wektorów NIE regenerujemy. data_compliance.rs porównuje liczności i listy nazw/ID z webem (pin edb8fb56) — dodanie pola id nie psuje porównań nazw, ale probe parsowania 29 plików wymaga zgodnych struktur (deny_unknown_fields).

# 3. Projekt

Zasada: `id` (slug) = tożsamość wewnętrzna w silniku/sejwie/DTO; nazwa PL (i EN) = tylko wyświetlanie i warstwa zgodności z webem. Dane źródłowe zachowują nazwę PL (parytet 1:1 z webem), dodajemy pole `id` obok.

Format (propozycja, do akceptacji ABC): snake_case ASCII, z `Nazwa EN` dla jednostek (zachować nawias, by uniknąć kolizji: slinger, slinger_huaraca, javelineer, javelineer_estolica), ręczna lista dla tech (32) i civ (15, np. greeks/romans/chinese/incas/zulus/egypt/sumerians/celts/germans/harappa/hittites/slavs/babylon/assyria/phoenicians). Test unikalności i walidacja `^[a-z0-9_]+$`.

Mapowanie: jedna tabela `engine/data/entity-ids.json` (nazwa PL -> id, typ encji) jako jedyne źródło prawdy + moduł `domain/entity_id.rs` z `id_of_unit(name)`, `name_of_unit(id)` i newtype'ami `UnitTypeId`/`TechId`/`CivId` (wzorzec jak ids.rs id_type!). Pola `id` w units/tech/civs.json generowane z tej tabeli i sprawdzane testem spójności.

Kolejność tematów (każdy A/B wg zasady dwóch części):
1. DATA-ID-A (dane): tabela mapowań, pole `id` w units/tech/civs (+ dodanie do struktur z `deny_unknown_fields`), testy unikalności/kompletności, data_compliance zielone. Bez zmiany silnika.
2. DATA-ID-B (silnik): newtype'y i przejście wewnętrznych map/zbiorów (`zbadane`, research_queue, odwołania w danych: Tech, Wymaga, techUnlock, Zastąp specjalnie, Jednostka specjalna) na id; odwołania w JSON dostają kolumny `*_id` obok tekstowych (nie zamiast). Test determinizmu kolejności iteracji.
3. DTO/front: dodać `id` do DTO (jednostki, tech, civ) i `displayName`; front używa id jako klucza, nazwa tylko do wyświetlania; renderer routing.rs: klucz tabeli modeli -> id (77 wierszy, mechaniczne).
4. SAVE-MIGRACJA-ID-A/B: nowa wersja sejwu (3) + migracja nazwa->id przy wczytaniu (stare sejwy wersji 2 czytane tabelą; nieznana nazwa = błąd z nazwą, nie cichy default); test round-trip i test starych sejwów (fixtury z wersji 2). Eksport do formatu webowego (web_meta) tłumaczy id->nazwa PL.
5. Wektory: BEZ regeneracji. Warstwa tłumacząca w harnessie testowym: ładowanie wektora webowego (nazwy PL) -> `entity_id` przy wejściu do testowanego API, i id->PL przy porównaniu wyjścia. Argumenty: 689 MB / 129 plików z nazwami; wektory są kontraktem z webem i pokryte SHA/PIN; regeneracja kosztowna i niepotrzebna. Konkretnie: wspólny helper w engine/tests/common (np. `pl_to_id`), wprowadzany tylko tam, gdzie API testowane przyjmie id.
Alternatywa gorsza: regeneracja wektorów z nazwami id (utrata parytetu bajt w bajt, konieczne nowe SHA w 45 plikach).

# 4. Ryzyka i bramki

R1 deny_unknown_fields (575): dodanie `id` bez zmiany struktur zepsuje parsowanie; bramka: `cargo test -p civ-engine --test data_compliance --test data_loader`.
R2 kolejność iteracji BTreeSet/BTreeMap po zmianie klucza -> inne wyniki wyboru badań/AI; bramka: test porównujący kolejności przed/po oraz pełne wektory p6_8i pick.
R3 kolizje slugów EN (zmierzone 2) i znaki specjalne w nazwach; bramka: test unikalności `^[a-z0-9_]+$`.
R4 wektory/hasze: nie regenerować; bramka: `git diff --stat` na engine/tests/*_vectors musi być pusty, SHA-256 w 45 plikach bez zmian.
R5 stare sejwy: wersja 3 + migracja; bramka: fixtury sejwów v2 ładują się do identycznego stanu; nieznana nazwa -> błąd.
R6 renderer routing.rs 77 wierszy i front 12 literałów; bramka: istniejące testy renderer/model_for + front tsc/vitest.
R7 dwa źródła prawdy (nazwa i id): bramka — test spójności tabeli mapowań z plikami danych; id nigdy nie wyświetlane użytkownikowi.
R8 Konflikt z i18n (Q74/Q76, nazwy w Fluent): id musi być wspólnym kluczem — zrobić DATA-ID PRZED I18N-SŁOWNIK/TEKSTY-SILNIK.
R9 Dysk/czas: pełny `cargo test` na engine przy 689 MB wektorów jest ciężki — tematy A/B uruchamiać wybranymi testami (lista w dispatchu), pełny bieg tylko u FC.

# 5. Pytania ABC (web nie rozstrzyga)

Web nie ma slugów jednostek/tech (kluczem jest nazwa PL), więc poniższe wymagają decyzji właściciela:
ABC-1 Format slugów: A) angielski snake_case z `Nazwa EN` (slinger_huaraca; zgodnie z ECHO F2) — zalety: jedna konwencja, pasuje do i18n; wady: odmienna od istniejących slugów budynków/cudów/ikonaId (polski ASCII); (Recommended) B) angielski dla nowych (jednostki/tech/civ), istniejące budynki/cuda/ikonaId zostają (osobny późniejszy temat) — mniejszy zakres teraz; C) polski ASCII jak budynki — spójne z webem, ale sprzeczne z ECHO F2.
ABC-2 Zakres: czy objąć też surowce (15), epoki, ustroje i religie w pierwszej serii, czy tylko jednostki+tech+civ (Recommended: tylko te trzy, reszta w kolejnej serii).
ABC-3 Wektory: warstwa tłumacząca w harnessie (Recommended) vs regeneracja wektorów.
ABC-4 Czy `ikonaId` cywilizacji zostaje jako osobne pole (zasoby audio/ikony zależą od polskich nazw plików) — Recommended: zostaje, id cywilizacji osobne.
