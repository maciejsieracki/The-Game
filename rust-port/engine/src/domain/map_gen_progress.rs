//! D4 POSTEP-GENERACJI: map generation progress (port of `reportMapGenPhase` and the progress calls of the
//! web generator). Pin `07d2fbd72`: `gra/src/map/mapGenProgress.ts` (`MAP_GEN_PHASE_TOTAL`, `reportMapGenPhase`),
//! `gra/src/map/generator.ts` (`generujSwiat` :847-849 and the calls at :213-744, :507-508, :542, :552),
//! `gra/src/map/gen-helpers.ts` (`generateRivers` report calls :11826-11926, `topUpRiverGridCoverage`
//! :11957, :12072, :12078).
//!
//! The receiver (sink) is set for the duration of one bridge call on the current thread
//! ([`install_progress_sink`] returns a [`ProgressScope`] that restores the previous receiver on drop, also while
//! unwinding). The generator takes no parameter for it. Without a receiver every report is a single `None` check
//! and nothing is emitted. Reports never touch `hexes` or the `rand` stream.
//!
//! Event order and values are the web ones: `Prep 0` (generujSwiat), `Prep 100` (generateMap), phases 2-10 at the
//! same points as the web calls, and finally `Done 100` (`'Gotowe'`, generujSwiat). The engine sends the key, not
//! the Polish label; the screen (D2-33) translates it.

use std::cell::RefCell;

use serde::Serialize;

/// Web `MAP_GEN_PHASE_TOTAL` (mapGenProgress.ts:6).
pub const MAP_GEN_PHASE_TOTAL: u32 = 10;

/// Phase keys: web `MAP_GEN_PHASE_LABELS` keys (mapGenProgress.ts:12-23) plus `Done` (web label `'Gotowe'`,
/// generator.ts:849). The labels themselves are not sent: the screen translates the key.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum MapGenPhaseKey {
    Prep,
    Terrain,
    LandSea,
    Relief,
    Coast,
    RiversMain,
    RiversFill,
    Forest,
    Deposits,
    Starts,
    Done,
}

/// One report, the web `onProgress(faza, pct, phaseNum, phaseTotal)` in the JSON form of the bridge
/// (`phaseKey`, `pct`, `phaseNum`, `phaseTotal`; camelCase).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MapGenProgress {
    pub phase_key: MapGenPhaseKey,
    pub pct: u32,
    pub phase_num: u32,
    pub phase_total: u32,
}

/// Receiver of the reports of one bridge call (runs on the thread that generates the map).
pub type MapGenProgressSink = Box<dyn FnMut(MapGenProgress)>;

thread_local! {
    static SINK: RefCell<Option<MapGenProgressSink>> = const { RefCell::new(None) };
}

/// Restores the receiver that was set before [`install_progress_sink`] (drop, also during a panic).
#[must_use = "the receiver is removed when the scope is dropped"]
pub struct ProgressScope {
    previous: Option<MapGenProgressSink>,
}

/// Sets `sink` as the receiver of this thread until the returned scope is dropped.
pub fn install_progress_sink(sink: MapGenProgressSink) -> ProgressScope {
    let previous = SINK.with(|slot| slot.replace(Some(sink)));
    ProgressScope { previous }
}

impl Drop for ProgressScope {
    fn drop(&mut self) {
        let previous = self.previous.take();
        // `try_with`: during thread teardown the slot may be gone; then the receiver is simply dropped.
        let _ = SINK.try_with(|slot| slot.replace(previous));
    }
}

fn emit(event: MapGenProgress) {
    SINK.with(|slot| {
        if let Some(sink) = slot.borrow_mut().as_mut() {
            sink(event);
        }
    });
}

/// Web `reportMapGenPhase(onProgress, phaseNum, faza, localPct)` (mapGenProgress.ts:33-47), same operations in the
/// same order as the JS: clamp to 0..100, global share, `Math.round`, cap 99 (100 only on the last phase at 100).
pub fn report_map_gen_phase(phase_num: u32, phase_key: MapGenPhaseKey, local_pct: f64) {
    let has_sink = SINK.with(|slot| slot.borrow().is_some());
    if !has_sink {
        return;
    }
    debug_assert!(!local_pct.is_nan(), "web Math.min/max would propagate NaN");
    let clamped = local_pct.clamp(0.0, 100.0);
    let total = MAP_GEN_PHASE_TOTAL;
    let global_pct = (f64::from(phase_num) - 1.0 + clamped / 100.0) / f64::from(total) * 100.0;
    let capped = if phase_num >= total && clamped >= 100.0 {
        100.0
    } else {
        99.0_f64.min(global_pct.round())
    };
    emit(MapGenProgress {
        phase_key,
        pct: capped as u32,
        phase_num,
        phase_total: total,
    });
}

/// Web `generujSwiat` start: `reportMapGenPhase(onProgress, 1, prep, 0)` (generator.ts:847).
pub fn report_generation_start() {
    report_map_gen_phase(1, MapGenPhaseKey::Prep, 0.0);
}

/// Web `onProgress?.('Gotowe', 100, MAP_GEN_PHASE_TOTAL, MAP_GEN_PHASE_TOTAL)` (generator.ts:849).
pub fn report_generation_done() {
    emit(MapGenProgress {
        phase_key: MapGenPhaseKey::Done,
        pct: 100,
        phase_num: MAP_GEN_PHASE_TOTAL,
        phase_total: MAP_GEN_PHASE_TOTAL,
    });
}

/// `generateRivers` local progress (gen-helpers `report`, forwarded by generator.ts:507-508 as phase 6, 0-100).
pub fn report_rivers_main_local(local_pct: f64) {
    report_map_gen_phase(6, MapGenPhaseKey::RiversMain, local_pct);
}

/// `topUpRiverGridCoverage` local progress, forwarded by generator.ts:541-543 as phase 7 (`5 + localPct * 0.75`).
pub fn report_rivers_fill_local(local_pct: f64) {
    report_map_gen_phase(7, MapGenPhaseKey::RiversFill, 5.0 + local_pct * 0.75);
}
