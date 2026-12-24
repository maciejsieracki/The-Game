/**
 * controller/mapPress.ts — a mouse press on the map of the 3D window closes the side lists of this window
 * (R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224).
 *
 * In the web the map and the lists are one page, so any `pointerdown` outside a list closes it, whatever the button and
 * whatever the map does with it (`ui/hudPanelDismiss.ts:17-31`). Here the map window reports the press
 * (`src-tauri/src/gpu3d/state_event.rs`). Unlike `mapStateEvents.ts` nothing is read from the engine.
 */
import type { CameraFocusPanels } from './cameraFocusPanels.ts';
import type { Transport } from './transport.ts';

/** `PRESS_EVENT` in `state_event.rs`. */
export const EVENT_MAP_PRESS = 'map3d://map-press';

export interface MapPressDeps {
  transport: Pick<Transport, 'listen'>;
  /** Generation of the shown session, 0 = none; a press on the map of another one is not for this view. */
  sessionGeneration(): number;
  panels: Pick<CameraFocusPanels, 'mapPressed'>;
}

/** Call once per window. */
export function listenMapPress(deps: MapPressDeps): void {
  /** `MapPressed` in `state_event.rs`. */
  deps.transport.listen<{ sessionGeneration: number }>(EVENT_MAP_PRESS, ({ sessionGeneration }) => {
    if (sessionGeneration === deps.sessionGeneration()) deps.panels.mapPressed();
  }).catch(() => {});
}
