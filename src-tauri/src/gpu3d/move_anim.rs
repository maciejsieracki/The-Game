//! Player move glide in the map3d window loop (topic
//! `R-CLAUDE-R3D-ANIMACJA-RUCHU-OKNO-20261223`).
//!
//! Web pin `07d2fbd72`, `gra/src/main.ts`:
//! - `startAnimatedMove` (`:31373-31424`): the glide starts on the player's
//!   move order; waypoints = `getTokenPlacement` of the start hex followed by
//!   every hex of `movePath` (the first segment of the march), the whole
//!   `playerStackAt(u)` glides with the unit;
//! - `renderLoop` (`:44060`, `:44073-44225`): `dt = min(now - prev, 0.1)`,
//!   `t += dt / ANIM_SEG_DUR` (`0.14` s per hex, `:31001`), linear
//!   interpolation, no easing, no camera follow; on `ANIM_FINISH` the stack is
//!   put on the destination (`syncUnitsRender`).
//!
//! The port engine applies the move at once (`EngineCommand::MoveUnit`), so
//! the window sees it as a refreshed frame where the selected unit stands on
//! a new hex. The path is the `movePath` the engine executed for that order
//! (`PlayableGame::last_player_move`, R-CLAUDE-R3D-RUCH-SCIEZKA-20261223),
//! exactly what web passes to `startAnimatedMove` (`:31542`, `:32111`); web
//! never takes it from the hover route preview, so neither does the window.
//! A refresh without a new engine record (or whose record does not match the
//! unit seen on the destination) snaps the units: no animation is invented.
//! The time logic is [`civ_renderer::map_units::move_anim::MoveAnimation`];
//! this module only detects the move and drives the glide with the frame
//! clock.

use civ_engine::domain::playable::PlayerMoveRecord;
use civ_renderer::map_units::move_anim::{frame_dt, MoveAnimation, TokenPositionSink, Waypoint};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::pick::hex::HexCoord;
use civ_view_model::RenderLayersDto;

/// The selected unit of the frame before a refresh: where it stood, the
/// engine move record already seen and its stack (`playerStackAt`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MoveOrigin {
    /// Unit id (token id).
    pub id: String,
    /// Hex before the move.
    pub from: HexCoord,
    /// `seq` of the engine move record before the refresh (`None` = none
    /// yet); only a newer record is a new move.
    pub seen_seq: Option<u64>,
    /// Ids of the units of the same owner on `from` (the moving unit first).
    pub stack: Vec<String>,
}

/// A detected move: the arguments of `startAnimatedMove`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DetectedMove {
    /// Moving unit id.
    pub id: String,
    /// Units gliding together (`movingStackIds`).
    pub stack: Vec<String>,
    /// Start hex.
    pub from: HexCoord,
    /// `movePath` (hexes after the start, the destination last).
    pub path: Vec<HexCoord>,
}

fn hex(h: civ_view_model::HexCoord) -> HexCoord {
    HexCoord::new(h.q, h.r)
}

/// Captures the selected unit of `frame` (`selected` = `selectedId`);
/// `seen_seq` = `seq` of the engine move record before the refresh.
#[must_use]
pub fn capture(
    frame: &RenderLayersDto,
    selected: Option<u64>,
    seen_seq: Option<u64>,
) -> Option<MoveOrigin> {
    let sel = selected?;
    let unit = frame.units.iter().find(|u| u.id.get() == sel)?;
    let mut stack = vec![unit.id.to_string()];
    stack.extend(
        frame
            .units
            .iter()
            .filter(|o| o.id != unit.id && o.owner_id == unit.owner_id && o.hex == unit.hex)
            .map(|o| o.id.to_string()),
    );
    Some(MoveOrigin {
        id: unit.id.to_string(),
        from: hex(unit.hex),
        seen_seq,
        stack,
    })
}

fn pos_hex(p: civ_engine::domain::types::PositionDto) -> HexCoord {
    HexCoord::new(i32::from(p.x()), i32::from(p.y()))
}

/// The move of `origin` seen in the refreshed `frame`: the engine `record`
/// is newer than the one seen before, belongs to the same unit, starts on
/// its old hex and ends where the frame shows it now. Its `movePath` is the
/// glide path (web `startAnimatedMove(u, movePath, ...)`).
#[must_use]
pub fn detect(
    origin: &MoveOrigin,
    frame: &RenderLayersDto,
    record: Option<&PlayerMoveRecord>,
) -> Option<DetectedMove> {
    let record = record?;
    if Some(record.seq) == origin.seen_seq || record.unit_id.to_string() != origin.id {
        return None;
    }
    let unit = frame.units.iter().find(|u| u.id.to_string() == origin.id)?;
    let dest = hex(unit.hex);
    let path: Vec<HexCoord> = record.path.iter().copied().map(pos_hex).collect();
    if pos_hex(record.from) != origin.from || path.last() != Some(&dest) || dest == origin.from {
        return None;
    }
    // Only units that arrived with it glide (the rest of the stack stayed).
    let stack = origin
        .stack
        .iter()
        .filter(|sid| {
            frame
                .units
                .iter()
                .any(|u| u.id.to_string() == **sid && hex(u.hex) == dest)
        })
        .cloned()
        .collect();
    Some(DetectedMove {
        id: origin.id.clone(),
        stack,
        from: origin.from,
        path,
    })
}

/// The unit that leads the march of `record` and the turn of the order;
/// `before` = the frame before it. `None` when the march ends on other own
/// units: the web asks there about joining them (`promptMergeIfCoLocated`,
/// `main.ts:14755-14777`) and under that window no army follows
/// (`isWorldMapUnitMode`, `:6744`).
#[must_use]
pub fn marching_unit(before: &RenderLayersDto, record: &PlayerMoveRecord) -> Option<(u64, u32)> {
    let last = pos_hex(*record.path.last()?);
    let units = &before.units;
    let unit = units.iter().find(|u| u.id.get() == record.unit_id)?;
    let joins = units
        .iter()
        .any(|o| o.owner_id == unit.owner_id && hex(o.hex) == last);
    (!joins).then_some((record.unit_id, before.turn))
}

/// A glide in flight with its frame clock (`prevTime`, seconds).
#[derive(Debug, Clone, PartialEq)]
pub struct ActiveMove {
    anim: MoveAnimation,
    prev: f64,
    dest: Waypoint,
}

impl ActiveMove {
    /// `startAnimatedMove` at `now` (seconds): builds the waypoints on
    /// `units` and puts the stack on the start point at once (the refreshed
    /// tokens already stand on the destination).
    pub fn start(units: &mut MapUnitRenderer, mv: &DetectedMove, now: f64) -> Self {
        let anim =
            MoveAnimation::from_path(units, mv.id.clone(), mv.stack.clone(), mv.from, &mv.path);
        let dest = anim.points().last().copied().unwrap_or((0.0, 0.0, 0.0));
        anim.apply(units, anim.position());
        Self {
            anim,
            prev: now,
            dest,
        }
    }

    /// The glide record.
    #[must_use]
    pub const fn animation(&self) -> &MoveAnimation {
        &self.anim
    }

    /// One frame at `now` (seconds): `true` while the glide goes on; on the
    /// end the stack is put on the destination placement (`syncUnitsRender`).
    pub fn tick(&mut self, sink: &mut impl TokenPositionSink, now: f64) -> bool {
        let dt = frame_dt(self.prev, now);
        self.prev = now;
        if self.anim.advance_and_apply(sink, dt) {
            self.anim.apply(sink, self.dest);
            return false;
        }
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    #[derive(Default)]
    struct Sink(HashMap<String, Waypoint>);

    impl TokenPositionSink for Sink {
        fn set_token_world_position(&mut self, id: &str, x: f64, y: f64, z: f64) {
            self.0.insert(id.to_owned(), (x, y, z));
        }
    }

    /// Web formula over explicit waypoints: 2 segments of 0.14 s.
    #[test]
    fn glide_follows_the_web_formula_and_ends_on_the_destination() {
        let points = vec![(0.0, 1.0, 0.0), (10.0, 1.0, 0.0), (10.0, 3.0, 20.0)];
        let anim = MoveAnimation::new("7", vec!["7".into(), "8".into()], points);
        let mut mv = ActiveMove {
            dest: (10.0, 3.0, 20.0),
            anim,
            prev: 0.0,
        };
        let mut sink = Sink::default();
        // t0 + 0.07 s: half of segment 0.
        assert!(mv.tick(&mut sink, 0.07));
        let p = sink.0["7"];
        assert!((p.0 - 5.0).abs() < 1e-9 && (p.1 - 1.0).abs() < 1e-12 && p.2.abs() < 1e-12);
        assert_eq!(sink.0["8"], p);
        // 0.14 s, then 0.21 s (frames under the 0.1 s cap): half of segment 1.
        assert!(mv.tick(&mut sink, 0.14));
        assert!(mv.tick(&mut sink, 0.21));
        let p = sink.0["7"];
        assert!((p.0 - 10.0).abs() < 1e-9 && (p.1 - 2.0).abs() < 1e-9 && (p.2 - 10.0).abs() < 1e-9);
        // 0.28 s: still on segment 1 (float sum of t lands just under 1),
        // the next frame ends it on the destination.
        let _ = mv.tick(&mut sink, 0.28);
        assert!(!mv.tick(&mut sink, 0.35));
        assert_eq!(sink.0["7"], (10.0, 3.0, 20.0));
        assert_eq!(sink.0["8"], (10.0, 3.0, 20.0));
    }

    #[test]
    fn frame_delta_is_capped_like_the_web() {
        let points = vec![(0.0, 0.0, 0.0), (14.0, 0.0, 0.0)];
        let mut mv = ActiveMove {
            dest: (14.0, 0.0, 0.0),
            anim: MoveAnimation::new("7", vec!["7".into()], points),
            prev: 0.0,
        };
        let mut sink = Sink::default();
        // A 5 s stall advances only 0.1 s (t = 0.714...).
        assert!(mv.tick(&mut sink, 5.0));
        assert!((sink.0["7"].0 - 10.0).abs() < 1e-9);
    }

    /// The window loop end to end (R-CLAUDE-R3D-RUCH-SCIEZKA-20261223): a
    /// move order of the selected unit over several hexes WITHOUT a route
    /// preview glides through the whole engine `movePath` (web
    /// `startAnimatedMove(u, movePath, ...)`) in the loop frames, rebuilding
    /// only the unit batches, and ends on the engine destination; a refresh
    /// without a move starts nothing; a refresh during the glide snaps the
    /// stack to the destination (web end of turn / load, `main.ts:43618-43666`,
    /// `:9696-9700`).
    #[test]
    fn window_loop_glides_the_engine_move_path_without_a_preview() {
        use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
        use crate::gpu3d::pacing::{FramePlan, LoopState};
        use crate::gpu3d::runtime::{
            test_draw_is_fresh, test_glide_builds, test_move_anim, test_reload, test_scene,
            test_world, tick_move,
        };
        use crate::gpu3d::scene::SessionScene;
        use civ_engine::domain::types::PositionDto;
        use std::sync::{Arc, Mutex};

        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let send = |cmd: EngineCommand| {
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new("gpu3d-move-anim", cmd))
                .map(|r| r.response.session_generation)
        };
        let generation = send(EngineCommand::CreateSession {
            params: Default::default(),
        })
        .expect("CreateSession")
        .expect("generation");
        send(EngineCommand::FoundFirstCity { position: None }).expect("FoundFirstCity");
        // The start units move 1-2 hexes a turn: give the player units 4
        // movement points through a save round trip (SaveGame -> LoadGame),
        // so one order executes a 3-hex segment.
        let save = engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-move-anim",
                EngineCommand::SaveGame,
            ))
            .expect("SaveGame")
            .response
            .save_game
            .expect("save text");
        let me = engine
            .lock()
            .expect("engine lock")
            .adapter()
            .fog_session()
            .active_seat
            .get();
        let mut json: serde_json::Value = serde_json::from_str(&save).expect("save json");
        fn boost(v: &mut serde_json::Value, me: u64) {
            match v {
                serde_json::Value::Object(m) => {
                    if m.contains_key("movementMax")
                        && m.get("ownerId").and_then(serde_json::Value::as_u64) == Some(me)
                    {
                        m.insert("movement".into(), 4.into());
                        m.insert("movementMax".into(), 4.into());
                    }
                    m.values_mut().for_each(|x| boost(x, me));
                }
                serde_json::Value::Array(a) => a.iter_mut().for_each(|x| boost(x, me)),
                _ => {}
            }
        }
        boost(&mut json, me);
        let generation = send(EngineCommand::LoadGame {
            save: json.to_string(),
        })
        .expect("LoadGame")
        .unwrap_or(generation);
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let frame = scene.last_frame().expect("frame").clone();
        let me_ref = frame.viewer.owner_id;
        let dist = |a: HexCoord, h: HexCoord| {
            let (dq, dr) = (h.q - a.q, h.r - a.r);
            (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
        };
        // The player unit that reaches a hex 3 steps away this turn.
        let mut pick = None;
        for unit in frame
            .units
            .iter()
            .filter(|u| u.owner_id == me_ref && u.ruch_left > 0.0)
        {
            send(EngineCommand::SelectUnit {
                unit_id: unit.id.get(),
            })
            .expect("select");
            scene.refresh().expect("refresh");
            let from = hex(unit.hex);
            let f = scene.last_frame().expect("frame");
            if let Some(dest) = f
                .overlays
                .reachable
                .iter()
                .copied()
                .map(hex)
                .find(|h| dist(from, *h) == 3)
            {
                pick = Some((unit.id.get(), from, dest));
                break;
            }
        }
        let (id, from, dest) = pick.expect("a player unit reaching 3 hexes");
        assert!(
            scene
                .last_frame()
                .expect("frame")
                .overlays
                .path_route
                .is_none(),
            "no route preview (no hover)"
        );
        let mut world = test_world(scene);
        let mut state = LoopState::new(640, 400);
        state.frame_ready();

        // 0 steps: a refresh without a move starts no glide.
        test_reload(&mut world, &engine, generation, 1.0).expect("reload");
        assert!(test_move_anim(&world).is_none(), "glide without a move");

        let order = |to: HexCoord| {
            send(EngineCommand::MoveUnit {
                unit_id: id,
                destination: PositionDto::new(
                    u16::try_from(to.q).expect("q"),
                    u16::try_from(to.r).expect("r"),
                ),
                attack_unit_id: None,
            })
            .map_err(|e| format!("{e:?}"))
            .expect("MoveUnit");
        };
        order(dest);
        let record = engine
            .lock()
            .expect("engine lock")
            .adapter()
            .last_player_move()
            .cloned()
            .expect("engine move record");
        let path: Vec<HexCoord> = record
            .path
            .iter()
            .map(|p| HexCoord::new(i32::from(p.x()), i32::from(p.y())))
            .collect();
        assert_eq!(path.len(), 3, "engine movePath = 3 hexes");
        assert_eq!(path.last(), Some(&dest));
        let t0 = 10.0;
        test_reload(&mut world, &engine, generation, t0).expect("reload after move");
        let anim = test_move_anim(&world)
            .expect("glide started without a preview")
            .animation()
            .clone();
        let units = test_scene(&world).units().expect("units");
        let expected: Vec<Waypoint> = std::iter::once(from)
            .chain(path.iter().copied())
            .map(|h| units.token_placement(h))
            .collect();
        assert_eq!(
            anim.points(),
            expected.as_slice(),
            "waypoints = start + movePath"
        );
        let key = id.to_string();
        let token = |w: &crate::gpu3d::runtime::World| {
            test_scene(w)
                .units()
                .expect("units")
                .token(&key)
                .expect("token")
                .position()
        };
        assert_eq!(token(&world), expected[0], "t0 = start");
        assert!(test_draw_is_fresh(&world), "t0 draw list = full rebuild");
        // t_mid: middle of the whole path (1.5 segments = 0.21 s, frames < 0.1 s).
        tick_move(&mut state, &mut world, t0 + 0.07, |e| panic!("{e}"));
        tick_move(&mut state, &mut world, t0 + 0.14, |e| panic!("{e}"));
        tick_move(&mut state, &mut world, t0 + 0.21, |e| panic!("{e}"));
        assert_eq!(state.plan(), FramePlan::Redraw, "glide asks for frames");
        state.frame_ready();
        let p = token(&world);
        let (a, b) = (expected[1], expected[2]);
        let want = (
            a.0 + (b.0 - a.0) * 0.5,
            a.1 + (b.1 - a.1) * 0.5,
            a.2 + (b.2 - a.2) * 0.5,
        );
        eprintln!("t_mid {p:?} want {want:?}");
        assert!(
            (p.0 - want.0).abs() < 1e-6
                && (p.1 - want.1).abs() < 1e-6
                && (p.2 - want.2).abs() < 1e-6,
            "t_mid on the second hex segment"
        );
        assert!(test_draw_is_fresh(&world), "t_mid draw list = full rebuild");
        // t_end: frames of 0.05 s until the glide ends (0.14 s per hex).
        let mut now = t0 + 0.21;
        let mut frames = 3;
        while test_move_anim(&world).is_some() {
            now += 0.05;
            tick_move(&mut state, &mut world, now, |e| panic!("{e}"));
            state.frame_ready();
            frames += 1;
            assert!(frames < 100, "glide never ends");
        }
        assert!(now - t0 >= 3.0 * 0.14 - 1e-9, "ended after {} s", now - t0);
        assert!(
            now - t0 < 3.0 * 0.14 + 0.05 + 1e-9,
            "ended late {} s",
            now - t0
        );
        assert_eq!(
            token(&world),
            units_placement(&world, dest),
            "end = destination"
        );
        assert!(test_draw_is_fresh(&world), "end draw list = full rebuild");
        let (full, unit_only) = test_glide_builds(&world);
        eprintln!("glide frames {frames}: full object rebuilds {full}, unit-only {unit_only}");
        assert_eq!(full, 0, "no full object rebuild in glide frames");
        assert_eq!(unit_only, frames, "one unit-only rebuild per glide frame");
        tick_move(&mut state, &mut world, now + 0.05, |e| panic!("{e}"));
        assert_ne!(state.plan(), FramePlan::Redraw, "idle after the glide");

        // Reload during a glide: the glide stops, the stack stands on the
        // destination (web end of turn snaps `anim` to `destQ/destR`).
        send(EngineCommand::AdvanceTurn).expect("AdvanceTurn");
        test_reload(&mut world, &engine, generation, 19.0).expect("reload new turn");
        assert!(
            test_move_anim(&world).is_none(),
            "new turn without a move: no glide"
        );
        send(EngineCommand::SelectUnit { unit_id: id }).expect("select again");
        test_reload(&mut world, &engine, generation, 19.5).expect("reload select");
        let back = path[1];
        order(back);
        test_reload(&mut world, &engine, generation, 20.0).expect("reload after move 2");
        if test_move_anim(&world).is_some() {
            tick_move(&mut state, &mut world, 20.05, |e| panic!("{e}"));
            assert_ne!(token(&world), units_placement(&world, back), "mid glide");
            test_reload(&mut world, &engine, generation, 20.06).expect("reload mid glide");
            assert!(test_move_anim(&world).is_none(), "reload drops the glide");
            assert_eq!(
                token(&world),
                units_placement(&world, back),
                "snapped to destination"
            );
            assert!(
                test_draw_is_fresh(&world),
                "draw list fresh after the reload"
            );
        } else {
            panic!("second move did not glide (no movement left?)");
        }

        // R-CLAUDE-R3D-MARSZ-ANIM-20261223: a unit that changed hex without a
        // newer engine record (web end of turn: planned marches through
        // `applyMarchSegmentInstant`, `main.ts:31567`, `:31684-31700`; AI
        // moves never set `anim`, `:43649-43651`) is not animated: the
        // refreshed token simply stands on its new hex.
        let seen = engine
            .lock()
            .expect("engine lock")
            .adapter()
            .last_player_move()
            .cloned()
            .expect("record");
        let frame = test_scene(&world).last_frame().expect("frame").clone();
        let origin = capture(&frame, Some(id), Some(seen.seq)).expect("origin");
        let mut jumped = frame.clone();
        let unit = jumped
            .units
            .iter_mut()
            .find(|u| u.id.get() == id)
            .expect("unit");
        unit.hex = civ_view_model::HexCoord {
            q: from.q,
            r: from.r,
        };
        assert!(
            detect(&origin, &jumped, Some(&seen)).is_none(),
            "end-of-turn move (no new record): no glide"
        );
        assert!(
            detect(&origin, &jumped, None).is_none(),
            "no record at all: no glide"
        );
        send(EngineCommand::AdvanceTurn).expect("AdvanceTurn 2");
        test_reload(&mut world, &engine, generation, 30.0).expect("reload turn 3");
        assert!(test_move_anim(&world).is_none(), "end of turn: no glide");
        let now_hex = test_scene(&world)
            .last_frame()
            .expect("frame")
            .units
            .iter()
            .find(|u| u.id.get() == id)
            .map(|u| hex(u.hex))
            .expect("unit after turn");
        assert_eq!(
            token(&world),
            units_placement(&world, now_hex),
            "token stands on its hex after the turn"
        );
    }

    fn units_placement(w: &crate::gpu3d::runtime::World, h: HexCoord) -> Waypoint {
        crate::gpu3d::runtime::test_scene(w)
            .units()
            .expect("units")
            .token_placement(h)
    }
}
