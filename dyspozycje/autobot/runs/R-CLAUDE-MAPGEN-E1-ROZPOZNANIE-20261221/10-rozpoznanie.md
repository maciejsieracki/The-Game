# Rozpoznanie MAPGEN-D2 + E1 + luki generatora (tylko odczyt kodu; wynik: plan A/B)

Pin web: `07d2fbd72` (`gra/src/**`, odczyt przez `git show`). Port: drzewo `fb53555ea` (worktree tematu). Wszystkie numery linii portu dotyczą tego drzewa; web — pinu. Pozycje, których nie sprawdzono, są oznaczone NIE_ZMIERZONO.

## 0. Wniosek w pięciu zdaniach

1. Port ma DWA generatory: uproszczony rdzeń `domain/map_generator.rs` (1362 linie, używany przez sesję) oraz zaczątek wiernego portu pipeline'u webu w `domain/mapgen/*` (ok. 18,9 tys. linii: maski, klasyfikacja terenu, relief, ląd/morze/wybrzeże, rzeki A+B, klastry). Sesja używa z `mapgen/` tylko `params` i `prims` (`map_generator.rs:12-14`); wiernego pipeline'u nikt nie woła. Moduł składający go (`mapgen/generate.rs`, M18) jest pustym szkieletem (3 linie).
2. Luka „20% lądu = 30%" jest realna i zmierzona (pkt 2): dla Kontynentów i Wysp rdzeń daje identyczną mapę dla 20% i dla domyślnego; dla Pangei 20% daje 5,3% lądu. Web wywołuje `applyLandFractionByContinent` (`generator.ts:321`, `gen-helpers.ts:3851`); port ma tę funkcję jako `mapgen/landsea.rs:1291`, ale nie jest podłączona do rdzenia.
3. E1 (8 terenów) NIE wymaga zmiany generatora ani formatu `render_session` `format: 2`: generator rdzenia ma już 8 terenów (`map_generator.rs:72-89`), widok (`view-model/src/map.rs:11-29`) i kompaktowy payload (`src-tauri/src/render_payload.rs:8-9`, słownik terenów) są ogólne. Stratne jest wyłącznie rzutowanie `playable_terrain_of` (`playable_map_gen.rs:264-273`) na 4-wariantowy `PlayableTerrain` (`playable.rs:277-282`).
4. D2 (rzeki, złoża w stanie sesji) jest w pełni zgodne z webem dopiero po dokończeniu portu `mapgen/*` (stuby: `rivers_c/d/e1/e2`, `deposits`, `starts`, `villages`, `coast`, `generate`). Wariant pośredni (A: pola w stanie + przepływ danych z rdzenia; B: dane z wiernego pipeline'u) pozwala dostarczyć model stanu wcześniej, bez zgadywania zasad.
5. Kolejność: E1-A -> E1-B -> D2-A -> (M18 i moduły mapgen jako osobne tematy) -> D2-B. Części dotykające `playable.rs` / `first_city.rs` / `save_load.rs` muszą czekać na integrację SESJA-AI-C-A (pkt 7).

## 1. Pomiar PRZED (stan portu przed zmianą; w tym temacie nie zmieniano kodu, więc „PO" = to samo)

Narzędzie: jednorazowy program w scratchpadzie (`/tmp/claude-0/s/652261097068/scratchpad/mapgen-e1/meas`, `Cargo.toml` z zależnością ścieżkową na `rust-port/engine`, poza repo), wywołuje `generate_map_opts(168, 120, 12345, typ, GenOpts{world_density: None, land_fraction_percent})`. Rozmiar 168x120 = „Standardowy" (`generator.ts` tabela `ROZMIAR_DIMS`, opis przy `generujSwiat`). Kolejność liczników: Morze, PłytkieMorze, Łąka, Równina, Pustynia, Wzgórza, Góry, Polarny.

| typ | land_fraction_percent | liczniki terenu | ląd | las | kafle `river` |
|---|---|---|---|---|---|
| Kontynenty | brak (domyślny) | 12530, 800, 3926, 1215, 121, 985, 72, 511 | 6830 (33,9%) | 1231 | 342 |
| Kontynenty | 20 | identyczne jak wyżej | 6830 (33,9%) | 1231 | 342 |
| Pangea | brak | 11482, 371, 4544, 1876, 241, 1428, 83, 135 | 8307 (41,2%) | 2117 | 1347 |
| Pangea | 20 | 18960, 129, 361, 398, 86, 226, 0, 0 | 1071 (5,3%) | 369 | 110 |
| Wyspy | brak | 14143, 1146, 2661, 899, 0, 768, 96, 447 | 4871 (24,2%) | 1152 | 181 |
| Wyspy | 20 | identyczne jak wyżej | 4871 (24,2%) | 1152 | 181 |

Wnioski z pomiaru (jeden seed 12345; NIE_ZMIERZONO na innych seedach i rozmiarach):
- 20% = domyślny dla Kontynentów i Wysp: rdzeń używa `land_fraction` tylko do promieni/centrów w `build_world_centers` (`map_generator.rs:537`), a po klasyfikacji nie koryguje udziału lądu (brak odpowiednika `applyLandFractionByContinent`/`rebalanceLandFractionWithMargins`). Pangea reaguje, ale przestrzeliwuje w dół (5,3% zamiast ok. 20%).
- Rzutowanie na 4 tereny gubi na Kontynentach: Łąka 3926 + Pustynia 121 + Polarny 511 -> „Plains" (4558 kafli zlanych z 1215 Równinami), Góry 72 -> „Hills" (łącznie 1057 „Hills"). Las zastępuje Wzgórza (flaga `forest` ma pierwszeństwo, `playable_map_gen.rs:265-266`), więc zalesione Wzgórza giną jako Wzgórza.
- Pustyni jest mało (121 z 6830 lądu = 1,8% przy domyślnym progu), co tłumaczy uwagę FC D1-B „próg pustyni nie zmienia liczby pustyń" (`raport-12-final-control-r1.md`): rdzeń przypisuje pustynię tylko przez `climate_band_terrain`/`classify_terrain` (`map_generator.rs:895-980`), a web dokłada pustynię przez pasma klimatyczne i `applyClimateBandsToHexes` oraz reguły relief/pustynia w `terrain_class` (port: `mapgen/terrain_class.rs`, `mapgen/landsea.rs:542`). NIE_ZMIERZONO, ile pustyń daje web na tym samym seedzie (web wymaga uruchomienia TS; poza zakresem).

## 2. Tabela luk: web vs port vs gdzie zmienić

Skróty: W = web (pin), P = port. „Sejw" = wpływ na zapisany stan, „Golden" = testy z wektorami/liczbami, „Ruch/plony" = wpływ na grę.

### 2.1 Generator (rdzeń `map_generator.rs` kontra `generator.ts`)

| # | Luka | Web robi | Port robi | Gdzie zmienić | Sejw | Golden | Ruch/plony |
|---|---|---|---|---|---|---|---|
| G1 | Udział lądu per kontynent | `applyLandFractionByContinent` (`generator.ts:321`; def. `gen-helpers.ts:3851`) po `assignContinentIndices`/`assignIslandGridIndices` (blok „Przebieg 1d", `generator.ts` wokół linii 321; indeksy: `gen-helpers.ts:3186`) dla `kontynenty`/`wyspy` | Rdzeń: brak. Wierny port funkcji istnieje: `mapgen/landsea.rs:1291` (+ `apply_land_fraction_by_score` `:956`, `assign_continent_indices` `:867`), testy `tests/p6_m06a_landsea.rs` | M18: złożenie w `mapgen/generate.rs` i przełączenie `playable_map_gen.rs:330-345` z `generate_map_opts` na nowy `generate` (albo wołanie z rdzenia po klasyfikacji — wariant przejściowy) | Mapa sesji odtwarzana z seeda (`first_city.rs:112`, `regenerate_session_generated_map` `playable_map_gen.rs:136`) -> stary sejw z tym samym seedem da inną mapę niż zapisana w `tiles`; patrz pkt 4 | `tests/map_generator.rs` (wektor `[82,30,0,1,5,2,0,0]` dla 12x10 seed 42, `:50`), `tests/mapgen_gen_opts.rs`, `tests/playable_mapgen_d1b.rs`, `tests/playable_map_generation.rs` | Zmienia liczbę kafli lądu -> pozycje startu, klastry rywali |
| G2 | Reszta pipeline'u ląd/morze/wybrzeże/relief | ok. 40 przebiegów (`generator.ts:230-560`) | Rdzeń: `mark_coast_tiles` + `apply_climate_bands`. Wierne funkcje częściowo w `mapgen/landsea.rs`, `terrain_class.rs`, `relief.rs`, `rivers_a.rs` (np. `finalize_coast_and_inland_water` `landsea.rs:2322`, `thicken_coast_and_smooth_inlets` `:2369`, `grow_mountain_ranges` `relief.rs:2245`), `coast.rs` pusty (zakres M06B `gen-helpers.ts:4375-5120` wylądował w `landsea.rs`; NIE_ZMIERZONO, czy pokrycie jest kompletne) | `mapgen/generate.rs` (M18) | j.w. | j.w. | Wpływ na relief/górzystość |
| G3 | Rzeki | `generateRivers` (`gen-helpers.ts:11683`) + `topUpRiverGridCoverage` (`:11935`) + prune/outlets (`:8660`, `:8745`, `:8771`) + `refillMainRiverCoastMouthGapsOnMap` (`:9715`); wynik: `hex.rzeka.{obecna,krawedzie}` + `riverPaths`/`riverPathKinds` | Rdzeń: `add_core_rivers` (`map_generator.rs:1020`): BFS z co 17. wzgórza/góry do wody, flaga `river: bool` na kaflu, brak krawędzi, brak ścieżek, brak rodzajów. Wierne: tylko A (`rivers_a.rs`, `rivers_a/*`) i B (`rivers_b/*`); C, D, E1, E2 puste (`rivers_c.rs`...`rivers_e2.rs`, 3 linie) | Tematy M07C/D/E1/E2 (już rozpisane w P6-25 §6: `dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt`), potem M18 | Pole rzeki w stanie (D2) | `tests/map_generator.rs:river_markers_are_land_and_reach_water` | Rzeka: premia plonu (web hex.ts:138 „+3 żywn / +2 Praca / +2 Handel"), `RuchHex.rzeka` (`pathfinding.rs:777`) dziś zawsze `false` (`playable_movement.rs:80-92`, komentarz „brak rzek w stanie") |
| G4 | Złoża | `placeDeposits` (`gen-helpers.ts:12224`), `ensureDepositGridCoverage` (`:12479`), `stripDepositsFromWater` (`:12608`), `relocateForestHorses` (`:12634`); wynik: `hex.nakladka` (ruda/glina/koń) lub `hex.zloze` (+ `zlozeMinEra`: miedź 2, żelazo 3, `:12276-12281` w obrębie funkcji) | Rdzeń: brak. `mapgen/deposits.rs` pusty (M08, zakres `:11929-12474`) | Temat M08, potem M18 | Pola złoża w stanie (D2) | brak dla rdzenia | Dostęp do surowców (`resource_access.rs`), `SnapshotHex.zloze` już istnieje (`render_frame.rs:424-425`, dziś `None`) |
| G5 | Las | `reapplyForestOverlay` + `ensureForestGridCoverage` PO rzekach (blok „Przebieg 3h-las" w `generator.ts`, po rzekach) | Rdzeń: flaga `forest` z progu szumu na Łące/Równinie/Wzgórzach (`map_generator.rs:471-475`), przed rzekami. Wierne: `terrain_class.rs:645` (`reapply_forest_overlay`) | M18 | `forest` w stanie (E1) | `p6_m04_*` istnieją | Las +1 koszt ruchu, -1 żywn. |
| G6 | Pozycje startowe i wioski | `computeStartPositions` (`gen-helpers.ts:12705`), `placeVillages` (`villages.ts`), `findBestPlayerStartHex` (`startScoring.ts`) | Start: `build_session_cluster_start_plan` (`playable_map_gen.rs:184`) używa `mapgen/cluster_*` (wierne, M09-M12); `best_start_with_neighbor` (`:411`) dla ścieżki bez klastra. `mapgen/starts.rs`, `villages.rs` puste (M13) | M13 | wioski w stanie (nowe pole, NIE objęte D2 w dispatchu) | — | Wioski -> chatki nagród |
| G7 | Seed 0 losowy | `generujSwiat` losuje seed z `Date.now()` (`generator.ts` sekcja „API rozmiarowe") | Port: `random_session_seed` (`playable_map_gen.rs:393`) | już zrobione (Q28 listy zadań) | — | — | — |

### 2.2 Stan sesji (`PlayableTile`/`PlayableMap`, `playable.rs:290-309`)

Dziś `PlayableTile { position, terrain: PlayableTerrain(4), passable }`. Brakuje: `forest`, 4 tereny, `river` (krawędzie) i `rivers` (ścieżki+rodzaje), `deposit` (+ `min_era`), `village`.

## 3. E1: pełne 8 terenów

### 3.1 Projekt modelu (rekomendacja)
- `PlayableTerrain`: dodać `Grassland`, `Desert`, `Mountains`, `Polar` (nazwy angielskie jak `map_generator::Terrain`, JSON ten sam styl co dziś: `"Plains"`...). `Forest` NIE jako teren: w webie las to nakładka (`hex.ts:30-33`), dozwolona na Łące/Równinie/Wzgórzach (`map_generator.rs:471-475`, `relief.rs:407` `is_forest_eligible_terrain`), więc potrzebne osobne pole `PlayableTile.forest: bool` (`#[serde(default, skip_serializing_if = "std::ops::Not::not")]`, żeby stare sejwy zapisywały się bajt w bajt, jak `improvements` `playable.rs:307`).
- `passable` zostaje polem pochodnym, ale `PlayableTerrain::is_passable` (`playable.rs:285`) musi zwracać `false` dla `Water`, `Mountains`, `Polar` zgodnie z `terrain-movement.json` (`Gory: 99`, `Polarny: 99`, `Pustynia: 2`; plik `rust-port/engine/data/terrain-movement.json`, wiersze 5, 8, 10) — adapter ruchu i tak liczy z kosztu terenu (`playable_movement.rs:12-14`).

### 3.2 Konsumenci `PlayableTerrain` (do zmiany; 11 plików src + 26 plików testów + `client/tests/siege_battle_client.rs`)
| Plik:linia | Co robi dziś | Zmiana |
|---|---|---|
| `playable_map_gen.rs:264-273`, `:276-299` | rzutowanie stratne | wprost: `Grassland->Grassland` itd., `forest: tile.forest` |
| `playable_movement.rs:63-70` (`teren_of`) | 4 warianty -> `TerenBazowy`+las | 8 -> `TerenBazowy::{Laka,Rownina,Wzgorza,Gory,Pustynia,Polarny,Morze}`; las z pola; `ruch_hex_of` `:78` |
| `render_frame.rs:381-385` (`terrain_labels`), `:1337-1340` (`wonder_terrain`), `:1406-1410` (`build_terrain`) | etykiety i teren cudów/ulepszeń | 8 tereny + `nakladka: "las"` z pola; `WonderTerrain`/`ImprovementTerrain` mają już Grassland/Desert/Mountains (`improvements.rs:6-15`) |
| `siege_battle_apply.rs:824-830` (`hex_terrain`), `:1003`, `:1585` | teren bitwy/oblężenia | `battle_setup_terrain.rs` obsługuje web-teren; rozszerzyć mapowanie |
| `turn_war_inputs.rs:592-597` (`trade_map_from_state`) | `TradeTerrain` | `trade.rs:112-122` ma już Grassland/Desert/Mountains/Tundra/Forest |
| `barbarians.rs:164-170` | projekcja (błąd `UnsupportedTerrain` dla innych niż Plains/Hills) | dodać Grassland/Desert (przejezdne) -> `Terrain::Plains`/odpowiednik; Mountains/Polar -> błąd jak dziś; zmiana semantyki wymaga testu `barbarian_session_map_projection.rs` |
| `playable.rs:2314-2318` (`playable_state_projection`) | `PlayableTerrain` -> `TerrainDto` (4) | `TerrainDto` (`types.rs:145-150`) to kontrakt `GameStateDto` v2 (`save_migrations.rs:249` używa `TerrainDto::Water`); albo rozszerzyć DTO (ryzyko dla `tests/state_dto.rs`, `tests/save_load.rs`, `tests/replay.rs`), albo zostawić rzut stratny w DTO i wyłącznie dodać `forest`. NIE_ZMIERZONO, czy front czyta `TerrainDto` (grep po `src-tauri/frontend-v2/src` na `'Forest'` nic nie zwrócił) |
| `overlays_view.rs:1035` | tylko test | bez zmiany |
| `ai_turn.rs:132-148`, `:1394` | własny `Terrain` (8 wariantów) | bez zmiany (ma już komplet) |

### 3.3 Wpływ na sejw i migracja
- Serializacja: `PlayableTerrain` derive serde (`playable.rs:276`) -> wartości `"Plains"`, `"Forest"` itd. Stare sejwy zawierają `"Forest"`; nowe pole `forest` nie istnieje. Migracja: przy deserializacji `PlayableTile` mapować `"Forest"` -> `Plains + forest=true` (zgodnie z dzisiejszą semantyką `teren_of`: Forest = rownina + las, `playable_movement.rs:68`) — przez pośrednią strukturę `#[serde(from)]` albo krok w `migrate_loaded_state` (`save_migrations.rs:338`). Dane „Plains" ze starych sejwów pozostają `Plains` (utrata informacji o Łące/Pustyni/Polarnym jest NIEODWRACALNA bez regeneracji; regeneracja z seeda nie jest bezpieczna, bo G1/G3 zmienią generator).
- Fixtures z literalnym `"terrain":"Plains|Hills|Forest|Water"` (6 plików, NIE zmierzono liczby kafli): `tests/save_load.rs`, `tests/state_dto.rs`, `tests/replay.rs`, `tests/p6_wire_war_pop_vectors/old_state_pre_pop.json`, `tests/p6_wire_war_stores_vectors/save_pre_stores.json`, `tests/p6_unit_replace_l3_state_vectors/pre-etap2-state.json`. Powinny dalej się ładować bez edycji (to jest test migracji).
- Rozmiar sejwu: kafel 168x120 = 20160; nowe pole serializowane tylko gdy `true` (las ok. 18% lądu wg pomiaru: 1231/6830).

### 3.4 Golden / liczby
- E1 nie zmienia generatora, więc `tests/map_generator.rs` i golden generatora bez zmian. Zmieniają się tylko testy, które sprawdzają wynik rzutowania (`tests/playable_map_generation.rs`, `playable_mapgen_d1b.rs`, `playable_slice.rs`; NIE_ZMIERZONO ich treści w tym rozpoznaniu).
- Format `render_session` `format: 2` bez zmian: słownik terenów (`render_payload.rs:8-9`) przyjmie nowe nazwy; dekoder frontu czyta nazwę jako string (`renderPayload.ts:90-101`). Do sprawdzenia w E1-B: czy renderer (`rust-port/renderer`, `src-tauri/frontend-v2`) umie narysować `pustynia`/`polarny`/`gory` z mapy sesji (NIE_ZMIERZONO; w widoku `Terrain` ma wszystkie 8).

### 3.5 Ruch i plony
- Ruch: web `terrainMoveCost` = nieskończoność dla Gór/Polarnego (`terrain-movement.json` 99 >= 90, `playable_movement.rs:12-14`); Pustynia 2. Dziś jednostka nigdy nie ma Gór/Pustyni na trasie (rzutowane na Równinę/Wzgórza), więc po E1 zmienią się ścieżki, zasięgi i `first_passable_neighbor` (`playable_map_gen.rs:437`). Start gracza musi omijać Góry/Polarny: `best_start_with_neighbor` (`:411`) i `pick_start` (`:469`) dziś czytają `passable`.
- Plony: w `advance_turn` (`playable.rs:2081`) nie znaleziono podpięcia mapy sesji do `TerrainContext`/`BuildMap` (grep `TerrainContext|BuildMap` w `playable.rs` i `playable/*.rs`: 0 trafień). Plon kafla z terenu sesji NIE jest więc liczony z `PlayableMap` — to zakres Q64 TILE-YIELD-DTO, nie E1. NIE_ZMIERZONO, jak ekonomia sesji dziś dostaje teren (inne ścieżki: `turn_economy_*`).

## 4. D2: rzeki i złoża w stanie sesji

### 4.1 Model (rekomendacja)
- `PlayableTile`: `river_edges: Vec<u8>` (web `rzeka.krawedzie`, `hex.ts:93-101`, indeksy 0-5; pusty pomijany w zapisie), `deposit: Option<PlayableDeposit>` (web `nakladka` rudy/gliny/konia + `zloze` + `zlozeMinEra`, wg `gen-helpers.ts:12224-12281`). `PlayableMap`: `rivers: Vec<PlayableRiverPath>` (web `riverPaths` + `riverPathKinds`, `types/map.ts:43-49`) z `#[serde(default, skip_serializing_if = "Vec::is_empty")]`.
- Wejście do widoku: `snapshot_map_of` (`render_frame.rs:392-440`) ma gotowe miejsca: `rzeka: SnapshotRiver{...}` (`:420`), `zloze: None`, `zloze_min_era: None` (`:424-425`), `river_paths: Vec::new()` (`:437`), `river_path_kinds: None` (`:438`), a `map_view.rs` buduje ścieżki renderu (`trim_medium_render_path_at_main`, `map_view.rs:49-53`, `:208`, `:293-314`) — czyli DTO i kompaktowy payload (`riverEdges`, `rivers`, `riverRenderPaths`) już to niosą. RenderFrameGap w `render_frame.rs:343-346` („zloza i rzeki brak") do usunięcia.
- Adaptery: `ruch_hex_of` (`playable_movement.rs:78-92`): ustawić `hex.rzeka`; `improvement_build_state` (`render_frame.rs:1420`): „mapa bez złóż i rzek" -> dane ze stanu.

### 4.2 Dwa warianty zasilania (decyzja właściciela: ABC patrz pkt 8)
- Wariant A (szybki): z rdzenia przepisać `tile.river` -> jedna krawędź/zestaw krawędzi? NIE: rdzeń nie ma krawędzi ani ścieżek (`HexTile.river: bool`, `map_generator.rs:142-149`), więc A daje „rzekę na kaflu" bez rysunku po krawędziach i bez rodzajów. To NIE jest parytet z webem (zasada 9/11 CLAUDE.md: wdrażaj 1:1) i wymagałoby osobnej konwersji, którą trzeba by potem wyrzucić.
- Wariant B (zgodny): najpierw dokończyć M07C/D/E1/E2 + M08 + M18 w `mapgen/*` (ok. 7,6 tys. linii webu: `gen-helpers.ts:7250-11928` rzeki + `:11929-12474` złoża + `generator.ts:100-761`), a sesję przełączyć na `mapgen::generate`. Wtedy D2 = wyłącznie przepływ danych `GeneratedMap -> PlayableMap`.
- Rekomendacja: D2-A jako sam model stanu + sejw + DTO (puste dane, testy round-trip) i podpięcie, gdy M18 dostarczy dane; D2-B = zasilenie z M18. Nie budować pośredniej konwersji z `river: bool`.

### 4.3 Sejw / golden
- Nowe pola z `serde(default)` + pomijanie pustych -> stare sejwy ładują się bez zmian (jak `improvements`). Po D2-B stare sejwy mają mapę bez rzek/złóż (puste), nie da się ich uzupełnić (G1 zmienia mapę dla tego samego seeda).
- `tests/p4_1b_map_view.rs`, `p4_1b_river_trim.rs` — wektory widoku rzek na ręcznych danych, bez zmian.

## 5. Rekomendowany podział na tematy A/B (rozłączne allowlisty)

Konwencja: A i B jako osobne Workflow, jedna część naraz (CLAUDE.md, zasada modeli).

| Temat | Zakres | Allowlista (pliki) | Czeka na SESJA-AI-C-A? |
|---|---|---|---|
| E1-A | Model: `PlayableTerrain` +4 warianty, `PlayableTile.forest`, migracja `"Forest"` przy odczycie, `is_passable`, `playable_map_from_generated` (wprost), adaptery: `playable_movement.rs`, `render_frame.rs` (3 funkcje), `turn_war_inputs.rs`, `siege_battle_apply.rs`, `barbarians.rs` | `playable.rs` (enum+tile, `:276-296`), `playable_map_gen.rs`, `playable_movement.rs`, `render_frame.rs`, `turn_war_inputs.rs`, `siege_battle_apply.rs`, `barbarians.rs`, `save_migrations.rs`, testy własne + poprawki ok. 26 plików testów z `PlayableTerrain` | TAK (`playable.rs`; migracja dotyka okolic `save_load.rs` tylko jeśli deserializacja jest tam; NIE_ZMIERZONO) |
| E1-B | `TerrainDto`/`playable_state_projection` (`playable.rs:2314`), `GameStateDto`, fixture'y sejwów (6), front/renderer: czy rysuje pustynię/polarny/góry z sesji; test Chromium mapy | `types.rs`, `playable.rs:~2300`, `tests/state_dto.rs`, `tests/save_load.rs`, `src-tauri/frontend-v2/*` (po decyzji) | TAK (`playable.rs`, `save_load.rs`) |
| D2-A | Model stanu rzek/złóż (`river_edges`, `deposit`, `rivers`), sejw, `snapshot_map_of`, `ruch_hex_of`, `improvement_build_state`, usunięcie RenderFrameGap; dane testowe ręczne | `playable.rs`, `render_frame.rs`, `playable_movement.rs`, `playable_map_gen.rs` (tylko kopiowanie pól), testy | TAK |
| M07C..M07E2, M08, M13, M06B-weryfikacja | dokończenie portu `mapgen/*` (gotowe, rozłączne pliki własne: `mapgen/rivers_c.rs`...`deposits.rs`, `starts.rs`, `villages.rs`) | tylko `mapgen/*` + `tests/p6_m07*` | NIE (rozłączne z sesją) — mogą iść równolegle już teraz |
| M18 | `mapgen/generate.rs`: złożenie pipeline'u (G1, G2, G3, G4, G5), przełączenie `playable_map_gen.rs:330-345`; zmienia golden mapy | `mapgen/generate.rs`, `playable_map_gen.rs`, `map_generator.rs`, testy mapy | częściowo (`playable_map_gen.rs` dotyka `first_city.rs:112` sygnatur — SESJA-AI-C-A) |
| D2-B | zasilenie D2 z M18 (`GeneratedMap` -> `PlayableMap`) | `playable_map_gen.rs`, `first_city.rs` (wywołanie regeneracji — po E1/D2 niepotrzebne, bo stan niesie pełny teren) | TAK |

Uwaga: po E1 stan niesie Góry i Polarny, więc `regenerate_session_generated_map` w `first_city.rs:112` (komentarz `playable_map_gen.rs:129-135`: „mapa sesji gubi góry/polar") staje się zbędne; usunięcie to osobny, mały temat po SESJA-AI-C-A.

## 6. Ryzyka i NIE_ZMIERZONO
- NIE_ZMIERZONO: zachowanie webu na tym samym seedzie (wymaga uruchomienia TS poza zakresem); liczby pustyń/gór webu; treść testów `playable_map_generation.rs`, `playable_mapgen_d1b.rs`, `playable_slice.rs`; czy `save_load.rs` deserializuje `PlayableMap` bezpośrednio (komentarz `save_load.rs:194` wskazuje, że tak, ale nie czytano ścieżki); czy renderer rysuje wszystkie 8 terenów z mapy sesji; konsumpcja `TerrainDto` przez front (grep: brak trafień w `frontend-v2/src`).
- Pomiar PRZED: jeden seed (12345), jeden rozmiar (168x120); porównanie ma wartość orientacyjną, nie statystyczną.
- Ryzyko sejwu: stare sejwy mają tylko `Plains` dla Łąk/Pustyń/Polarnych (utrata nieodwracalna). Migracja bezpieczna tylko dla `Forest`.
- Ryzyko G1/M18: zmiana generatora przy tym samym seedzie zmienia mapę i klaster startowy -> porównania z poprzednimi seedami (harness mapy 168x120) trzeba przeliczyć.

## 7. Konflikt z SESJA-AI-C-A (części, które muszą czekać)
SESJA-AI-C-A zmienia `playable.rs`, `playable/first_city.rs`, `save_load.rs`. Muszą czekać: E1-A (hunk `playable.rs:276-296` + migracja), E1-B (`playable.rs:2314`, `save_load.rs`), D2-A (`PlayableTile`/`PlayableMap`), D2-B i M18 w części zmieniającej `first_city.rs:112`. Mogą iść od razu: dokończenie portów `mapgen/rivers_c..e2`, `deposits`, `starts`, `villages` (pliki własne, bez styku z sesją), oraz zadania czysto odczytowe/testowe.

## 8. Pytania do właściciela (ABC, do zadania przez orkiestratora; opis, zalety/wady i rekomendacja do wypełnienia przy zadaniu)
1. D2: A (model stanu pusty, dane z M18) vs „przepisanie `river: bool` rdzenia" (bez krawędzi i ścieżek, odstępstwo od webu). Rekomendacja: A.
2. Czy sejw sprzed E1 ma tracić rozróżnienie Łąka/Równina/Pustynia/Polarny (nieodwracalne) czy mają zostać odrzucane/oznaczane jako „stary format" przy wczytaniu? Rekomendacja: wczytywać z utratą (jak dziś w sesji) + log migracji.
3. Kolejność: E1 przed M18 (szybko poprawia ruch/Góry), czy po (jedna zmiana mapy zamiast dwóch). Rekomendacja: E1 przed M18 (E1 nie zmienia generatora, więc nie unieważnia seedów).
