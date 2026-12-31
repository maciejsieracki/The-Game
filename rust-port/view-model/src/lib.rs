//! `civ-view-model` — the render view model (DTO) of
//! `dyspozycje/rust-port/p4/P4-1-RENDER-DTO-CONTRACT.md` §3.
//!
//! Producer: `civ-engine`; consumers: `civ-renderer` (in process, through the
//! adapter `renderer/src/view.rs`, topic P4-1G) and the webview UI (JSON).
//! Types only: no game rules, no GPU types (contract §4 pt 1-2).
//!
//! Decisions taken by the orchestrator (contract §7):
//! - D-DTO-1 = A: a separate crate that depends only on `serde`;
//! - D-DTO-2 = B: id newtypes (`<= 2^53 - 1`, see [`ids`]); the adapter maps
//!   them to the renderer's `String` / `i32` / `i64`;
//! - D-DTO-3 = B: the static [`MapViewDto`] once, then [`RenderLayersDto`] in
//!   full ([`RenderViewDto::split`] / [`RenderViewDto::join`]).
//!
//! JSON: every struct is `camelCase` with `deny_unknown_fields`; `Option` is
//! written as an explicit `null` (the key is always present on output). On
//! input an omitted `Option` key reads as `None` (serde's default, kept on
//! purpose: the producer is Rust and always writes the key; requiring it on
//! input would need `deserialize_with` on every `Option` field). Pinned by
//! `tests/json_strict.rs`; technical decision proposed for `REJESTR-RUST.md`
//! (Evaluator r1, Z6). Collections are arrays in the order documented at each
//! field (D-DTO-5); `map.hexes` is `r`-major, `q`-minor (§3.2, §1.4, checked
//! by [`validate_map`]); fog is `0`/`1`/`2` per hex (D-DTO-10 = A, contract
//! recommendation). Web string values cite the pin `07d2fbd72`; the tests
//! check them against a fixture generated from the pin
//! (`tests/fixtures/README.md`).

#![forbid(unsafe_code)]
#![warn(missing_docs)]

pub mod army_list;
pub mod battle;
pub mod city_panel;
pub mod diplo_list;
pub mod ids;
pub mod map;
pub mod overlays;
pub mod owners;
pub mod pre_battle;
pub mod root;
pub mod static_catalog;
pub mod territory_ranges_view;
pub mod tile_yield;
pub mod turn_events;
pub mod unit_card;
pub mod units;
pub mod validate;

pub use army_list::{
    validate_army_list, ArmyListDto, ArmyListEntryDto, ArmyListInvalid, KNOWN_ARMY_LIST_GAPS,
};
pub use battle::{
    BattleFortDto, BattleGridDto, BattleSetupDto, BattleSide, BattleUnitSpawnDto, BattleViewDto,
    FortKind, TowerMaterial,
};
pub use city_panel::{
    validate_city_panel, CityPanelDto, CityPanelInvalid, GAP_BUDYNKI_BUDOWA, GAP_KOLEJKA_PRODUKCJI,
    GAP_KULTURA, GAP_PLONY_BILANS, GAP_POPULACJA_W_TURZE, GAP_RELIGIA, GAP_ZYWNOSC_WZROST,
    KNOWN_CITY_PANEL_GAPS,
};
pub use diplo_list::{
    validate_diplo_list, DiploListDto, DiploListEntryDto, DiploListInvalid, KNOWN_DIPLO_LIST_GAPS,
};
pub use ids::{
    CityId, HexCoord, IdOutOfRange, OwnerRef, PlayerId, UnitId, BARBARIAN_OWNER_JSON, MAX_SAFE_ID,
    REBEL_OWNER_JSON,
};
pub use map::{
    FogState, FogViewDto, HexDynDto, HexStaticDto, MapViewDto, Nakladka, RiverKind, RiverPathDto,
    Terrain, Ulepszenie,
};
pub use overlays::{
    BuildHighlightDto, BuildHighlightKind, OkolicaViewDto, OverlaysViewDto, OwnerHexesDto,
    PlacedWonderDto, SelectionDto, SiegeMachineKind, SiegeViewDto, TerritoryViewDto, TileYieldDto,
    TradeMedium, TradeRouteDto, WorkerFieldDto,
};
pub use owners::{
    CityBadgeDto, CityViewDto, MapOutlineKind, OwnerViewDto, ProductionKind, RelationToViewer,
    ViewerDto, WallKind,
};
pub use pre_battle::{
    validate_pre_battle, PreBattleDto, PreBattleInvalid, PreBattleModifierDto,
    PreBattleModifierKind, PreBattlePlaceDto, PreBattlePlaceKind, PreBattleRoute, PreBattleSideDto,
    PreBattleUnitDto, KNOWN_PRE_BATTLE_GAPS,
};
pub use root::{RenderLayersDto, RenderViewDto, CONTRACT_VERSION};
pub use static_catalog::{
    validate_static_catalog_computed, MapGenPhaseLabelsDto, StaticCatalogComputedDto,
    StaticCatalogConstantsDto, StaticCatalogInvalid, StaticCatalogLabelsDto,
    KNOWN_STATIC_CATALOG_GAPS, UNIT_CATEGORIES,
};
pub use territory_ranges_view::{
    territory_ranges_dto, BorderEdgeDto, OwnerBorderEdgesDto, TerritoryFogFilter,
    TerritoryNodeInput, TerritoryNodeOrder, TerritoryRangesDto,
};
pub use tile_yield::{
    HexResourceProductionDto, HexYieldDeltaDto, HexYieldDto, HexYieldPartDto, HexYieldPartKind,
    HexYieldValuesDto,
};
pub use turn_events::{
    validate_turn_events, TurnEventDto, TurnEventsDto, TurnEventsInvalid, GAP_ADMINISTRATOR_MIASTA,
    GAP_BUNT_MIASTA, GAP_DOSWIADCZENI_WOJOWNICY, GAP_DZIENNIK_PRZEMARSZOW, GAP_DZIENNIK_RACJI,
    GAP_DZIENNIK_SZLAKOW, GAP_DZIENNIK_WIOSEK, GAP_EPOKA_LUDOW_MORZA, GAP_LIMIT_WSPOLNY,
    GAP_ODLOZONE_EOT, GAP_OSTRZEZENIE_BUNTU, GAP_PODPOWIEDZI_FARMY, GAP_POLA_WPISU,
    GAP_PUSTA_PRODUKCJA, GAP_SKRZYNKA_DYPLOMACJI, GAP_STOL_NEGOCJACYJNY, GAP_UKRYTE_WPISY,
    GAP_WYPOWIEDZENIE_WOJNY, GAP_ZATRZYMANIE_MARSZU, GAP_ZBADANA_TECHNOLOGIA, GAP_ZMIANA_EPOKI,
    KNOWN_TURN_EVENTS_GAPS, TURN_EVENT_KINDS,
};
pub use unit_card::{
    UnitCardBadgesDto, UnitCardCombatDisplayDto, UnitCardDto, UnitCardVitalsDto,
    GAP_PANCERZ_BONUS_PROC,
};
pub use units::{
    FieldPowerDto, FieldPowerQueryDto, StackViewDto, StackVitalsDto, UnitFieldPowerDto, UnitViewDto,
};
pub use validate::{
    validate_field_power, validate_hex_yield, validate_map, validate_unit_card, ViewError,
};
