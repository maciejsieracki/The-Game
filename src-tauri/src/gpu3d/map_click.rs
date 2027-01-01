//! Left click on the map of the 3D window
//! (R-CLAUDE-R3D-D2-KLIK-LEWY-MAPA-20261223; web pin `07d2fbd72`).
//!
//! Port of the canvas `mousedown` / `mouseup` handlers (`main.ts:32213-32216`,
//! `:32352-32719`): [`ClickTracker`] tells a click from a drag, [`click_order`]
//! walks the branches of the handler in their order and gives the engine
//! command of the branch that applies. An own city with units asks `main` for
//! the choice "city or unit?" ([`super::city_pick`]), a foreign city with a
//! wall for "besiege or storm?" ([`super::city_attack`]), an empty own city its
//! panel ([`super::city_panel`]). Branches that only open another web dialog
//! (declaration of war, foreign city / unit) give no command: the window has no
//! such dialog. Branches that the web ends with a message alone give a
//! [`Hint`] ([`super::hint`], table `tabela-podpowiedzi.md` of the run
//! R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230). The full list of branches is
//! in `tabela-klik.md` of the run of the left click.

use std::collections::HashMap;
use std::sync::OnceLock;

use civ_engine::data::units_combat::parse_units;
use civ_engine::domain::diplomacy::is_relation_at_war;
use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::overlays_view::reachable_overlay;
use civ_engine::domain::pathfinding::can_unit_occupy_city_hex;
use civ_engine::domain::pathfinding::ruch_jednostek::{
    compute_path, hex_distance, path_cost, RuchJednostka,
};
use civ_engine::domain::playable::{PlayableCity, PlayableFogSession, PlayableState};
use civ_engine::domain::playable_map_gen::session_generated_map;
use civ_engine::domain::playable_movement::{
    klucz_of, occupied_for_move, player_stack_at, ruch_jednostki_from_state,
    unit_with_planning_stack_ruch, PlayableMoveModel,
};
use civ_engine::domain::recruitment::army_merge::{pick_stack_representative, StosJednostka};
use civ_engine::domain::siege_battle_adapter::is_civilian_unit;
use civ_engine::domain::start_reveal;
use civ_engine::domain::types::PositionDto;
use civ_engine::domain::{PlayerId, UnitId};
use civ_renderer::camera::DRAG_THRESHOLD_PX;
use civ_renderer::pick::hex::HexCoord;
use civ_view_model::FogState;

use super::camera::{CameraRig, WindowInput};
use super::city_attack::{has_wall, CityAttack};
use super::city_panel::CityPanelClick;
use super::city_pick::CityPick;
use super::foreign_city_pick::ForeignCityPick;
use super::hint::{FoundRefusal, Hint};
use super::plate_pick::map_target;
use super::scene::SessionScene;
use crate::bridge::{BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand};

/// `HEX_NEIGHBORS` (`units/setup.ts:595-602`): the order breaks cost ties.
const HEX_NEIGHBORS: [(i32, i32); 6] = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, -1), (-1, 1)];

/// A left release over the map, in CSS pixels.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct MapClick {
    pub x: f64,
    pub y: f64,
    /// `moveDist >= DRAG_THRESHOLD` (`main.ts:32361-32365`).
    pub drag: bool,
}

impl MapClick {
    /// Pressed at `down`, released at `(x, y)`.
    fn between(down: (f64, f64), (x, y): (f64, f64)) -> Self {
        let drag = (x - down.0).hypot(y - down.1) >= DRAG_THRESHOLD_PX;
        Self { x, y, drag }
    }
}

/// What a button does over the map.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum MapMouse {
    /// The page got a `pointerdown`, of any button. In the web it closes the
    /// side lists before the map sees it (`ui/hudPanelDismiss.ts:17-31`).
    Press,
    /// A left release (`mouseup`).
    Release(MapClick),
    /// A right release (`mouseup` of button 2, `main.ts:32354-32357`): drops the selection
    /// (`dismissPlayerUnitSelectionIfAny`). No press is needed before it.
    Dismiss,
}

/// `mouseDownX` / `mouseDownY` (`main.ts:32205-32216`).
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct ClickTracker {
    down: Option<(f64, f64)>,
}

impl ClickTracker {
    /// Follows the button inputs; `Some` for a press and a left release. With
    /// several buttons held each `mousedown` moves the point and each left
    /// `mouseup` is a click measured from it, as in the web; the side lists
    /// close on the `pointerdown`, that is with the first button only. A
    /// release with no press seen by the map is nothing: the press was outside
    /// the window, was cancelled, or a battle covered the map (`covered`) at
    /// either end. A press on the battle is nothing either.
    pub fn on_input(
        &mut self,
        input: &WindowInput,
        rig: &CameraRig,
        covered: bool,
    ) -> Option<MapMouse> {
        match *input {
            // Any button: the web `mousedown` does not check it.
            WindowInput::MouseDown { x, y, .. } => {
                self.down = (!covered).then(|| rig.css_point(x, y));
                self.down.map(|_| MapMouse::Press)
            }
            // The right button: the web `mouseup` of button 2 keeps the press of the left button (`mouseDownX`).
            WindowInput::MouseRelease { button: 2, .. }
            | WindowInput::ButtonUp { button: 2, .. } => (!covered).then_some(MapMouse::Dismiss),
            WindowInput::MouseRelease { button, x, y } => {
                let down = self.down.take()?;
                if button != 0 || covered {
                    return None;
                }
                let point = rig.css_point(x, y);
                Some(MapMouse::Release(MapClick::between(down, point)))
            }
            // A canvas of the battle over the map keeps the press from it.
            WindowInput::ButtonDown { x, y, .. } => {
                if !covered {
                    self.down = Some(rig.css_point(x, y));
                }
                None
            }
            WindowInput::ButtonUp { button, x, y } => {
                let point = self.down.filter(|_| button == 0 && !covered);
                point.map(|down| MapMouse::Release(MapClick::between(down, rig.css_point(x, y))))
            }
            WindowInput::MouseUp => {
                self.down = None;
                None
            }
            _ => None,
        }
    }
}

/// What a click means for the engine.
#[derive(Clone, Debug, PartialEq)]
pub enum ClickOrder<'a> {
    /// A command and what the web says when it is refused.
    Command(Box<EngineCommand>, OnRefusal),
    /// The web shows a message and changes nothing.
    Hint(Hint),
    /// `showCityUnitPick` (`main.ts:32607-32633`).
    CityPick {
        city: &'a PlayableCity,
        /// The own units in the city.
        unit_ids: Vec<u64>,
        /// Their representative.
        unit_id: u64,
    },
    /// `offerForeignCityInteraction` (`main.ts:32613-32623`): a visible
    /// foreign city, nothing selected and no attack.
    ForeignCity { city: &'a PlayableCity },
    /// `showCityAttackChoice` (`main.ts:32524-32531`).
    CityAttack {
        city: &'a PlayableCity,
        /// The unit that storms (`ctx.atakujacy`).
        attacker: u64,
    },
    /// `openCityPanelForPlayer` (`main.ts:32635`).
    CityPanel { city: &'a PlayableCity },
}

/// The message of a command the engine refuses.
#[derive(Clone, Debug, PartialEq)]
pub enum OnRefusal {
    /// The web has none.
    Silent,
    /// `planMarchTo` says why.
    March,
    /// The caller of `planMarchTo` says this in its place.
    Replace(Hint),
    /// `handleFoundCityMapClick`.
    Founding,
}

/// What a click did.
#[derive(Clone, Debug, PartialEq)]
pub enum ClickEffect {
    /// No command, or a command the engine refused: the state is as before.
    None,
    /// The state changed: the window reloads the frame.
    Changed {
        /// A unit moved, so the glide starts (`isAnimating`).
        moved: bool,
    },
    /// The player has to choose between the city and its units.
    CityPick(Box<CityPick>),
    /// The player has to choose how to attack a city; nothing has changed.
    CityAttack(Box<CityAttack>),
    /// The city panel of `main` opens or gets the click; nothing has changed.
    CityPanel(CityPanelClick),
    /// The player has to choose between the information and the diplomacy of
    /// a foreign city; nothing has changed.
    ForeignCity(Box<ForeignCityPick>),
}

/// Runs a click against the engine of `scene` under one engine lock, so the
/// decision and its (at most one) command see the same state. `pick_id` is
/// the number of the choice this click may open; `hint` gets the message of
/// the click, if it has one.
///
/// # Errors
///
/// When the scene was not built, the engine lock is poisoned or the engine
/// gives no values for the choice. A refused command is no error: the web
/// shows a message and changes nothing.
pub fn run_click(
    scene: &SessionScene,
    engine: &std::sync::Mutex<EngineBridge<CivEngineAdapter>>,
    rig: &CameraRig,
    click: MapClick,
    pick_id: u64,
    hint: &mut Option<Hint>,
) -> Result<ClickEffect, String> {
    let Some(camera) = rig.pick_camera() else {
        return Ok(ClickEffect::None);
    };
    let hit = map_target(scene, &camera, &rig.client_rect(), click.x, click.y)?;
    // The open city panel takes every click (`main.ts:32390`, `:32423-32443`);
    // off the map and after a drag it is nothing.
    if rig.city_panel_open() {
        let hex = hit.filter(|_| !click.drag);
        return Ok(hex.map_or(ClickEffect::None, |HexCoord { q, r }| {
            let session_generation = scene.generation();
            ClickEffect::CityPanel(CityPanelClick::Hex {
                session_generation,
                q,
                r,
            })
        }));
    }
    let mut engine = engine
        .lock()
        .map_err(|_| "engine lock poisoned".to_owned())?;
    // The click was aimed at the picture of `scene`: a session started since
    // then is not its target.
    let current = engine.handle(BridgeRequest::new("gpu3d-click", EngineCommand::GetState));
    if current.map(|d| d.response.session_generation) != Ok(Some(scene.generation())) {
        return Ok(ClickEffect::None);
    }
    let adapter = engine.adapter();
    if super::field_battle::covers_map(adapter.state()) {
        return Ok(ClickEffect::None);
    }
    let visible = |h: HexCoord| hex_visible(scene, h);
    let order = click_order(
        adapter.state(),
        adapter.fog_session(),
        &visible,
        hit,
        click.drag,
    );
    let (command, refusal) = match order {
        None => return Ok(ClickEffect::None),
        Some(ClickOrder::Command(command, refusal)) => (*command, refusal),
        Some(ClickOrder::Hint(message)) => {
            *hint = Some(message);
            return Ok(ClickEffect::None);
        }
        Some(ClickOrder::CityPick {
            city,
            unit_ids,
            unit_id,
        }) => {
            let (city, generation) = (city.clone(), scene.generation());
            let number = (pick_id, generation);
            // The shown frame may be older than the state.
            let get = EngineCommand::GetRenderFrame {
                seat: None,
                ui: None,
            };
            let get =
                BridgeRequest::new("gpu3d-city-pick", get).with_session_generation(generation);
            let answer = engine.handle(get).map_err(|e| e.message)?;
            let BridgeResult::RenderFrame { frame } = answer.response.result else {
                return Err("city pick: no render frame".to_owned());
            };
            let pick = CityPick::new(number, &city, unit_ids, unit_id, &frame.0)
                .ok_or_else(|| "city pick: a unit is missing in the frame".to_owned())?;
            return Ok(ClickEffect::CityPick(Box::new(pick)));
        }
        Some(ClickOrder::CityAttack { city, attacker }) => {
            let attack = CityAttack::new(adapter.state(), city, attacker, scene.generation());
            return Ok(attack.map_or(ClickEffect::None, |a| ClickEffect::CityAttack(Box::new(a))));
        }
        Some(ClickOrder::CityPanel { city }) => {
            return Ok(ClickEffect::CityPanel(CityPanelClick::Open {
                session_generation: scene.generation(),
                city_id: city.id.get(),
            }));
        }
        Some(ClickOrder::ForeignCity { city }) => {
            let number = (pick_id, scene.generation());
            let pick = ForeignCityPick::new(number, adapter.state(), city);
            return Ok(pick.map_or(ClickEffect::None, |p| ClickEffect::ForeignCity(Box::new(p))));
        }
    };
    let moves = |e: &EngineBridge<CivEngineAdapter>| e.adapter().last_player_move().map(|m| m.seq);
    let before = moves(&engine);
    match engine.handle(BridgeRequest::new("gpu3d-click", command.clone())) {
        Ok(_) => {
            let moved = moves(&engine) != before;
            if !moved && matches!(command, EngineCommand::MoveUnit { .. }) {
                let stopped = Hint::of_march_stop(&engine.adapter().state().status);
                *hint = stopped.or(hint.take());
            }
            Ok(ClickEffect::Changed { moved })
        }
        Err(e) => {
            log::info!("gpu3d: click order {command:?} refused: {}", e.message);
            let message = match refusal {
                OnRefusal::Silent => None,
                OnRefusal::March => Hint::of_march(&e.message),
                OnRefusal::Replace(message) => Some(message),
                OnRefusal::Founding => Hint::of_founding(&e.message),
            };
            *hint = message.or(hint.take());
            Ok(ClickEffect::None)
        }
    }
}

/// `currentVisible().has(key)` of the shown frame.
pub(super) fn hex_visible(scene: &SessionScene, hex: HexCoord) -> bool {
    let (w, h) = scene.map_size();
    let (Ok(q), Ok(r)) = (u32::try_from(hex.q), u32::try_from(hex.r)) else {
        return false;
    };
    let Some(frame) = scene.last_frame().filter(|_| q < w && r < h) else {
        return false;
    };
    let index = usize::try_from(r * w + q).unwrap_or(usize::MAX);
    !frame.viewer.fog_active || frame.fog.state.get(index) == Some(&FogState::Visible)
}

/// The order of the `mouseup` handler (`main.ts:32361-32719`) for a click
/// on `hit` (`None` = off the map); `None` = the branch changes no state and
/// says nothing here.
#[must_use]
pub fn click_order<'a>(
    state: &'a PlayableState,
    fog: &PlayableFogSession,
    visible: &dyn Fn(HexCoord) -> bool,
    hit: Option<HexCoord>,
    drag: bool,
) -> Option<ClickOrder<'a>> {
    let me = fog.active_seat;
    // `foundCityMode`: on from the start of the game until the first city,
    // the player cannot leave it (`exitBuildMode`, `:16526-16532`).
    let founding = state.is_awaiting_first_city(me);
    if drag && !founding {
        return None;
    }
    let hit = match hit {
        Some(hit) => hit,
        None if founding => return Some(ClickOrder::Hint(Hint::found_off_map())),
        None => return deselect(state).map(command_order),
    };
    if founding {
        return found_city(state, fog, me, hit);
    }
    let board = Board::new(state, me, visible);
    let city = state
        .cities
        .iter()
        .find(|c| klucz_of(c.position) == (hit.q, hit.r));
    match city {
        Some(city) if city.owner_id == me => match board.own_unit_selected() {
            Some(selected) => {
                let no_route = Hint::no_route_to_city(&city.name);
                Some(march_or(selected.march(hit, None), no_route))
            }
            None => board.city_pick(city, hit),
        },
        Some(city) => {
            if !visible(hit) {
                return Some(ClickOrder::Hint(Hint::city_hidden(&city.name)));
            }
            let selected = board.own_unit_selected();
            if let Some(attacker) = board.attacker(city, selected.as_ref().map(|s| s.unit)) {
                return board.city_attack(city, attacker);
            }
            // Nothing selected: the web offers the choice (`:32613-32623`).
            let Some(selected) = selected else {
                return Some(ClickOrder::ForeignCity { city });
            };
            let no_route = Hint::no_route_to_city(&city.name);
            Some(match selected.hex_next_to(hit) {
                Some(near) => march_or(selected.march(near, None), no_route),
                None => ClickOrder::Hint(no_route),
            })
        }
        None => board.open_hex(hit),
    }
}

/// The cursor of the map over a hex: the kinds of web `resolveMapUnitCursor`
/// (`ui/mapUnitCursor.ts`), set by the canvas `mousemove` (`main.ts:32296-32344`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MapCursor {
    /// No unit of the player to order, or no hex under the pointer.
    Default,
    /// Attack: a visible foreign unit, or a foreign city next to the unit (`CURSOR_MAP_SWORD`).
    Sword,
    /// Entering an own city in reach (`CURSOR_MAP_ENTER_CITY`).
    EnterCity,
    /// Joining an own army in reach (`CURSOR_MAP_MERGE`).
    Merge,
    /// Moving to an empty hex in reach (`CURSOR_MAP_MOVE`).
    Move,
}

impl MapCursor {
    /// The name the page `map3d/input.js` maps to its CSS cursor.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Sword => "sword",
            Self::EnterCity => "enterCity",
            Self::Merge => "merge",
            Self::Move => "move",
        }
    }
}

/// Picks the cursor over `hover` for the selected unit of the player, in the
/// order of `resolveMapUnitCursor`: sword, own city, merge, move, default.
/// `visible` is the fog of the shown frame (`currentVisible()`).
#[must_use]
pub fn map_cursor(
    state: &PlayableState,
    fog: &PlayableFogSession,
    visible: &dyn Fn(HexCoord) -> bool,
    hover: HexCoord,
) -> MapCursor {
    let board = Board::new(state, fog.active_seat, visible);
    let Some(selected) = board.own_unit_selected() else {
        return MapCursor::Default;
    };
    let unit = selected.unit;
    let hover_key = (hover.q, hover.r);
    let dist = hex_distance(unit.q, unit.r, hover.q, hover.r);
    let city = state
        .cities
        .iter()
        .find(|c| klucz_of(c.position) == (hover.q, hover.r));
    let enemy_unit = board
        .units
        .iter()
        .any(|u| (u.q, u.r) == hover_key && !board.mine(u));
    let foreign_city = city.is_some_and(|c| c.owner_id != board.me);
    if unit.ruch_left > 0.0 && ((enemy_unit && visible(hover)) || (foreign_city && dist <= 1)) {
        return MapCursor::Sword;
    }
    let reachable = reachable_overlay(state)
        .iter()
        .any(|h| (h.q, h.r) == (hover.q, hover.r));
    if !reachable {
        return MapCursor::Default;
    }
    if city.is_some_and(|c| c.owner_id == board.me) {
        return MapCursor::EnterCity;
    }
    let joins = board
        .units
        .iter()
        .any(|u| (u.q, u.r) == hover_key && board.mine(u) && unit_id(u) != unit_id(unit));
    if joins {
        MapCursor::Merge
    } else {
        MapCursor::Move
    }
}

/// [`map_cursor`] for the picture of `scene` and the engine state under it; a
/// field battle covers the map and has no cursor of its kind (`Default`).
///
/// # Errors
///
/// When the engine lock is poisoned.
pub fn map_cursor_at(
    scene: &SessionScene,
    engine: &std::sync::Mutex<EngineBridge<CivEngineAdapter>>,
    hover: HexCoord,
) -> Result<MapCursor, String> {
    let engine = engine
        .lock()
        .map_err(|_| "engine lock poisoned".to_owned())?;
    let adapter = engine.adapter();
    if super::field_battle::covers_map(adapter.state()) {
        return Ok(MapCursor::Default);
    }
    let visible = |h: HexCoord| hex_visible(scene, h);
    Ok(map_cursor(
        adapter.state(),
        adapter.fog_session(),
        &visible,
        hover,
    ))
}

fn command_order<'a>(command: EngineCommand) -> ClickOrder<'a> {
    ClickOrder::Command(Box::new(command), OnRefusal::Silent)
}

/// A march of a unit; a refusal has the message of `planMarchTo`, if any.
fn march_or_say<'a>(march: March) -> Option<ClickOrder<'a>> {
    match march {
        Ok(command) => Some(ClickOrder::Command(Box::new(command), OnRefusal::March)),
        Err(message) => message.map(ClickOrder::Hint),
    }
}

/// A march whose caller says `instead` when it fails, over the message of
/// `planMarchTo`.
fn march_or<'a>(march: March, instead: Hint) -> ClickOrder<'a> {
    match march {
        Ok(command) => ClickOrder::Command(Box::new(command), OnRefusal::Replace(instead)),
        Err(_) => ClickOrder::Hint(instead),
    }
}

/// The command of a march, or the message of its refusal.
type March = Result<EngineCommand, Option<Hint>>;

/// `clearPlayerUnitSelection()`; nothing selected = nothing to do.
fn deselect(state: &PlayableState) -> Option<EngineCommand> {
    state
        .selected_unit_id
        .map(|_| EngineCommand::ClearSelection)
}

fn position(hex: HexCoord) -> Option<PositionDto> {
    Some(PositionDto::new(
        u16::try_from(hex.q).ok()?,
        u16::try_from(hex.r).ok()?,
    ))
}

/// `handleFoundCityMapClick` (`:16442-16449`): the lit start circle
/// (`isInStartReveal`, `:12886-12895`) is checked here, the terrain by the
/// engine.
fn found_city<'a>(
    state: &PlayableState,
    fog: &PlayableFogSession,
    me: PlayerId,
    hit: HexCoord,
) -> Option<ClickOrder<'a>> {
    let start = fog.player_start_hex_by_owner.get(&me);
    let lit = start_reveal::is_hex_in_start_reveal(
        f64::from(hit.q),
        f64::from(hit.r),
        true,
        start.map(|&(q, r)| (f64::from(q), f64::from(r))),
        fog.start_reveal_radius,
        start_reveal::hex_distance,
    );
    if !lit {
        let reason = refusal_outside_start(state, hit);
        return Some(ClickOrder::Hint(Hint::found_refused(reason)));
    }
    let position = Some(position(hit)?);
    Some(ClickOrder::Command(
        Box::new(EngineCommand::FoundFirstCity { position }),
        OnRefusal::Founding,
    ))
}

/// The reason of `canFoundPlayerCityAt` outside the start circle: the terrain
/// checks of `canFoundCity` come first (`cities.ts:1283-1291`), then the circle
/// (`validateFirstPlayerCityPlacement`). The map is the one the engine checks
/// (`found_first_city`): the state has no mountains. No city stands yet.
fn refusal_outside_start(state: &PlayableState, hit: HexCoord) -> FoundRefusal {
    let terrain = state.start_plan.as_ref().and_then(|plan| {
        let map = session_generated_map(&state.params, plan.map_generator).ok()?;
        let (q, r) = (u32::try_from(hit.q).ok()?, u32::try_from(hit.r).ok()?);
        map.tile(q, r).map(|tile| tile.terrain)
    });
    match terrain {
        Some(terrain) if terrain.is_water() => FoundRefusal::Sea,
        Some(Terrain::Mountains) => FoundRefusal::Mountains,
        _ => FoundRefusal::OutsideStart,
    }
}

/// `unitAttackScore` (`:14436-14438`).
fn attack_score(u: &StosJednostka) -> f64 {
    static MELEE: OnceLock<HashMap<String, f64>> = OnceLock::new();
    #[allow(clippy::cast_precision_loss)]
    let table = MELEE.get_or_init(|| {
        let units = parse_units().unwrap_or_default();
        units
            .into_iter()
            .map(|r| (r.jednostka, r.melee_attack as f64))
            .collect()
    });
    table.get(&u.type_id).copied().unwrap_or(0.0)
}

fn is_civilian(u: &RuchJednostka) -> bool {
    is_civilian_unit(&u.category, u.type_id.as_deref().unwrap_or_default())
}

fn unit_id(u: &RuchJednostka) -> Option<u64> {
    u.id.parse().ok()
}

/// The strongest unit of a stack: `pickStackRepresentative` /
/// `pickStackLeader`.
fn strongest<'a>(stack: &[&'a RuchJednostka]) -> Option<&'a RuchJednostka> {
    let members: Vec<StosJednostka> = stack
        .iter()
        .map(|u| {
            let type_id = u.type_id.as_deref().unwrap_or_default();
            let mut s = StosJednostka::new(&u.id, u.owner_id, type_id, u.q, u.r);
            s.category = u.category.clone();
            s
        })
        .collect();
    let best = pick_stack_representative(&members, &attack_score)?;
    stack.iter().copied().find(|u| u.id == best.id)
}

/// The units as the handler sees them.
struct Board<'a> {
    state: &'a PlayableState,
    me: PlayerId,
    visible: &'a dyn Fn(HexCoord) -> bool,
    units: Vec<RuchJednostka>,
}

/// The board with the selected unit of the player (`playerSel`).
struct Selected<'a> {
    board: &'a Board<'a>,
    unit: &'a RuchJednostka,
}

impl<'a> Board<'a> {
    fn new(state: &'a PlayableState, me: PlayerId, visible: &'a dyn Fn(HexCoord) -> bool) -> Self {
        Self {
            state,
            me,
            visible,
            units: ruch_jednostki_from_state(state),
        }
    }

    fn mine(&self, u: &RuchJednostka) -> bool {
        u64::try_from(u.owner_id) == Ok(self.me.get())
    }

    fn own_unit_selected(&'a self) -> Option<Selected<'a>> {
        let id = self.state.selected_unit_id?;
        let unit = self.units.iter().find(|u| unit_id(u) == Some(id))?;
        self.mine(unit).then_some(Selected { board: self, unit })
    }

    /// `playerIsAtWarWith` (`:13146-13149`; the state has no barbarians).
    fn at_war_with(&self, owner: i64) -> bool {
        let Ok(owner) = u64::try_from(owner) else {
            return true;
        };
        let diplomacy = &self.state.war.diplomacy;
        diplomacy
            .relation(self.me, PlayerId::new(owner))
            .is_some_and(is_relation_at_war)
    }

    /// Own city, nothing selected (`:32606-32636`): the choice between the
    /// city and `visibleStackOnHex`, or at once the panel of an empty city.
    fn city_pick<'s>(&self, city: &'s PlayableCity, hit: HexCoord) -> Option<ClickOrder<'s>> {
        let stack: Vec<&RuchJednostka> = self
            .units
            .iter()
            .filter(|u| (u.q, u.r) == (hit.q, hit.r) && self.mine(u) && !u.in_garnizon)
            .collect();
        if stack.is_empty() {
            return Some(ClickOrder::CityPanel { city });
        }
        Some(ClickOrder::CityPick {
            city,
            unit_id: unit_id(strongest(&stack)?)?,
            unit_ids: stack.into_iter().filter_map(unit_id).collect(),
        })
    }

    /// The unit that attacks the foreign `city` (`isMilitaryAction` of
    /// `resolveEnemyCityClick`, `map-attack-city.ts:106-190`) with the own unit
    /// `selected`; `None` = no attack: the selected unit marches to the
    /// cheapest hex next to the city (`main.ts:32601-32603`). A stack here is
    /// all units of one owner on one hex, none of them embarked.
    fn attacker(
        &self,
        city: &PlayableCity,
        selected: Option<&RuchJednostka>,
    ) -> Option<&RuchJednostka> {
        let (q, r) = klucz_of(city.position);
        let next_to = |u: &RuchJednostka| hex_distance(u.q, u.r, q, r) == 1;
        let fit = |u: &&RuchJednostka| u.ruch_left > 0.0 && !is_civilian(u);
        // `siege_panel`: the first unit of another owner next to a besieged city.
        if self.state.oblegane.contains(&city.id) {
            let mut units = self.units.iter();
            let foreign = |u: &RuchJednostka| u64::try_from(u.owner_id) != Ok(city.owner_id.get());
            let besieger = units.find(|u| next_to(u) && foreign(u));
            if besieger.is_some() {
                return besieger;
            }
        }
        let army: Vec<&RuchJednostka> = match selected {
            Some(unit) if !next_to(unit) => return None,
            Some(unit) => player_stack_at(&self.units, unit),
            None => self
                .units
                .iter()
                .filter(|u| self.mine(u) && next_to(u))
                .collect(),
        };
        let army: Vec<&RuchJednostka> = army.into_iter().filter(fit).collect();
        if let Some(unit) = selected {
            if is_civilian(unit) {
                // `armyLeaderForSelection`: the army of a selected scout attacks.
                return strongest(&army);
            }
            if let Some(own) = army.iter().copied().find(|u| u.id == unit.id) {
                return Some(own);
            }
        }
        // The only one that can (`resolveAttacker`).
        army.first().copied().filter(|_| army.len() == 1)
    }

    /// An attack on a foreign city (`isMilitaryAction`, `:32594-32600`): the
    /// choice needs a war (without one the web asks about it first,
    /// `withPlayerWarConsent`) and a wall (without it the web opens the
    /// pre-battle window or takes the city); neither exists here, so nothing.
    /// The siege of another player is nothing too: in the web it is a panel
    /// whose storm button is off (`siegeMapPanel.ts`, `playerCanStorm`). The
    /// player's own siege has only that panel in the web; its data is not in
    /// the engine, so its storm goes through the same choice.
    fn city_attack<'s>(
        &self,
        city: &'s PlayableCity,
        attacker: &RuchJednostka,
    ) -> Option<ClickOrder<'s>> {
        let owner = i64::try_from(city.owner_id.get()).ok()?;
        let open = self.mine(attacker) && self.at_war_with(owner) && has_wall(self.state, city);
        let attacker = unit_id(attacker)?;
        open.then_some(ClickOrder::CityAttack { city, attacker })
    }

    /// A hex without a city (`:32671-32718`).
    fn open_hex(&self, hit: HexCoord) -> Option<ClickOrder<'static>> {
        let stack: Vec<&RuchJednostka> = self
            .units
            .iter()
            .filter(|u| (u.q, u.r) == (hit.q, hit.r))
            .collect();
        let selected = self.own_unit_selected();
        match (strongest(&stack), selected) {
            (Some(own), Some(sel)) if self.mine(own) => {
                if sel.unit.id != own.id && (sel.unit.q, sel.unit.r) != (own.q, own.r) {
                    return march_or_say(sel.march(hit, None));
                }
                self.select(own).map(command_order)
            }
            (Some(own), None) if self.mine(own) => self.select(own).map(command_order),
            (Some(foreign), Some(sel)) => sel.foreign_unit(hit, foreign),
            // Nothing (valid) selected: a stale selection goes, otherwise the
            // web opens a dialog (`offerForeignUnitInteraction`).
            (Some(_), None) => deselect(self.state).map(command_order),
            (None, sel) => march_or_say(sel?.march(hit, None)),
        }
    }

    fn select(&self, unit: &RuchJednostka) -> Option<EngineCommand> {
        let unit_id = unit_id(unit)?;
        Some(EngineCommand::SelectUnit { unit_id })
    }
}

impl Selected<'_> {
    /// `planMarchTo(destQ, destR, attackUnitId?)` (`:31213-31298`): the
    /// refusals the engine command does not make itself, i.e. a besieging
    /// unit (`:31231-31238`) and a target in the fog (`:31248-31251`).
    fn march(&self, dest: HexCoord, attack_unit_id: Option<u64>) -> March {
        let board = self.board;
        let unit_id = unit_id(self.unit).ok_or(None)?;
        let besieges = &board.state.oblega_city_by_unit;
        if let Some(city) = besieges.get(&UnitId::new(unit_id)) {
            let found = board.state.cities.iter().find(|c| c.id == *city);
            let name = found.map(|c| c.name.as_str());
            return Err(Some(Hint::unit_besieges(name)));
        }
        let foreign_there = board
            .units
            .iter()
            .any(|u| (u.q, u.r) == (dest.q, dest.r) && !board.mine(u));
        if foreign_there && !(board.visible)(dest) {
            return Err(Some(Hint::target_hidden()));
        }
        Ok(EngineCommand::MoveUnit {
            unit_id,
            destination: position(dest).ok_or(None)?,
            attack_unit_id,
        })
    }

    /// Movement left of the whole stack (`planningStackRuchLeft`).
    fn mover(&self) -> RuchJednostka {
        let stack = player_stack_at(&self.board.units, self.unit);
        unit_with_planning_stack_ruch(self.unit, &stack)
    }

    /// A foreign unit on an open hex (`:32683-32706`). Next to a unit which
    /// can move the web opens the pre-battle window, without a war the
    /// declaration of war: neither exists here, so nothing is sent.
    fn foreign_unit(&self, hit: HexCoord, target: &RuchJednostka) -> Option<ClickOrder<'static>> {
        let can_move = self.mover().ruch_left > 0.0;
        if can_move && hex_distance(self.unit.q, self.unit.r, hit.q, hit.r) <= 1 {
            return None;
        }
        if !can_move {
            return Some(ClickOrder::Hint(Hint::no_movement()));
        }
        if !(self.board.visible)(hit) {
            return Some(ClickOrder::Hint(Hint::target_hidden()));
        }
        if !self.board.at_war_with(target.owner_id) {
            return None;
        }
        let march = self.march(hit, unit_id(target));
        Some(march_or(march, Hint::no_route_to_enemy()))
    }

    /// `pickMarchHexAdjacentToCity` (`:13332-13350`).
    fn hex_next_to(&self, city: HexCoord) -> Option<HexCoord> {
        let state = self.board.state;
        let model = PlayableMoveModel::from_state(state);
        let stack: Vec<UnitId> = player_stack_at(&self.board.units, self.unit)
            .into_iter()
            .filter_map(|u| unit_id(u).map(UnitId::new))
            .collect();
        let blocked = occupied_for_move(state, self.unit.owner_id, &stack).blocked;
        let mover = self.mover();
        let mut best: Option<(f64, HexCoord)> = None;
        for (dq, dr) in HEX_NEIGHBORS {
            let (q, r) = (city.q + dq, city.r + dr);
            if model.mapa.get((q, r)).is_none()
                || !can_unit_occupy_city_hex(self.unit.owner_id, q, r, &model.miasta)
            {
                continue;
            }
            let (fq, fr) = (f64::from(q), f64::from(r));
            let path = compute_path(&mover, &model.mapa, fq, fr, &blocked, None);
            let cost = path_cost(&path, &model.mapa, None);
            if !path.is_empty() && !best.is_some_and(|(least, _)| cost >= least) {
                best = Some((cost, HexCoord::new(q, r)));
            }
        }
        best.map(|(_, hex)| hex)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::panic::{catch_unwind, resume_unwind, AssertUnwindSafe};
    use std::slice::from_ref;
    use std::sync::mpsc::{self, Receiver};
    use std::sync::{Arc, Mutex};

    use serde_json::{json, Value};

    use crate::bridge::BridgeResponse;
    use crate::gpu3d::city_panel::CITY_PANEL_EVENT;
    use crate::gpu3d::city_pick::{answer, FromMain, CITY_PICK_EVENT};
    use crate::gpu3d::foreign_city_pick::FOREIGN_CITY_PICK_EVENT;
    use crate::gpu3d::pacing::{FramePlan, LoopCmd, LoopState};
    use crate::gpu3d::runtime::{
        handle_cmd, send_to_main, test_battle, test_draw_is_fresh, test_move_anim,
        test_open_battle, test_reload, test_reload_world, test_scene, test_show_hint, test_to_main,
        test_world, tick_frame, LastEvents, LoopStats, World,
    };
    use crate::gpu3d::state_event::{MainEvent, PRESS_EVENT, STATE_EVENT};
    use crate::gpu3d::surface::SurfacePhase;
    use crate::gpu3d::window_keys::MapKey;
    use crate::gpu3d::{
        parse_input, ways_to_windows, Gpu3dHandle, SurfaceSlot, UI_WINDOW_LABEL, WINDOW_LABEL,
    };

    type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

    /// CSS size of the window; the gestures of `testdata/map-click.json` are
    /// made at its centre.
    const CSS: (f64, f64) = (800.0, 500.0);
    const SCOUT: u64 = 1;
    const WARRIOR: u64 = 2;
    /// Unit and city of owner 30.
    const FOE: u64 = 3;
    const ROME: (i32, i32) = (126, 63);
    const OSTIA: (i32, i32) = (121, 64);

    /// One gesture. The node test `map3dInput.test.mjs` plays `events` as DOM
    /// events on the real `input.js` and checks that it sends `sent`.
    #[derive(serde::Deserialize)]
    struct Gesture {
        name: String,
        dpr: f64,
        sent: Vec<Value>,
    }

    fn battle() -> civ_view_model::BattleViewDto {
        use civ_renderer::battle::field::{BF_COLS, BF_ROWS};
        let tiles = vec![0; usize::try_from(BF_COLS * BF_ROWS).expect("grid")];
        let battle = serde_json::from_value(json!({ "setup": {
            "grid": { "cols": BF_COLS, "rows": BF_ROWS, "tiles": tiles },
            "desertPalette": false, "siege": false, "siegeCiv": "", "deploy": null,
            "playerSide": civ_view_model::BattleSide::Atk, "units": [],
            "fort": { "kind": "none", "towerMaterial": null, "towerRows": [] }
        }}));
        battle.expect("battle")
    }

    fn send(engine: &SharedEngine, cmd: EngineCommand) -> BridgeResponse {
        let mut engine = engine.lock().expect("engine lock");
        let dispatch = engine.handle(BridgeRequest::new("gpu3d-click-test", cmd));
        dispatch.expect("command").response
    }

    fn new_engine() -> SharedEngine {
        Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())))
    }

    /// The default game after the first city: scout and warrior in Rome. Its
    /// deserts (2 movement points) are made plains: the tests below count
    /// hexes, not the generated terrain.
    fn save() -> Value {
        static SAVE: OnceLock<Value> = OnceLock::new();
        let save = SAVE.get_or_init(|| {
            let engine = new_engine();
            let params = Default::default();
            send(&engine, EngineCommand::CreateSession { params });
            send(&engine, EngineCommand::FoundFirstCity { position: None });
            let save = send(&engine, EngineCommand::SaveGame).save_game;
            let mut save: Value = serde_json::from_str(&save.expect("save")).expect("json");
            let tiles = save.pointer_mut("/playable/state/map/tiles");
            for tile in tiles.and_then(Value::as_array_mut).expect("tiles") {
                if tile["terrain"] == json!("Desert") {
                    tile["terrain"] = json!("Plains");
                }
            }
            save
        });
        save.clone()
    }

    /// Puts the units on other hexes of the save.
    fn place(save: &mut Value, units: &[(u64, (i32, i32))]) {
        for list in ["/state/units", "/playable/state/units"] {
            let all = save.pointer_mut(list).and_then(Value::as_array_mut);
            for unit in all.expect("units") {
                for (id, (x, y)) in units {
                    if unit["id"] == json!(id) {
                        unit["position"] = json!({ "x": x, "y": y });
                    }
                }
            }
        }
    }

    fn at_war(save: &mut Value) {
        let path = "/state/war/rustDiplomacyState/relations/1_30/status";
        *save.pointer_mut(path).expect("relation") = json!("wojna");
    }

    fn no_movement(save: &mut Value, id: u64) {
        let units = save.pointer_mut("/playable/state/units");
        for unit in units.and_then(Value::as_array_mut).expect("units") {
            if unit["id"] == json!(id) {
                unit["movement"] = json!(0);
            }
        }
    }

    /// The 3D window without its surface: page payloads go through the
    /// command (`parse_input`, [`Gpu3dHandle::take`]) into the functions of
    /// one iteration of the loop.
    struct Window {
        engine: SharedEngine,
        handle: Gpu3dHandle,
        rx: Receiver<LoopCmd>,
        state: LoopState,
        rig: CameraRig,
        world: World,
        dpr: f64,
        now: f64,
        /// Seconds between two iterations of the loop.
        dt: f64,
        /// Events for `main` no test has read yet: name and payload.
        sent: Vec<(&'static str, Value)>,
        /// Messages of the map no test has read yet.
        hints: Arc<Mutex<Vec<Hint>>>,
    }

    impl Window {
        fn open(engine: SharedEngine, generation: u64, dpr: f64) -> Self {
            let (tx, rx) = mpsc::channel();
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            let size = ((CSS.0 * dpr) as u32, (CSS.1 * dpr) as u32);
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("scene");
            let mut rig = CameraRig::new(size.0, size.1);
            rig.apply(&WindowInput::ScaleFactor { scale: dpr });
            let (w, h) = scene.map_size();
            rig.set_map(w, h, generation);
            rig.set_founding(scene.awaiting_first_city().expect("engine"));
            let mut state = LoopState::new(size.0, size.1);
            state.frame_ready();
            let stats = LoopStats::default();
            let mut world = test_world(scene);
            test_to_main(&mut world, &stats.city_pick);
            let hints = Arc::new(Mutex::new(Vec::new()));
            let shown = Arc::clone(&hints);
            let show = move |hint| shown.lock().expect("hints").push(hint);
            test_show_hint(&mut world, Box::new(show));
            Self {
                engine,
                handle: Gpu3dHandle {
                    tx: Mutex::new(tx),
                    join: Mutex::new(None),
                    stats: Arc::new(Mutex::new(stats)),
                    surface: Mutex::new(SurfaceSlot {
                        phase: SurfacePhase::default(),
                        start: None,
                    }),
                },
                rx,
                state,
                rig,
                world,
                dpr,
                now: 0.0,
                dt: 0.05,
                sent: Vec::new(),
                hints,
            }
        }

        fn load(save: &Value, dpr: f64) -> Self {
            let engine = new_engine();
            let save = save.to_string();
            let generation = send(&engine, EngineCommand::LoadGame { save }).session_generation;
            Self::open(engine, generation.expect("generation"), dpr)
        }

        /// A game with the units of `units` on other hexes.
        fn with(units: &[(u64, (i32, i32))]) -> Self {
            let mut save = save();
            place(&mut save, units);
            Self::load(&save, 1.0)
        }

        fn read<T>(&self, f: impl FnOnce(&PlayableState) -> T) -> T {
            let engine = self.engine.lock().expect("engine lock");
            f(engine.adapter().state())
        }

        fn selected(&self) -> Option<u64> {
            self.read(|s| s.selected_unit_id)
        }

        /// The cursor of the map over `hex` (`resolveMapUnitCursor`).
        fn cursor_on(&self, hex: (i32, i32)) -> MapCursor {
            let scene = test_scene(&self.world);
            map_cursor_at(scene, &self.engine, HexCoord::new(hex.0, hex.1)).expect("cursor")
        }

        fn unit_at(&self, id: u64) -> (i32, i32) {
            self.read(|s| {
                let unit = s.units.iter().find(|u| u.id.get() == id);
                klucz_of(unit.expect("unit").position)
            })
        }

        /// Planned march of a unit: destination and attack target.
        fn plan_of(&self, id: u64) -> Option<((i32, i32), Option<u64>)> {
            self.read(|s| {
                let plan = s.planned_marches.iter().find(|p| p.unit_id.get() == id)?;
                Some((
                    (plan.dest_q, plan.dest_r),
                    plan.attack_unit_id.map(|t| t.get()),
                ))
            })
        }

        /// Selects like the UI does, and shows it.
        fn select(&mut self, unit_id: u64) {
            let r = send(&self.engine, EngineCommand::SelectUnit { unit_id });
            let generation = r.session_generation.expect("generation");
            self.handle.send(LoopCmd::SessionChanged { generation });
            assert!(matches!(self.frame(), FramePlan::Reload { .. }));
            assert_eq!(test_scene(&self.world).selected_unit(), Some(unit_id));
        }

        /// Turns the camera so that the centre of the window shows `hex`.
        fn aim(&mut self, hex: (i32, i32)) {
            for dist in [9.0, 7.0, 12.0, 16.0, 22.0] {
                let (q, r) = hex;
                let dist = Some(dist);
                self.rig.apply(&WindowInput::FocusHex { q, r, dist });
                if self.target() == Some(hex) {
                    return;
                }
            }
            panic!("{hex:?} is not under the cursor: {:?}", self.target());
        }

        /// Looks past the edge of the map.
        fn aim_off_map(&mut self) {
            let (q, r, dist) = (-60, -60, Some(9.0));
            self.rig.apply(&WindowInput::FocusHex { q, r, dist });
            assert_eq!(self.target(), None);
        }

        fn target(&self) -> Option<(i32, i32)> {
            self.target_at(CSS.0 / 2.0)
        }

        /// The hex under the CSS point `x` in the middle row of the window.
        fn target_at(&self, x: f64) -> Option<(i32, i32)> {
            let camera = self.rig.pick_camera().expect("camera");
            let (scene, rect) = (test_scene(&self.world), self.rig.client_rect());
            let hit = map_target(scene, &camera, &rect, x, CSS.1 / 2.0);
            hit.expect("pick").map(|h| (h.q, h.r))
        }

        /// The page sends `payload`; it is for the 3D window only.
        fn page(&self, payload: &Value) {
            let key = MapKey::from_payload(WINDOW_LABEL, payload);
            let input = parse_input(WINDOW_LABEL, payload.clone()).expect("payload");
            let to_main = |_: &str, key| Err(format!("{key:?} went to main"));
            self.handle.take(key, input, to_main).expect("taken");
        }

        /// The page sends the payloads of `name`.
        fn gesture(&mut self, name: &str) {
            let all: Vec<Gesture> =
                serde_json::from_str(include_str!("testdata/map-click.json")).expect("fixture");
            let gesture = all.iter().find(|g| g.name == name && g.dpr == self.dpr);
            for payload in &gesture.expect("gesture").sent {
                self.page(payload);
            }
        }

        /// The commands of one iteration of the loop.
        fn drain(&mut self) {
            while let Ok(cmd) = self.rx.try_recv() {
                let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
                handle_cmd(state, world, rig, &self.engine, cmd, |e| panic!("{e}"));
            }
        }

        /// One iteration of the loop up to the plan of the frame.
        fn tick(&mut self) {
            let dt = self.dt;
            self.now += dt;
            self.drain();
            let (world, rig, state) = (&mut self.world, &mut self.rig, &mut self.state);
            tick_frame(state, world, rig, (dt, self.now), true, &mut |e| {
                panic!("{e}")
            });
        }

        /// One iteration of the loop.
        fn frame(&mut self) -> FramePlan {
            self.tick();
            let plan = self.state.plan();
            if let FramePlan::Reload { generation } = plan {
                let (world, rig) = (&mut self.world, &mut self.rig);
                test_reload_world(world, rig, &self.engine, generation, self.now);
            }
            self.state.frame_ready();
            assert!(test_draw_is_fresh(&self.world), "the next frame is stale");
            assert_eq!(
                test_scene(&self.world).selected_unit(),
                self.selected(),
                "the frame shows the selection of the engine"
            );
            plan
        }

        /// A click on `hex` and the frame after it.
        fn click(&mut self, hex: (i32, i32)) -> FramePlan {
            self.aim(hex);
            self.state.frame_ready();
            self.gesture("click");
            self.frame()
        }

        /// The unread events `name` which the loop sends to `main`.
        fn sent(&mut self, name: &str) -> Vec<Value> {
            for event in test_to_main(&mut self.world, &self.handle.stats().city_pick) {
                let payload = serde_json::to_value(&event).expect("event");
                self.sent.push((event.name(), payload));
            }
            let all = std::mem::take(&mut self.sent);
            let (wanted, rest) = all.into_iter().partition(|(n, _)| *n == name);
            self.sent = rest;
            wanted.into_iter().map(|(_, payload)| payload).collect()
        }

        /// The messages the loop has shown since the last call.
        fn hints(&mut self) -> Vec<Hint> {
            self.sent("");
            std::mem::take(&mut *self.hints.lock().expect("hints"))
        }

        /// The click on `hex` leaves the state as it was and says `want`.
        fn says(&mut self, hex: (i32, i32), want: &[Hint], what: &str) {
            self.hints();
            self.refuses(hex, what);
            assert_eq!(self.hints(), want, "{what}");
        }

        /// The questions "city or unit?".
        fn events(&mut self) -> Vec<Value> {
            self.sent(CITY_PICK_EVENT)
        }

        /// The choice "information or diplomacy?" that the last click
        /// opened, answered with the cancel button of its window; `None` = none opened.
        fn close_foreign_pick(&mut self) -> Option<Value> {
            let opened = self.sent(FOREIGN_CITY_PICK_EVENT).pop()?;
            let id = opened["pick"]["id"].clone();
            let cancel = json!({ "kind": "cityPickClosed", "id": id, "focusMap": true });
            self.answer(&cancel);
            Some(opened)
        }

        /// The events about a changed game.
        fn state_events(&mut self) -> Vec<Value> {
            self.sent(STATE_EVENT)
        }

        /// `main` answers through the command; the window that comes to front.
        fn answer(&self, payload: &Value) -> Option<&'static str> {
            assert_eq!(FromMain::from_payload(WINDOW_LABEL, payload), None);
            assert!(parse_input(WINDOW_LABEL, payload.clone()).is_err());
            let from_main = FromMain::from_payload(UI_WINDOW_LABEL, payload);
            answer(&self.handle.stats().city_pick, from_main.expect("answer"))
        }

        fn gliding(&self) -> bool {
            test_move_anim(&self.world).is_some()
        }

        fn end_glide(&mut self) {
            for _ in 0..200 {
                if !self.gliding() {
                    return;
                }
                self.frame();
            }
            panic!("the glide never ends");
        }

        /// The same in a window that draws nothing.
        fn end_glide_without_frames(&mut self) {
            for _ in 0..200 {
                if !self.gliding() {
                    return;
                }
                self.tick();
                assert_eq!(self.state.plan(), FramePlan::Idle);
            }
            panic!("the glide never ends");
        }

        /// The click changed nothing: same game, no reload, no glide.
        fn refuses(&mut self, hex: (i32, i32), what: &str) {
            let before = self.read(PlayableState::clone);
            self.state_events();
            let plan = self.click(hex);
            assert_eq!(self.state_events(), [] as [Value; 0], "{what}");
            let after = self.read(PlayableState::clone);
            assert!(before == after, "{what}: the state changed");
            assert_eq!(plan, FramePlan::Present, "{what}");
            assert!(!self.gliding(), "{what}");
        }
    }

    fn reloaded(plan: FramePlan) -> bool {
        matches!(plan, FramePlan::Reload { .. })
    }

    /// `DRAG_THRESHOLD` in CSS pixels at two display scales, the other mouse
    /// buttons, a release without a press and a cancelled press.
    #[test]
    fn only_a_left_click_below_the_drag_threshold_selects() {
        let a = (128, 60);
        let mut save = save();
        place(&mut save, &[(SCOUT, a), (WARRIOR, a)]);
        for dpr in [1.0, 1.5] {
            let mut w = Window::load(&save, dpr);
            w.aim(a);
            for gesture in ["drag", "right", "middle", "release", "cancel"] {
                w.gesture(gesture);
                w.frame();
                assert_eq!(w.selected(), None, "{gesture} @{dpr}");
                // The release also ends the drag of the camera.
                let camera = w.rig.focus_state();
                // Away from the screen edge, which pans the map by itself.
                for x in [60.0, 90.0, 300.0] {
                    w.page(&json!({ "kind": "mouseMove", "x": x, "y": 60.0 }));
                }
                w.frame();
                assert_eq!(w.rig.focus_state(), camera, "{gesture} @{dpr}");
            }
            w.aim(a);
            w.gesture("below");
            assert!(reloaded(w.frame()));
            assert_eq!(w.selected(), Some(WARRIOR), "below @{dpr}");
        }
    }

    /// `testdata/mouse-buttons.json`, recorded in Chromium with the listeners
    /// of the web map (the header of `gen-mouse-buttons.cjs`): what is a click
    /// and what a drag when several buttons are held in any order.
    #[test]
    fn several_buttons_click_like_in_the_web() {
        #[derive(serde::Deserialize)]
        struct Step {
            #[serde(rename = "do")]
            what: String,
            sent: Vec<Value>,
            #[serde(default)]
            clicks: Vec<(f64, f64, bool)>,
        }
        #[derive(serde::Deserialize)]
        struct Case {
            name: String,
            steps: Vec<Step>,
        }
        let cases: Vec<Case> =
            serde_json::from_str(include_str!("testdata/mouse-buttons.json")).expect("fixture");
        let (mut clicks, mut drags) = (0, 0);
        for case in cases {
            let rig = CameraRig::new(1280, 800);
            let mut tracker = ClickTracker::default();
            let mut covered = false;
            for (i, step) in case.steps.iter().enumerate() {
                let what = format!("{} {i}: {}", case.name, step.what);
                match step.what.as_str() {
                    "battle" => covered = true,
                    "map" => covered = false,
                    _ => {}
                }
                let mut got = Vec::new();
                for sent in &step.sent {
                    let input = parse_input(WINDOW_LABEL, sent.clone()).expect("payload");
                    for input in input.expand() {
                        let mouse = tracker.on_input(&input, &rig, covered);
                        if let Some(MapMouse::Release(MapClick { x, y, drag })) = mouse {
                            got.push((x, y, drag));
                        }
                    }
                }
                assert_eq!(got, step.clicks, "{what}");
                assert!(got.len() <= 1, "{what}: one release, one click");
                clicks += got.iter().filter(|c| !c.2).count();
                drags += got.iter().filter(|c| c.2).count();
            }
        }
        assert!(clicks > 40 && drags > 20, "{clicks} {drags}");
    }

    /// The left button released while the right one is held selects once; the
    /// rest of the gesture gives no order and does not move the map.
    #[test]
    fn a_left_release_beside_a_held_button_is_one_click() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.aim(a);
        let camera = w.rig.focus_state();
        let at = |kind: &str, button: i32| json!({ "kind": kind, "button": button, "x": CSS.0 / 2.0, "y": CSS.1 / 2.0 });
        w.page(&at("mouseDown", 0));
        w.page(&at("buttonDown", 2));
        w.frame();
        assert_eq!(w.selected(), None);
        w.state_events();
        w.page(&at("buttonUp", 0));
        assert!(reloaded(w.frame()));
        assert_eq!(w.selected(), Some(WARRIOR));
        assert_eq!(w.state_events().len(), 1);
        // Away from the screen edge, which pans the map by itself.
        w.page(&json!({ "kind": "mouseMove", "x": 60.0, "y": 60.0 }));
        w.page(&json!({ "kind": "mouseMove", "x": 90.0, "y": 60.0 }));
        // The right release drops the selection (web `mouseup` of button 2, `main.ts:32354-32357`); the camera stays.
        w.page(&at("mouseRelease", 2));
        w.frame();
        assert_eq!(w.selected(), None);
        assert_eq!(w.state_events().len(), 1);
        assert_eq!(w.rig.focus_state(), camera);
        // A cancelled press leaves nothing for a later release.
        w.page(&at("mouseDown", 2));
        w.page(&at("buttonDown", 0));
        w.page(&json!({ "kind": "mouseUp" }));
        w.page(&at("buttonUp", 0));
        w.frame();
        assert_eq!(w.state_events(), [] as [Value; 0]);
    }

    /// The right button released on the map drops the selection, also with no press before it on the map: the web
    /// `mouseup` of button 2 calls `dismissPlayerUnitSelectionIfAny` (`main.ts:32354-32357`). The release comes as
    /// `pointerup` from `input.js`, and a release under a battle is not the map's.
    #[test]
    fn a_right_release_drops_the_selection() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.aim(a);
        let at = |kind: &str, button: i32| json!({ "kind": kind, "button": button, "x": CSS.0 / 2.0, "y": CSS.1 / 2.0 });
        w.page(&at("mouseDown", 0));
        w.page(&at("mouseRelease", 0));
        assert!(reloaded(w.frame()));
        assert_eq!(w.selected(), Some(WARRIOR));
        w.state_events();
        w.page(&at("mouseRelease", 2));
        w.frame();
        assert_eq!(w.selected(), None);
        assert_eq!(w.state_events().len(), 1);
        // With nothing selected the right release changes nothing.
        w.page(&at("mouseRelease", 2));
        w.frame();
        assert_eq!(w.selected(), None);
        assert_eq!(w.state_events(), [] as [Value; 0]);
    }

    /// The representative of a stack is its strongest fighter, also when
    /// another unit of the stack is selected; the selection is shown by the
    /// next frame and the camera stays.
    #[test]
    fn click_on_an_own_stack_selects_its_representative() {
        let a = (128, 60);
        let mut w = Window::with(&[(SCOUT, a), (WARRIOR, a)]);
        w.aim(a);
        let camera = w.rig.focus_state();
        assert!(reloaded(w.click(a)));
        assert_eq!(w.selected(), Some(WARRIOR));
        assert_eq!(w.rig.focus_state(), camera, "selecting moves no camera");
        let frame = test_scene(&w.world).last_frame().expect("frame");
        let ring = frame.overlays.selection.as_ref().expect("ring").hex;
        assert_eq!((ring.q, ring.r), a);
        w.select(SCOUT);
        w.click(a);
        assert_eq!(w.selected(), Some(WARRIOR), "same hex: the representative");
        w.click(a);
        assert_eq!(w.selected(), Some(WARRIOR), "again: still selected");
        assert_eq!(w.unit_at(WARRIOR), a);
    }

    /// Off the map the selection goes; an empty hex with nothing selected
    /// does nothing.
    #[test]
    fn click_off_the_map_clears_the_selection() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.refuses((130, 58), "nothing selected");
        w.select(WARRIOR);
        w.aim_off_map();
        w.gesture("click");
        assert!(reloaded(w.frame()));
        assert_eq!(w.selected(), None);
        w.gesture("click");
        assert_eq!(w.frame(), FramePlan::Present, "nothing left to clear");
    }

    /// The march: one order, one glide, one camera jump to the hex the unit
    /// leaves; clicks during the glide are lost, the one after it works.
    #[test]
    fn click_on_a_hex_marches_once_and_waits_for_the_glide() {
        let (a, b, c) = ((128, 60), (130, 60), (130, 58));
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.select(WARRIOR);
        w.aim(b);
        // Two clicks before the next frame: the second comes "during" the move.
        w.gesture("click");
        w.drain();
        let ordered = w.unit_at(WARRIOR);
        w.aim(c);
        w.gesture("click");
        assert!(reloaded(w.frame()));
        assert_eq!((ordered, w.unit_at(WARRIOR)), (b, b), "one order only");
        assert_eq!(w.plan_of(WARRIOR), None);
        assert!(w.gliding(), "the unit glides");
        let mut want = w.rig.clone();
        want.focus_hex(a.0, a.1, None);
        let camera = w.rig.focus_state();
        assert_eq!(camera, want.focus_state(), "the camera jumps to the start");
        w.gesture("click");
        w.frame();
        assert!(w.gliding(), "a click does not stop the glide");
        w.end_glide();
        assert_eq!(w.rig.focus_state(), camera, "one jump");
        assert_eq!((w.unit_at(WARRIOR), w.selected()), (b, Some(WARRIOR)));
        // No movement left: the next order is only planned, like in the web.
        assert!(reloaded(w.click(c)));
        assert_eq!(w.unit_at(WARRIOR), b);
        assert_eq!(w.plan_of(WARRIOR), Some((c, None)));
        assert!(!w.gliding());
        // It blocks no click.
        w.click((131, 60));
        assert_eq!(w.plan_of(WARRIOR), Some(((131, 60), None)));
    }

    /// Two clicks waiting for the same slow frame: select, then march.
    #[test]
    fn queued_clicks_see_the_state_of_the_click_before() {
        let (a, b) = ((128, 60), (129, 60));
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.aim(a);
        w.gesture("click");
        w.drain();
        w.aim(b);
        w.gesture("click");
        assert!(reloaded(w.frame()));
        assert_eq!((w.selected(), w.unit_at(WARRIOR)), (Some(WARRIOR), b));
    }

    /// Another own stack and the own city are march targets while a unit is
    /// selected. With nothing selected the city opens a panel in the web.
    #[test]
    fn click_on_an_own_stack_or_city_marches_the_selected_unit() {
        let (a, b) = ((128, 60), (129, 60));
        let mut w = Window::with(&[(SCOUT, a), (WARRIOR, b)]);
        w.refuses(ROME, "own city, nothing selected");
        w.select(WARRIOR);
        assert!(reloaded(w.click(a)));
        assert_eq!((w.unit_at(WARRIOR), w.selected()), (a, Some(WARRIOR)));
        let near = (127, 62);
        let mut w = Window::with(&[(WARRIOR, near)]);
        w.select(WARRIOR);
        assert!(reloaded(w.click(ROME)));
        assert_eq!(w.unit_at(WARRIOR), ROME);
    }

    /// Foreign unit: a march with an attack only at war, in sight, not next
    /// to the unit and with movement left. The other cases open a web dialog
    /// or show a hint.
    #[test]
    fn click_on_a_foreign_unit_orders_a_march_with_attack() {
        let (a, foe) = ((128, 60), (131, 60));
        let units = [(WARRIOR, a), (SCOUT, a), (FOE, foe)];
        let mut war = save();
        place(&mut war, &units);
        at_war(&mut war);
        let mut w = Window::load(&war, 1.0);
        w.refuses(foe, "nothing selected");
        w.select(WARRIOR);
        assert!(reloaded(w.click(foe)));
        assert_eq!(w.unit_at(WARRIOR), (130, 60), "next to the target");
        // Web `tryLaunchMarchAttack` (`main.ts:31132-31143` @ `07d2fbd72`): the segment ends next to the
        // target, so the plan is cleared (`clearPlannedMarch(id, true)`) and the battle window opens at once.
        assert_eq!(w.plan_of(WARRIOR), None, "plan consumed by the attack");
        assert!(w.read(|s| s.field_battle.is_some()), "with the attack");

        place(&mut war, &[(WARRIOR, (130, 60))]);
        let mut w = Window::load(&war, 1.0);
        w.select(WARRIOR);
        w.refuses(foe, "next to the unit");
        place(&mut war, &[(WARRIOR, a)]);

        let mut w = Window::with(&units);
        w.select(WARRIOR);
        w.refuses(foe, "no war");

        let mut tired = war.clone();
        no_movement(&mut tired, WARRIOR);
        let mut w = Window::load(&tired, 1.0);
        w.select(WARRIOR);
        w.refuses(foe, "no movement");

        let hidden = (139, 58);
        place(&mut war, &[(FOE, hidden)]);
        let mut w = Window::load(&war, 1.0);
        w.select(WARRIOR);
        assert!(!hex_visible(test_scene(&w.world), HexCoord::new(139, 58)));
        w.refuses(hidden, "target in the fog");
    }

    /// Foreign city: from afar a march to the cheapest hex next to it, next
    /// to it an attack (a web window, so nothing), for a scout alone a march.
    #[test]
    fn click_on_a_foreign_city_marches_next_to_it() {
        let dist = |a: (i32, i32), b: (i32, i32)| hex_distance(a.0, a.1, b.0, b.1);
        let far = (124, 64);
        let mut w = Window::with(&[(WARRIOR, far)]);
        w.refuses(OSTIA, "nothing selected");
        // The click opened the choice of the foreign city: its window
        // answers first, and the map takes the next click again.
        assert!(w.close_foreign_pick().is_some());
        w.select(WARRIOR);
        assert!(hex_visible(test_scene(&w.world), HexCoord::new(121, 64)));
        assert!(reloaded(w.click(OSTIA)));
        let dest = w.plan_of(WARRIOR).map_or(w.unit_at(WARRIOR), |p| p.0);
        assert_eq!(dist(dest, OSTIA), 1, "{dest:?}");
        assert!(dist(w.unit_at(WARRIOR), OSTIA) < dist(far, OSTIA));
        assert_eq!(w.selected(), Some(WARRIOR));

        let next = (122, 64);
        for (units, selected, attack) in [
            (vec![(WARRIOR, next)], WARRIOR, true),
            (vec![(SCOUT, next), (WARRIOR, next)], SCOUT, true),
            (vec![(SCOUT, next)], SCOUT, false),
        ] {
            let mut w = Window::with(&units);
            w.select(selected);
            if attack {
                w.refuses(OSTIA, "attack");
            } else {
                assert!(reloaded(w.click(OSTIA)));
                assert_ne!(w.unit_at(SCOUT), next);
                assert_eq!(dist(w.unit_at(SCOUT), OSTIA), 1);
            }
        }
        // A city out of sight: a hint only.
        let mut w = Window::with(&[(WARRIOR, (130, 58))]);
        let city = (117, 69);
        assert!(w.read(|s| s.cities.iter().any(|c| klucz_of(c.position) == city)));
        assert!(!hex_visible(test_scene(&w.world), HexCoord::new(117, 69)));
        w.select(WARRIOR);
        w.refuses(city, "city in the fog");
    }

    /// Visible foreign city, nothing selected: the choice "information or
    /// diplomacy?" opens with the city and the civilization of its owner
    /// (`offerForeignCityInteraction`, `main.ts:32613-32623`); the state does
    /// not change and the map takes no click until the choice is answered.
    /// With a unit selected the click does not open it.
    #[test]
    fn click_on_a_visible_foreign_city_without_selection_offers_the_choice() {
        let mut w = Window::with(&[(WARRIOR, (124, 64))]);
        assert!(hex_visible(
            test_scene(&w.world),
            HexCoord::new(OSTIA.0, OSTIA.1)
        ));
        let name = city_name(&w, OSTIA);
        w.refuses(OSTIA, "a visible foreign city, nothing selected");
        let opened = w.close_foreign_pick().expect("the choice opens");
        assert_eq!(opened["kind"], "open");
        assert_eq!(opened["pick"]["cityName"], name);
        assert_eq!(opened["pick"]["diplomacyAvailable"], true);
        assert_eq!(opened["pick"]["id"], 1);
        assert!(!opened["pick"]["civName"]
            .as_str()
            .unwrap_or_default()
            .is_empty());

        // With a unit selected the click does not open the choice.
        let mut w = Window::with(&[(WARRIOR, (124, 64))]);
        w.select(WARRIOR);
        assert!(reloaded(w.click(OSTIA)), "selected: the march, as before");
        assert_eq!(w.close_foreign_pick(), None);
    }

    /// The first city: a click in the lit circle founds it, and so does the
    /// end of a drag (`placementClick`, `main.ts:32364-32365`). Outside the
    /// circle, off the map and on the sea (refused by the engine) nothing
    /// happens and the next click works.
    #[test]
    fn click_founds_the_first_city_in_the_start_circle() {
        let engine = new_engine();
        let params = Default::default();
        send(&engine, EngineCommand::CreateSession { params });
        let save = send(&engine, EngineCommand::SaveGame).save_game;
        let mut save: Value = serde_json::from_str(&save.expect("save")).expect("json");
        // A start next to the sea.
        let start = "/playable/state/startPlan/playerStartHex";
        *save.pointer_mut(start).expect("plan") = json!({ "x": 119, "y": 60 });
        let own_cities = |w: &Window| {
            w.read(|s| {
                let own = s.cities.iter().filter(|c| c.owner_id == PlayerId::new(1));
                own.map(|c| klucz_of(c.position)).collect::<Vec<_>>()
            })
        };
        for (gesture, hex) in [("click", (121, 58)), ("drag", (120, 61))] {
            let mut w = Window::load(&save, 1.0);
            w.refuses((128, 60), "outside the start circle");
            w.refuses((117, 58), "sea");
            w.aim_off_map();
            w.gesture("click");
            assert_eq!(w.frame(), FramePlan::Present, "off the map");
            assert_eq!(own_cities(&w), []);
            w.aim(hex);
            let camera = w.rig.focus_state();
            w.gesture(gesture);
            w.drain();
            assert_eq!(own_cities(&w), [hex], "{gesture}");
            // The second click of a double click founds no other city.
            w.gesture("click");
            assert!(reloaded(w.frame()));
            assert_eq!(own_cities(&w), [hex], "{gesture}: one city");
            let frame = test_scene(&w.world).last_frame().expect("frame");
            assert!(frame.units.iter().any(|u| (u.hex.q, u.hex.r) == hex));
            assert_eq!(w.rig.focus_state(), camera, "no camera jump");
        }
    }

    /// While the first city is placed a long drag only points at the hex of
    /// its release and the map stands still (`blockPointerAt`,
    /// `main.ts:2201-2204`); wheel and keys work. With the city founded, by
    /// the click or by the UI, a drag pans the map and founds nothing.
    #[test]
    fn long_drag_before_the_first_city_founds_it_and_moves_no_map() {
        let own_city = |w: &Window| {
            w.read(|s| {
                let own = s.cities.iter().filter(|c| c.owner_id == PlayerId::new(1));
                own.map(|c| klucz_of(c.position)).collect::<Vec<_>>()
            })
        };
        let new_game = |dpr| {
            let engine = new_engine();
            let params = Default::default();
            let r = send(&engine, EngineCommand::CreateSession { params });
            let generation = r.session_generation.expect("generation");
            // The reload that shows a new game sets the camera up.
            let mut w = Window::open(engine, generation, dpr);
            w.rig.set_founding(false);
            w.handle.send(LoopCmd::SessionChanged { generation });
            assert!(reloaded(w.frame()));
            w
        };
        for dpr in [1.0, 1.5] {
            let mut w = new_game(dpr);
            w.aim(ROME);
            let camera = w.rig.focus_state();
            w.page(&json!({ "kind": "wheel", "x": 400, "y": 250, "deltaY": 100 }));
            w.frame();
            assert_ne!(w.rig.focus_state(), camera, "the wheel zooms @{dpr}");
            let camera = w.rig.focus_state();
            for key in ["keyDown", "keyUp"] {
                w.page(&json!({ "kind": key, "key": "d" }));
                w.drain();
                w.rig.tick(0.05);
            }
            assert_ne!(w.rig.focus_state(), camera, "the key pans @{dpr}");

            w.aim(ROME);
            let camera = w.rig.focus_state();
            let released_on = w.target_at(500.0).expect("on the map");
            assert_ne!(released_on, ROME, "the drag ends on another hex");
            w.gesture("long drag");
            w.drain();
            assert_eq!(w.rig.focus_state(), camera, "the map stands @{dpr}");
            assert_eq!(own_city(&w), [released_on], "@{dpr}");
            // The next drag comes before the reload.
            w.gesture("long drag");
            w.drain();
            assert_ne!(w.rig.focus_state(), camera, "the drag pans @{dpr}");
            assert!(reloaded(w.frame()));
            let camera = w.rig.focus_state();
            w.gesture("long drag");
            assert_eq!(w.frame(), FramePlan::Redraw, "no command @{dpr}");
            assert_ne!(w.rig.focus_state(), camera, "after the reload @{dpr}");
            assert_eq!(own_city(&w), [released_on], "one city @{dpr}");
        }
        // The city is founded with the button of the UI.
        let mut w = new_game(1.0);
        let r = send(&w.engine, EngineCommand::FoundFirstCity { position: None });
        let generation = r.session_generation.expect("generation");
        w.handle.send(LoopCmd::SessionChanged { generation });
        assert!(reloaded(w.frame()));
        let camera = w.rig.focus_state();
        w.gesture("long drag");
        w.frame();
        assert_ne!(w.rig.focus_state(), camera, "founded by the UI");
        assert_eq!(own_city(&w), [ROME]);
    }

    /// An order the engine refuses (no route over the sea) keeps the game,
    /// the selection and the window as they were.
    #[test]
    fn refused_order_keeps_the_selection_and_the_window_alive() {
        let (a, b) = ((128, 60), (129, 60));
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.select(WARRIOR);
        w.refuses((57, 56), "no route");
        assert_eq!(w.selected(), Some(WARRIOR));
        assert!(reloaded(w.click(b)));
        assert_eq!(w.unit_at(WARRIOR), b, "the next order works");
    }

    /// The open city panel (`main.ts:32390`, `:32424-32443`), a unit that
    /// besieges (`:31231-31238`) and a picture of a replaced game.
    #[test]
    fn click_is_blocked_by_the_panel_a_siege_and_a_new_game() {
        let (a, b) = ((128, 60), (129, 60));
        let mut save = save();
        place(&mut save, &[(WARRIOR, a)]);
        let mut w = Window::load(&save, 1.0);
        w.rig.apply(&WindowInput::SaveFocus);
        w.refuses(a, "city panel open");
        w.rig.apply(&WindowInput::RestoreFocus);
        w.click(a);
        assert_eq!(w.selected(), Some(WARRIOR), "the panel is closed");
        // Another game starts, the window still shows the old one.
        let save_text = save.to_string();
        send(&w.engine, EngineCommand::LoadGame { save: save_text });
        w.aim(a);
        w.gesture("click");
        w.drain();
        assert_eq!(w.selected(), None, "a click on the old picture");

        *save.pointer_mut("/playable/state").expect("state") = {
            let mut state = save["playable"]["state"].clone();
            state["oblegaCityByUnit"] = json!({ "2": 2 });
            state
        };
        let mut w = Window::load(&save, 1.0);
        assert_eq!(w.read(|s| s.oblega_city_by_unit.len()), 1);
        w.select(WARRIOR);
        w.refuses(b, "the unit besieges a city");
    }

    /// A battle over the map takes the press, the release or both; its camera
    /// still follows the keys, not the click.
    #[test]
    fn click_under_a_battle_never_reaches_the_map() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.aim(a);
        let generation = test_scene(&w.world).generation();
        for (before, during, after) in [
            ("", "click", ""),
            ("press", "release", ""),
            ("", "press", "release"),
        ] {
            let step = |w: &mut Window, gesture: &str| {
                if !gesture.is_empty() {
                    w.gesture(gesture);
                    w.drain();
                }
            };
            step(&mut w, before);
            test_open_battle(&mut w.world, &battle());
            w.tick();
            let camera = |w: &mut Window| *test_battle(&mut w.world).camera().expect("battle");
            let start = camera(&mut w);
            step(&mut w, during);
            w.tick();
            assert!(camera(&mut w) == start, "{during}: the click moves nothing");
            for key in ["keyDown", "keyUp"] {
                w.page(&json!({ "kind": key, "key": "w" }));
                w.tick();
            }
            assert!(camera(&mut w).target != start.target, "W pans the battle");
            // The reload finds no battle in the engine and closes it.
            w.handle.send(LoopCmd::SessionChanged { generation });
            assert!(reloaded(w.frame()));
            step(&mut w, after);
            assert_eq!(w.selected(), None, "{before}/{during}/{after}");
        }
        w.gesture("click");
        w.frame();
        assert_eq!(w.selected(), Some(WARRIOR), "after the battle");
    }

    /// `testdata/city-pick.json`: the node test `cityPick.test.mjs` gives
    /// `open` to the real `main.ts` and checks that it answers `shown` and
    /// `closed`.
    fn city_pick_fixture() -> Value {
        serde_json::from_str(include_str!("testdata/city-pick.json")).expect("fixture")
    }

    /// The cursor over a reachable hex is a move; nothing selected or a hex out
    /// of reach gives the default cursor.
    #[test]
    fn map_cursor_is_a_move_on_a_reachable_hex_and_default_otherwise() {
        let (a, b) = ((128, 60), (130, 60));
        let mut w = Window::with(&[(WARRIOR, a)]);
        assert_eq!(w.cursor_on(b), MapCursor::Default, "nothing selected");
        w.select(WARRIOR);
        assert_eq!(w.cursor_on(b), MapCursor::Move);
        assert_eq!(w.cursor_on((140, 40)), MapCursor::Default, "out of reach");
    }

    /// An own army on a reachable hex gives the merge cursor.
    #[test]
    fn map_cursor_joins_an_own_army_on_a_reachable_hex() {
        let (a, b) = ((128, 60), (130, 60));
        let mut w = Window::with(&[(WARRIOR, a), (SCOUT, b)]);
        w.select(WARRIOR);
        assert_eq!(w.cursor_on(b), MapCursor::Merge);
    }

    /// A visible foreign unit in reach of the selected unit, and a foreign city
    /// next to it, give the sword cursor (web `resolveMapUnitCursor`: no war
    /// state is asked for). Without movement left there is no sword.
    #[test]
    fn map_cursor_is_a_sword_on_a_visible_foe_and_a_foreign_city_next_to_the_unit() {
        let (a, foe) = ((128, 60), (131, 60));
        let mut w = Window::with(&[(WARRIOR, a), (FOE, foe)]);
        w.select(WARRIOR);
        assert!(hex_visible(test_scene(&w.world), HexCoord::new(131, 60)));
        assert_eq!(w.cursor_on(foe), MapCursor::Sword, "a visible foe");

        let mut w = Window::with(&[(WARRIOR, (122, 64))]);
        w.select(WARRIOR);
        assert_eq!(
            w.cursor_on(OSTIA),
            MapCursor::Sword,
            "a foreign city next to it"
        );

        let mut tired = save();
        place(&mut tired, &[(WARRIOR, a), (FOE, foe)]);
        no_movement(&mut tired, WARRIOR);
        let mut w = Window::load(&tired, 1.0);
        w.select(WARRIOR);
        assert_eq!(w.cursor_on(foe), MapCursor::Default, "no movement left");
    }

    /// An own city in reach of the selected unit gives the enter cursor, also
    /// where another own unit stands (`resolveMapUnitCursor`: city before merge).
    #[test]
    fn map_cursor_enters_an_own_city_in_reach() {
        let mut w = Window::with(&[(WARRIOR, (127, 63))]);
        w.select(WARRIOR);
        assert_eq!(w.cursor_on(ROME), MapCursor::EnterCity);
    }

    /// The first thing a player does: found the capital by a click and click
    /// it again. The units of the start stand in it and nothing is selected.
    /// The choice of the unit selects it, the next click marches.
    #[test]
    fn click_on_the_new_capital_offers_the_starting_units() {
        let want = city_pick_fixture();
        for dpr in [1.0, 1.5] {
            let engine = new_engine();
            let params = Default::default();
            let r = send(&engine, EngineCommand::CreateSession { params });
            let generation = r.session_generation.expect("generation");
            let mut w = Window::open(engine, generation, dpr);
            assert!(reloaded(w.click(ROME)));
            assert_eq!(w.events(), [] as [Value; 0], "founding");
            let before = w.read(PlayableState::clone);
            assert_eq!(w.click(ROME), FramePlan::Present, "@{dpr}");
            // The number of the session is the only value of the test run.
            let mut open = want["open"].clone();
            open["pick"]["sessionGeneration"] = json!(generation);
            assert_eq!(w.events(), [open], "@{dpr}");
            assert!(before == w.read(PlayableState::clone), "only a question");

            assert_eq!(w.answer(&want["shown"]), Some(UI_WINDOW_LABEL));
            assert_eq!(w.answer(&want["closed"]), Some(WINDOW_LABEL));
            let unit = want["open"]["pick"]["unitId"].as_u64().expect("unit");
            w.select(unit);
            // A desert next to the city: both movement points of the warrior.
            let b = (127, 62);
            assert!(reloaded(w.click(b)));
            assert_eq!((w.unit_at(unit), w.selected()), (b, Some(unit)));
            assert_eq!(w.events(), [] as [Value; 0]);
        }
    }

    /// The values are those of the whole stack in the engine at the moment
    /// of the click, not of the shown frame.
    #[test]
    fn city_pick_carries_the_values_of_the_stack() {
        let mut save = save();
        no_movement(&mut save, WARRIOR);
        *save
            .pointer_mut("/playable/state/cities/0/population")
            .expect("population") = json!(4);
        save["playable"]["state"]["economy"]["units"]["2"]["hp"] = json!(1.0);
        let mut w = Window::load(&save, 1.0);
        let pick = |w: &mut Window| {
            w.click(ROME);
            let events = w.events();
            assert_eq!(events.len(), 1, "{events:?}");
            events[0]["pick"].clone()
        };
        let got = pick(&mut w);
        let frame = test_scene(&w.world).last_frame().expect("frame");
        let max = |id: u64| {
            let unit = frame.units.iter().find(|u| u.id.get() == id);
            unit.and_then(|u| u.hp_max).expect("hp")
        };
        let hp = (max(SCOUT) + 1.0) / (max(SCOUT) + max(WARRIOR)) * 100.0;
        assert_eq!(got["unitHealthPercent"], json!(hp));
        // Without the maximum of one unit there is no percent, not a guess.
        let mut frame = frame.clone();
        let city = w.read(|s| s.cities[0].clone());
        let percent = |frame: &_| {
            let pick = CityPick::new((1, 1), &city, vec![SCOUT, WARRIOR], WARRIOR, frame);
            pick.expect("pick").unit_health_percent
        };
        assert_eq!(percent(&frame), Some(hp));
        let unit = frame.units.iter_mut().find(|u| u.id.get() == SCOUT);
        unit.expect("scout").hp_max = None;
        assert_eq!(percent(&frame), None);
        assert_eq!(got["cityPopulation"], 4);
        assert_eq!(
            (&got["unitId"], &got["unitIds"]),
            (&json!(2), &json!([1, 2]))
        );
        let ruch = |id: u64| w.read(|s| s.units[usize::try_from(id - 1).unwrap()].movement_max);
        let most = ruch(SCOUT).get().max(ruch(WARRIOR).get());
        assert_eq!(got["unitRuchLeft"], 0.0);
        assert_eq!(got["unitRuchMax"], most);

        // The scout has come in; the window has not drawn it yet.
        place(&mut save, &[(SCOUT, (127, 62))]);
        let mut w = Window::load(&save, 1.0);
        for cmd in [
            EngineCommand::SelectUnit { unit_id: SCOUT },
            EngineCommand::MoveUnit {
                unit_id: SCOUT,
                destination: PositionDto::new(126, 63),
                attack_unit_id: None,
            },
            EngineCommand::ClearSelection,
        ] {
            send(&w.engine, cmd);
        }
        w.aim(ROME);
        w.gesture("click");
        w.drain();
        let shown = &test_scene(&w.world).last_frame().expect("frame").units[0];
        assert_eq!((shown.hex.q, shown.hex.r), (127, 62), "the old picture");
        let events = w.events();
        assert_eq!(events[0]["pick"]["unitIds"], json!([1, 2]));
        assert_eq!(events[0]["pick"]["unitHealthPercent"], json!(hp));
    }

    /// Under the choice the mouse does nothing on the map (the backdrop of
    /// the web window) and a click only cancels; the keys pan the map.
    #[test]
    fn open_city_pick_keeps_the_mouse_off_the_map() {
        let mut w = Window::load(&save(), 1.0);
        let number = |events: &[Value], kind: &str| {
            assert_eq!((events.len(), &events[0]["kind"]), (1, &json!(kind)));
            let id = if kind == "open" {
                &events[0]["pick"]["id"]
            } else {
                &events[0]["id"]
            };
            id.as_u64().expect("id")
        };
        w.click(ROME);
        let first = number(&w.events(), "open");
        let camera = w.rig.focus_state();
        w.page(&json!({ "kind": "wheel", "x": 400, "y": 250, "deltaY": 100 }));
        for (kind, x) in [("mouseDown", 100), ("mouseMove", 300), ("mouseMove", 350)] {
            w.page(&json!({ "kind": kind, "button": 0, "x": x, "y": 100 }));
        }
        w.page(&json!({ "kind": "mouseUp" }));
        assert_eq!(w.frame(), FramePlan::Present);
        assert_eq!(w.rig.focus_state(), camera, "wheel and drag");
        // No badge under the cursor, wherever it is.
        for y in (0..500).step_by(10) {
            w.page(&json!({ "kind": "mouseMove", "x": 400, "y": y }));
        }
        assert_eq!(w.frame(), FramePlan::Present, "hover");
        for button in ["right", "middle"] {
            w.gesture(button);
            w.frame();
        }
        assert_eq!(w.events(), [] as [Value; 0], "still open");
        w.page(&json!({ "kind": "keyDown", "key": "d" }));
        w.frame();
        w.page(&json!({ "kind": "keyUp", "key": "d" }));
        w.frame();
        assert_ne!(w.rig.focus_state(), camera, "the key pans");

        // An empty hex, a hex with a march target, the city: only a cancel.
        let before = w.read(PlayableState::clone);
        w.click((128, 62));
        assert_eq!(number(&w.events(), "close"), first);
        assert!(before == w.read(PlayableState::clone));
        w.click(ROME);
        let second = number(&w.events(), "open");
        assert_ne!(first, second);
        // Late answers about the first choice.
        for late in [
            json!({ "kind": "cityPickShown", "id": first }),
            json!({ "kind": "cityPickClosed", "id": first, "focusMap": true }),
        ] {
            assert_eq!(w.answer(&late), None);
        }
        w.click(ROME);
        assert_eq!(number(&w.events(), "close"), second);
        // Refused by `main`: no window moves, the map is free again.
        w.click(ROME);
        let third = number(&w.events(), "open");
        let refused = json!({ "kind": "cityPickClosed", "id": third, "focusMap": false });
        assert_eq!(w.answer(&refused), None);
        w.click(ROME);
        assert_eq!(number(&w.events(), "open"), third + 1);
    }

    /// N under the choice: the turn ends, the choice stays (web `advanceSeat`,
    /// `main.ts:43815`, never closes it) and the unit is there to be selected.
    #[test]
    fn an_end_of_turn_leaves_the_city_pick_open() {
        let mut w = Window::load(&save(), 1.0);
        w.click(ROME);
        let pick = w.events().remove(0)["pick"].take();
        let turn = w.read(|s| s.turn);
        let r = send(&w.engine, EngineCommand::AdvanceTurn);
        let generation = r.session_generation.expect("generation");
        w.handle.send(LoopCmd::SessionChanged { generation });
        assert!(reloaded(w.frame()));
        assert_eq!(w.read(|s| s.turn), turn + 1);
        assert_eq!(pick["sessionGeneration"], json!(generation), "same game");
        assert_eq!(w.events(), [] as [Value; 0]);
        assert!(w.handle.stats().city_pick.is_open());

        let closed = json!({ "kind": "cityPickClosed", "id": pick["id"], "focusMap": true });
        assert_eq!(w.answer(&closed), Some(WINDOW_LABEL));
        w.select(pick["unitId"].as_u64().expect("unit"));
        assert!(reloaded(w.click((128, 62))), "it marches");
    }

    /// No question: an empty city, a selected unit (it marches), the open
    /// city panel, a unit on the move, a drag, a picture of a replaced game.
    #[test]
    fn city_pick_needs_units_in_an_own_city_and_nothing_selected() {
        const NONE: [Value; 0] = [];
        let out = (128, 60);
        let mut w = Window::with(&[(SCOUT, out), (WARRIOR, out)]);
        w.refuses(ROME, "empty city");
        assert_eq!(w.events(), NONE);
        let mut w = Window::with(&[(WARRIOR, (127, 62))]);
        w.select(WARRIOR);
        assert!(reloaded(w.click(ROME)));
        assert!(w.gliding());
        w.handle.send(LoopCmd::Input(WindowInput::KeyDown {
            key: "Escape".into(),
        }));
        w.click(ROME);
        assert_eq!((w.selected(), w.events()), (None, NONE.to_vec()), "a glide");
        w.end_glide();
        w.rig.apply(&WindowInput::SaveFocus);
        w.click(ROME);
        assert_eq!(w.events(), NONE, "city panel");
        w.rig.apply(&WindowInput::RestoreFocus);
        w.aim(ROME);
        w.gesture("drag");
        w.frame();
        assert_eq!(w.events(), NONE, "drag");
        w.click(ROME);
        assert_eq!(w.events().len(), 1, "now it asks");

        let mut w = Window::load(&save(), 1.0);
        let save_text = save().to_string();
        send(&w.engine, EngineCommand::LoadGame { save: save_text });
        w.aim(ROME);
        w.gesture("click");
        w.drain();
        assert_eq!(w.events(), NONE, "a click on the old picture");
    }

    /// Gesture, hex (`None` = off the map), payload for `main` (`null` = none).
    type PanelClick = (String, Option<(i32, i32)>, Value);

    /// `testdata/city-panel.json`, shared with `main.cityPanel.test.mjs`:
    /// the node test gives `event` to the real `main.ts`, answers it with
    /// `game` and checks that `main` sends `inputs`.
    #[derive(serde::Deserialize)]
    struct PanelCase {
        name: String,
        /// Hexes of the scout and the warrior.
        units: [(i32, i32); 2],
        /// Buildings of the save.
        buildings: Vec<String>,
        /// The unread events of a click on the city: name and payload.
        event: (String, Value),
        /// What `main` reads after it ([`Window::panel_game`]).
        game: Value,
        /// `main` opens the panel: the question about the window, the camera.
        shown: Value,
        inputs: Vec<Value>,
        /// Clicks under the open panel.
        clicks: Vec<PanelClick>,
        /// `main` closes it.
        closed: Vec<Value>,
    }

    impl Window {
        /// The own part of the answers of the engine about the capital.
        fn panel_game(&self) -> Value {
            let city_id = self.read(|s| s.cities[0].id.get());
            let answer = send(&self.engine, EngineCommand::GetCityPanel { city_id });
            let get = EngineCommand::GetRenderFrame {
                seat: None,
                ui: None,
            };
            let generation = answer.session_generation.expect("generation");
            let get = BridgeRequest::new("panel", get).with_session_generation(generation);
            let drawn = self.engine.lock().expect("engine lock").handle(get);
            let BridgeResult::RenderFrame { frame } = drawn.expect("frame").response.result else {
                panic!("no frame");
            };
            let BridgeResult::State { state } = &answer.result else {
                panic!("no state");
            };
            let mine = |list: &Value| -> Vec<Value> {
                let all = list.as_array().expect("list").iter();
                all.filter(|x| x["ownerId"] == 1).cloned().collect()
            };
            let state = serde_json::to_value(state).expect("state");
            let frame = serde_json::to_value(frame).expect("frame");
            json!({
                "cityPanel": serde_json::to_value(&answer.city_panel).expect("panel"),
                "state": {
                    "selectedUnitId": state["selectedUnitId"],
                    "cities": mine(&state["cities"]),
                    "units": mine(&state["units"]),
                },
                "frame": { "cities": mine(&frame["cities"]), "units": mine(&frame["units"]) },
            })
        }

        /// `main` sends camera inputs through the command.
        fn main_sends(&mut self, payloads: &[Value]) {
            for payload in payloads {
                let input = parse_input(UI_WINDOW_LABEL, payload.clone()).expect("payload");
                self.handle.send_input(input);
            }
            self.frame();
        }
    }

    /// An own city opens its panel: an empty one at once, one with units
    /// after the choice. Under the open panel every click on a hex goes to
    /// `main` and changes nothing; after it the camera is where it was.
    #[test]
    fn own_city_opens_its_panel_and_the_panel_gets_the_clicks() {
        let cases: Vec<PanelCase> =
            serde_json::from_str(include_str!("testdata/city-panel.json")).expect("fixture");
        for case in cases {
            let name = &case.name;
            let mut save = save();
            place(
                &mut save,
                &[(SCOUT, case.units[0]), (WARRIOR, case.units[1])],
            );
            let city = save.pointer_mut("/playable/state/cities/0/population");
            *city.expect("population") = json!(4);
            save["playable"]["state"]["stores"]["buildingsByCity"] = json!({ "1": case.buildings });
            let mut w = Window::load(&save, 1.0);
            w.aim(ROME);
            let camera = w.rig.focus_state();
            let before = w.read(PlayableState::clone);
            w.gesture("click");
            assert_eq!(w.frame(), FramePlan::Present, "{name}");
            let generation = json!(test_scene(&w.world).generation());
            let told = w.sent(&case.event.0);
            let mut event = case.event.1.clone();
            let place = if event["pick"].is_object() {
                &mut event["pick"]
            } else {
                &mut event
            };
            place["sessionGeneration"] = generation.clone();
            assert_eq!(told, [event], "{name}");
            assert_eq!(w.panel_game(), case.game, "{name}");
            if let Some(id) = told[0]["pick"]["id"].as_u64() {
                let closed = json!({ "kind": "cityPickClosed", "id": id, "focusMap": false });
                assert_eq!(w.answer(&closed), None);
            }

            assert_eq!(w.answer(&case.shown), Some(UI_WINDOW_LABEL));
            w.main_sends(&case.inputs);
            assert!(w.rig.city_panel_open(), "{name}");
            assert_ne!(w.rig.focus_state(), camera, "{name}: the city in full");
            for (gesture, hex, want) in &case.clicks {
                match hex {
                    Some(hex) => w.aim(*hex),
                    None => w.aim_off_map(),
                }
                w.gesture(gesture);
                w.frame();
                let mut want: Vec<Value> =
                    want.is_object().then(|| want.clone()).into_iter().collect();
                for event in &mut want {
                    event["sessionGeneration"] = generation.clone();
                }
                assert_eq!(w.sent(CITY_PANEL_EVENT), want, "{name}: {gesture} {hex:?}");
            }
            w.main_sends(&case.closed);
            assert!(!w.rig.city_panel_open(), "{name}");
            assert_eq!(w.rig.focus_state(), camera, "{name}: closed");
            assert!(before == w.read(PlayableState::clone), "{name}: no order");
            w.click(ROME);
            assert_eq!(w.sent(&case.event.0).len(), 1, "{name}: again");
        }
    }

    /// No panel: a selected unit (it marches), a drag, a unit on the move, a
    /// foreign city, the picture of a replaced game. The garrison is inside
    /// the city, so it does not count as units on the hex (`:32607`).
    #[test]
    fn only_an_empty_own_city_opens_the_panel() {
        const NONE: [Value; 0] = [];
        let out = (128, 60);
        let mut w = Window::with(&[(SCOUT, out), (WARRIOR, (124, 64))]);
        w.aim(ROME);
        w.gesture("drag");
        w.frame();
        assert_eq!(w.sent(CITY_PANEL_EVENT), NONE, "drag");
        w.click(OSTIA);
        assert_eq!(w.sent(CITY_PANEL_EVENT), NONE, "foreign city");
        // Its choice "information or diplomacy?" is answered, as in its window.
        assert!(w.close_foreign_pick().is_some());
        w.select(SCOUT);
        assert!(reloaded(w.click(ROME)));
        assert!(w.gliding());
        w.click(ROME);
        assert_eq!(w.sent(CITY_PANEL_EVENT), NONE, "march and glide");

        let save_text = save().to_string();
        let mut w = Window::with(&[(SCOUT, out), (WARRIOR, out)]);
        send(&w.engine, EngineCommand::LoadGame { save: save_text });
        w.aim(ROME);
        w.gesture("click");
        w.drain();
        assert_eq!(w.sent(CITY_PANEL_EVENT), NONE, "the old picture");
    }

    /// `testdata/city-panel-march.json`, shared with `main.cityPanel.test.mjs`:
    /// a march and the city panel at once. The node test serves `before` and
    /// `after` as the engine, checks that `main` sends `inputs`, and that the
    /// panel is read once after `events`.
    #[derive(serde::Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct PanelMarch {
        name: String,
        /// Hexes of the scout and the warrior.
        units: [(i32, i32); 2],
        select: u64,
        hex: (i32, i32),
        /// Frames of 20 ms from the order to the panel; 1 = `main` had asked
        /// for the city before the order.
        opened: usize,
        /// Frames of 20 ms from the order to `events`.
        quiet: usize,
        before: Value,
        after: Value,
        /// `main` opens the panel and drops the selection.
        inputs: Vec<Value>,
        /// Payloads of [`STATE_EVENT`]: the march and the dropped selection.
        events: Vec<Value>,
    }

    /// A march under the city panel: `main` hears of it when the figure has
    /// arrived, with the new garrison in the engine. A click on the way does
    /// nothing (`isAnimating`, `main.ts:32373`), the next one is for the panel.
    #[test]
    fn a_march_under_the_city_panel_is_told_at_its_end() {
        const QUIET: [Value; 0] = [];
        let marches: Vec<PanelMarch> =
            serde_json::from_str(include_str!("testdata/city-panel-march.json")).expect("fixture");
        for march in marches {
            let name = &march.name;
            let mut w = Window::with(&[(SCOUT, march.units[0]), (WARRIOR, march.units[1])]);
            w.dt = 0.02;
            w.select(march.select);
            assert_eq!(w.panel_game(), march.before, "{name}");
            w.state_events();
            w.aim(march.hex);
            w.gesture("click");
            let mut quiet = 0;
            let told = loop {
                if quiet == march.opened {
                    for payload in &march.inputs {
                        let input = parse_input(UI_WINDOW_LABEL, payload.clone());
                        w.handle.send_input(input.expect("payload"));
                    }
                }
                w.frame();
                let told = w.state_events();
                if !told.is_empty() {
                    break told;
                }
                quiet += 1;
                assert!(w.gliding(), "{name}: {quiet}");
                if quiet == march.opened + 2 {
                    assert!(w.rig.city_panel_open(), "{name}");
                    w.gesture("click");
                }
            };
            assert!(!w.gliding(), "{name}: told on the way");
            assert_eq!(quiet, march.quiet, "{name}");
            let mut events = march.events;
            for event in &mut events {
                event["sessionGeneration"] = json!(test_scene(&w.world).generation());
            }
            assert_eq!(told, events, "{name}");
            assert_eq!(w.panel_game(), march.after, "{name}");
            assert_eq!(w.sent(CITY_PANEL_EVENT), QUIET, "{name}: on the way");
            for _ in 0..5 {
                w.frame();
            }
            assert_eq!(w.state_events(), QUIET, "{name}: later");
            w.gesture("click");
            w.frame();
            assert_eq!(w.sent(CITY_PANEL_EVENT).len(), 1, "{name}: arrived");
        }
    }

    /// `testdata/city-panel-keys.json`: keys of the page under the open panel.
    /// The node test makes `down`, `up` and `copy` with the real `input.js`
    /// and gives what reaches `main` to the open panel.
    #[derive(serde::Deserialize)]
    struct PanelKey {
        down: Value,
        up: Value,
        /// The key as `main` hears of it besides the map (arrows).
        copy: Option<Value>,
        /// The key moves the map.
        pans: bool,
        effect: Option<String>,
    }

    /// `codeDown` / `codeUp` do under the panel what `keyDown` / `keyUp` do:
    /// the left and right arrows are for the panel, the others pan, and the
    /// camera from before the panel comes back.
    #[test]
    fn keys_with_a_code_work_under_the_city_panel_like_those_without() {
        let keys: Vec<PanelKey> =
            serde_json::from_str(include_str!("testdata/city-panel-keys.json")).expect("fixture");
        for key in keys {
            let played = |payloads: [&Value; 2]| {
                let mut w = Window::load(&save(), 1.0);
                w.aim(ROME);
                let start = w.rig.focus_state();
                w.main_sends(&[json!({ "kind": "saveFocus" })]);
                let mut cameras = vec![w.rig.focus_state()];
                let mut to_main = Vec::new();
                for payload in payloads {
                    let map_key = MapKey::from_payload(WINDOW_LABEL, payload);
                    let input = parse_input(WINDOW_LABEL, payload.clone()).expect("payload");
                    let taken = w.handle.take(map_key, input, |_, key| {
                        to_main.push(serde_json::to_value(key).expect("key"));
                        Ok::<_, String>(())
                    });
                    taken.expect("taken");
                    for _ in 0..4 {
                        w.frame();
                        cameras.push(w.rig.focus_state());
                    }
                }
                assert!(w.rig.city_panel_open(), "{payloads:?}");
                w.main_sends(&[json!({ "kind": "restoreFocus" })]);
                assert_eq!(w.rig.focus_state(), start, "{payloads:?}");
                (cameras, to_main)
            };
            let (cameras, to_main) = played([&key.down, &key.up]);
            assert_eq!(cameras[0] != cameras[4], key.pans, "{}", key.down);
            assert_eq!(cameras[5], cameras[8], "{}: released", key.down);
            let old = |kind: &str| {
                let mut payload = key.down.clone();
                payload["kind"] = json!(kind);
                if key.effect.as_deref() != Some("close") {
                    payload.as_object_mut().expect("payload").remove("code");
                }
                payload
            };
            assert_eq!(
                played([&old("keyDown"), &old("keyUp")]),
                (cameras, to_main.clone()),
                "{}",
                key.down
            );
            // Escape is for `main` only, an arrow comes as a copy.
            assert_eq!(
                to_main.len(),
                usize::from(key.effect.as_deref() == Some("close"))
            );
            if let Some(copy) = &key.copy {
                let mut sent = copy.clone();
                sent["kind"] = json!("keyDown");
                let key = MapKey::from_payload(WINDOW_LABEL, &sent).expect("a key of main");
                assert_eq!(&serde_json::to_value(key).expect("key"), copy);
            }
        }
    }

    /// `testdata/state-event.json`: a game played from both windows. The node
    /// test `main.mapState.test.mjs` gives `events` to the real `main.ts`,
    /// serves `state` as the engine and checks the minimap and the army list.
    #[derive(serde::Deserialize)]
    struct GameStep {
        name: String,
        #[serde(rename = "do")]
        action: GameAction,
        /// Payloads of [`STATE_EVENT`].
        events: Vec<Value>,
        /// A march: they come when the figure has arrived.
        #[serde(default)]
        arrives: bool,
        /// The own part of the state after the step.
        state: Value,
    }

    #[derive(serde::Deserialize)]
    #[serde(rename_all = "camelCase")]
    enum GameAction {
        /// A gesture of `testdata/map-click.json` on a hex, `None` = off the map.
        Gesture(String, Option<(i32, i32)>),
        /// `gpu3d_input` payloads: the window that sends them and the inputs.
        Input(String, Vec<Value>),
        /// A command of `main` (`engine_command`, then `notify_state_changed`).
        Main(Box<EngineCommand>),
    }

    /// The units, cities and marches of the player in `state`.
    fn own_part(state: &PlayableState) -> Value {
        let me = PlayerId::new(1);
        let units = state.units.iter().filter(|u| u.owner_id == me);
        let cities = state.cities.iter().filter(|c| c.owner_id == me);
        let marches = state.planned_marches.iter();
        json!({
            "selectedUnitId": state.selected_unit_id,
            "units": units.map(|u| json!({
                "id": u.id.get(), "hex": klucz_of(u.position), "movement": u.movement,
            })).collect::<Vec<_>>(),
            "cities": cities.map(|c| json!({
                "id": c.id.get(), "name": c.name, "hex": klucz_of(c.position),
            })).collect::<Vec<_>>(),
            "marches": marches.map(|m| json!({
                "unitId": m.unit_id.get(), "to": [m.dest_q, m.dest_r],
            })).collect::<Vec<_>>(),
        })
    }

    /// One event for each accepted order of this window (for a march when it
    /// has arrived), none for a refused
    /// click, hover, the camera, the choice "city or unit?" and the commands
    /// of `main`.
    #[test]
    fn every_order_of_the_window_tells_main_once() {
        let steps: Vec<GameStep> =
            serde_json::from_str(include_str!("testdata/state-event.json")).expect("fixture");
        let engine = new_engine();
        let params = Default::default();
        let r = send(&engine, EngineCommand::CreateSession { params });
        let generation = r.session_generation.expect("generation");
        let mut w = Window::open(engine, generation, 1.0);
        let mut told = 0;
        for GameStep {
            name,
            action,
            mut events,
            arrives,
            state,
        } in steps
        {
            match action {
                GameAction::Gesture(gesture, hex) => {
                    match hex {
                        Some(hex) => w.aim(hex),
                        None => w.aim_off_map(),
                    }
                    w.gesture(&gesture);
                }
                GameAction::Input(sender, inputs) => {
                    for payload in inputs {
                        let input = parse_input(&sender, payload.clone()).expect("payload");
                        w.handle.send_input(input);
                    }
                }
                GameAction::Main(command) => {
                    let r = send(&w.engine, *command);
                    let generation = r.session_generation.expect("generation");
                    w.handle.send(LoopCmd::SessionChanged { generation });
                }
            }
            // The number of the session is the only value of the test run.
            for event in &mut events {
                event["sessionGeneration"] = json!(generation);
            }
            told += events.len();
            w.drain();
            let (now, later) = if arrives {
                (Vec::new(), events)
            } else {
                (events, Vec::new())
            };
            assert_eq!(w.state_events(), now, "{name}");
            assert_eq!(w.read(own_part), state, "{name}");
            // The reload and quiet frames after the glide tell nothing.
            w.frame();
            assert_eq!(w.gliding(), arrives, "{name}");
            assert_eq!(w.state_events(), [] as [Value; 0], "{name}: loaded");
            w.end_glide();
            assert_eq!(w.state_events(), later, "{name}: arrived");
            w.frame();
            assert_eq!(w.state_events(), [] as [Value; 0], "{name}: later");
        }
        assert!(told >= 6, "the fixture plays too little: {told}");
    }

    /// Each order in a quick series has its own event, also when the window
    /// draws no frame between them.
    #[test]
    fn a_series_of_orders_tells_main_once_each() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        let event = json!({ "sessionGeneration": test_scene(&w.world).generation() });
        w.aim(a);
        w.gesture("click");
        w.handle.send(LoopCmd::Input(WindowInput::KeyDown {
            key: "Escape".into(),
        }));
        w.gesture("click");
        w.drain();
        assert_eq!(w.selected(), Some(WARRIOR));
        assert_eq!(w.state_events(), [event.clone(), event.clone(), event]);
    }

    /// `main` has loaded a game and selected a unit in it, the window still
    /// shows the old one: Escape clears that selection, the event names the
    /// loaded game, not the shown one.
    #[test]
    fn escape_before_the_reload_names_the_game_it_has_changed() {
        let mut w = Window::load(&save(), 1.0);
        let shown = test_scene(&w.world).generation();
        let text = save().to_string();
        let r = send(&w.engine, EngineCommand::LoadGame { save: text });
        let loaded = r.session_generation.expect("generation");
        assert_ne!(shown, loaded);
        send(&w.engine, EngineCommand::SelectUnit { unit_id: WARRIOR });
        let escape = LoopCmd::Input(WindowInput::KeyDown {
            key: "Escape".into(),
        });
        // The picture of the old game cannot be refreshed: only a report.
        let (world, rig, state) = (&mut w.world, &mut w.rig, &mut w.state);
        handle_cmd(state, world, rig, &w.engine, escape, |_| {});
        assert_eq!(w.selected(), None);
        assert_eq!(w.state_events(), [json!({ "sessionGeneration": loaded })]);
    }

    /// A lost event about the game does not close the choice "city or unit?"
    /// of the player; a lost choice frees the map.
    #[test]
    fn only_a_lost_question_frees_the_map() {
        for (lost, open) in [(STATE_EVENT, true), (CITY_PICK_EVENT, false)] {
            let mut w = Window::load(&save(), 1.0);
            w.select(WARRIOR);
            // Escape, then a click on the city, before the events are sent.
            w.handle.send(LoopCmd::Input(WindowInput::KeyDown {
                key: "Escape".into(),
            }));
            w.aim(ROME);
            w.gesture("click");
            w.drain();
            send_to_main(&mut w.world, &|event| event.name() != lost);
            assert_eq!(w.handle.stats().city_pick.is_open(), open, "{lost}");
        }
    }

    /// `testdata/map-press.json`: what a gesture on the map tells `main`. The
    /// node test `main.mapState.test.mjs` gives the events to the real
    /// `main.ts` with an open army list. `closes` = the web closes the list.
    #[derive(serde::Deserialize)]
    struct PressCase {
        name: String,
        #[serde(default)]
        units: Vec<(u64, (i32, i32))>,
        select: Option<u64>,
        /// What happens before the gesture; its events do not count.
        #[serde(default)]
        before: String,
        /// The hex under the cursor, `None` = off the map.
        hex: Option<(i32, i32)>,
        gesture: Option<String>,
        #[serde(default)]
        inputs: Vec<Value>,
        closes: bool,
        /// `press`, `state`, `openCityPanel`, `openForeignCity`, or the kind of a [`CITY_PICK_EVENT`].
        events: Vec<String>,
        /// What a march tells when it has arrived.
        #[serde(default)]
        later: Vec<String>,
    }

    impl Window {
        /// All unread events in their order, with the session of the first two kinds.
        fn all_events(&mut self) -> Vec<(String, Option<u64>)> {
            assert!(self.sent.is_empty());
            let events = test_to_main(&mut self.world, &self.handle.stats().city_pick);
            let named = events.iter().map(|event| {
                let payload = serde_json::to_value(event).expect("event");
                let name = match event.name() {
                    PRESS_EVENT => "press",
                    STATE_EVENT => "state",
                    CITY_PANEL_EVENT if payload["kind"] == "open" => "openCityPanel",
                    FOREIGN_CITY_PICK_EVENT if payload["kind"] == "open" => "openForeignCity",
                    _ => payload["kind"].as_str().expect("kind"),
                };
                (name.to_owned(), payload["sessionGeneration"].as_u64())
            });
            named.collect()
        }
    }

    /// Every press on the map tells `main`, before the event of the order and
    /// also when there is no order; nothing else does.
    #[test]
    fn every_press_on_the_map_tells_main_to_close_its_lists() {
        let cases: Vec<PressCase> =
            serde_json::from_str(include_str!("testdata/map-press.json")).expect("fixture");
        for case in cases {
            let name = &case.name;
            let mut w = if case.before == "new game" {
                let engine = new_engine();
                let params = Default::default();
                let r = send(&engine, EngineCommand::CreateSession { params });
                Window::open(engine, r.session_generation.expect("generation"), 1.0)
            } else {
                Window::with(&case.units)
            };
            if let Some(unit) = case.select {
                w.select(unit);
            }
            match case.before.as_str() {
                "" | "new game" => {}
                "pick" => assert_eq!(w.click(ROME), FramePlan::Present),
                "march" => {
                    assert!(reloaded(w.click((130, 60))));
                    assert!(w.gliding());
                }
                "panel" => {
                    w.rig.apply(&WindowInput::SaveFocus);
                }
                "battle" => {
                    test_open_battle(&mut w.world, &battle());
                    w.tick();
                }
                other => panic!("{other}"),
            }
            w.all_events();
            match case.hex {
                Some(hex) => w.aim(hex),
                None => w.aim_off_map(),
            }
            if let Some(gesture) = &case.gesture {
                w.gesture(gesture);
            }
            for payload in &case.inputs {
                w.page(payload);
            }
            w.drain();
            let told = w.all_events();
            let names: Vec<_> = told.iter().map(|(n, _)| n.clone()).collect();
            assert_eq!(names, case.events, "{name}");
            assert_eq!(names.iter().any(|n| n == "press"), case.closes, "{name}");
            let shown = test_scene(&w.world).generation();
            for (event, session) in told {
                let panel = matches!(event.as_str(), "openCityPanel" | "hex");
                let named = panel || matches!(event.as_str(), "press" | "state");
                assert_eq!(session, named.then_some(shown), "{name}: {event}");
            }
            // The frames after it tell only of a march that is over.
            w.frame();
            w.end_glide();
            w.frame();
            let told = w.all_events();
            let names: Vec<_> = told.iter().map(|(n, _)| n.clone()).collect();
            assert_eq!(names, case.later, "{name}: later");
            assert!(told.iter().all(|t| t.1 == Some(shown)), "{name}: later");
        }
    }

    /// The press is told while the button is still down, also with the engine
    /// busy; on the picture of a replaced game it names that game.
    #[test]
    fn a_press_asks_no_engine_and_names_the_shown_game() {
        let mut w = Window::load(&save(), 1.0);
        let shown = test_scene(&w.world).generation();
        let engine = Arc::clone(&w.engine);
        let busy = engine.lock().expect("engine lock");
        w.gesture("press");
        w.drain();
        assert_eq!(w.all_events(), [("press".to_owned(), Some(shown))]);
        drop(busy);
        let text = save().to_string();
        let r = send(&w.engine, EngineCommand::LoadGame { save: text });
        assert_ne!(r.session_generation, Some(shown));
        w.gesture("click");
        w.drain();
        assert_eq!(w.all_events(), [("press".to_owned(), Some(shown))]);
    }

    /// `testdata/arrival.json`: marches ordered with the mouse. The node test
    /// `main.mapState.test.mjs` serves `from` and `to` as the states of the
    /// engine, gives the events to the real `main.ts` and checks that the
    /// minimap and the army list change with them and not before.
    #[derive(serde::Deserialize)]
    struct March {
        name: String,
        units: Vec<(u64, (i32, i32))>,
        select: u64,
        hex: (i32, i32),
        /// What cuts the march short after its second frame.
        cut: Option<Cut>,
        /// Hexes of the glide.
        path: usize,
        /// Frames of 20 ms after the order without an event.
        quiet: usize,
        /// Payloads of the frame after them.
        events: Vec<Value>,
        from: Value,
        to: Value,
    }

    #[derive(serde::Deserialize, Clone, Copy, PartialEq)]
    #[serde(rename_all = "camelCase")]
    enum Cut {
        /// The player deselects; the figure goes on.
        Escape,
        /// `main` ends the turn; the figure jumps to the end of its way.
        EndTurn,
    }

    fn glide_hexes(w: &Window) -> usize {
        let glide = test_move_anim(&w.world).expect("a glide");
        glide.animation().points().len() - 1
    }

    /// `main` hears of a march in the frame in which the figure stands on its
    /// new hex, once, and not before: a short one, a long one, one that goes on
    /// in the next turns, one onto another own unit, one cut short.
    #[test]
    fn main_hears_of_a_march_when_the_figure_arrives() {
        let marches: Vec<March> =
            serde_json::from_str(include_str!("testdata/arrival.json")).expect("fixture");
        let mut lengths = Vec::new();
        for march in marches {
            let name = &march.name;
            let mut w = Window::with(&march.units);
            w.dt = 0.02;
            w.select(march.select);
            assert_eq!(w.read(own_part), march.from, "{name}");
            w.state_events();
            w.click(march.hex);
            assert_eq!(glide_hexes(&w), march.path, "{name}");
            lengths.push(march.path);
            let mut quiet = 1;
            let told = loop {
                let told = w.state_events();
                if !told.is_empty() {
                    break told;
                }
                assert!(w.gliding() || march.cut.is_some(), "{name}: {quiet}");
                quiet += 1;
                if quiet == 3 {
                    match march.cut {
                        None => {}
                        Some(Cut::Escape) => w.page(&json!({ "kind": "keyDown", "key": "Escape" })),
                        Some(Cut::EndTurn) => {
                            let r = send(&w.engine, EngineCommand::AdvanceTurn);
                            let generation = r.session_generation.expect("generation");
                            w.handle.send(LoopCmd::SessionChanged { generation });
                        }
                    }
                }
                w.frame();
            };
            assert!(!w.gliding(), "{name}: told on the way");
            assert_eq!(quiet - 1, march.quiet, "{name}");
            let mut events = march.events;
            for event in &mut events {
                event["sessionGeneration"] = json!(test_scene(&w.world).generation());
            }
            assert_eq!(told, events, "{name}");
            assert_eq!(w.read(own_part), march.to, "{name}");
            for _ in 0..5 {
                w.frame();
            }
            assert_eq!(w.state_events(), [] as [Value; 0], "{name}: later");
        }
        assert!(lengths.contains(&1) && lengths.iter().any(|n| *n >= 3));
    }

    /// Every way in which a march ends without an arrival: the event leaves
    /// at once, or after the limit when the frames are too slow, and once.
    #[test]
    fn a_march_without_an_arrival_is_told_too() {
        let a = (128, 60);
        let to = (130, 60);
        // The warrior ordered to march; `reload` = its frame is loaded.
        let ordered = |reload: bool| {
            let mut w = Window::with(&[(WARRIOR, a)]);
            w.select(WARRIOR);
            w.state_events();
            w.aim(to);
            w.gesture("click");
            if reload {
                assert!(reloaded(w.frame()));
                assert!(w.gliding());
            } else {
                w.drain();
            }
            assert_ne!(w.unit_at(WARRIOR), a);
            assert_eq!(w.state_events(), [] as [Value; 0]);
            w
        };
        let once = |w: &mut Window, session: u64, what: &str| {
            let event = json!({ "sessionGeneration": session });
            assert_eq!(w.state_events(), [event], "{what}");
            for _ in 0..40 {
                w.tick();
            }
            assert_eq!(w.state_events(), [] as [Value; 0], "{what}: later");
        };

        let mut w = ordered(true);
        let session = test_scene(&w.world).generation();
        w.select(SCOUT);
        w.tick();
        once(&mut w, session, "main selects another unit");

        let mut w = ordered(true);
        let session = test_scene(&w.world).generation();
        let text = save().to_string();
        let r = send(&w.engine, EngineCommand::LoadGame { save: text });
        let loaded = r.session_generation.expect("generation");
        assert_ne!(session, loaded);
        w.handle
            .send(LoopCmd::SessionChanged { generation: loaded });
        assert!(reloaded(w.frame()));
        w.tick();
        once(&mut w, session, "a loaded game: the old session is named");

        let mut w = ordered(true);
        let session = test_scene(&w.world).generation();
        test_open_battle(&mut w.world, &battle());
        w.tick();
        once(&mut w, session, "a battle over the map");

        // `reload` fails: a session the engine does not have.
        for with_frame in [false, true] {
            let mut w = ordered(with_frame);
            let session = test_scene(&w.world).generation();
            let failed = test_reload(&mut w.world, &w.engine, session + 100, w.now);
            assert!(failed.is_err());
            w.tick();
            once(&mut w, session, "an error of the scene");
        }

        let size = |w: &Window, width, height| w.handle.send(LoopCmd::Resize { width, height });
        // Without an area the loop loads nothing.
        let mut w = ordered(false);
        let session = test_scene(&w.world).generation();
        size(&w, 0, 0);
        w.tick();
        assert_eq!(w.state.plan(), FramePlan::Idle);
        once(&mut w, session, "minimised before the frame of the march");
        // Minimised on the way: the glide goes on.
        let mut w = ordered(true);
        let session = test_scene(&w.world).generation();
        size(&w, 0, 0);
        w.end_glide_without_frames();
        once(&mut w, session, "minimised on the way");

        // The window shows another unit as selected: nothing glides.
        let mut w = Window::with(&[(WARRIOR, a), (SCOUT, (124, 60))]);
        w.select(SCOUT);
        w.state_events();
        let session = test_scene(&w.world).generation();
        send(&w.engine, EngineCommand::SelectUnit { unit_id: WARRIOR });
        w.click(to);
        assert!(!w.gliding());
        assert_ne!(w.unit_at(WARRIOR), a);
        w.tick();
        once(&mut w, session, "no glide");

        // Slow frames: each moves the figure by 0.1 s only, so 0.42 s of march
        // take 4.5 s, but `main` waits 1 s and three times the march at most.
        let mut w = Window::with(&[(SCOUT, a)]);
        w.select(SCOUT);
        w.click((131, 60));
        w.state_events();
        let session = test_scene(&w.world).generation();
        let hexes = glide_hexes(&w);
        w.dt = 0.9;
        let (mut waited, mut told) = (0.0, Vec::new());
        while told.is_empty() {
            w.tick();
            waited += w.dt;
            told = w.state_events();
        }
        assert!(w.gliding(), "the figure is still on its way");
        assert_eq!(told, [json!({ "sessionGeneration": session })]);
        #[allow(clippy::cast_precision_loss)]
        let limit = 1.0 + 3.0 * 0.14 * hexes as f64;
        // The limit counts from the first frame and is seen by a frame.
        assert!(waited <= w.dt + limit + w.dt, "{hexes} hexes: {waited}");
        w.end_glide();
        assert_eq!(w.state_events(), [] as [Value; 0], "slow frames: later");
    }

    /// The end of the loop on the way, a panic included: the event leaves with
    /// the world of the loop, once, and not twice when the loop has sent it.
    #[test]
    fn a_loop_that_ends_on_the_way_tells_main() {
        for (panics, arrived) in [(true, false), (false, false), (true, true)] {
            let what = format!("panic {panics}, arrived {arrived}");
            let mut w = Window::with(&[(SCOUT, (128, 60))]);
            w.select(SCOUT);
            w.state_events();
            let session = test_scene(&w.world).generation();
            w.click((131, 60));
            assert!(w.gliding());
            assert_eq!(w.state_events(), [] as [Value; 0], "{what}: on the way");
            if arrived {
                w.end_glide();
            }
            let sent = std::cell::RefCell::new(Vec::new());
            let to_main = |event| {
                // Not the view of the camera (`minimap_view_tests`) nor the march sounds (`march_audio_tests`).
                if !matches!(event, MainEvent::Minimap(_) | MainEvent::MarchAudio(_)) {
                    sent.borrow_mut().push(event);
                }
                true
            };
            let (state, rig, now) = (&mut w.state, &mut w.rig, w.now);
            let world = &mut w.world;
            // The loop of `thread_main`: frames, then the end inside of one.
            let ended = catch_unwind(AssertUnwindSafe(|| {
                let mut world = LastEvents::new(world, &to_main);
                for step in [0.02, 0.04] {
                    let time = (0.02, now + step);
                    tick_frame(state, &mut world, rig, time, true, &mut |e| panic!("{e}"));
                    send_to_main(&mut world, &to_main);
                }
                assert_eq!(test_move_anim(&world).is_none(), arrived);
                assert_eq!(sent.borrow().len(), usize::from(arrived));
                if panics {
                    resume_unwind(Box::new("the driver failed"));
                }
            }));
            let reason = ended.err().map(|e| *e.downcast::<&str>().expect("test"));
            assert_eq!(reason, panics.then_some("the driver failed"), "{what}");
            let sent = sent.into_inner();
            assert_eq!(sent, [MainEvent::state_changed(session)], "{what}");
            assert_eq!(w.state_events(), [] as [Value; 0], "{what}: later");
        }
    }

    /// The map takes no order during a march. Orders without a march are told
    /// at once; after an arrival the next march waits for its own.
    #[test]
    fn a_series_of_marches_tells_main_once_for_each() {
        let mut w = Window::with(&[(SCOUT, (128, 60)), (WARRIOR, (132, 60))]);
        let event = json!({ "sessionGeneration": test_scene(&w.world).generation() });
        let quiet: [Value; 0] = [];
        for (unit, to) in [((128, 60), (129, 60)), ((132, 60), (133, 60))] {
            // The scout stays selected after its march.
            let mut told = w.selected().map_or(vec![], |_| vec![event.clone()]);
            told.push(event.clone());
            w.handle.send(LoopCmd::Input(WindowInput::KeyDown {
                key: "Escape".into(),
            }));
            w.click(unit);
            assert_eq!(w.state_events(), told, "a selection");
            w.click(to);
            assert!(w.gliding());
            w.gesture("click");
            w.drain();
            assert_eq!(w.state_events(), quiet, "on the way");
            w.end_glide();
            assert_eq!(w.state_events(), from_ref(&event), "arrived");
        }
    }

    /// The city with this name in the engine.
    fn city_name(w: &Window, at: (i32, i32)) -> String {
        w.read(|s| {
            let city = s.cities.iter().find(|c| klucz_of(c.position) == at);
            city.expect("city").name.clone()
        })
    }

    /// Every message has a case of the web: the same key, the same time and
    /// the same names of values (`testdata/map-hint.json`, taken from the web
    /// pin by `gen-map-hint.cjs` and drawn by `page.hint.test.mjs`).
    fn assert_is_a_web_case(hint: &Hint) {
        let fixture: Value =
            serde_json::from_str(include_str!("testdata/map-hint.json")).expect("fixture");
        let cases = fixture["cases"].as_array().expect("cases");
        let case = cases.iter().find(|c| c["key"] == json!(hint.key));
        let case = case.unwrap_or_else(|| panic!("no case of the web: {}", hint.key));
        assert_eq!(case["ms"], json!(hint.ms), "{}", hint.key);
        let names = |args: &Value| args.as_object().expect("args").keys().cloned().collect();
        let want: Vec<String> = names(&case["args"]);
        assert_eq!(
            names(&Value::Object(hint.args.clone())),
            want,
            "{}",
            hint.key
        );
    }

    #[test]
    fn every_message_of_the_engine_and_the_window_is_a_case_of_the_web() {
        use crate::gpu3d::hint::FoundRefusal::{Mountains, OutOfMap, OutsideStart, Sea, TooClose};
        let stopped = |detail: &str| {
            let status = format!("Marsz przerwany: {detail}"); // i18n-allow: status of the engine
            Hint::of_march_stop(&status).expect("stopped")
        };
        let texts = &civ_engine::data::derived::ruch_jednostek_params()
            .marsz
            .teksty;
        let limit = civ_engine::domain::save_migrations::ARMY_STACK_LIMIT;
        let stack = civ_engine::domain::playable_movement::stack_limit_block_message(limit);
        let mut all = vec![
            Hint::found_off_map(),
            Hint::of_march(civ_engine::domain::playable_movement::MARCH_NO_ROUTE_HINT).unwrap(),
            Hint::of_march(civ_engine::domain::playable_movement::MARCH_FOREIGN_CITY_HINT).unwrap(),
            Hint::of_march(&stack).unwrap(),
            stopped(&stack),
            stopped(&texts.brak_ruchu),
            stopped(&texts.obce_miasto),
            stopped(civ_engine::domain::pathfinding::ruch_jednostek::OWN_UNIT_IN_REACH_DETAIL),
            Hint::unit_besieges(Some("a")),
            Hint::unit_besieges(None),
            Hint::target_hidden(),
            Hint::city_hidden("a"),
            Hint::no_route_to_city("a"),
            Hint::no_movement(),
            Hint::no_route_to_enemy(),
        ];
        all.extend([OutOfMap, Sea, Mountains, TooClose, OutsideStart].map(Hint::found_refused));
        let fixture: Value =
            serde_json::from_str(include_str!("testdata/map-hint.json")).expect("fixture");
        assert_eq!(
            all.len(),
            fixture["cases"].as_array().expect("cases").len(),
            "a case without a message"
        );
        all.iter().for_each(assert_is_a_web_case);
    }

    /// The first city: off the map, outside the lit circle, on the sea and in
    /// the mountains, also where the state shows hills (the engine checks the
    /// generated map). The reasons are those of `canFoundPlayerCityAt`.
    #[test]
    fn a_refused_first_city_says_why() {
        use crate::gpu3d::hint::FoundRefusal::{Mountains, OutsideStart, Sea};
        use civ_engine::domain::map_generator::Terrain;
        use civ_engine::domain::playable_map_gen::session_generated_map;

        let engine = new_engine();
        let params = Default::default();
        send(&engine, EngineCommand::CreateSession { params });
        let save = send(&engine, EngineCommand::SaveGame).save_game;
        let mut save: Value = serde_json::from_str(&save.expect("save")).expect("json");
        let (map, radius) = {
            let engine = engine.lock().expect("engine lock");
            let state = engine.adapter().state();
            let plan = state.start_plan.as_ref().expect("plan");
            let map = session_generated_map(&state.params, plan.map_generator).expect("map");
            (map, engine.adapter().fog_session().start_reveal_radius)
        };
        let terrain = |(q, r): (i32, i32)| {
            let (q, r) = (u32::try_from(q).ok()?, u32::try_from(r).ok()?);
            map.tile(q, r).map(|t| t.terrain)
        };
        let distance = |a: (i32, i32), b: (i32, i32)| {
            let steps = hex_distance(a.0, a.1, b.0, b.1);
            f64::from(u32::try_from(steps).expect("distance"))
        };
        // Hexes near the middle of the map, so the camera can look at them.
        let near = |centre: (i32, i32), wanted: &dyn Fn((i32, i32)) -> bool| {
            let mut all: Vec<(i32, i32)> = (-30..30)
                .flat_map(|dq| (-30..30).map(move |dr| (centre.0 + dq, centre.1 + dr)))
                .filter(|&h| terrain(h).is_some() && wanted(h))
                .collect();
            all.sort_by_key(|&h| (hex_distance(h.0, h.1, centre.0, centre.1), h));
            all.first().copied()
        };
        // A start with a mountain in its circle.
        let mountain = |h| terrain(h) == Some(Terrain::Mountains);
        let peak = near((119, 60), &mountain).expect("a mountain");
        let land = |h| terrain(h).is_some_and(|t| !t.is_water() && t != Terrain::Mountains);
        let start = near(peak, &|h| land(h) && distance(h, peak) <= radius).expect("start");
        let path = "/playable/state/startPlan/playerStartHex";
        *save.pointer_mut(path).expect("plan") = json!({ "x": start.0, "y": start.1 });
        let lit = |h| distance(h, start) <= radius;
        let water = |h: (i32, i32)| terrain(h).is_some_and(Terrain::is_water);

        let mut w = Window::load(&save, 1.0);
        assert!(w.read(|s| s.cities.is_empty()), "no city stands yet");
        w.aim_off_map();
        w.hints();
        w.gesture("click");
        assert_eq!(w.frame(), FramePlan::Present);
        assert_eq!(w.hints(), [Hint::found_off_map()]);

        let cases = [
            (
                near(start, &|h| !lit(h) && land(h)),
                OutsideStart,
                "outside",
            ),
            (near(start, &|h| !lit(h) && water(h)), Sea, "sea outside"),
            (near(start, &|h| lit(h) && water(h)), Sea, "sea inside"),
            (
                near(start, &|h| lit(h) && mountain(h)),
                Mountains,
                "mountain inside",
            ),
            (
                near(start, &|h| !lit(h) && mountain(h)),
                Mountains,
                "mountain outside",
            ),
        ];
        for (hex, reason, what) in cases {
            let Some(hex) = hex else {
                assert_ne!(what, "mountain inside", "no such hex: {what}");
                continue;
            };
            w.says(hex, &[Hint::found_refused(reason)], what);
        }
        // A drag ending on a refused hex answers the same.
        let outside = near(start, &|h| !lit(h) && land(h)).expect("outside");
        w.aim(outside);
        w.hints();
        w.gesture("drag");
        w.frame();
        assert_eq!(w.hints(), [Hint::found_refused(OutsideStart)]);
    }

    /// The refusals of a march on an open hex and to a city: the command of
    /// the engine, the check of the window before it, and the message of the
    /// caller over the message of `planMarchTo`.
    #[test]
    fn a_refused_march_says_why() {
        let (a, b) = ((128, 60), (129, 60));
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.select(WARRIOR);
        let no_route = Hint::of_march(civ_engine::domain::playable_movement::MARCH_NO_ROUTE_HINT);
        w.says((57, 56), &[no_route.clone().expect("hint")], "no route");
        // The next order works and says nothing.
        w.hints();
        assert!(reloaded(w.click(b)));
        assert_eq!(w.hints(), []);

        // From that other land the own city cannot be reached.
        let mut w = Window::with(&[(WARRIOR, (57, 56))]);
        w.select(WARRIOR);
        let rome = city_name(&w, ROME);
        w.says(ROME, &[Hint::no_route_to_city(&rome)], "own city, no route");

        let mut save = save();
        place(&mut save, &[(WARRIOR, a)]);
        *save.pointer_mut("/playable/state").expect("state") = {
            let mut state = save["playable"]["state"].clone();
            state["oblegaCityByUnit"] = json!({ "2": 2 });
            state
        };
        let mut w = Window::load(&save, 1.0);
        w.select(WARRIOR);
        let besieged = w.read(|s| {
            let city = s.cities.iter().find(|c| c.id.get() == 2);
            city.map(|c| c.name.clone()).expect("city 2")
        });
        let besieges = Hint::unit_besieges(Some(&besieged));
        w.says(b, &[besieges], "the unit besieges");
        let rome = city_name(&w, ROME);
        w.says(
            ROME,
            &[Hint::no_route_to_city(&rome)],
            "besieging, to a city",
        );
        let ostia = city_name(&w, OSTIA);
        w.says(
            OSTIA,
            &[Hint::no_route_to_city(&ostia)],
            "besieging, next to a city",
        );

        // The choice "city or unit?" of an own city needs no message.
        let mut w = Window::with(&[(WARRIOR, (130, 58))]);
        w.says(ROME, &[], "an own city, nothing selected");

        // A foreign city out of sight, with a unit selected or not.
        let city = (117, 69);
        let mut w = Window::with(&[(WARRIOR, (130, 58))]);
        let name = city_name(&w, city);
        w.says(city, &[Hint::city_hidden(&name)], "city in the fog");
        w.select(WARRIOR);
        let hidden = [Hint::city_hidden(&name)];
        w.says(city, &hidden, "city in the fog, selected");
    }

    /// Every branch of a click on a foreign unit, in the order of the web.
    #[test]
    fn a_refused_attack_says_why() {
        let (a, foe) = ((128, 60), (131, 60));
        let units = [(WARRIOR, a), (FOE, foe)];
        let mut war = save();
        place(&mut war, &units);
        at_war(&mut war);

        let mut tired = war.clone();
        no_movement(&mut tired, WARRIOR);
        for (next, what) in [(false, "no movement"), (true, "no movement, next to it")] {
            let mut tired = tired.clone();
            if next {
                place(&mut tired, &[(WARRIOR, (130, 60))]);
            }
            let mut w = Window::load(&tired, 1.0);
            w.select(WARRIOR);
            w.says(foe, &[Hint::no_movement()], what);
        }

        // A dialog of the web (not in the window): nothing to say.
        let mut w = Window::load(&war, 1.0);
        w.says(foe, &[], "nothing selected");
        let mut near = war.clone();
        place(&mut near, &[(WARRIOR, (130, 60))]);
        let mut w = Window::load(&near, 1.0);
        w.select(WARRIOR);
        w.says(foe, &[], "next to the unit");
        let mut peace = save();
        place(&mut peace, &units);
        let mut w = Window::load(&peace, 1.0);
        w.select(WARRIOR);
        w.says(foe, &[], "no war: the declaration");

        // The fog is told before the war is asked about.
        let hidden = (139, 58);
        for (war, what) in [(war.clone(), "hidden, war"), (peace, "hidden, peace")] {
            let mut save = war;
            place(&mut save, &[(FOE, hidden)]);
            let mut w = Window::load(&save, 1.0);
            w.select(WARRIOR);
            assert!(!hex_visible(test_scene(&w.world), HexCoord::new(139, 58)));
            w.says(hidden, &[Hint::target_hidden()], what);
        }

        // A besieging unit: the caller's message over that of `planMarchTo`.
        let mut save = war.clone();
        *save.pointer_mut("/playable/state").expect("state") = {
            let mut state = save["playable"]["state"].clone();
            state["oblegaCityByUnit"] = json!({ "2": 2 });
            state
        };
        let mut w = Window::load(&save, 1.0);
        w.select(WARRIOR);
        w.says(foe, &[Hint::no_route_to_enemy()], "besieging");

        // A visible enemy on the other land: the engine finds no route to it.
        // The scout next to it gives the sight.
        let far = (57, 56);
        place(&mut war, &[(FOE, far), (SCOUT, (58, 56))]);
        let mut w = Window::load(&war, 1.0);
        w.select(WARRIOR);
        assert!(hex_visible(test_scene(&w.world), HexCoord::new(57, 56)));
        w.says(far, &[Hint::no_route_to_enemy()], "no route to the enemy");
    }

    /// An accepted order whose march does not move: the plan stays and the
    /// web says why (`executeMarchSegmentForUnit`).
    #[test]
    fn a_march_that_cannot_move_says_why() {
        let (a, b, c) = ((128, 60), (129, 60), (130, 60));
        let mut save = save();
        place(&mut save, &[(WARRIOR, a), (SCOUT, b)]);
        let units = save.pointer_mut("/playable/state/units");
        for unit in units.and_then(Value::as_array_mut).expect("units") {
            if unit["id"] == json!(WARRIOR) {
                unit["movement"] = json!(1);
            }
        }
        let mut w = Window::load(&save, 1.0);
        w.select(WARRIOR);
        w.hints();
        assert!(reloaded(w.click(c)), "the plan is stored");
        assert_eq!(
            (w.unit_at(WARRIOR), w.plan_of(WARRIOR)),
            (a, Some((c, None)))
        );
        let status = w.read(|s| s.status.clone());
        let want = Hint::of_march_stop(&status).expect("a stopped march");
        assert_eq!(want.key, "mh-march-stopped-own-unit", "{status}");
        assert_eq!(w.hints(), from_ref(&want));
        assert_is_a_web_case(&want);
    }

    /// A refused click of the loop, with the way of the app to the window over
    /// the 3D window ([`ways_to_windows`]): the state for the page carries it.
    #[test]
    fn a_refused_click_reaches_the_window_over_the_map() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.select(WARRIOR);
        let (over, states) = mpsc::channel();
        let (show_hint, _) =
            ways_to_windows(move |state| over.send(state).expect("state"), |_| true);
        test_show_hint(&mut w.world, show_hint);
        let hex = (117, 69);
        w.aim(hex);
        w.gesture("click");
        w.drain();
        assert!(states.try_recv().is_err(), "the loop has not sent yet");
        w.sent("");
        let state = states.try_recv().expect("a state").expect("shown");
        let name = city_name(&w, hex);
        let want = Hint::city_hidden(&name);
        assert_eq!(state["hint"]["key"], want.key);
        assert_eq!(state["hint"]["args"], Value::Object(want.args));
        assert_eq!(state["hint"]["ms"], want.ms);
    }

    /// Two clicks before the loop shows anything: the second message takes the
    /// place of the first; a click without one keeps it (the web timer runs).
    #[test]
    fn the_last_message_wins_and_a_silent_click_keeps_it() {
        let a = (128, 60);
        let mut w = Window::with(&[(WARRIOR, a)]);
        w.select(WARRIOR);
        w.hints();
        for hex in [(57, 56), (117, 69), a] {
            w.aim(hex);
            w.gesture("click");
            w.drain();
        }
        let name = city_name(&w, (117, 69));
        assert_eq!(w.hints(), [Hint::city_hidden(&name)]);
        assert_eq!(w.hints(), [], "shown once");
    }

    /// A held pan key does not move the map while the window is minimised:
    /// the web loop is a `requestAnimationFrame` loop and stops in a hidden
    /// window (`main.ts:44052`, `:44060`). Only the frames after the window is
    /// back may pan.
    #[test]
    fn a_minimised_window_does_not_pan_with_a_held_key() {
        let mut w = Window::with(&[]);
        w.frame();
        w.handle
            .send(LoopCmd::Input(WindowInput::KeyDown { key: "d".into() }));
        w.tick();
        let shown = w.rig.focus_state();
        w.tick();
        assert_ne!(
            w.rig.focus_state(),
            shown,
            "the held key pans a shown window"
        );
        w.handle.send(LoopCmd::Resize {
            width: 0,
            height: 0,
        });
        w.tick();
        let minimised = w.rig.focus_state();
        for _ in 0..100 {
            w.tick();
            assert_eq!(w.state.plan(), FramePlan::Idle);
        }
        assert_eq!(
            w.rig.focus_state(),
            minimised,
            "nothing pans while minimised"
        );
    }
}
