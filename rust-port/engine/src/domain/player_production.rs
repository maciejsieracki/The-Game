//! R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (pozycja 29 D6, czesc a): komendy kolejki budowy miasta
//! GRACZA przez silnik. Pin web: `07d2fbd72`.
//!
//! Tabela akcja gracza -> funkcja w webie -> skutki uboczne (K1):
//!
//! | akcja (komenda)              | `ui/cityPanel.ts` (pin)                               | `gra/src/main.ts` (pin)                         | `game/production.ts` (pin)                         | skutki uboczne                                                                                                   |
//! |------------------------------|-------------------------------------------------------|-------------------------------------------------|----------------------------------------------------|------------------------------------------------------------------------------------------------------------------|
//! | dodaj budynek                | `addItem` :6454-6474 (`buildingTypeQueued` :6457,     | `setProduction` :44562 / :30825 -> `setCityProduction` :5185 | `enqueue` :1435 (`withdrawBankedBuildingProgress` :1537) | pobor surowcow z puli panstwa (`deductBuildingStockCostAcrossCities` :6466, odmowa gdy `canAffordBuildingStock` :6464 = nie stac); `sanitizeProductionQueue` :5123 (wonderGateOk/zwrot Pracy, poza zakresem) |
//! | usun pozycje (dowolny indeks)| `cancelQueueItem` :6314-6323                          | jw.                                             | `dequeue` :1681 (`bankRemovedBuildingProgress` :1514) | zwrot surowcow budynku do puli (`refundBuildingStockCostAcrossCities`, przed usunieciem); postep usuwanego budynku zbankowany w `postepBudynkowUsuniete` (nadpisuje poprzedni zapis) |
//! | przenies na poczatek         | przycisk `⇈` :8855 (idx>=1), `↑` przy idx 1 :8863      | jw.                                             | `promoteToFront` :1862                             | postep frontu zbankowany NA schodzacym itemie, postep wchodzacego wraca z jego `postep` (brak zmian sumy Pracy)   |
//! | wstrzymaj / wznow            | przycisk `Wstrzymaj`/`Wznów` :9000-9007               | jw.                                             | `setPaused` :2107 (`wstrzymana`)                   | brak; postep zachowany; nie zmienia listy pozycji                                                               |
//! | dodaj jednostke              | (`addItem` gałąź `jednostka` -> return :6468-6469)    | `insertAtFront`/`enqueue` odrzucaja `kind!=='budynek'` :1439, :1951 | `enqueue` :1439 (kopia `prod`)            | odmowa, stan bez zmian (`ProductionUnitNotBuildable`)                                                             |
//!
//! Dozwolone pozycje: `available_production` (port `production.ts` `availableProduction` :1006), z kontekstem
//! gracza zbudowanym z danych stanu (zob. [`player_available_items`] i lista luk w raporcie). Klient podaje tylko
//! rodzaj i id; koszt liczy silnik.
//!
//! Zakres i luki tego modulu (R3, zarzuty 2-4 Evaluatora; dowody w raporcie `20-obrona-r3.md`):
//! - Ulepszenia poziomow budynkow (`addItem` z `upgrade: true`, `ui/cityPanel.ts:6531`; lista `ups` w
//!   `cityPanel.ts:9259-9331`, przycisk `Ulepsz`) sa POZA zakresem tego tematu. Port odrzuca ulepszenie poziomu juz
//!   zbudowanego budynku, a web je dopuszcza. Wlasciwy zakres: D6-21 ULEPSZENIA-BUDOWA-SILNIK. Wiersz „juz zbudowana”
//!   z K4 dotyczy wylacznie zwyklego `Buduj` (`enqueue`), nie ulepszenia.
//! - Epoka wlasciciela (`owner_epoch`, `ai_turn_core.rs`) dla czlowieka = epoka startu gry (`DerivedFromStartEra`,
//!   `turn_war_epoch.rs:128`). Web `empireEpochForOwner` (`gra/src/main.ts:2419-2422`) czyta
//!   `playerStateByHuman.get(id).era`, ktora rosnie po awansie badan (`reconcilePlayerEraFromResearch`, main.ts:2522).
//!   LUKA (znana, `turn_war_inputs.rs:100`): bramki epoki budynkow sa statyczne miedzy turami; awans epoki = D6-36.
//! - Pace: `params.advanced.building_cost_pace` = web `player.buildingCostPace` (`main.ts:44499`; getter dla
//!   `cityPanel`: `main.ts:9391`). Zgodne co do zrodla.
//! - Trudnosc: `owner_difficulty` dla czlowieka (nie miasto-panstwo) = `params.difficulty` (`playable.rs:348`, pole `StartGameParams`);
//!   web `getDifficulty` = `_menuDifficulty` (`main.ts:9394`). Zgodne co do zrodla.
//! - Tie-break rozdzialu zapasu miast gracza (`owner_stock_rows`, `building_costs.rs:762`, `:809`): sortowanie po
//!   ciagu id. Web `city` + n 0-based (`gra/src/game/cities.ts:1348`), port 1-based (`first_city.rs:159-169`).
//!   Kolejnosc rozdzialu zapasu moze sie rozjechac od 10 miast. Dotyczy zapasu, nie kolejki; zaleznosc D6-12.
//! - Strzalka ↑ (przesuniecie o jedna pozycje w gore dla indeksu >=2, `moveQueueItem`, `ui/cityPanel.ts` ok. 8863-8866)
//!   jest poza zakresem tego tematu; port ma tylko przeniesienie na poczatek (`promote_city_production`).
//! - Bramka bitwy oblezniczej (`ensure_no_siege_battle`, `playable.rs` ok. 2301) w `enqueue`, `remove`, `promote`
//!   i `pause` (ok. 2430, 2445, 2455, 2466) nie ma odpowiednika reguly w webie: `addItem`, `cancelQueueItem`,
//!   `promoteToFront` i `setPaused` nie sprawdzaja oblezenia; bramka oblezenia w panelu miasta dotyczy rekrutacji
//!   (`ui/cityPanel.ts:8610`). Port trzyma ja swiadomie. Web otwiera `BattleScene` nie tylko na czas bitwy oblezniczej
//!   (`main.ts` ok. 36980), lecz takze przy zwyklych bitwach (`main.ts:33573`, atak gracza na mapie; `main.ts:34304`,
//!   atak przychodzacy). Port ogranicza bramke do stanu bitwy oblezniczej (`ensure_no_siege_battle`); zwykle bitwy nie sa
//!   sprawdzane przez te bramke. Sprawdzenie wejsc z UI w czasie bitwy (ustalenie R4): `isBattleSceneOpen`
//!   (`main.ts:6742`) steruje tylko kamera i trybem jednostek mapy (`isWorldMapUnitMode`, `main.ts:6733`), nie HUD.
//!   Blokada jest fizyczna: nakladka `BattleScene` (`battleScene.ts` ok. 2820-2823) to `position: fixed`,
//!   `inset: 0`, `zIndex: 9999`, bez `pointer-events: none`, nad HUD (`ui/hud.ts:2102`, pasek z `zIndex` 310),
//!   nad lista miast (`ui/sideListHud.css.ts:32`, `zIndex` 311) i panelem zdarzen (`ui/sidePanelHud.ts:185`,
//!   `zIndex` 305). Klik w liste miast (`onSelectCity`, `main.ts:26533-26537`) i w linki zdarzen (`main.ts:17253`,
//!   `main.ts:27074`) nie dociera wiec do handlera. Ograniczenie: sprawdzenie statyczne (bez uruchomienia
//!   przegladarki); wejscia klawiatura i pozostale wywolania `openCityPanelForPlayer` (`main.ts:19011`, `27083`,
//!   `30149`, `30387`, `32630`) nie zostaly sprawdzone pojedynczo. Bramka odtwarza ten stan dla komend silnika.
//!   Rozstrzygniecie dzialu D6 (dopisek rundy 5): bramka zostaje jako swiadome odstepstwo od webu, bez zawezania i rozszerzania. Test odmowy w czasie bitwy nie
//!   zostal dodany (opcjonalny; pole `siege_battle` jest prywatne, test wymagalby zbudowania aktywnej bitwy
//!   oblezniczej).
//! - Luka K6, `ownerResearchedTechs` (web `gra/src/main.ts:4092`; zbadane gracza startuja puste:
//!   `gra/src/game/playerState.ts:143`, reset `gra/src/main.ts:45295`). Port: `stores.researched_techs_by_owner`
//!   jest w stanie produkcyjnym puste, bo sesja nie symuluje badan czlowieka (`playable.rs` doc `PlayableStores`;
//!   `ai_turn_research.rs:14-18`); odczyt przez `unwrap_or_default` (`player_production.rs` ok. 308-313,
//!   w `player_available_items`; ok. 284-291 to komentarz dokumentacyjny tej funkcji).
//!   Skutek: w sesji produkcyjnej dozwolone sa tylko budynki bez wymagania technologii (w nowej grze: `palac`,
//!   test `tests/p6_produkcja_kolejka.rs` ok. 464-477); reszta po D6-18. Bez zmiany kodu wykonawczego; scenariusz
//!   testowy ustawia technologie przez `set_human_researched_techs_for_scenario` (`playable.rs:2501`).

use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

use crate::data::buildings_tech::parse_buildings;
use crate::data::civilizations::{parse_civ_matrix, CivMatrixFile};
use crate::domain::ai_turn_core::owner_epoch;
use crate::domain::ai_turn_purchase::owner_difficulty;
use crate::domain::building_costs::p6_7b::{
    building_stock_cost, can_afford_building_stock, deduct_building_stock_cost_across_cities,
    owner_resource_stock_all, refund_building_stock_cost_across_cities, BuildingStockSource,
    StockCitySource, StockRecord,
};
use crate::domain::building_costs::repin_b2::{
    civ_production_cost_markers, CostMarker, MarkerValue, PARAM_REKRUTACJA_WALKA,
};
use crate::domain::city_capture_apply::{PlayableCityProduction, PlayableProductionKind};
use crate::domain::civ_matrix::{civ_matrix_param, resolve_row};
use crate::domain::freshwater::FreshwaterCtx;
use crate::domain::improvement_build::{hex_key, BuildHex, BuildMap};
use crate::domain::improvements::TerrainType;
use crate::domain::playable::{
    base_type_id, PlayableBankedBuildingProgress, PlayableCity, PlayableError, PlayableHexFeatures,
    PlayableState,
};
use crate::domain::production_queue::{dequeue, enqueue, promote_to_front, PostepBudynkowUsuniete};
use crate::domain::production_units::{
    available_production, set_paused, unit_nacja_for_civ_key, AvailabilityContext,
    BuildingAvailRow, BuildingCostRow, CityProduction, ProductionAvailabilityCtx, ProductionItem,
    ProductionKind,
};
use crate::domain::render_frame::build_terrain;
use crate::domain::turn_war_inputs::HUMAN_OWNER_ID;
use crate::domain::{CityId, PlayerId};

/// Wlasciciel gracza ludzkiego (`HUMAN_OWNER_ID`) jako `PlayerId`.
fn player_owner() -> PlayerId {
    PlayerId::new(HUMAN_OWNER_ID.unsigned_abs())
}

fn owner_i64(owner: PlayerId) -> i64 {
    i64::try_from(owner.get()).expect("PlayerId miesci sie w i64")
}

fn non_empty(text: &str) -> Option<String> {
    let trimmed = text.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(text.to_owned())
    }
}

/// Dane statyczne budynkow (`buildings.json`): wiersze `availableProduction` i koszt surowcowy per id
/// (web `buildingStockCost(def)`, FALA2 + mnoznik ery). Ten sam wzor co `ai_turn_core::core_data`.
struct StaticBuildings {
    rows: Vec<BuildingAvailRow>,
    stock: BTreeMap<String, StockRecord>,
}

fn static_buildings() -> &'static StaticBuildings {
    static DATA: OnceLock<StaticBuildings> = OnceLock::new();
    DATA.get_or_init(|| {
        let buildings = parse_buildings().expect("embedded buildings.json must parse");
        let rows = buildings
            .iter()
            .map(|b| BuildingAvailRow {
                cost: BuildingCostRow {
                    id: b.id.clone(),
                    nazwa: b.nazwa.clone(),
                    koszt_budowy: b.koszt_budowy as f64,
                    przyrost_kosztu: b.przyrost_kosztu as f64,
                    epoka_wejscia: Some(b.epoka_wejscia as f64),
                    lokalizacja: b.lokalizacja.clone(),
                },
                upgrade_from: b.upgrade_from.as_deref().and_then(non_empty),
                suppressed: b.suppressed,
                tech_unlock: non_empty(&b.tech_unlock),
                wymagany_surowiec: b.wymagany_surowiec.as_deref().and_then(non_empty),
                odblokowuje: b.odblokowuje.as_deref().and_then(non_empty),
            })
            .collect();
        let stock = buildings
            .iter()
            .map(|b| {
                let raw = b.koszt_surowce.as_ref().map(|k| {
                    let mut map: BTreeMap<String, Option<f64>> = BTreeMap::new();
                    for (key, value) in [
                        ("drewno", k.drewno),
                        ("kamien", k.kamien),
                        ("cegla", k.cegla),
                    ] {
                        if let Some(v) = value {
                            map.insert(key.to_owned(), Some(v as f64));
                        }
                    }
                    map
                });
                let source = BuildingStockSource {
                    epoka_wejscia: Some(b.epoka_wejscia as f64),
                    koszt_surowce: raw,
                };
                (b.id.clone(), building_stock_cost(Some(&source)))
            })
            .collect();
        StaticBuildings { rows, stock }
    })
}

/// Web `buildingStockCostForItem(item)` dla budynku o `id` (pusta mapa = brak kosztu surowcowego).
fn building_stock_cost_for(id: &str) -> StockRecord {
    static_buildings()
        .stock
        .get(id)
        .cloned()
        .unwrap_or_default()
}

/// Macierz cywilizacji (raz, jak w `ai_turn_purchase::civ_matrix`).
fn civ_matrix() -> Option<&'static CivMatrixFile> {
    static MATRIX: OnceLock<Option<CivMatrixFile>> = OnceLock::new();
    MATRIX.get_or_init(|| parse_civ_matrix().ok()).as_ref()
}

/// Web `civBonusyForOwnerId(owner)` ograniczone do markerow czytanych przez funkcje cen (jak
/// `ai_turn_purchase::owner_cost_markers`, ktora jest prywatna): marker rekrutacji Zulu + markery F-04.
fn owner_cost_markers(matrix: &CivMatrixFile, civ_key: &str) -> Vec<CostMarker<'static>> {
    let Some(row) = resolve_row(matrix, civ_key) else {
        return Vec::new();
    };
    let mut markers = Vec::new();
    let recruitment = civ_matrix_param(matrix, civ_key, PARAM_REKRUTACJA_WALKA);
    if recruitment != 0.0 {
        markers.push(CostMarker {
            cel: Some(if row.ikona_id == "zulusi" {
                "Impi"
            } else {
                "jednostki"
            }),
            wartosc: MarkerValue::Number(recruitment),
            realizuje: Some("ekonomia"),
            matrix_param_id: Some(PARAM_REKRUTACJA_WALKA),
        });
    }
    markers.extend(civ_production_cost_markers(matrix, civ_key));
    markers
}

/// Kafel mapy jako heks `BuildMap` (ta sama konwersja co `render_frame::improvement_build_state`,
/// ale z pelna lista `riverPaths`, bo to jej czyta `hasRiverWaterAccess`).
fn build_map_of(state: &PlayableState) -> BuildMap {
    let features: BTreeMap<(i64, i64), &PlayableHexFeatures> = state
        .map
        .features
        .hexes
        .iter()
        .map(|f| {
            (
                (i64::from(f.position.x()), i64::from(f.position.y())),
                f,
            )
        })
        .collect();
    let hexes = state
        .map
        .tiles
        .iter()
        .map(|tile| {
            let q = i32::from(tile.position.x());
            let r = i32::from(tile.position.y());
            let feature = features.get(&(i64::from(q), i64::from(r))).copied();
            let (terrain, overlay) = build_terrain(tile, feature);
            let mut hex = BuildHex::new(q, r, terrain, overlay);
            hex.river_present = feature.is_some_and(|f| f.river);
            hex
        })
        .collect();
    let paths = state
        .map
        .features
        .river_paths
        .iter()
        .map(|path| path.iter().map(|p| (p.q, p.r)).collect::<Vec<(i32, i32)>>())
        .collect();
    BuildMap::new(hexes, paths)
}

/// Web `isCoastalCity(map, city)` (barbarians.ts): sasiad-woda (`isWaterTerrain` = morze / plytkie morze).
fn is_coastal_city(map: &BuildMap, q: i32, r: i32) -> bool {
    const NEIGHBORS: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
    NEIGHBORS.iter().any(|(dq, dr)| {
        map.hex(&hex_key(q + dq, r + dr)).is_some_and(|hex| {
            matches!(hex.terrain, TerrainType::Ocean | TerrainType::ShallowWater)
        })
    })
}

/// Web `isHexNearRiver(map, q, r)` (improvement-build.ts:950): rzeka na heksie, na sciezce rzeki lub u sasiada.
fn is_hex_near_river(map: &BuildMap, q: i32, r: i32) -> bool {
    const NEIGHBORS: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
    let river_on = |hq: i32, hr: i32| map.hex(&hex_key(hq, hr)).is_some_and(|h| h.river_present);
    if river_on(q, r) || river_path_contains(map, q, r) {
        return true;
    }
    NEIGHBORS.iter().any(|(dq, dr)| {
        let (nq, nr) = (q + dq, r + dr);
        river_on(nq, nr) || river_path_contains(map, nq, nr)
    })
}

fn river_path_contains(map: &BuildMap, q: i32, r: i32) -> bool {
    map.river_paths
        .iter()
        .any(|path| path.iter().any(|&(pq, pr)| pq == q && pr == r))
}

/// Web `cityHasCoastOrRiverAccess` (main.ts:5942) = `isCoastalCity || cityHasWaterAccess`, gdzie
/// `cityHasWaterAccess = hasFreshwaterAccess` (rzeka lub jezioro przy miescie / sasiedzie).
fn city_has_coast_or_river(map: &BuildMap, q: i32, r: i32) -> bool {
    let fresh = FreshwaterCtx::new(map);
    is_coastal_city(map, q, r) || fresh.has_freshwater_access(map, q, r)
}

/// Kontekst `availableProduction` gracza dla miasta `city` (web `productionCtxForCity`, main/cityPanel,
/// pin 07d2fbd72: `:9097-9130`), wypelniony z danych stanu. Parytet z webem (K6, weryfikacja w obronie R1):
/// `activeResourceLabels` nie wplywa na bramke surowca ani w webie (`buildingResourceGateMet` ignoruje
/// `_activeLabels`), ani w porcie; `placedImprovements` i `hasKopalniaNaZlozuZelaza` nie sa czytane przez
/// `availableProduction` w webie, wiec port ich tez nie czyta. Tempo/trudnosc sa brane z parametrow startu.
/// LUKA K6 (ustalenie Final Control R3): `ownerResearchedTechs` nie ma zrodla w stanie produkcyjnym. Techniki
/// gracza sa puste (`researched_techs_by_owner`), wiec dozwolone sa tylko budynki bez wymagania technologii.
/// Szczegoly i skutek: naglowek modulu, sekcja zakresu i luk.
fn player_available_items(state: &PlayableState, city: &PlayableCity) -> Vec<ProductionItem> {
    let owner = player_owner();
    let owner_raw = owner_i64(owner);
    let built: Vec<String> = state
        .stores
        .buildings_by_city
        .get(&city.id.get())
        .cloned()
        .unwrap_or_default();
    let built_refs: Vec<&str> = built.iter().map(String::as_str).collect();
    let queue: Vec<ProductionItem> = state
        .city_prod_by_city
        .get(&city.id)
        .map(CityProduction::from)
        .unwrap_or_default()
        .kolejka;
    let techs: Vec<String> = state
        .stores
        .researched_techs_by_owner
        .get(&owner.get())
        .map(|set| set.iter().cloned().collect())
        .unwrap_or_default();
    let tech_refs: Vec<&str> = techs.iter().map(String::as_str).collect();
    let civ_key: &str = state
        .players
        .iter()
        .find(|p| p.id == owner)
        .map_or("", |p| p.civilization.as_str());
    let unit_nacja = unit_nacja_for_civ_key(Some(civ_key));
    let map = build_map_of(state);
    let cost_markers = civ_matrix()
        .map(|matrix| owner_cost_markers(matrix, civ_key))
        .unwrap_or_default();
    let pool: StockRecord = owner_resource_stock_all(&owner_stock_rows(state), owner_raw);
    let mut empire_built: Vec<String> = Vec::new();
    for city_row in state.cities.iter().filter(|c| c.owner_id == owner) {
        if let Some(list) = state.stores.buildings_by_city.get(&city_row.id.get()) {
            for id in list {
                if !empire_built.contains(id) {
                    empire_built.push(id.clone());
                }
            }
        }
    }
    let alive: Vec<String> = state
        .units
        .iter()
        .filter(|u| u.owner_id == owner)
        .map(|u| {
            state
                .economy
                .units
                .get(&u.id.get())
                .and_then(|entry| entry.type_id.clone())
                .unwrap_or_else(|| base_type_id(u.kind).to_owned())
        })
        .collect();
    let alive_refs: Vec<&str> = alive.iter().map(String::as_str).collect();
    let (cq, cr) = (i32::from(city.position.x()), i32::from(city.position.y()));
    let coast_or_river = city_has_coast_or_river(&map, cq, cr);
    let near_river = is_hex_near_river(&map, cq, cr);
    // Zrodla kontekstu gracza (zob. naglowek modulu): epoka `owner_epoch` dla czlowieka = epoka startu (LUKA,
    // awans epoki = D6-36); pace = `params.advanced.building_cost_pace` (web `player.buildingCostPace`);
    // trudnosc = `owner_difficulty` (dla czlowieka poziom gry, web `_menuDifficulty`).
    let difficulty = owner_difficulty(state, owner);
    let pace = state.params.advanced.building_cost_pace.as_str();
    let ctx = ProductionAvailabilityCtx {
        epoch: owner_epoch(state, owner),
        building_level: 1.0,
        built_building_ids: &built_refs,
        production_queue: &queue,
        unlocked_techs: &tech_refs,
        civ_key: Some(Some(civ_key)),
        civ_unit_nacja: unit_nacja,
        city_has_coast_or_river: coast_or_river,
        city_has_river: near_river,
        show_stock_gated_units: false,
        show_resource_gated_buildings: false,
        alive_unit_type_names: &alive_refs,
        empire_built_ids: Some(empire_built.as_slice()),
        cost: AvailabilityContext {
            is_capital: Some(city.is_capital),
            empire_resource_stock: Some(&pool),
            cost_markers,
            building_cost_pace: Some(crate::domain::building_costs::p6_7b::PaceInput::Key(pace)),
            unit_cost_pace: None,
            owner_id: owner_raw,
            difficulty,
        },
    };
    let rows = &static_buildings().rows;
    available_production(rows, &[], &ctx)
}

/// Wiersz miasta do puli surowcow (`StockCitySource`); tylko miasta gracza.
struct StockCityRow {
    city: u64,
    id: String,
    owner: i64,
    surowce: Option<StockRecord>,
}

impl StockCitySource for StockCityRow {
    fn id(&self) -> &str {
        &self.id
    }
    fn owner_id(&self) -> i64 {
        self.owner
    }
    fn surowce(&self) -> Option<&StockRecord> {
        self.surowce.as_ref()
    }
    fn surowce_mut(&mut self) -> &mut Option<StockRecord> {
        &mut self.surowce
    }
}

/// Miasta gracza z ich zapasami (web `cfg.getCities()` filtrowane po wlascicielu).
fn owner_stock_rows(state: &PlayableState) -> Vec<StockCityRow> {
    let owner = owner_i64(player_owner());
    state
        .cities
        .iter()
        .filter(|c| c.owner_id == player_owner())
        .map(|c| StockCityRow {
            city: c.id.get(),
            // Tie-break rozdzialu zapasu sortuje po tym ciagu (`building_costs.rs:762`, `:809`). Web daje id
            // `city` + n 0-based (`cities.ts:1348`), port 1-based (`first_city.rs:159-169`): kolejnosc rozdzialu
            // zapasu moze sie rozjechac od 10 miast. Zaleznosc D6-12 (poza allowlista tematu); kolejki nie dotyczy.
            id: c.id.get().to_string(),
            owner,
            surowce: state.economy.city_stock.get(&c.id.get()).cloned(),
        })
        .collect()
}

/// Zapisuje z powrotem zapasy miast gracza po zmianie (tylko wpisy, ktore maja zapas).
fn write_back_stock(state: &mut PlayableState, rows: Vec<StockCityRow>) {
    for row in rows {
        if let Some(stock) = row.surowce {
            state.economy.city_stock.insert(row.city, stock);
        }
    }
}

fn owned_city(state: &PlayableState, city_id: u64) -> Result<&PlayableCity, PlayableError> {
    let city = state
        .cities
        .iter()
        .find(|c| c.id.get() == city_id)
        .ok_or(PlayableError::ProductionCityNotFound(city_id))?;
    if city.owner_id != player_owner() {
        return Err(PlayableError::ProductionCityNotOwned(city_id));
    }
    Ok(city)
}

fn banked_map_of(state: &PlayableState, city: CityId) -> PostepBudynkowUsuniete {
    state
        .postep_budynkow_usuniete_by_city
        .get(&city)
        .map(|banked| banked.0.clone())
        .unwrap_or_default()
}

fn store_banked_map(state: &mut PlayableState, city: CityId, map: PostepBudynkowUsuniete) {
    if map.is_empty() {
        state.postep_budynkow_usuniete_by_city.remove(&city);
    } else {
        state
            .postep_budynkow_usuniete_by_city
            .insert(city, PlayableBankedBuildingProgress(map));
    }
}

fn current_production(state: &PlayableState, city: CityId) -> CityProduction {
    state
        .city_prod_by_city
        .get(&city)
        .map(CityProduction::from)
        .unwrap_or_default()
}

fn store_production(state: &mut PlayableState, city: CityId, prod: &CityProduction) {
    state
        .city_prod_by_city
        .insert(city, PlayableCityProduction::from(prod));
}

/// Web `addItem` (`ui/cityPanel.ts:6454-6474`) dla budynku gracza: pozycja musi byc w `availableProduction`
/// (epoka, technologia, lokalizacja, prerekwizyty, brak duplikatu w kolejce, brak juz zbudowanego), potem
/// pobor surowcow z puli panstwa, a na koncu `enqueue` (z bankiem postepu tego budynku w tym miescie).
pub(crate) fn enqueue_player_production(
    state: &mut PlayableState,
    city_id: u64,
    kind: PlayableProductionKind,
    id: &str,
) -> Result<(), PlayableError> {
    let city_row = owned_city(state, city_id)?;
    let city_key = city_row.id;
    if kind != PlayableProductionKind::Budynek {
        return Err(PlayableError::ProductionUnitNotBuildable {
            city_id,
            id: id.to_owned(),
        });
    }
    let allowed = player_available_items(state, city_row);
    let item = allowed
        .into_iter()
        .find(|item| item.kind == ProductionKind::Budynek && item.id == id)
        .ok_or_else(|| PlayableError::ProductionItemNotAllowed {
            city_id,
            id: id.to_owned(),
        })?;
    let cost = building_stock_cost_for(id);
    if !cost.is_empty() {
        let owner = owner_i64(player_owner());
        let mut rows = owner_stock_rows(state);
        let pool = owner_resource_stock_all(&rows, owner);
        if !can_afford_building_stock(Some(&pool), &cost) {
            return Err(PlayableError::ProductionInsufficientStock {
                city_id,
                id: id.to_owned(),
            });
        }
        deduct_building_stock_cost_across_cities(&mut rows, owner, &cost);
        write_back_stock(state, rows);
    }
    let current = current_production(state, city_key);
    let mut slot = Some(banked_map_of(state, city_key));
    let next = enqueue(&current, &item, Some(&mut slot));
    store_banked_map(state, city_key, slot.unwrap_or_default());
    store_production(state, city_key, &next);
    Ok(())
}

/// Web `cancelQueueItem` (`ui/cityPanel.ts:6314-6323`): zwrot kosztu surowcowego budynku do puli panstwa, potem
/// `dequeue(prod, index, city)` (bankuje postep usuwanego budynku, front traci swoj postep).
pub(crate) fn remove_player_production(
    state: &mut PlayableState,
    city_id: u64,
    index: u64,
) -> Result<(), PlayableError> {
    let city_key = owned_city(state, city_id)?.id;
    let current = current_production(state, city_key);
    let Ok(slot_index) = usize::try_from(index) else {
        return Err(PlayableError::ProductionQueueIndexOutOfRange { city_id, index });
    };
    let Some(item) = current.kolejka.get(slot_index).cloned() else {
        return Err(PlayableError::ProductionQueueIndexOutOfRange { city_id, index });
    };
    if item.kind == ProductionKind::Budynek {
        let cost = building_stock_cost_for(&item.id);
        if !cost.is_empty() {
            let owner = owner_i64(player_owner());
            let mut rows = owner_stock_rows(state);
            refund_building_stock_cost_across_cities(&mut rows, owner, &cost);
            write_back_stock(state, rows);
        }
    }
    let mut slot = Some(banked_map_of(state, city_key));
    let next = dequeue(&current, index as f64, Some(&mut slot));
    store_banked_map(state, city_key, slot.unwrap_or_default());
    store_production(state, city_key, &next);
    Ok(())
}

/// Web `promoteToFront(prod, index)` (`game/production.ts:1862`): pozycja `index` zamienia sie z frontem.
/// Indeks 0 (front) jest poprawny i nie zmienia kolejki (jak web: `index < 1` -> kopia).
pub(crate) fn promote_player_production(
    state: &mut PlayableState,
    city_id: u64,
    index: u64,
) -> Result<(), PlayableError> {
    let city_key = owned_city(state, city_id)?.id;
    let current = current_production(state, city_key);
    if index >= current.kolejka.len() as u64 {
        return Err(PlayableError::ProductionQueueIndexOutOfRange { city_id, index });
    }
    let next = promote_to_front(&current, index as f64);
    store_production(state, city_key, &next);
    Ok(())
}

/// Web `setPaused(cur, !cur.wstrzymana)` (`ui/cityPanel.ts:9000-9007`, `game/production.ts:2107`).
pub(crate) fn set_player_production_paused(
    state: &mut PlayableState,
    city_id: u64,
    paused: bool,
) -> Result<(), PlayableError> {
    let city_key = owned_city(state, city_id)?.id;
    let current = current_production(state, city_key);
    let next = set_paused(&current, paused);
    store_production(state, city_key, &next);
    Ok(())
}

/// Sprawdza wlasciciela miasta (dla scenariusza testowego w `playable.rs`).
pub(crate) fn owned_city_for_scenario(
    state: &PlayableState,
    city_id: u64,
) -> Result<(), PlayableError> {
    owned_city(state, city_id).map(|_| ())
}

/// Odczyt dozwolonych budynkow miasta gracza (`player_available_items`, tylko budynki).
pub(crate) fn player_buildable_building_ids(
    state: &PlayableState,
    city_id: u64,
) -> Result<Vec<String>, PlayableError> {
    let city = owned_city(state, city_id)?;
    Ok(player_available_items(state, city)
        .into_iter()
        .filter(|item| item.kind == ProductionKind::Budynek)
        .map(|item| item.id)
        .collect())
}

/// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy, jak `set_human_treasury`): zbior zbadanych
/// technologii gracza ludzkiego (web `ownerResearchedTechs`) w `stores.researched_techs_by_owner`.
pub(crate) fn set_human_researched_techs_for_scenario(state: &mut PlayableState, techs: &[&str]) {
    let set: BTreeSet<String> = techs.iter().map(|t| (*t).to_owned()).collect();
    state
        .stores
        .researched_techs_by_owner
        .insert(HUMAN_OWNER_ID.unsigned_abs(), set);
}

/// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy): lista zbudowanych budynkow miasta gracza
/// (web `cityBuilt`, `stores.buildings_by_city`).
pub(crate) fn set_city_built_buildings_for_scenario(
    state: &mut PlayableState,
    city_id: u64,
    buildings: &[&str],
) -> Result<(), PlayableError> {
    owned_city_for_scenario(state, city_id)?;
    state
        .stores
        .buildings_by_city
        .insert(city_id, buildings.iter().map(|b| (*b).to_owned()).collect());
    Ok(())
}

/// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy): zapas surowcow miasta gracza
/// (`economy.city_stock`). Wartosci musza byc skonczone i >= 0.
pub(crate) fn set_city_stock_for_scenario(
    state: &mut PlayableState,
    city_id: u64,
    stock: &[(&str, f64)],
) -> Result<(), PlayableError> {
    if stock.iter().any(|(_, v)| !v.is_finite() || *v < 0.0) {
        return Err(PlayableError::NonFiniteEconomy);
    }
    owned_city_for_scenario(state, city_id)?;
    let map = stock.iter().map(|(k, v)| ((*k).to_owned(), *v)).collect();
    state.economy.city_stock.insert(city_id, map);
    Ok(())
}

/// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy): `postep` aktywnej Pracy frontu miasta gracza.
/// Wartosc musi byc skonczona i >= 0.
pub(crate) fn set_city_production_front_progress_for_scenario(
    state: &mut PlayableState,
    city_id: u64,
    postep: f64,
) -> Result<(), PlayableError> {
    if !postep.is_finite() || postep < 0.0 {
        return Err(PlayableError::NonFiniteEconomy);
    }
    owned_city_for_scenario(state, city_id)?;
    let entry = state
        .city_prod_by_city
        .entry(CityId::new(city_id))
        .or_insert_with(|| PlayableCityProduction::from(&CityProduction::default()));
    entry.postep = postep;
    Ok(())
}
