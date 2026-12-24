/**
 * controller/mapStateEvents.ts — an order of the 3D map window refreshes the panels of this window
 * (R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223).
 *
 * In the web the map and the panels are one page, so each order ends with `refreshFog` / `refreshD1bHud`. Here the map
 * window sends its orders straight to the engine and tells this window afterwards (`src-tauri/src/gpu3d/state_event.rs`).
 * The event says only which session has changed; the values are read from the engine. Orders of this window give no
 * such event, their callers refresh the view themselves.
 */
import type { Transport } from './transport.ts';

/** `STATE_EVENT` in `state_event.rs`. */
export const EVENT_MAP_STATE = 'map3d://state-changed';

/** `StateChanged` in `state_event.rs`. */
interface MapStateChanged {
  sessionGeneration: number;
}

export interface MapStateRefreshDeps {
  transport: Pick<Transport, 'listen'>;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** An action of this window that ends with a new session view is running (founding, load, end of turn). */
  isBusy(): boolean;
  /** Reads the engine and refreshes the shown view; must not reject. */
  refresh(): Promise<void>;
  /** No event waits for another read: what needs one more read of its own (the city panel) does it now, once. */
  settled?(): void;
}

export interface MapStateRefresh {
  /** Call after every new session view. */
  presented(): void;
}

/** Call once per window. Events that come during a read share the next one, so the last read follows the last event. */
export function createMapStateRefresh(deps: MapStateRefreshDeps): MapStateRefresh {
  let reading = false;
  let again = false;
  /** Session whose view may be built from an answer older than the last event; 0 = none. */
  let late = 0;

  const request = async (): Promise<void> => {
    again = true;
    if (reading) return;
    reading = true;
    while (again) {
      again = false;
      await deps.refresh();
    }
    reading = false;
    deps.settled?.();
  };

  deps.transport.listen<MapStateChanged>(EVENT_MAP_STATE, ({ sessionGeneration }) => {
    const shown = deps.sessionGeneration();
    // The map window can already show a game that this window is still opening.
    if (sessionGeneration !== shown || deps.isBusy()) late = sessionGeneration;
    if (sessionGeneration === shown) void request();
  }).catch(() => {});

  return {
    presented() {
      if (late !== deps.sessionGeneration()) return;
      late = 0;
      void request();
    },
  };
}
