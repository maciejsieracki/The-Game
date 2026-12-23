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
//! a new hex. The path is the route the previous frame showed for that unit
//! (`overlays.pathRoute`, `[unit hex, ...plan.fullPath]`) cut at the new hex,
//! which is the `movePath` of the executed segment; a one-hex step without a
//! route preview is the path `[dest]`. Without a matching route the units
//! snap (no animation is invented). The time logic is
//! [`civ_renderer::map_units::move_anim::MoveAnimation`]; this module only
//! detects the move and drives the glide with the frame clock.

use civ_renderer::map_units::move_anim::{frame_dt, MoveAnimation, TokenPositionSink, Waypoint};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::pick::hex::HexCoord;
use civ_view_model::RenderLayersDto;

/// The selected unit of the frame before a refresh: where it stood, the
/// route the frame showed and its stack (`playerStackAt`).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MoveOrigin {
    /// Unit id (token id).
    pub id: String,
    /// Hex before the move.
    pub from: HexCoord,
    /// `overlays.pathRoute.hexes` of the frame (`[unit hex, ...fullPath]`),
    /// empty without a route preview.
    pub route: Vec<HexCoord>,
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

/// Captures the selected unit of `frame` (`selected` = `selectedId`).
#[must_use]
pub fn capture(frame: &RenderLayersDto, selected: Option<u64>) -> Option<MoveOrigin> {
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
    let route = frame
        .overlays
        .path_route
        .as_ref()
        .map(|r| r.hexes.iter().copied().map(hex).collect())
        .unwrap_or_default();
    Some(MoveOrigin {
        id: unit.id.to_string(),
        from: hex(unit.hex),
        route,
        stack,
    })
}

const fn adjacent(a: HexCoord, b: HexCoord) -> bool {
    let dq = b.q - a.q;
    let dr = b.r - a.r;
    matches!(
        (dq, dr),
        (1, 0) | (-1, 0) | (0, 1) | (0, -1) | (1, -1) | (-1, 1)
    )
}

/// The move of `origin` seen in the refreshed `frame`, if its unit now
/// stands on another hex reachable along the shown route (or one step away).
#[must_use]
pub fn detect(origin: &MoveOrigin, frame: &RenderLayersDto) -> Option<DetectedMove> {
    let unit = frame.units.iter().find(|u| u.id.to_string() == origin.id)?;
    let dest = hex(unit.hex);
    if dest == origin.from {
        return None;
    }
    let path: Vec<HexCoord> = if origin.route.first() == Some(&origin.from) {
        let k = origin.route.iter().skip(1).position(|h| *h == dest);
        match k {
            Some(k) => origin.route[1..=k + 1].to_vec(),
            None if adjacent(origin.from, dest) => vec![dest],
            None => return None,
        }
    } else if adjacent(origin.from, dest) {
        vec![dest]
    } else {
        return None;
    };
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

    fn origin(route: Vec<HexCoord>) -> MoveOrigin {
        MoveOrigin {
            id: "7".into(),
            from: HexCoord::new(0, 0),
            route,
            stack: vec!["7".into(), "8".into()],
        }
    }

    #[test]
    fn adjacency_is_the_axial_ring() {
        let o = HexCoord::new(3, 3);
        let ring = [(4, 3), (2, 3), (3, 4), (3, 2), (4, 2), (2, 4)];
        for (q, r) in ring {
            assert!(adjacent(o, HexCoord::new(q, r)));
        }
        assert!(!adjacent(o, HexCoord::new(4, 4)));
        assert!(!adjacent(o, o));
    }

    #[test]
    fn route_is_cut_at_the_reached_hex() {
        let route = vec![
            HexCoord::new(0, 0),
            HexCoord::new(1, 0),
            HexCoord::new(2, 0),
            HexCoord::new(3, 0),
        ];
        let o = origin(route);
        let k = o
            .route
            .iter()
            .skip(1)
            .position(|h| *h == HexCoord::new(2, 0));
        assert_eq!(k, Some(1));
        assert_eq!(&o.route[1..=2], &[HexCoord::new(1, 0), HexCoord::new(2, 0)]);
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

    /// The window loop end to end: a move order of the selected unit along
    /// the shown route glides through the waypoints of the web formula in
    /// the loop frames and ends on the engine destination; a refresh without
    /// a move starts nothing.
    #[test]
    fn window_loop_glides_a_player_move_along_the_route() {
        use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
        use crate::gpu3d::pacing::{FramePlan, LoopState};
        use crate::gpu3d::runtime::{
            test_move_anim, test_reload, test_scene, test_world, tick_move,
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
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let frame = scene.last_frame().expect("frame").clone();
        let me = frame.viewer.owner_id;
        let unit = frame
            .units
            .iter()
            .find(|u| u.owner_id == me && u.ruch_left > 0.0)
            .expect("player unit with moves")
            .clone();
        let id = unit.id.get();
        send(EngineCommand::SelectUnit { unit_id: id }).expect("select");
        scene.refresh().expect("refresh");
        let from = hex(unit.hex);
        // A reachable hex two steps away when there is one (else one step).
        let reach: Vec<HexCoord> = scene
            .last_frame()
            .expect("frame")
            .overlays
            .reachable
            .iter()
            .copied()
            .map(hex)
            .collect();
        let dist = |h: HexCoord| {
            let (dq, dr) = (h.q - from.q, h.r - from.r);
            (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
        };
        let dest = reach
            .iter()
            .copied()
            .find(|h| dist(*h) == 2)
            .or_else(|| reach.iter().copied().find(|h| dist(*h) == 1))
            .expect("reachable hex");
        scene.set_hover_hex(Some(dest)).expect("hover");
        let route: Vec<HexCoord> = scene
            .last_frame()
            .expect("frame")
            .overlays
            .path_route
            .as_ref()
            .expect("route preview")
            .hexes
            .iter()
            .copied()
            .map(hex)
            .collect();
        assert_eq!(route.first(), Some(&from));
        assert_eq!(route.last(), Some(&dest));
        let mut world = test_world(scene);
        let mut state = LoopState::new(640, 400);
        state.frame_ready();

        // 0 steps: a refresh without a move starts no glide.
        test_reload(&mut world, &engine, generation, 1.0).expect("reload");
        assert!(test_move_anim(&world).is_none(), "glide without a move");
        // Hover again (the refresh keeps the frame UI hover; make sure).
        let origin_frame = test_scene(&world).last_frame().expect("frame").clone();
        assert!(origin_frame.overlays.path_route.is_some(), "route kept");

        let pos = PositionDto::new(
            u16::try_from(dest.q).expect("q"),
            u16::try_from(dest.r).expect("r"),
        );
        send(EngineCommand::MoveUnit {
            unit_id: id,
            destination: pos,
            attack_unit_id: None,
        })
        .expect("MoveUnit");
        let t0 = 10.0;
        test_reload(&mut world, &engine, generation, t0).expect("reload after move");
        let after = test_scene(&world).last_frame().expect("frame").clone();
        let engine_dest = hex(after
            .units
            .iter()
            .find(|u| u.id.get() == id)
            .expect("unit")
            .hex);
        assert_eq!(engine_dest, dest, "engine moved the unit to the order hex");
        let anim = test_move_anim(&world)
            .expect("glide started")
            .animation()
            .clone();
        let units = test_scene(&world).units().expect("units");
        let path = &route[1..];
        let expected: Vec<Waypoint> = std::iter::once(from)
            .chain(path.iter().copied())
            .map(|h| units.token_placement(h))
            .collect();
        assert_eq!(anim.points(), expected.as_slice(), "waypoints = placements");
        let key = id.to_string();
        let token = |w: &crate::gpu3d::runtime::World| {
            test_scene(w)
                .units()
                .expect("units")
                .token(&key)
                .expect("token")
                .position()
        };
        // t0: the token stands on the start placement (not on the refreshed dest).
        assert_eq!(token(&world), expected[0], "t0 = start");
        // t_mid: half of the first segment (0.07 s).
        tick_move(&mut state, &mut world, t0 + 0.07, |e| panic!("{e}"));
        assert_eq!(state.plan(), FramePlan::Redraw, "glide asks for frames");
        state.frame_ready();
        let p = token(&world);
        let (a, b) = (expected[0], expected[1]);
        let want = (
            a.0 + (b.0 - a.0) * 0.5,
            a.1 + (b.1 - a.1) * 0.5,
            a.2 + (b.2 - a.2) * 0.5,
        );
        eprintln!("t_mid {p:?} want {want:?} start {a:?} next {b:?}");
        assert!(
            (p.0 - want.0).abs() < 1e-6
                && (p.1 - want.1).abs() < 1e-6
                && (p.2 - want.2).abs() < 1e-6
        );
        // t_end: frames of 0.05 s until the glide ends (0.14 s per hex).
        let mut now = t0 + 0.07;
        let mut frames = 0;
        while test_move_anim(&world).is_some() {
            now += 0.05;
            tick_move(&mut state, &mut world, now, |e| panic!("{e}"));
            state.frame_ready();
            frames += 1;
            assert!(frames < 100, "glide never ends");
        }
        let segs = path.len() as f64;
        assert!(now - t0 >= segs * 0.14 - 1e-9, "ended after {} s", now - t0);
        assert!(
            now - t0 < segs * 0.14 + 0.05 + 1e-9,
            "ended late {} s",
            now - t0
        );
        let end = token(&world);
        eprintln!("segments {segs} end {end:?} at {:.2} s", now - t0);
        assert_eq!(end, units_placement(&world, dest), "end = destination hex");
        // No more frames once it ended.
        tick_move(&mut state, &mut world, now + 0.05, |e| panic!("{e}"));
        assert_ne!(state.plan(), FramePlan::Redraw, "idle after the glide");
    }

    fn units_placement(w: &crate::gpu3d::runtime::World, h: HexCoord) -> Waypoint {
        crate::gpu3d::runtime::test_scene(w)
            .units()
            .expect("units")
            .token_placement(h)
    }
}
