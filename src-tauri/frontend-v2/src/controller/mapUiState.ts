/**
 * controller/mapUiState.ts — the interface state of the map (R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224). It lives here;
 * the 3D window draws the map from it (`src-tauri/src/gpu3d/map_ui.rs`) and gets all of it after every change, also while
 * the 2D view is on. Web lines: `gra/src/main.ts` @07d2fbd72.
 */
import type { Transport } from './transport.ts';

/** Web `buildModeOpen`, `foundCityMode`, `activeImprovementKey`, `activeWonderId` (`:3044`, `:15328-15330`) as one value. */
export type MapBuildMode =
  | { kind: 'off' }
  | { kind: 'open' }
  | { kind: 'city' }
  | { kind: 'improvement'; key: string }
  | { kind: 'wonder'; key: string };

/** `MapUi` in `map_ui.rs`. */
interface MapUiState {
  sessionGeneration: number;
  /** `territoryBorderVisible`; the window shows the borders under the city panel anyway (`:15583`). */
  borders: boolean;
  /** `showTradeRoutesOverlay`. */
  tradeRoutes: boolean;
  /** `showWorkerOverlay`; its button is in the zoom row of the web, which this window does not have yet. */
  workers: boolean;
  /** `cityPanelViewCityId`. */
  cityPanel: number | null;
  /** There is no build panel yet, so main never calls `setBuildMode` and it stays off. */
  buildMode: MapBuildMode;
}

export interface MapUi {
  /** Web `territoryBorderVisible`: on while the city panel is open (`forceTerritoryBorderForCityPanel`, `:15572`). */
  readonly borders: boolean;
  readonly tradeRoutes: boolean;
  /** Web `toggleTerritoryBorderOnMap` (`:15618`). */
  toggleBorders(): void;
  /** Web `toggleTradeRoutesOverlayOnMap` (`:15411`). */
  toggleTradeRoutes(): void;
  /**
   * Web `applyCityPanelWorldView` (`:6589`): the city of the open panel, `null` = closed. Opening it ends the build mode
   * (`dismissMapOverlayModes`, `:7156`, `:7208`).
   */
  showCity(cityId: number | null): void;
  /** For the build panel: every change of the four web variables behind `MapBuildMode`. */
  setBuildMode(buildMode: MapBuildMode): void;
  /** Web `resetMapOverlayToggleDefaults` (`:15451`). Nothing is sent: a new session starts with these values there too. */
  newSession(sessionGeneration: number): void;
}

const START = { borders: true, tradeRoutes: true, workers: true, cityPanel: null, buildMode: { kind: 'off' } } as const;

export function createMapUi(transport: Pick<Transport, 'invoke'>): MapUi {
  let state: MapUiState = { sessionGeneration: 0, ...START };
  const change = (next: Partial<MapUiState>): void => {
    state = { ...state, ...next };
    // Refused when there is no 3D window: then nothing shows the state.
    transport.invoke<void>('gpu3d_input', { input: { kind: 'mapUi', ...state } }).catch(() => {});
  };
  return {
    get borders() { return state.borders || state.cityPanel !== null; },
    get tradeRoutes() { return state.tradeRoutes; },
    toggleBorders: () => change({ borders: !state.borders }),
    toggleTradeRoutes: () => change({ tradeRoutes: !state.tradeRoutes }),
    showCity(cityId) {
      if (cityId === state.cityPanel) return;
      change({ cityPanel: cityId, buildMode: cityId === null ? state.buildMode : START.buildMode });
    },
    setBuildMode: (buildMode) => change({ buildMode }),
    newSession(sessionGeneration) { state = { sessionGeneration, ...START }; },
  };
}
