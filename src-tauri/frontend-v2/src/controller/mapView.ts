/**
 * controller/mapView.ts — 2D SVG ↔ 3D map view switch (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221).
 *
 * The web (pin 07d2fbd72) has only the 3D map and no such switch; the port keeps the
 * 2D SVG map in `main` and the native 3D window `map3d` (feature `gpu3d`). The choice is
 * stored in the Tauri settings file (like the language, I18N-SETTINGS), not in the save.
 * Rust (`src-tauri/src/lib.rs`): `get_map_view`, `set_map_view`, `focus_map3d`.
 */

import type { Transport } from './transport.ts';

export type MapView = '2d' | '3d';

export const TAURI_GET_MAP_VIEW = 'get_map_view' as const;
export const TAURI_SET_MAP_VIEW = 'set_map_view' as const;
export const TAURI_FOCUS_MAP3D = 'focus_map3d' as const;
/** Emitted to `main` when the player closes the 3D window (payload `'2d'`). */
export const EVENT_MAP_VIEW_CHANGED = 'map-view://changed' as const;
/**
 * Emitted to `main` when the first frame of a session is on screen in the 3D window
 * (payload `{ sessionGeneration }`).
 */
export const EVENT_MAP3D_FIRST_FRAME = 'map3d://first-frame' as const;

/** Response of the three commands (`MapViewStatus`, camelCase). */
export interface MapViewStatus {
  /** Build has a working 3D window (feature `gpu3d`). */
  available: boolean;
  /** Stored choice, `null` = none yet. */
  stored: MapView | null;
  /** View in effect: 3D by default when available, otherwise 2D. */
  view: MapView;
}

/** Fallback without a Tauri answer: 2D only (the SVG map always works). */
export const MAP_VIEW_FALLBACK: MapViewStatus = { available: false, stored: null, view: '2d' };

export function isMapView(value: unknown): value is MapView {
  return value === '2d' || value === '3d';
}

/** Same rule as `MapView::effective` in Rust (`settings.rs`). */
export function effectiveMapView(stored: MapView | null, available: boolean): MapView {
  return available ? (stored ?? '3d') : '2d';
}

export function otherMapView(view: MapView): MapView {
  return view === '3d' ? '2d' : '3d';
}

/** Validates the Rust answer; anything malformed becomes the 2D fallback. */
export function parseMapViewStatus(raw: unknown): MapViewStatus {
  if (!raw || typeof raw !== 'object') return MAP_VIEW_FALLBACK;
  const r = raw as Record<string, unknown>;
  const available = r.available === true;
  const stored = isMapView(r.stored) ? r.stored : null;
  const view = isMapView(r.view) ? r.view : effectiveMapView(stored, available);
  return { available, stored, view: available ? view : '2d' };
}

export interface MapViewClient {
  load(): Promise<MapViewStatus>;
  set(view: MapView): Promise<MapViewStatus>;
  focus3d(): Promise<MapViewStatus>;
}

export function createMapViewClient(transport: Pick<Transport, 'invoke'>): MapViewClient {
  const call = async (command: string, args: Readonly<Record<string, unknown>>) =>
    parseMapViewStatus(await transport.invoke<unknown>(command, args));
  return {
    async load() {
      try {
        return await call(TAURI_GET_MAP_VIEW, {});
      } catch {
        return MAP_VIEW_FALLBACK;
      }
    },
    set: (view) => call(TAURI_SET_MAP_VIEW, { view }),
    focus3d: () => call(TAURI_FOCUS_MAP3D, {}),
  };
}
