//! `main` hears of a march when the figure has arrived
//! (R-CLAUDE-R3D-D2-MAIN-POZYCJA-PO-DOJSCIU-20261224).
//!
//! In the web a march order leaves `u.q` / `u.r` alone: the stack stands on
//! its old hex, on the minimap and in the army list too, until the last frame
//! of the animation (`renderLoop`, `main.ts:44084-44196` @07d2fbd72: position,
//! movement, fog of the whole path, then `refreshFog` and `refreshD1bHud`).
//! The engine of the port moves the stack at once, so the event of such an
//! order ([`MainEvent::state_changed`]) waits here until the glide of the
//! window ([`super::move_anim`]) is over.
//!
//! The event is never lost and waits for a reason only: a glide in flight, or
//! a reload that this very iteration of the loop runs and that starts one.
//! [`Arrival::release`] asks for the reason in every iteration, so whatever
//! ends the march without an arrival (a reload after a command of `main`, an
//! end of turn, a loaded game, no glide at all, an error of the scene, a
//! battle over the map, a window without an area) sends the event with it.
//! A glide too slow to end ([`LIMIT_FACTOR`], [`LIMIT_SPARE_S`]) does too, and
//! so does the end of the loop, a panic included ([`super::runtime::LastEvents`]).

use civ_renderer::map_units::move_anim::ANIM_SEG_DUR;

use super::state_event::MainEvent;

/// The event waits at most this many times the length of the animation...
const LIMIT_FACTOR: f64 = 3.0;
/// ...plus this many seconds. A frame moves the figure by at most 0.1 s
/// (`main.ts:44060`), so below about 3 frames per second `main` is told first.
const LIMIT_SPARE_S: f64 = 1.0;

/// The orders `main` has not heard of yet.
#[derive(Debug, Default)]
pub struct Arrival {
    /// Session of the march and the number of its events: the march and the
    /// orders given on the way, whose state already has the new position.
    waiting: Option<(u64, usize)>,
    /// End of the wait, seconds of the loop clock; set by the first frame of
    /// the glide, so a slow reload does not use it up.
    limit: Option<f64>,
}

impl Arrival {
    /// The engine has accepted an order of the window in `generation`; `moved`
    /// = it moved a stack. What `main` hears of now goes to `to_main`.
    pub fn order(&mut self, generation: u64, moved: bool, to_main: &mut Vec<MainEvent>) {
        if moved {
            // The map takes no such order during a march: the last one is over.
            to_main.extend(self.take());
            self.waiting = Some((generation, 1));
            return;
        }
        match &mut self.waiting {
            Some((marching, events)) if *marching == generation => *events += 1,
            _ => to_main.push(MainEvent::state_changed(generation)),
        }
    }

    /// One iteration of the loop at `now` (seconds): the events whose march is
    /// over. `glide` = hexes of the glide in flight, `loading` = the frame of
    /// the march is loaded later in this iteration.
    pub fn release(
        &mut self,
        glide: Option<usize>,
        loading: bool,
        now: f64,
        to_main: &mut Vec<MainEvent>,
    ) {
        let over = match glide {
            Some(hexes) => {
                #[allow(clippy::cast_precision_loss)]
                let length = hexes as f64 * ANIM_SEG_DUR;
                let end = now + LIMIT_FACTOR * length + LIMIT_SPARE_S;
                now >= *self.limit.get_or_insert(end)
            }
            None => !loading,
        };
        if over {
            self.end(to_main);
        }
    }

    /// The loop is over, no figure arrives any more.
    pub fn end(&mut self, to_main: &mut Vec<MainEvent>) {
        to_main.extend(self.take());
    }

    fn take(&mut self) -> impl Iterator<Item = MainEvent> {
        self.limit = None;
        let (generation, events) = self.waiting.take().unwrap_or_default();
        (0..events).map(move |_| MainEvent::state_changed(generation))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Frames of `dt` seconds with a glide of `hexes`: the time from the first
    /// of them to the event.
    fn waits(arrival: &mut Arrival, hexes: usize, dt: f64, start: f64) -> f64 {
        let mut told = Vec::new();
        for frame in 0..100_000_u32 {
            let now = start + f64::from(frame) * dt;
            arrival.release(Some(hexes), false, now, &mut told);
            if !told.is_empty() {
                assert_eq!(told, [MainEvent::state_changed(7)]);
                return now - start;
            }
        }
        panic!("the event waits for ever");
    }

    /// The limit follows the length of the march and starts anew with each.
    #[test]
    fn the_wait_for_a_glide_has_a_limit() {
        let mut arrival = Arrival::default();
        for (start, hexes, limit) in [(0.0, 1, 1.42), (50.0, 5, 3.1), (60.0, 0, 1.0)] {
            let mut told = Vec::new();
            arrival.order(7, true, &mut told);
            // A reload of ten seconds is not a part of it.
            arrival.release(None, true, start, &mut told);
            assert_eq!(told, []);
            let waited = waits(&mut arrival, hexes, 0.01, start + 10.0);
            assert!((waited - limit).abs() < 0.011, "{hexes} hexes: {waited}");
            // The glide goes on: nothing is told twice.
            arrival.release(Some(hexes), false, start + 40.0, &mut told);
            arrival.release(None, false, start + 41.0, &mut told);
            assert_eq!(told, []);
        }
    }

    /// Orders of the march's session wait with it, others do not.
    #[test]
    fn orders_on_the_way_wait_for_the_same_session_only() {
        let (mut arrival, mut told) = (Arrival::default(), Vec::new());
        arrival.order(7, false, &mut told);
        assert_eq!(told, [MainEvent::state_changed(7)], "no march");
        arrival.order(7, true, &mut told);
        arrival.order(7, false, &mut told);
        assert_eq!(told.len(), 1);
        arrival.order(8, false, &mut told);
        assert_eq!(told[1..], [MainEvent::state_changed(8)], "another game");
        // A new march: the last one is over, whatever the loop has seen of it.
        arrival.order(8, true, &mut told);
        assert_eq!(told[2..], [7, 7].map(MainEvent::state_changed));
        arrival.release(None, false, 0.0, &mut told);
        assert_eq!(told[4..], [MainEvent::state_changed(8)]);
    }
}
