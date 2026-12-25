/**
 * controller/cameraFocus.ts — camera focus of the 3D map from the HTML UI (R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223).
 *
 * The web calls `camCtrl.focusAt` in `gra/src/main.ts` (pin 07d2fbd72; line numbers below). Here every such
 * place is one trigger that sends `focusHex` to the 3D window through the command `gpu3d_input`
 * (`src-tauri/src/gpu3d/camera.rs`, `WindowInput::FocusHex`). Jumps are instant, like in the web.
 *
 * The triggers have the names and signatures of the panel config callbacks, so a panel gets them directly
 * (`createMinimapHud({ onMinimapClick: focus.onMinimapClick, … })`). Selecting units, opening panels and the
 * positions belong to the host (`CameraFocusHost`): this module holds no game rules.
 *
 * Not here: the focus on the start hex of a new game (`:16422`) is made by Rust itself (`set_map_focus`).
 */
import type { Transport } from './transport.ts';

export const TAURI_GPU3D_INPUT = 'gpu3d_input' as const;

export interface HexRef {
  q: number;
  r: number;
}

/** Inputs of `WindowInput` which Rust accepts from the `main` window. */
export type FocusInput =
  | { kind: 'focusHex'; q: number; r: number; dist?: number }
  | { kind: 'saveFocus' }
  | { kind: 'restoreFocus' }
  | { kind: 'keyDown'; key: 'Escape' };

/** Distance for event cards and the first city of a seat (`:16422`, `:18993`, `:27043`, `:27082`). */
export const EVENT_FOCUS_DIST = 22;

/** Distance showing the whole city range (`:6596-6597`); `rangeHexes` = `cityRangeForPopulation`, from the engine. */
export function cityPanelFocusDist(rangeHexes: number): number {
  return Math.max(14, Math.min(42, 10 + rangeHexes * 3.8));
}

export interface CameraFocus {
  /** Without `dist` the camera keeps its distance. */
  focusHex(hex: HexRef, dist?: number): void;
  /** Remember the camera, unless one is already remembered. */
  save(): void;
  /** Return to the remembered camera. */
  restore(): void;
  /** The 3D window drops the unit selection in the engine; a move animation on the map goes on. */
  clearSelection(): void;
}

/** Fire and forget: without the 3D window (build without `gpu3d`, no adapter) there is no camera to move. */
export function createCameraFocus(transport: Pick<Transport, 'invoke'>): CameraFocus {
  const send = (input: FocusInput): void => {
    transport.invoke<void>(TAURI_GPU3D_INPUT, { input }).catch(() => {});
  };
  return {
    focusHex: ({ q, r }, dist) => send({ kind: 'focusHex', q, r, ...(dist === undefined ? {} : { dist }) }),
    save: () => send({ kind: 'saveFocus' }),
    restore: () => send({ kind: 'restoreFocus' }),
    clearSelection: () => send({ kind: 'keyDown', key: 'Escape' }),
  };
}

/**
 * Which units a cycle visits: `all` = every army (HUD arrows), `active` = with moves left or in a siege
 * (Space), `moves` = with moves left (after a move, after Explore) — `:7285-7306`.
 */
export type UnitCycleQueue = 'all' | 'active' | 'moves';

/** A march of the 3D window that is over: the unit that led it and the turn of the order. */
export interface FinishedMarch {
  unitId: number;
  turn: number;
}

/** City shown in the city panel; `rangeHexes` = its working range from the engine. */
export interface FocusCity extends HexRef {
  rangeHexes: number;
}

/** Where a click on an event card leads; `null` = not to a place on the map. */
export type EventFocusTarget =
  /** Card action `centerCamera` or a `map-focus` link (village, border march). */
  | { kind: 'hex'; hex: HexRef }
  /** `revolt-*`: focus the city, then open its panel. */
  | { kind: 'revolt'; cityId: string; hex: HexRef };

export interface CameraFocusHost {
  unitHex(unitId: string): HexRef | null;
  /** A promise = the selection is made by Rust; the camera moves after it. */
  selectUnit(unitId: string): void | Promise<void>;
  /**
   * Selects the next unit of the queue and returns its hex; `null` = none (the host clears the selection). With `march`
   * only when that march used up the moves of the selected army (`:44200-44202`); otherwise nothing changes, `null`.
   */
  cycleUnit(delta: -1 | 1, queue: UnitCycleQueue, march?: FinishedMarch): HexRef | null | Promise<HexRef | null>;
  /** World map with no blocking panel, animation or running end of turn (`:43936`). */
  canCycleWithSpace(): boolean;
  /** `null` = the owner has no capital on the map. */
  capitalHex(ownerId: number): HexRef | null;
  wonderHex(wonderId: string): HexRef | null;
  eventTarget(eventId: string): EventFocusTarget | null;
  /** Opens the city panel; the host then calls `onCityPanelOpen`. */
  openCityPanel(cityId: string): void;
}

export interface CameraFocusTriggers {
  /** Army list, `:26552`. */
  onSelectArmy(unitId: string): void;
  /** Arrows of the army bar `:26950` and of the unit card `:27022`. */
  onCycleUnit(delta: -1 | 1): void;
  /** Space, `:43931-43939`; for `keydown` of the window. */
  onKeyDown(event: KeyboardEvent): void;
  /** A march is over (`:44203`, the host checks whether it used up the moves) or the unit was set to explore (`:26120`). */
  onUnitDone(march?: FinishedMarch): void;
  /** The player's turn starts with `unitId` selected, `:7133`. */
  onTurnStart(selectedUnitId: string | null): void;
  /** A planned march step starts, `:31541`. */
  onMarchStep(unitId: string): void;
  /** A new unit is selected on the map, `:15000`. */
  onUnitSpawned(unitId: string): void;
  /** `:26981`. */
  onMinimapClick(q: number, r: number): void;
  /** `:27043`, `:18993`, `:27082`; `true` = the click was handled. */
  onEventClick(eventId: string): boolean;
  /** City panel opened `:7228` or switched to another city `:9144`. */
  onCityPanelOpen(city: FocusCity): void;
  /** City panel closed, `:6600-6603`. */
  onCityPanelClose(): void;
  /** Wonder notice "Show on map", `:5524`. */
  onShowWonder(wonderId: string): void;
  /** Crosshair in the diplomacy list and audience, `:35115`. */
  onFocusCapital(ownerId: number): void;
  /** Hot seat: capital of the new seat (`:14021`), or its start hex while it has no city (`:43878`). */
  onSeatChanged(ownerId: number, startHex: HexRef | null): void;
}

export function isTextInput(element: Element | null): boolean {
  return element !== null
    && (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA' || (element as HTMLElement).isContentEditable);
}

/** Runs `next` at once for a plain value, later for a promise; hosts handle their own errors. */
function after<T>(value: T | Promise<T>, next: (value: T) => void): void {
  if (value instanceof Promise) void value.then(next);
  else next(value);
}

export function createCameraFocusTriggers(camera: CameraFocus, host: CameraFocusHost): CameraFocusTriggers {
  const focus = (hex: HexRef | null, dist?: number): void => {
    if (hex) camera.focusHex(hex, dist);
  };
  const cycle = (delta: -1 | 1, queue: UnitCycleQueue, march?: FinishedMarch): void => (
    after(host.cycleUnit(delta, queue, march), (hex) => focus(hex))
  );
  const focusUnit = (unitId: string): void => focus(host.unitHex(unitId));
  const focusCapital = (ownerId: number): void => focus(host.capitalHex(ownerId));

  return {
    onSelectArmy: (unitId) => after(host.selectUnit(unitId), () => focusUnit(unitId)),
    onCycleUnit: (delta) => cycle(delta, 'all'),
    onKeyDown: (event) => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.defaultPrevented) return; // Space on a focused list row has already selected that army
      if (isTextInput(document.activeElement) || event.repeat || !host.canCycleWithSpace()) return;
      event.preventDefault();
      cycle(1, 'active');
    },
    onUnitDone: (march) => cycle(1, 'moves', march),
    onTurnStart: (selectedUnitId) => {
      if (selectedUnitId !== null) focusUnit(selectedUnitId);
    },
    onMarchStep: focusUnit,
    onUnitSpawned: focusUnit,
    onMinimapClick: (q, r) => camera.focusHex({ q, r }),
    onEventClick: (eventId) => {
      const target = host.eventTarget(eventId);
      if (!target) return false;
      camera.focusHex(target.hex, EVENT_FOCUS_DIST);
      if (target.kind === 'revolt') host.openCityPanel(target.cityId);
      return true;
    },
    onCityPanelOpen: (city) => {
      camera.save();
      camera.focusHex(city, cityPanelFocusDist(city.rangeHexes));
    },
    onCityPanelClose: () => camera.restore(),
    onShowWonder: (wonderId) => focus(host.wonderHex(wonderId)),
    onFocusCapital: focusCapital,
    onSeatChanged: (ownerId, startHex) => {
      focusCapital(ownerId);
      focus(startHex, EVENT_FOCUS_DIST);
    },
  };
}
