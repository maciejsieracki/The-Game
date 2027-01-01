//! R-CLAUDE-R3D-D3-BUNT-OBLEZENIE-SILNIK-20261223: oblezenie i bunt miasta wywolane przez silnik, a nie wpisane w DTO,
//! na drodze silnik -> most -> klient -> `MapScene` (renderer CPU, bez cechy `gpu`).
//!
//! Oblezenie: pelna droga zywej sesji. Test uklada tylko warunki poczatkowe (mur, wojna, wojsko AI przy murze) i wysyla
//! komendy mostu; `oblegane` ustawia i gasi silnik w `AdvanceTurn` (faza Ai: `scan_auto_sieges_after_ai_turn`, faza
//! Economy: `run_siege_turn`). Test nigdy nie zapisuje `oblegane`, `siege_city`, `oblega_city_by_unit` ani pol DTO.
//!
//! Bunt: LUKA zywej sesji. Petla porzadku (`compute_order_lane`, web `main.ts:39545-39642`) istnieje w silniku, ale
//! `PlayableGame::advance_turn` jej nie wola, `PlayableState` nie trzyma jej wyniku, a `render_session` podaje
//! `CityViewCityFacts::default()`. Dlatego:
//! * `bunt_luka_zywej_sesji` przypina te luke (test ma sie zaczerwienic, gdy sesja dostanie bunt);
//! * `bunt_z_petli_porzadku_silnika_...` dowodzi reszty drogi: stan sesji prowadzony komendami mostu -> petla porzadku
//!   silnika -> producent `city_views` -> `CityInputs` -> duszek. Wolanie petli raz na ture robi TEST, nie sesja.

#[path = "../../engine/src/bridge.rs"]
#[allow(dead_code)]
mod bridge;
#[allow(dead_code)]
mod common;

use std::collections::{BTreeMap, BTreeSet, HashSet};

use bridge::{
    BridgeDispatch, BridgeError, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand,
    StartGameParams,
};
use civ_client::{
    MapDetailQuality, RenderClient, RenderFramePayload, RenderMapPayload, RenderSource,
    RenderUiParams,
};
use civ_engine::data::buildings_tech::parse_buildings;
use civ_engine::data::derived::SOCIETY_PARAMS_JSON;
use civ_engine::data::economy_society::parse_citizen_resource_upkeep;
use civ_engine::domain::building_costs::p6_7b::StockRecord;
use civ_engine::domain::city_view::{
    city_views, owner_views, CityStateFacts, CityViewCityFacts, CityViewInputs,
};
use civ_engine::domain::civ_matrix::load_civ_matrix;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::order_effects_lane::{
    compute_order_lane, LawGarrisonUnit, OrderLaneCity, OrderLaneCityReport, OrderLaneCtx,
    OrderLaneState, PostCaptureLawFields,
};
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::types::Difficulty;
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};
use civ_renderer::cities::RevoltRenderer;
use civ_renderer::models::cities::CityRenderer;
use civ_renderer::pick::hex::{axial_to_world_f, HEX_R};
use civ_renderer::view::cities::CityInputs;
use civ_view_model::OwnerRef;

const HUMAN: u64 = 1;
const ENEMY: u64 = 2;
const NEUTRAL: u64 = 3;
const CITY: u64 = 20;
const CITY_POS: (u16, u16) = (10, 10);
const SECOND_CITY: u64 = 21;

// ------------------------------------------------------------ zrodlo klienta nad prawdziwym mostem

struct BridgeSource {
    bridge: EngineBridge<CivEngineAdapter>,
    generation: Option<u64>,
}

impl BridgeSource {
    fn request(&mut self, command: EngineCommand) -> Result<BridgeDispatch, BridgeError> {
        self.bridge.handle(common::request_with_generation(
            "bunt-oblezenie".to_owned(),
            command,
            self.generation,
        ))
    }
}

impl RenderSource for BridgeSource {
    type Error = BridgeError;

    fn render_map(&mut self) -> Result<RenderMapPayload, BridgeError> {
        match self.request(EngineCommand::GetRenderMap)?.response.result {
            BridgeResult::RenderMap { map } => Ok(map),
            _ => Err(BridgeError::internal("get_render_map: inny wynik")),
        }
    }

    fn render_frame(
        &mut self,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<RenderFramePayload, BridgeError> {
        match self
            .request(EngineCommand::GetRenderFrame { seat, ui })?
            .response
            .result
        {
            BridgeResult::RenderFrame { frame } => Ok(frame),
            _ => Err(BridgeError::internal("get_render_frame: inny wynik")),
        }
    }
}

type Client = RenderClient<BridgeSource>;

/// Klient z pierwsza ramka sesji o stanie `state`.
fn client_over(state: PlayableState) -> Client {
    // Jak `common::bridge_over_game`, ale na mapie wzorcowej: sesja sluzy tylko do nadania generacji, a pelna mapa
    // startowa kosztuje w trybie debug ok. 40 s na test.
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let mut generation = None;
    let created = bridge
        .handle(common::request_with_generation(
            "create-session".to_owned(),
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
            None,
        ))
        .expect("create session");
    common::track_generation(&created, &mut generation);
    *bridge.adapter_mut() = CivEngineAdapter::from_game(PlayableGame::from_state(state));
    let mut client = RenderClient::new(BridgeSource { bridge, generation }, MapDetailQuality::High);
    client.on_session_created().expect("mapa sesji");
    client.on_state_changed().expect("pierwsza ramka");
    client
}

/// Komenda mostu i odswiezenie renderera, jak po `StateChanged`.
fn command(client: &mut Client, command: EngineCommand) {
    client.source_mut().request(command).expect("komenda mostu");
    client.on_state_changed().expect("ramka po komendzie");
}

fn engine_state(client: &Client) -> &PlayableState {
    client.source().bridge.adapter().state()
}

// ------------------------------------------------------------ warunki poczatkowe

/// Rownina 24x24 z trzema graczami; miasto gracza 20 na (10,10), drugie 21 daleko, stolice AI w rogach.
fn base_state(population: u32) -> PlayableState {
    let mut state = PlayableState::empty();
    state.map.width = 24;
    state.map.height = 24;
    for y in 0..24 {
        for x in 0..24 {
            state.map.tiles.push(PlayableTile {
                position: PositionDto::new(x, y),
                terrain: PlayableTerrain::Plains,
                forest: false,
                passable: true,
            });
        }
    }
    state.turn = 30;
    state.params.epoch_id = "kamien".to_owned();
    for (id, civilization) in [(HUMAN, "rzymianie"), (ENEMY, "grecy"), (NEUTRAL, "egipt")] {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(id),
            name: format!("Gracz {id}"),
            civilization: civilization.to_owned(),
            is_human: id == HUMAN,
        });
    }
    add_city(&mut state, CITY, HUMAN, CITY_POS, population, true);
    add_city(&mut state, SECOND_CITY, HUMAN, (20, 20), 2, false);
    add_city(&mut state, 10, ENEMY, (2, 2), 4, true);
    add_city(&mut state, 11, NEUTRAL, (2, 20), 4, true);
    state
}

fn add_city(
    state: &mut PlayableState,
    id: u64,
    owner: u64,
    pos: (u16, u16),
    population: u32,
    is_capital: bool,
) {
    state.cities.push(PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("Miasto {id}"),
        position: PositionDto::new(pos.0, pos.1),
        is_capital,
        population,
        culture: 0,
    });
}

/// Jednostka bez ruchu w biezacej turze (AI nie odejdzie nia przed skanem oblezen); ruch wraca z nowa tura.
fn add_unit(state: &mut PlayableState, id: u64, owner: u64, pos: (u16, u16), type_id: &str) {
    state.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(pos.0, pos.1),
        movement: MovementPoints::new(0.0),
        movement_max: MovementPoints::new(2.0),
        selected: false,
    });
    state.economy.units.insert(
        id,
        PlayableReplaceUnit {
            type_id: Some(type_id.to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
}

fn set_relation(state: &mut PlayableState, a: u64, b: u64, status: RelationStatus) {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(a), PlayerId::new(b)),
        Relation::new(0.0, 0.0, status),
    );
}

// ------------------------------------------------------------ oblezenie

/// Miasto gracza z murem i jednym obronca; trzy stosy AI 2 (wojna) i jeden stos AI 3 (pokoj) przy murze.
fn siege_start() -> PlayableState {
    let mut state = base_state(3);
    state
        .stores
        .buildings_by_city
        .insert(CITY, vec!["mury".to_owned()]);
    set_relation(&mut state, HUMAN, ENEMY, RelationStatus::War);
    set_relation(&mut state, HUMAN, NEUTRAL, RelationStatus::Peace);
    add_unit(&mut state, 200, HUMAN, CITY_POS, "Wojownik");
    for (id, pos) in [(100, (11, 10)), (101, (9, 10)), (102, (10, 11))] {
        add_unit(&mut state, id, ENEMY, pos, "Włócznik");
    }
    add_unit(&mut state, 300, NEUTRAL, (10, 9), "Włócznik");
    state
}

/// Heksy (wielozbior) jednostek AI 2 w odleglosci 1 od miasta 20, policzone w tescie ze stanu silnika.
fn besieger_hexes(state: &PlayableState) -> Vec<(i32, i32)> {
    let mut hexes: Vec<(i32, i32)> = state
        .units
        .iter()
        .filter(|u| u.owner_id == PlayerId::new(ENEMY))
        .map(|u| (i32::from(u.position.x()), i32::from(u.position.y())))
        .filter(|(q, r)| {
            let (dq, dr) = (q - i32::from(CITY_POS.0), r - i32::from(CITY_POS.1));
            dq.abs().max(dr.abs()).max((dq + dr).abs()) == 1
        })
        .collect();
    hexes.sort_unstable();
    hexes
}

/// Miasto 20 oblegane: DTO i znacznik renderera maja obozy dokladnie na `hexes`; inne miasta bez zmian.
fn assert_besieged(client: &Client, hexes: &[(i32, i32)]) {
    let frame = client.last_frame().expect("ramka");
    let besieged: Vec<u64> = frame
        .cities
        .iter()
        .filter(|c| c.besieged)
        .map(|c| c.id.get())
        .collect();
    assert_eq!(besieged, [CITY]);
    assert_eq!(frame.sieges.len(), 1);
    let siege = &frame.sieges[0];
    assert_eq!(siege.city_id.get(), CITY);
    let mut camps: Vec<(i32, i32)> = siege
        .camp_hexes
        .iter()
        .map(|c| (c.hex.q, c.hex.r))
        .collect();
    camps.sort_unstable();
    assert_eq!(camps, hexes);
    assert!(siege
        .camp_hexes
        .iter()
        .all(|c| matches!(c.owner_id, OwnerRef::Player(p) if p.get() == ENEMY)));

    let markers = &client.scene().expect("scena").sieges().markers;
    assert_eq!(markers.len(), 1);
    let (id, marker) = &markers[0];
    assert_eq!(id, &CITY.to_string());
    let root = marker.model.nodes[marker.model.root()].position;
    let (x, z) = axial_to_world_f(f64::from(CITY_POS.0), f64::from(CITY_POS.1), HEX_R);
    assert!((root.x - x).abs() < 1e-9 && (root.z - z).abs() < 1e-9);
    assert_eq!(marker.camp_groups.len(), hexes.len());
    for (q, r) in hexes {
        let (x, z) = axial_to_world_f(f64::from(*q), f64::from(*r), HEX_R);
        assert!(
            marker.camp_groups.iter().any(|camp| {
                let p = marker.model.nodes[*camp].position;
                (root.x + p.x - x).abs() < 1e-9 && (root.z + p.z - z).abs() < 1e-9
            }),
            "oboz na heksie {q},{r}"
        );
    }
}

/// The frame shows every city of the engine, and the four cities of the start are still there. Since D6-104 the AI
/// cities put their Work into the imperial pool at the end of turn (web `main.ts:39747`), so the AI can found more
/// cities (`foundCityAt`, `main.ts:42551`) during these turns.
fn assert_frame_has_engine_cities(client: &Client) {
    let frame = client.last_frame().expect("ramka");
    let shown: BTreeSet<u64> = frame.cities.iter().map(|c| c.id.get()).collect();
    let engine: BTreeSet<u64> = engine_state(client)
        .cities
        .iter()
        .map(|c| c.id.get())
        .collect();
    assert_eq!(shown, engine);
    for id in [CITY, SECOND_CITY, 10, 11] {
        assert!(shown.contains(&id), "start city {id}");
    }
}

fn assert_no_siege(client: &Client) {
    let frame = client.last_frame().expect("ramka");
    assert_frame_has_engine_cities(client);
    assert!(frame.cities.iter().all(|c| !c.besieged));
    assert!(frame.sieges.is_empty());
    assert!(client.scene().expect("scena").sieges().markers.is_empty());
}

fn city_owner(client: &Client) -> u64 {
    engine_state(client)
        .cities
        .iter()
        .find(|c| c.id.get() == CITY)
        .expect("miasto 20")
        .owner_id
        .get()
}

/// Konczy tury, az silnik zakonczy oblezenie; w kazdej turze oblezenia obraz zgadza sie z wojskiem przy murze.
/// Zwraca liczby obozow w kolejnych turach.
fn run_siege_to_its_end(client: &mut Client) -> Vec<usize> {
    assert_no_siege(client);
    let mut camps = Vec::new();
    for _ in 0..30 {
        command(client, EngineCommand::AdvanceTurn);
        if client.last_frame().expect("ramka").sieges.is_empty() {
            assert!(!camps.is_empty(), "AdvanceTurn nie rozpoczal oblezenia");
            assert_no_siege(client);
            return camps;
        }
        let hexes = besieger_hexes(engine_state(client));
        assert_besieged(client, &hexes);
        camps.push(hexes.len());
    }
    panic!("oblezenie bez konca: {camps:?}");
}

/// Oblezenie zaczyna faza AI w `AdvanceTurn`, konczy je kapitulacja z glodu (miasto przechodzi do AI 2).
#[test]
fn oblezenie_z_tury_silnika_rysuje_obozy_do_kapitulacji() {
    let mut client = client_over(siege_start());
    let camps = run_siege_to_its_end(&mut client);
    assert!(
        camps.len() > 1 && camps.iter().all(|n| *n == 3),
        "{camps:?}"
    );
    assert_eq!(city_owner(&client), ENEMY);
}

/// Wojsko AI 3 (wojna z AI 2) rozbija oslabionych oblegajacych: obozy znikaja razem z jednostkami, a oblezenie konczy
/// sie bez utraty miasta (`validate_active_sieges`: brak oblegajacego przy murze).
#[test]
fn oblezenie_konczy_sie_gdy_oblegajacy_znika_spod_muru() {
    let mut state = siege_start();
    state.units.retain(|u| u.id.get() != 300);
    state.economy.units.remove(&300);
    for id in [100, 101, 102] {
        state.economy.units.get_mut(&id).expect("oblegajacy").hp = Some(8.0);
    }
    set_relation(&mut state, ENEMY, NEUTRAL, RelationStatus::War);
    for (id, pos) in [
        (300, (12, 10)),
        (301, (8, 10)),
        (302, (10, 12)),
        (303, (12, 9)),
        (304, (8, 11)),
        (305, (9, 12)),
    ] {
        add_unit(&mut state, id, NEUTRAL, pos, "Włócznik");
    }
    let mut client = client_over(state);
    let camps = run_siege_to_its_end(&mut client);
    assert_eq!(camps.first(), Some(&3));
    assert!(camps.last() < camps.first(), "obozy ubywaja: {camps:?}");
    assert_eq!(city_owner(&client), HUMAN);
}

// ------------------------------------------------------------ bunt

/// Jednostki gracza stojace obok niespokojnego miasta; test wprowadza je do miasta komendami `SelectUnit` + `MoveUnit`.
const GARRISON: [u64; 3] = [201, 202, 203];

/// Duze miasto gracza bez garnizonu i bez budynkow prawa i szczescia (niski porzadek), wojsko obok miasta.
fn revolt_start() -> PlayableState {
    let mut state = base_state(12);
    for (id, pos) in GARRISON.into_iter().zip([(11, 10), (9, 10), (10, 11)]) {
        add_unit(&mut state, id, HUMAN, pos, "Wojownik");
        state.units.last_mut().expect("jednostka").movement = MovementPoints::new(2.0);
    }
    state
}

fn raw(id: PlayerId) -> i64 {
    i64::try_from(id.get()).expect("id wlasciciela")
}

/// Stan petli porzadku miedzy turami (web `cityOrderState` i pola `City`), ktorego `PlayableState` nie trzyma.
#[derive(Default)]
struct PublicOrder {
    cities: Vec<OrderLaneCity>,
    lane: OrderLaneState,
}

impl PublicOrder {
    /// Jeden przebieg `compute_order_lane` na miastach, wojsku, budynkach i wojnach stanu sesji. Pola, ktorych sesja nie
    /// ma (tik ekonomii, religia, cuda, luksus), zostaja puste, jak przy braku wpisu w webie.
    fn tick(&mut self, state: &PlayableState) -> Vec<OrderLaneCityReport> {
        self.cities = state
            .cities
            .iter()
            .map(|c| {
                let id = c.id.get().to_string();
                let previous = self.cities.iter().find(|p| p.id == id).cloned();
                let base = previous.unwrap_or_else(|| OrderLaneCity {
                    id,
                    name: c.name.clone(),
                    owner_id: 0,
                    q: 0.0,
                    r: 0.0,
                    population: 0.0,
                    kultura: 0.0,
                    own_culture_share: None,
                    kultura_own_share: None,
                    religion_pressure_pct: None,
                    rebel_state: false,
                    revolt_grace_remaining: None,
                    post: PostCaptureLawFields::default(),
                    surowce: None,
                });
                OrderLaneCity {
                    owner_id: raw(c.owner_id),
                    q: f64::from(c.position.x()),
                    r: f64::from(c.position.y()),
                    population: f64::from(c.population),
                    ..base
                }
            })
            .collect();
        let units: Vec<LawGarrisonUnit> = state
            .units
            .iter()
            .map(|u| LawGarrisonUnit {
                owner_id: raw(u.owner_id),
                q: f64::from(u.position.x()),
                r: f64::from(u.position.y()),
                oblega: state.oblega_city_by_unit.contains_key(&u.id),
            })
            .collect();
        let built: BTreeMap<String, Vec<String>> = state
            .stores
            .buildings_by_city
            .iter()
            .map(|(id, list)| (id.to_string(), list.clone()))
            .collect();
        let owner_civ: BTreeMap<i64, String> = state
            .players
            .iter()
            .map(|p| (raw(p.id), p.civilization.clone()))
            .collect();
        let relations: Vec<(String, bool)> = state
            .war
            .diplomacy
            .relations
            .iter()
            .map(|(pair, relation)| {
                (
                    format!("{}_{}", raw(pair.first), raw(pair.second)),
                    relation.status == RelationStatus::War,
                )
            })
            .collect();
        let society: serde_json::Value =
            serde_json::from_str(SOCIETY_PARAMS_JSON).expect("society-params.json");
        let buildings = parse_buildings().expect("budynki");
        let upkeep = parse_citizen_resource_upkeep().expect("utrzymanie obywateli");
        compute_order_lane(
            &mut self.cities,
            &mut self.lane,
            &OrderLaneCtx {
                difficulty: Difficulty::Normal,
                turn: f64::from(state.turn),
                society: Some(&society),
                civs: None,
                matrix: &load_civ_matrix().file,
                buildings: &buildings,
                citizen_table: &upkeep,
                built_by_city: &built,
                owner_civ_map: &owner_civ,
                econ_tick: &BTreeMap::new(),
                owner_era: &|_| 1.0,
                owner_tech: &|_| HashSet::new(),
                owner_religion: &|_| None,
                wonder_zadowolenie: &|_| 0.0,
                podzial_procent_luksus: &|_| None,
                units: &units,
                relations: &relations,
                human_owner_ids: &BTreeSet::from([raw(PlayerId::new(HUMAN))]),
                capital_city_id_by_owner: &BTreeMap::new(),
            },
        )
        .reports
    }
}

/// Renderer miast karmiony producentem `city_views` z faktami petli porzadku (nie ramka zywej sesji).
struct RevoltView {
    order: PublicOrder,
    cities: CityRenderer,
    revolt: RevoltRenderer,
}

/// Jedna tura petli porzadku i jej obraz: raporty silnika, `cities[].revolt` producenta, miasta z duszkiem.
struct RevoltTurn {
    reports: Vec<OrderLaneCityReport>,
    dto_revolt: BTreeSet<String>,
    sprites: BTreeSet<String>,
}

impl RevoltTurn {
    fn report(&self, city: u64) -> &OrderLaneCityReport {
        self.reports
            .iter()
            .find(|r| r.city_id == city.to_string())
            .expect("raport miasta")
    }
}

impl RevoltView {
    fn new(client: &Client) -> Self {
        Self {
            order: PublicOrder::default(),
            cities: client.map().expect("mapa").city_renderer(),
            revolt: RevoltRenderer::new(),
        }
    }

    fn turn(&mut self, state: &PlayableState) -> RevoltTurn {
        let reports = self.order.tick(state);
        let facts: BTreeMap<u64, CityViewCityFacts> = state
            .cities
            .iter()
            .map(|c| {
                let id = c.id.get();
                let report = reports
                    .iter()
                    .find(|r| r.city_id == id.to_string())
                    .expect("raport kazdego miasta");
                (
                    id,
                    CityViewCityFacts {
                        order_bunt: report.bunt,
                        order_revolt_warning: report.revolt_warning,
                        ..CityViewCityFacts::default()
                    },
                )
            })
            .collect();
        let inputs = CityViewInputs {
            viewer: PlayerId::new(HUMAN),
            fog_active: false,
            visible_hexes: &BTreeSet::new(),
            cities: &facts,
            city_states: &CityStateFacts::default(),
            item_stock_cost: &|_| StockRecord::new(),
        };
        let owners = owner_views(state, &inputs).expect("wlasciciele");
        let cities = city_views(state, &inputs).expect("miasta");
        CityInputs::from_dto(&owners, &cities)
            .expect("wejscia renderera")
            .sync_with_revolt(&mut self.cities, &mut self.revolt);
        RevoltTurn {
            reports,
            dto_revolt: cities
                .iter()
                .filter(|c| c.revolt)
                .map(|c| c.id.get().to_string())
                .collect(),
            sprites: sprite_ids(&self.revolt),
        }
    }
}

fn sprite_ids(revolt: &RevoltRenderer) -> BTreeSet<String> {
    revolt.sprites().iter().map(|s| s.city_id.clone()).collect()
}

fn only_city() -> BTreeSet<String> {
    BTreeSet::from([CITY.to_string()])
}

/// Wprowadza jednostke do miasta komendami gracza.
fn send_to_city(client: &mut Client, unit_id: u64) {
    command(client, EngineCommand::SelectUnit { unit_id });
    command(
        client,
        EngineCommand::MoveUnit {
            unit_id,
            destination: PositionDto::new(CITY_POS.0, CITY_POS.1),
            attack_unit_id: None,
        },
    );
}

/// Czesc dajaca sie dowiesc: niski porzadek miasta 20 -> ostrzezenie o buncie; jedna jednostka w miescie -> bunt
/// wlasciwy (migracja z losowaniem silnika); trzy jednostki -> spokoj. Duszek tylko nad miastem 20 i tylko wtedy, gdy
/// tak liczy petla porzadku; pozostale miasta bez zmian. Wolanie petli raz na ture wykonuje test (luka zywej sesji).
#[test]
fn bunt_z_petli_porzadku_silnika_rysuje_i_gasi_duszka() {
    let mut client = client_over(revolt_start());
    let mut view = RevoltView::new(&client);

    let warning = view.turn(engine_state(&client));
    assert!(warning.report(CITY).revolt_warning && !warning.report(CITY).bunt);
    assert_eq!(warning.dto_revolt, only_city());
    assert_eq!(warning.sprites, only_city());

    send_to_city(&mut client, GARRISON[0]);
    let mut revolts = 0;
    let mut calm = 0;
    for _ in 0..12 {
        command(&mut client, EngineCommand::AdvanceTurn);
        let t = view.turn(engine_state(&client));
        let r = t.report(CITY);
        assert!(!r.revolt_warning, "garnizon konczy ostrzezenie");
        if r.bunt {
            revolts += 1;
        } else {
            calm += 1;
        }
        // The other cities grow or starve since D6-104 (web `main.ts:39930`), so the order loop may report a revolt or
        // a warning in them too; the picture must show exactly the cities the loop reports.
        let expected: BTreeSet<String> = t
            .reports
            .iter()
            .filter(|other| other.bunt || other.revolt_warning)
            .map(|other| other.city_id.clone())
            .collect();
        assert_eq!(t.dto_revolt, expected);
        assert_eq!(t.sprites, expected, "duszek jest tylko w turze buntu");
    }
    assert!(revolts > 0 && calm > 0, "bunt {revolts}, spokoj {calm}");

    for unit in &GARRISON[1..] {
        send_to_city(&mut client, *unit);
    }
    for _ in 0..6 {
        command(&mut client, EngineCommand::AdvanceTurn);
        let t = view.turn(engine_state(&client));
        assert!(!t.report(CITY).bunt && !t.report(CITY).revolt_warning);
        // City 20 is calm; another city may report a revolt or a warning (growth, web `main.ts:39930`).
        let expected: BTreeSet<String> = t
            .reports
            .iter()
            .filter(|other| other.bunt || other.revolt_warning)
            .map(|other| other.city_id.clone())
            .collect();
        assert!(!expected.contains(&CITY.to_string()));
        assert_eq!(t.dto_revolt, expected);
        assert_eq!(t.sprites, expected);
    }
}

/// LUKA (kandydat dla orkiestratora): w tym samym stanie petla porzadku silnika zglasza bunt, a zywa sesja go nie
/// liczy, wiec `render_session` oddaje `revolt = false`. Gdy sesja dostanie bunt, ten test sie zaczerwieni i trzeba go
/// zastapic pelna droga `AdvanceTurn` -> `GetRenderFrame` -> duszek.
#[test]
fn bunt_luka_zywej_sesji() {
    let mut client = client_over(revolt_start());
    let mut order = PublicOrder::default();
    for _ in 0..4 {
        let reports = order.tick(engine_state(&client));
        assert!(
            reports
                .iter()
                .any(|r| r.city_id == CITY.to_string() && r.revolt_warning),
            "petla porzadku silnika widzi bunt"
        );
        let frame = client.last_frame().expect("ramka");
        assert_frame_has_engine_cities(&client);
        assert!(
            frame.cities.iter().all(|c| !c.revolt),
            "zywa sesja niesie juz bunt: zastap ten test pelna droga przez most"
        );
        assert!(sprite_ids(client.scene().expect("scena").revolt()).is_empty());
        command(&mut client, EngineCommand::AdvanceTurn);
    }
}
