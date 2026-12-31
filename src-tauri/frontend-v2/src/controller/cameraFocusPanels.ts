/**
 * controller/cameraFocusPanels.ts — the ported panels whose clicks move the 3D camera, mounted in the session view
 * (R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223).
 *
 * Mounted: minimap with the buttons of the borders and the trade routes, army list and diplomacy list (`diploListMount.ts`) with their toolbar medallions, Space. Every value
 * comes from Rust: `render_session` (map, fog, owners, cities, units) and the session state (`get_state`, `select_unit`).
 * The other triggers of `cameraFocus.ts` wait for data of the engine; see `tabela-montaz.md` of the topic. Web lines:
 * `gra/src/main.ts` @07d2fbd72.
 */
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import { getLanguage, t, tryT } from '../i18n';
import { createArmyListHud, setArmyListSelectedId } from '../ui/armyListHud';
import type { ArmyListEntry, ArmyListHudApi } from '../ui/armyListHud';
import { formatArmiaLabel } from '../ui/formatPlI18n';
import { unitTypeDisplay } from '../ui/engineTextKeys.ts';
import { createMapToolbarHud } from '../ui/mapToolbarHud';
import type { MapToolbarHudApi } from '../ui/mapToolbarHud';
import { createMinimapHud } from '../ui/minimapHud';
import type { MinimapData, MinimapHudApi } from '../ui/minimapHud';
import type { EngineCommand } from './bridgeTypes.ts';
import { createCameraFocusTriggers } from './cameraFocus.ts';
import type { CityListPanel } from './cityListMount.ts';
import type { CameraFocus, FinishedMarch, HexRef, UnitCycleQueue } from './cameraFocus.ts';
import type { MinimapView } from './mapStateEvents.ts';
import type { DiploListPanel } from './diploListMount.ts';
import { HUMAN_OWNER_ID } from './foundFirstCity.ts';
import { showHintMessage } from './hintToast.ts';
import type { MapUi } from './mapUiState.ts';

/**
 * Brightness of explored hexes on the minimap: a drawing constant of the web (`game/visibility.ts:31`), like the
 * terrain colours inside the panel. The catalog of the bridge does not carry it.
 */
export const FOG_EXPLORED_BRIGHTNESS = 0.175;

// ─── Data of the panels ──────────────────────────────────────────────────────

/** `UnitViewDto` (`view-model/src/units.rs:12`). */
interface FrameUnit {
  id: number;
  ownerId: number;
  typeId: string;
  hex: HexRef;
  ruchMax: number;
  ruchLeft: number;
  hp: number;
  hpMax: number | null;
  inGarnizon: boolean;
}

/** Part of `RenderLayersDto` (`view-model/src/root.rs:62`) read here. */
interface Frame {
  viewer: { ownerId: number };
  fog: { state: number[] };
  owners: Array<{ ownerId: number; color: number }>;
  cities: Array<{ ownerId: number; hex: HexRef }>;
  units: FrameUnit[];
}

const frameOf = (rendered: RenderSessionSnapshot): Frame => rendered.frame as unknown as Frame;

/** Web `TEREN_MINIMAP_KEY` (`map/terrain-names.ts`): terrain id → key of the minimap colours. */
const MINIMAP_TERRAIN: Readonly<Record<string, string>> = {
  laka: 'Laka',
  rownina: 'Rownina',
  wzgorza: 'Wzgorza',
  gory: 'Gory',
  plytkie_morze: 'Wybrzeze',
  morze: 'Morze',
  pustynia: 'Pustynia',
  polarny: 'Polarny',
};
/** `FogState` (`view-model/src/map.rs:164`). */
const MINIMAP_FOG = ['hidden', 'explored', 'visible'] as const;

/**
 * Web `getMinimapData` (`map/minimap.ts`) from the map and frame of `render_session`. Without `viewport`: the
 * camera is in the 3D window, its view is added by the panels (`CameraFocusPanels.cameraView`).
 */
export function minimapData({ map, frame: rawFrame }: RenderSessionSnapshot): MinimapData {
  const frame = rawFrame as unknown as Frame;
  const colors = new Map(frame.owners.map((o) => [o.ownerId, `#${o.color.toString(16).padStart(6, '0')}`]));
  const key = ({ q, r }: HexRef): string => `${q},${r}`;
  const fogAt = new Map(map.hexes.map((hex, i) => [key(hex.coord), frame.fog.state[i] ?? 0]));

  // Foreign cities show on explored hexes; the frame lists only the units that the player sees.
  const cities = frame.cities.filter((c) => c.ownerId === frame.viewer.ownerId || (fogAt.get(key(c.hex)) ?? 0) > 0);
  const units = frame.units.filter((u) => !u.inGarnizon);
  const markers = [
    ...cities.map((c) => ({ ...c.hex, kind: 'city' as const, color: colors.get(c.ownerId) ?? '#ffd479' })),
    ...units.map((u) => ({ ...u.hex, kind: 'unit' as const, color: colors.get(u.ownerId) ?? '#ffffff' })),
  ];
  const ownerColor = new Map<string, string>();
  for (const marker of markers) if (!ownerColor.has(key(marker))) ownerColor.set(key(marker), marker.color);

  return {
    cols: map.width,
    rows: map.height,
    hexes: map.hexes.map(({ coord, terenBazowy }, i) => {
      const fog = MINIMAP_FOG[frame.fog.state[i] ?? 0] ?? 'hidden';
      return {
        q: coord.q,
        r: coord.r,
        teren: MINIMAP_TERRAIN[terenBazowy] ?? 'Rownina',
        fog,
        ownerColor: fog === 'hidden' ? undefined : ownerColor.get(key(coord)),
      };
    }),
    markers,
  };
}

/** One army = units of one owner on one hex; garrison apart (web `stackRenderKey` without `stackGroupId`). */
function stacksOf<U>(units: readonly U[], keyOf: (unit: U) => string): U[][] {
  const stacks = new Map<string, U[]>();
  for (const unit of units) {
    const stack = stacks.get(keyOf(unit));
    if (stack) stack.push(unit);
    else stacks.set(keyOf(unit), [unit]);
  }
  return [...stacks.values()];
}

/**
 * Web `buildPlayerArmyListEntries` (`:8218`). The state has no sentry, auto-explore, field fortification or
 * generals (`RENDER_FRAME_STATE_DEFAULTS`, `render_frame.rs`), so there is no status badge and no leader title.
 */
export function armyEntries(rendered: RenderSessionSnapshot): ArmyListEntry[] {
  const { viewer, units } = frameOf(rendered);
  const own = units.filter((u) => u.ownerId === viewer.ownerId);
  return stacksOf(own, (u) => `${u.hex.q},${u.hex.r},${u.inGarnizon}`).map((stack): ArmyListEntry => {
    const lead = stack[0]!;
    const types = [...new Set(stack.map((u) => u.typeId))];
    const ruchLeft = Math.min(...stack.map((u) => u.ruchLeft));
    const details = [
      ...(stack.length > 1 ? [t('army-list-stack')] : []),
      ...(ruchLeft === 0 ? [t('army-list-moves-used')] : []),
    ];
    // Shown names are translated (locales/en/data.ftl `data-unit-*`); `unitTypeId` and the icon keep the engine typeId.
    const typeName = (typeId: string): string => unitTypeDisplay(tryT, typeId);
    let name = typeName(lead.typeId);
    if (stack.length > 1) name = types.length === 1 ? `${typeName(lead.typeId)} ×${stack.length}` : formatArmiaLabel(stack.length);
    return {
      id: String(lead.id),
      unitTypeId: lead.typeId,
      unitTypeName: typeName(lead.typeId),
      name,
      unitCount: stack.length,
      hexLabel: `(${lead.hex.q}, ${lead.hex.r})`,
      ...(details.length > 0 ? { detailLine: details.join(' · ') } : {}),
      ...(types.length > 1 ? { metaLine: types.map(typeName).join(', ') } : {}),
      ruchLeft,
      ruchMax: Math.max(...stack.map((u) => u.ruchMax)),
      hp: stack.reduce((sum, u) => sum + u.hp, 0),
      hpMax: stack.reduce((sum, u) => sum + (u.hpMax ?? u.hp), 0),
      inGarnizon: lead.inGarnizon,
      status: lead.inGarnizon ? 'garrison' : null,
    };
  }).sort((a, b) => a.name.localeCompare(b.name, getLanguage()));
}

/** Part of `PlayableState` (`playable.rs:681`) read here; empty siege fields are left out by Rust. */
export interface FocusSessionState {
  selectedUnitId?: number | null;
  turn?: number;
  units: Array<{ id: number; ownerId: number; position: { x: number; y: number }; movement: number }>;
  cities: Array<{ id: number; ownerId: number; position: { x: number; y: number } }>;
  oblegane?: number[];
  oblegaCityByUnit?: Record<string, number>;
  /** Marches that go on in the next turns; left out by Rust when there is none. */
  plannedMarches?: Array<{ unitId: number }>;
}

type StateUnit = FocusSessionState['units'][number];
const hexKeyOf = ({ position }: { position: { x: number; y: number } }): string => `${position.x},${position.y}`;
/** Web `stackCanMove` (`:14701`). */
const stackCanMove = (stack: readonly StateUnit[]): boolean => Math.min(...stack.map((u) => u.movement)) > 0;

/**
 * Whether the selected army has just used up its moves with `march` (`:44200-44202`). A march with an attack at its end
 * stays planned in the engine, so it leads to no other army, like the battle window of the web.
 */
export function marchUsedUpMoves(state: FocusSessionState, { unitId, turn }: FinishedMarch): boolean {
  const unit = state.units.find((u) => u.id === unitId && u.ownerId === HUMAN_OWNER_ID);
  if (!unit || state.selectedUnitId !== unitId || state.turn !== turn) return false;
  if (state.plannedMarches?.some((plan) => plan.unitId === unitId)) return false;
  return !stackCanMove(state.units.filter((u) => u.ownerId === HUMAN_OWNER_ID && hexKeyOf(u) === hexKeyOf(unit)));
}

/**
 * The new unit to show after an end of turn: the last of `ids` in the order of the engine (`:15014-15020`), `null` when
 * it stands with other own units: the web asks there about joining them and selects nothing (`:14983-14994`). Its other
 * case, a unit on its way to a general, needs `followGeneral`, which the state does not have.
 */
export function newUnitToShow(state: FocusSessionState, ids: ReadonlySet<number>): StateUnit | null {
  const own = state.units.filter((u) => u.ownerId === HUMAN_OWNER_ID);
  const unit = own.filter((u) => ids.has(u.id)).pop();
  if (!unit || own.some((u) => u.id !== unit.id && hexKeyOf(u) === hexKeyOf(unit))) return null;
  return unit;
}

/**
 * Next army of the player after the selected one, `null` = none in the queue (web `cycleToAdjacentPlayerUnit`
 * `:7309` with `game/army-cycle.ts` and `game/next-active-unit.ts`). Order: `q + r`, then `q`, then `r`.
 */
export function nextArmy(
  state: FocusSessionState, delta: -1 | 1, queue: UnitCycleQueue,
): FocusSessionState['units'][number] | null {
  const besieged = state.cities.filter((c) => state.oblegane?.includes(c.id));
  const ownBesieged = new Set(besieged.filter((c) => c.ownerId === HUMAN_OWNER_ID).map(hexKeyOf));
  const inSiege = (unit: StateUnit): boolean => ownBesieged.has(hexKeyOf(unit))
    || besieged.some((c) => c.id === state.oblegaCityByUnit?.[String(unit.id)]);

  const leads = stacksOf(state.units.filter((u) => u.ownerId === HUMAN_OWNER_ID), hexKeyOf).flatMap((stack) => {
    const lead = queue === 'all' || stackCanMove(stack) ? stack[0] : queue === 'active' ? stack.find(inSiege) : undefined;
    return lead ? [lead] : [];
  }).sort((a, b) => (a.position.x + a.position.y) - (b.position.x + b.position.y)
    || a.position.x - b.position.x || a.position.y - b.position.y);
  if (leads.length === 0) return null;

  const selected = state.units.find((u) => u.id === state.selectedUnitId);
  const at = selected ? leads.findIndex((u) => hexKeyOf(u) === hexKeyOf(selected)) : -1;
  const from = at < 0 && delta < 0 ? 0 : at;
  return leads[(from + delta + leads.length) % leads.length]!;
}

// ─── Panels ──────────────────────────────────────────────────────────────────

/** `ClearSelection` (`bridge.rs:60`) is missing in the TypeScript mirror of the commands. */
export type FocusCommand = EngineCommand | { kind: 'clear_selection' };

export interface CameraFocusPanelsDeps {
  camera: CameraFocus;
  mapUi: Pick<MapUi, 'borders' | 'tradeRoutes' | 'toggleBorders' | 'toggleTradeRoutes'>;
  /** The 3D window works: only it draws the borders and the trade routes. */
  has3d(): boolean;
  send(command: FocusCommand): Promise<{ result: { state?: unknown }; sessionGeneration?: number }>;
  /** `render_session` of the given session, decoded. */
  renderSession(sessionGeneration: number): Promise<RenderSessionSnapshot>;
  /** Web `endTurnInProgress`. */
  isTurnEnding(): boolean;
  /** Web `isCityUnitPickOpen` (`:6748`). */
  isCityPickOpen(): boolean;
  /** Before a unit is selected: web `selectPlayerUnit` closes the city panel (`:7245`). */
  closeCityPanel(): void;
  /** Web `isCityPanelOpen`, read by `onOpenCities` (`main.ts:26649`). */
  isCityPanelOpen(): boolean;
  diploList: Pick<DiploListPanel, 'isOpen' | 'wars' | 'read' | 'open' | 'close'>;
  cityList: Pick<CityListPanel, 'isOpen' | 'read' | 'open' | 'close'>;
  /**
   * Web `hideHexContextPanel` (`:13700`) for the actions of these panels which close the hex panel: a list opened from
   * a medallion (`closeAllMapToolbarModes`, `:8502`), a selected unit (`selectPlayerUnit`, `:7250`) and the borders
   * button of the minimap (`toggleTerritoryBorderOnMap`, `:15621`).
   */
  closeHexPanel(): void;
}

export interface CameraFocusPanels {
  /** Shows the panels of a session; panels of an earlier view are removed first. */
  mount(rendered: RenderSessionSnapshot, selectedUnitId: number | null): void;
  unmount(): void;
  /** Web `dismissPlayerUnitSelectionIfAny` (`:7138`); needs the 3D window. */
  dismissSelection(): void;
  /** State of the engine after the running actions; `null` = no panels or another session view came meanwhile. */
  readState(): Promise<{ state: FocusSessionState; sessionGeneration: number | undefined } | null>;
  /** Web `selectPlayerUnit` (`:7233`): selects the unit if `allowed` accepts the current state of the engine. */
  selectUnitIf(
    unitId: number, allowed: (state: FocusSessionState, sessionGeneration: number | undefined) => boolean,
  ): Promise<void>;
  /**
   * Reads the session again and shows it in the same panels, then gives it to `apply`. Nothing happens when another
   * session view came meanwhile. In the queue of the panels, so a selection made here is never overwritten by an
   * older answer.
   */
  refresh(apply: (state: FocusSessionState, rendered: RenderSessionSnapshot) => void): Promise<void>;
  /** A march of the 3D window is over: web end of the animation, `:44197-44204`. */
  marchFinished(march: FinishedMarch): void;
  /**
   * What the camera of the 3D window sees now, for the frame on the minimap; kept for the panels of later session
   * views of the same game (the window sends a view only when it changes).
   */
  cameraView(view: MinimapView): void;
  /**
   * After an end of turn: selects a new unit of the player and moves the camera to it (`flushDeferredPlayerUnitReveals`,
   * `:15009`). `before` = the view of the turn that has ended.
   */
  showNewUnit(before: RenderSessionSnapshot | null): void;
  /** Web `dismissToolbarSidePanels` (`:7146`). */
  hideLists(): void;
  /**
   * A press on the map of the 3D window: web `bindHudPanelOutsideDismiss` (`ui/hudPanelDismiss.ts`), whose
   * `pointerdown` cannot reach this window. The news may come late; a press from before the player opened the list
   * leaves the list open. Reads nothing from the engine.
   */
  mapPressed(): void;
  /** Hides or shows the panels, also those of the next session views: web `setMapHudChromeSuppressed` (`ui/hud.ts`). */
  setHidden(hidden: boolean): void;
  /** The diplomacy list was opened or closed, or has new values, or the 3D window started or stopped to work. */
  redrawToolbar(): void;
  /** Texts again after a language change. */
  redraw(): void;
}

interface Mounted {
  rendered: RenderSessionSnapshot;
  minimapData: MinimapData;
  minimap: MinimapHudApi;
  toolbar: MapToolbarHudApi;
  armies: ArmyListHudApi;
}

/** Call once: the keyboard listeners stay for the whole life of the window and act only while panels are mounted. */
export function createCameraFocusPanels(deps: CameraFocusPanelsDeps): CameraFocusPanels {
  let view: Mounted | null = null;
  let unitHexes = new Map<string, HexRef>();
  /** The last view of the 3D camera. */
  let camera3d: MinimapView | null = null;
  /** The frame of the game shown by `rendered`; none while the 3D window does not work. */
  const viewportOf = (rendered: RenderSessionSnapshot): MinimapData['viewport'] => (
    deps.has3d() && camera3d?.sessionGeneration === rendered.sessionGeneration ? camera3d.viewport ?? undefined : undefined
  );
  const drawViewport = (): void => { view?.minimap.updateViewport(viewportOf(view.rendered)); };

  /** One action at a time, so that quick keys and clicks each start from the result of the previous one. */
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(action: (current: Mounted) => Promise<T>): Promise<T | null> => {
    const started = view;
    const run = queue.then(() => (started !== null && started === view ? action(started) : null))
      // Rust refuses e.g. the selection of a unit during a siege battle: nothing moves then.
      .catch((error: unknown) => { console.warn('camera focus panels:', error); return null; });
    queue = run;
    return run;
  };

  /** Sends the command; `null` when another session view came meanwhile. */
  const answerAfter = async (current: Mounted, command: FocusCommand) => {
    const { result, sessionGeneration } = await deps.send(command);
    const state = result.state as FocusSessionState;
    if (current !== view) return null;
    unitHexes = new Map(state.units.map((u) => [String(u.id), { q: u.position.x, r: u.position.y }]));
    setArmyListSelectedId(state.selectedUnitId == null ? null : String(state.selectedUnitId));
    return { state, sessionGeneration };
  };
  const stateAfter = async (current: Mounted, command: FocusCommand): Promise<FocusSessionState | null> => (
    (await answerAfter(current, command))?.state ?? null
  );

  /** Shows a newer frame; an open list keeps its scroll position and the row with the focus. */
  const showFrame = (current: Mounted, rendered: RenderSessionSnapshot, selectedUnitId: number | null): void => {
    const { armies, minimap } = current;
    const rows = () => Array.from(armies.el.querySelectorAll<HTMLElement>('.sl-item'));
    const scrolled = armies.el.querySelector('.sl-scroll')?.scrollTop ?? 0;
    const focused = rows().findIndex((row) => row === document.activeElement);
    const focusedId = focused < 0 ? undefined : armyEntries(current.rendered)[focused]?.id;
    current.rendered = rendered;
    current.minimapData = minimapData(rendered);
    minimap.update();
    setArmyListSelectedId(selectedUnitId === null ? null : String(selectedUnitId)); // draws the open list
    const list = armies.el.querySelector('.sl-scroll');
    if (list) list.scrollTop = scrolled;
    if (focusedId !== undefined) {
      rows()[armyEntries(rendered).findIndex((army) => army.id === focusedId)]?.focus({ preventScroll: true });
    }
  };

  /** Web `dismissToolbarSidePanels` (`:7146`): the army, diplomacy and city lists. */
  const hideLists = (): void => {
    view?.armies.hide();
    deps.diploList.close();
    deps.cityList.close();
  };

  /**
   * Web `selectPlayerUnit` with `keepListOpen = false` (`:7241`, `:7264`, `:7269`): the army list and the diplomacy UI
   * close; the city list stays open (the web selection does not touch `cityListHud`).
   */
  const closeSelectionLists = (): void => {
    view?.armies.hide();
    deps.diploList.close();
  };

  let hidden = false;
  const applyHidden = ({ minimap, toolbar }: Mounted): void => {
    if (hidden) hideLists();
    minimap.el.style.display = hidden ? 'none' : 'flex';
    toolbar.el.style.display = hidden ? 'none' : 'flex';
  };

  /** Medallions of panels without data stay hidden, the others keep their web places. */
  const drawToolbar = ({ toolbar, minimap }: Mounted): void => {
    minimap.el.querySelector<HTMLElement>('.civ-minimap-tools')!.style.display = deps.has3d() ? '' : 'none';
    toolbar.update();
    toolbar.el.querySelectorAll<HTMLElement>('.tb:not([data-act="army"], [data-act="diplo"], [data-act="cities"])').forEach((b) => { b.style.visibility = 'hidden'; });
  };

  /**
   * The last click on a medallion. A press on the map takes the focus from this window, so while this window has
   * kept it since that click (`left` = false), every press reported now is older than the click.
   */
  let asked = { left: true, dismissed: false };
  window.addEventListener('blur', () => { asked.left = true; });

  const toggleArmyList = (): void => {
    const click = { left: false, dismissed: false };
    asked = click;
    void enqueue(async (current) => {
      await stateAfter(current, { kind: 'clear_selection' }); // `:26675`
      if (current !== view) return;
      if (current.armies.isOpen()) {
        current.armies.hide();
        return;
      }
      deps.closeHexPanel(); // `closeAllMapToolbarModes`, `:8502`
      deps.diploList.close(); // `closeAllMapToolbarModes`, `:8486`
      deps.cityList.close(); // `closeAllMapToolbarModes`, `:8488`
      // Units may have moved in the 3D window since the view was built.
      const rendered = await deps.renderSession(current.rendered.sessionGeneration);
      if (current !== view || rendered.sessionGeneration !== current.rendered.sessionGeneration) return;
      current.rendered = rendered;
      current.minimapData = minimapData(rendered);
      current.minimap.update();
      if (click.dismissed) return; // the map was pressed while the engine was answering
      current.armies.show();
      drawToolbar(current);
    });
  };

  /** Web `toggleDiploListFromToolbar` (`:8506`). */
  const toggleDiploList = (): void => {
    const click = { left: false, dismissed: false };
    asked = click;
    void enqueue(async (current) => {
      await stateAfter(current, { kind: 'clear_selection' });
      if (current !== view) return;
      if (deps.diploList.isOpen()) {
        deps.diploList.close();
        return;
      }
      deps.closeHexPanel(); // `closeAllMapToolbarModes`, `:8502`
      current.armies.hide(); // `closeAllMapToolbarModes`, `:8486`
      deps.cityList.close(); // `closeAllMapToolbarModes`, `:8488`
      deps.closeCityPanel();
      const ready = await deps.diploList.read().catch((error: unknown) => {
        console.warn('diplomacy list:', error);
        if (current === view) showHintMessage(t('dlist-read-failed'), 5000);
        return false;
      });
      // Meanwhile the map was pressed or the city panel covered the view.
      if (ready && current === view && !click.dismissed && !hidden) deps.diploList.open();
    });
  };

  /**
   * Web `onOpenCities` (`main.ts:26649`): the list opens, or closes again when it is open and no city panel is shown.
   * The values are read first, as in `toggleDiploList`.
   */
  const toggleCityList = (): void => {
    const click = { left: false, dismissed: false };
    asked = click;
    void enqueue(async (current) => {
      await stateAfter(current, { kind: 'clear_selection' }); // `clearPlayerUnitSelection`, `:26650`
      if (current !== view) return;
      if (deps.cityList.isOpen() && !deps.isCityPanelOpen()) {
        deps.cityList.close();
        return;
      }
      deps.closeHexPanel(); // `closeAllMapToolbarModes`, `:8502`
      current.armies.hide(); // `closeAllMapToolbarModes`, `:8486`
      deps.diploList.close(); // `closeAllMapToolbarModes`, `:8486`
      const ready = await deps.cityList.read().catch((error: unknown) => {
        console.warn('city list:', error);
        return false;
      });
      // Meanwhile the map was pressed or the view changed.
      if (ready && current === view && !click.dismissed && !hidden) deps.cityList.open();
    });
  };

  // A control reached with Tab keeps Space for itself; after a mouse click Space goes on through the armies.
  let tabbed = false;
  window.addEventListener('pointerdown', () => { tabbed = false; }, true);
  window.addEventListener('keydown', (event) => { if (event.key === 'Tab') tabbed = true; }, true);

  const none = (): null => null;
  const triggers = createCameraFocusTriggers(deps.camera, {
    unitHex: (unitId) => unitHexes.get(unitId) ?? null,
    selectUnit: async (unitId) => {
      deps.closeCityPanel();
      deps.diploList.close(); // `ensureDiplomacyUiClosed`, `:7241`
      await enqueue(async (current) => {
        const state = await stateAfter(current, { kind: 'select_unit', unit_id: Number(unitId) });
        if (state) deps.closeHexPanel(); // `selectPlayerUnit`, `:7250`
      });
    },
    cycleUnit: (delta, unitQueue, march) => enqueue(async (current) => {
      const state = await stateAfter(current, { kind: 'get_state' });
      if (!state) return null;
      // `isWorldMapUnitMode` (`:6733`) and no end of turn: a march under a panel leads to no other army, also later.
      if (march && (deps.isTurnEnding() || deps.isCityPickOpen() || !marchUsedUpMoves(state, march))) return null;
      const next = nextArmy(state, delta, unitQueue);
      const selected = await stateAfter(current, next ? { kind: 'select_unit', unit_id: next.id } : { kind: 'clear_selection' });
      if (!selected || !next) return null; // no next army: the web only clears the selection, the hex panel stays
      deps.closeHexPanel(); // `selectPlayerUnit`, `:7250`
      closeSelectionLists(); // `selectPlayerUnit` with `keepListOpen = false`, `:7241`, `:7269`
      return { q: next.position.x, r: next.position.y };
    }),
    canCycleWithSpace: () => view !== null && !deps.isTurnEnding() && !deps.isCityPickOpen()
      && !(tabbed && document.activeElement !== document.body),
    // Panels of these triggers have no data yet.
    capitalHex: none,
    wonderHex: none,
    eventTarget: none,
    openCityPanel: () => {},
  });
  window.addEventListener('keydown', triggers.onKeyDown);

  const unmount = (): void => {
    if (!view) return;
    const { minimap, toolbar, armies } = view;
    view = null;
    minimap.destroy();
    toolbar.destroy();
    armies.destroy();
  };

  return {
    mount(rendered, selectedUnitId) {
      unmount();
      unitHexes = new Map(frameOf(rendered).units.map((u) => [String(u.id), u.hex]));
      const data = minimapData(rendered);
      const armies = createArmyListHud({
        getArmies: () => armyEntries(view?.rendered ?? rendered),
        onSelectArmy: triggers.onSelectArmy,
        onClose: () => { if (view) drawToolbar(view); },
      });
      const minimap = createMinimapHud({
        getMinimapData: () => ({ ...(view?.minimapData ?? data), viewport: viewportOf(view?.rendered ?? rendered) }),
        onMinimapClick: triggers.onMinimapClick,
        // The class `on` changes when the minimap is drawn again. In the web that is so after the trade routes, not after
        // the borders (`:15411-15416`, `:15618-15624`; `minimapDirty`, `ui/hud.ts:1950-1968`).
        layers: {
          onToggleTerritory: () => {
            deps.closeHexPanel(); // `toggleTerritoryBorderOnMap`, `:15621`
            deps.mapUi.toggleBorders();
          },
          isTerritoryActive: () => deps.mapUi.borders,
          onToggleTradeRoutes: () => {
            deps.mapUi.toggleTradeRoutes();
            view?.minimap.update();
          },
          isTradeRoutesActive: () => deps.mapUi.tradeRoutes,
        },
      });
      document.body.append(minimap.el);
      const toolbar = createMapToolbarHud({
        onOpenCities: toggleCityList,
        isCityListActive: deps.cityList.isOpen,
        onOpenArmy: toggleArmyList,
        isArmyListActive: armies.isOpen,
        onOpenDiplomacy: toggleDiploList,
        isDiploListActive: deps.diploList.isOpen,
        getWarBadge: deps.diploList.wars,
      });
      view = { rendered, minimapData: data, minimap, toolbar, armies };
      drawToolbar(view);
      if (hidden) applyHidden(view);
      setArmyListSelectedId(selectedUnitId === null ? null : String(selectedUnitId));
    },
    unmount,
    dismissSelection() {
      void enqueue(async (current) => {
        deps.camera.clearSelection();
        // The 3D window works frame by frame: a Space pressed right after must not find the old selection.
        for (let i = 0; i < 40; i += 1) {
          const state = await stateAfter(current, { kind: 'get_state' });
          if (state?.selectedUnitId == null) return;
          await new Promise((resolve) => { setTimeout(resolve, 10); });
        }
      });
    },
    readState: () => enqueue((current) => answerAfter(current, { kind: 'get_state' })),
    async selectUnitIf(unitId, allowed) {
      await enqueue(async (current) => {
        const now = await answerAfter(current, { kind: 'get_state' });
        if (!now || !allowed(now.state, now.sessionGeneration)) return;
        deps.closeCityPanel();
        if (await stateAfter(current, { kind: 'select_unit', unit_id: unitId })) deps.closeHexPanel(); // `:7250`
        if (current === view) closeSelectionLists(); // `keepListOpen = false`, `:7241`, `:7269`
      });
    },
    marchFinished: triggers.onUnitDone,
    showNewUnit(before) {
      if (!view || !before) return;
      const known = new Set(frameOf(before).units.map((u) => u.id));
      const { viewer, units } = frameOf(view.rendered);
      const ids = new Set(units.filter((u) => u.ownerId === viewer.ownerId && !known.has(u.id)).map((u) => u.id));
      if (ids.size === 0) return;
      void enqueue(async (current) => {
        const state = await stateAfter(current, { kind: 'get_state' });
        const unit = state && newUnitToShow(state, ids);
        if (!unit) return;
        deps.closeCityPanel(); // `selectPlayerUnit`, `:7245`
        if (!await stateAfter(current, { kind: 'select_unit', unit_id: unit.id })) return;
        deps.closeHexPanel(); // `selectPlayerUnit`, `:7250`
        closeSelectionLists();
        triggers.onUnitSpawned(String(unit.id)); // `:15000-15002`
      });
    },
    async refresh(apply) {
      await enqueue(async (current) => {
        const { state: read } = (await deps.send({ kind: 'get_state' })).result;
        const rendered = await deps.renderSession(current.rendered.sessionGeneration);
        if (current !== view || rendered.sessionGeneration !== current.rendered.sessionGeneration) return;
        const state = read as FocusSessionState;
        unitHexes = new Map(state.units.map((u) => [String(u.id), { q: u.position.x, r: u.position.y }]));
        showFrame(current, rendered, state.selectedUnitId ?? null);
        apply(state, rendered);
      });
    },
    hideLists,
    setHidden(next) {
      if (next === hidden) return;
      hidden = next;
      if (view) applyHidden(view);
    },
    mapPressed() {
      if (!asked.left && document.hasFocus()) return;
      asked.dismissed = true;
      hideLists();
    },
    cameraView(next) {
      camera3d = next;
      drawViewport();
    },
    redrawToolbar() {
      if (!view) return;
      drawViewport(); // the 3D window may have stopped to work
      drawToolbar(view);
    },
    redraw() {
      if (!view) return;
      view.minimap.update();
      // `ui/minimapHud.ts` writes the titles once, in the order of its buttons.
      const titles = [t('mhd-zasieg-panstwa-klik'), t('mhd-pokaz-trasy-handlowe-klik')];
      view.minimap.el.querySelectorAll<HTMLElement>('.mini-tool-btn').forEach((b, i) => { b.title = titles[i]!; });
      view.armies.update();
      drawToolbar(view);
    },
  };
}
