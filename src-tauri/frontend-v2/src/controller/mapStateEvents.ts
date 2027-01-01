/**
 * controller/mapStateEvents.ts — an order of the 3D map window refreshes the panels of this window
 * (R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223).
 *
 * In the web the map and the panels are one page, so each order ends with `refreshFog` / `refreshD1bHud`. Here the map
 * window sends its orders straight to the engine and tells this window afterwards (`src-tauri/src/gpu3d/state_event.rs`).
 * The event says only which session has changed; the values are read from the engine. Orders of this window give no
 * such event, their callers refresh the view themselves.
 */
import type { MinimapData } from '../ui/minimapHud';
import type { FinishedMarch } from './cameraFocus.ts';
import type { Transport } from './transport.ts';

/** `STATE_EVENT` in `state_event.rs`. */
export const EVENT_MAP_STATE = 'map3d://state-changed';

/** `ARRIVED_EVENT` in `state_event.rs`. */
export const EVENT_UNIT_ARRIVED = 'map3d://unit-arrived';

/** `VIEWPORT_EVENT` in `minimap_view.rs`. */
export const EVENT_MINIMAP_VIEW = 'map3d://minimap-view';

/** `MinimapView` in `minimap_view.rs`: the hexes the 3D camera sees, `null` = none (web `computeViewport`). */
export interface MinimapView {
  sessionGeneration: number;
  viewport: NonNullable<MinimapData['viewport']> | null;
}

/** `UnitArrived` in `state_event.rs`. */
interface UnitArrived extends FinishedMarch {
  sessionGeneration: number;
}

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

export interface UnitArrivedDeps extends Pick<MapStateRefreshDeps, 'transport' | 'sessionGeneration' | 'isBusy'> {
  /** The figure of a march ordered in the 3D window stands on its last hex. */
  arrived(march: FinishedMarch): void;
}

/**
 * Call once per window. The end of a march (web `renderLoop`, `gra/src/main.ts:44084-44204` @07d2fbd72) comes right
 * after the state event of its order. It is never kept for later: in the web a march that ends under a running end of
 * turn, a load or in another game leads to no other army either.
 */
export function listenUnitArrived(deps: UnitArrivedDeps): void {
  deps.transport.listen<UnitArrived>(EVENT_UNIT_ARRIVED, ({ sessionGeneration, unitId, turn }) => {
    if (sessionGeneration === deps.sessionGeneration() && !deps.isBusy()) deps.arrived({ unitId, turn });
  }).catch(() => {});
}

/**
 * Call once per window, before any game: the map window sends the view only when it changes. The web computes it in
 * `renderLoop` (`gra/src/main.ts:44321-44324` @07d2fbd72), here the camera is in the 3D window.
 */
export function listenMinimapView(
  transport: Pick<Transport, 'listen'>, show: (view: MinimapView) => void,
): void {
  transport.listen<MinimapView>(EVENT_MINIMAP_VIEW, show).catch(() => {});
}
