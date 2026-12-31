/**
 * controller/cityPanelMount.ts — the city panel of the player in this window (R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224).
 * Web: `openCityPanelForPlayer`, `applyCityPanelWorldView`, `hideCityPanelFull` and the map clicks under the open panel,
 * `gra/src/main.ts:7195-7238`, `:6589-6619`, `:6668-6683`, `:32423-32443` @07d2fbd72.
 *
 * The panel itself is the port installed with `cityPanelWiring.ts`; its sections are painted by `cityPanelSections.ts`
 * from `get_city_panel`. One controller keeps the city, its game and the reads; nothing else opens or closes the panel.
 *
 * The map is in the 3D window (`src-tauri/src/gpu3d/city_panel.rs`), so the camera is moved with `saveFocus` + `focusHex`
 * and given back with `restoreFocus`. Between them the map window knows that the panel is open and sends its clicks here
 * instead of using them (`city_panel_open()`). What is drawn under the panel follows `mapUi.showCity`.
 *
 * Loaded by `cityPanelHost.ts` with the first city, not at the start: the modules of the panel read `uiParams` of the
 * catalog when they are evaluated.
 */
import { t } from '../i18n';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import { getK06aState, ownerCitiesForNav, setK06aActive, type CityK06 } from '../ui/cityPanel/k06a-fundament';
import { setK07aActiveCity, type CityK07 } from '../ui/cityPanel/k07a-fundament';
import { cityPanelChipIconWrap } from '../ui/cityPanel/k01a-fundament';
import type { GameMap } from '../ui/cityPanel/k05a-fundament';
import type { City, K05bRules } from '../ui/cityPanel/k05b-host';
import { hideCityPanel } from '../ui/cityPanel/k09a-paint';
import { rerender } from '../ui/cityPanel/k09a-rerender';
import type { BuildingCardRulesDto, CityRefDto } from '../viewmodel/types';
import { keepViewState } from '../viewRefresh.ts';
import { getBuildingCardRules, type CityPanelBridgeDto, type EngineCommand } from './bridgeTypes.ts';
import { cityPanelFocusDist } from './cameraFocus.ts';
import type { CameraFocus } from './cameraFocus.ts';
import type { CameraFocusPanels } from './cameraFocusPanels.ts';
import { decodeCityPanelResponse } from './cityPanel.ts';
import {
  clearBuildingCardRulesCache, setBuildingCardRulesCache, type BuildingCardRulesEntry, type BuildingCardRulesQuery,
} from './entityCardRules.ts';
import { createCityPanelPainter } from './cityPanelSections.ts';
import { cityRefToPanelCity, installCityPanelWiring, showCityPanelFromDto, type CityPanelWiringHost } from './cityPanelWiring';
import { HUMAN_OWNER_ID } from './foundFirstCity.ts';
import { staticCatalog } from './staticCatalog';
import { showHintMessage } from './hintToast.ts';
import type { MapUi } from './mapUiState.ts';

/** Part of `PlayableState` (`playable.rs`) read here. */
export interface CityPanelState {
  selectedUnitId?: number | null;
  cities: Array<{
    id: number; ownerId: number; name: string; population: number; isCapital: boolean; position: { x: number; y: number };
  }>;
  oblegaCityByUnit?: Record<string, number>;
}

/** Part of the frame of `render_session` read here: `UnitViewDto`, `CityViewDto` (`view-model/src`). */
interface Frame {
  units: FrameUnit[];
  cities: Array<{ id: number; ownerId: number }>;
}

interface FrameUnit {
  id: number;
  ownerId: number;
  typeId: string;
  hex: { q: number; r: number };
  hp: number;
  hpMax: number | null;
  inGarnizon: boolean;
}

export interface CityPanelMountDeps {
  send(command: EngineCommand): Promise<unknown>;
  /** A game is shown and no load is running, no battle covers it. */
  canUse(): boolean;
  /** The running end of turn, `null` = none. */
  turnEnd(): Promise<void> | null;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** The frame of the shown session. */
  rendered(): RenderSessionSnapshot | null;
  camera: Pick<CameraFocus, 'save' | 'focusHex' | 'restore'>;
  mapUi: Pick<MapUi, 'showCity'>;
  panels: Pick<CameraFocusPanels, 'hideLists' | 'setHidden' | 'dismissSelection'>;
  /** Other choices opened by a click on the map (`openCityPanelForPlayer`, `:7196-7198`). */
  closeChoices(): void;
  /** Hides the session view under the panel: in the web the map is there. */
  coverPage(covered: boolean): void;
  /** Brings the map window to the front, if the map is the view in use. */
  focusMap(): void;
  /** The panel that a click on the map asked for is on the screen. */
  shownForMap(): void;
}

export interface CityPanelMount {
  /** From the order to open to the end of the panel; web `isCityPanelOpen`. */
  readonly active: boolean;
  /** Web `openCityPanelForPlayer`. `fromMap`: the map window has the focus. */
  open(cityId: number, fromMap: boolean): void;
  /** Web `hideCityPanelFull`. */
  close(focusMap: boolean): void;
  /** The game has a new state: the open panel shows it, in place. */
  refresh(): void;
  /** A click on the map under the open panel, `:32423-32443`. */
  mapClick(q: number, r: number): void;
  /** Previous / next city, web `switchCity` (`cityPanel.ts:10532`). */
  navigate(dir: -1 | 1): void;
  /** Texts again after a language change. */
  redraw(): void;
}

/** One order to open; the object is the token of every answer that comes for it. */
interface Opening {
  cityId: number;
  generation: number;
  fromMap: boolean;
}

/** The panel never uses the map: the fields around the city have no data in the engine. */
const NO_MAP: GameMap = { hexes: {} };

/** A rule that no painted section calls. When it is called after all, the console names it. */
const missingRule = (name: string) => (): never => {
  throw new Error(`city panel: the engine does not give "${name}" yet`);
};
/** Rules by name, for the interfaces that hold nothing else. */
const missingRules = <T extends object>(): T => new Proxy({} as T, {
  get: (_target, name) => missingRule(String(name)),
});

/** World position of a hex, web `axialToWorld` (`render/hexutil.ts:32`): only the order of the cities. */
const axialToWorld = (q: number, r: number, size: number) => ({ x: size * Math.sqrt(3) * (q + r / 2), z: size * 1.5 * r });

/** Call once per window, after the catalog was installed. */
export function createCityPanelMount(deps: CityPanelMountDeps): CityPanelMount {
  let current: Opening | null = null;
  /** Values on the screen, `null` = the panel is not there. While another city is being read, still the old ones. */
  let shown: CityPanelBridgeDto | null = null;
  /** State of the answer with `shown`. */
  let state: CityPanelState = { cities: [] };

  const ownCities = (): CityRefDto[] => state.cities.filter((c) => c.ownerId === HUMAN_OWNER_ID).map((c) => ({
    id: c.id, owner: c.ownerId, name: c.name, population: c.population, q: c.position.x, r: c.position.y,
  }) as CityRefDto);
  const panelCities = (): City[] => ownCities().map(cityRefToPanelCity);
  const capitalId = (ownerId: number): number | null =>
    state.cities.find((c) => c.ownerId === ownerId && c.isCapital)?.id ?? null;

  const frame = (): Frame | undefined => deps.rendered()?.frame as unknown as Frame | undefined;

  /** Web `getUnitsAt` (`main.ts:9335`): own units on the hex of the city, without those that besiege another one. */
  const unitsAt = (q: number, r: number) => {
    const units = frame()?.units.filter((u) => u.ownerId === HUMAN_OWNER_ID && u.hex.q === q && u.hex.r === r
      && state.oblegaCityByUnit?.[String(u.id)] === undefined);
    // The card would draw a full bar for a unit without its maximum: no list then, not a guess.
    if (!units || units.some((u) => u.hpMax === null)) return undefined;
    return units.map((u) => ({
      id: String(u.id), nazwa: u.typeId, health: u.hp, maxHealth: u.hpMax ?? undefined, inGarnizon: u.inGarnizon,
    }));
  };

  const cfg: CityPanelWiringHost['k08c']['cfg'] = {
    getCities: panelCities,
    getCapitalCityId: capitalId,
    getUnitsAt: unitsAt,
    getBuiltBuildingIds: () => shown?.builtBuildingIds,
  };
  const cityTitle = (city: { name?: string }): string => city.name ?? '';

  const navigate = (dir: -1 | 1): void => {
    // From the city asked for last, so quick presses go on.
    const from = current?.cityId;
    const here = panelCities().find((c) => c.id === from);
    if (!current || !shown || !here) return;
    const list = ownerCitiesForNav(here as unknown as CityK06);
    if (list.length < 2) return;
    const at = list.findIndex((c) => Number(c.id) === from);
    const next = list[(at + dir + list.length) % list.length]!;
    void show({ ...current, cityId: Number(next.id), fromMap: false });
  };

  installCityPanelWiring({
    k08c: {
      rerender: () => rerender(),
      cfg,
      engineSuwaakPracaBudynki: () => null,
      splitPraca: missingRule('splitPraca'),
      computeView: () => null,
      readPodzialHandlu: missingRule('readPodzialHandlu'),
      isMeCity: (ownerId) => ownerId === HUMAN_OWNER_ID,
      adjustHandelSplit: missingRule('adjustHandelSplit'),
      freshWealthState: missingRule('freshWealthState'),
      stockResourceLabel: (key) => key,
      rules: missingRules<K05bRules>(),
    },
    k07b: {
      // The active city is replaced by `paint`, never looked up by id: K07A and the port differ in the type of ids.
      getCities: () => [],
      getCapitalCityId: (ownerId) => { const id = capitalId(ownerId); return id === null ? null : String(id); },
      isMe: (ownerId) => ownerId === HUMAN_OWNER_ID,
      canSetCapital: false,
      cfg: {},
      gameData: () => null,
      activeMap: () => null,
    },
    k06a: {
      queries: {
        getOrderState: () => undefined,
        getCities: () => panelCities() as unknown as CityK06[],
      },
      ui: {
        cityPanelChipIconWrap: (name, px) => cityPanelChipIconWrap(name, px as Parameters<typeof cityPanelChipIconWrap>[1]),
        tileYield: missingRule('tileYield'),
        formatCityMapLabel: cityTitle,
        axialToWorld,
        cityTabs: () => [],
        activeDrawerTab: () => '',
        cityTabIconHtml: () => '',
        switchCity: navigate,
      },
    },
    k08d: missingRules<CityPanelWiringHost['k08d']>(),
    k08e: {
      ...{
        buildRationParams: missingRule('buildRationParams'),
        cityLudnoscAbsolutna: missingRule('cityLudnoscAbsolutna'),
        resolveOrderState: missingRule('resolveOrderState'),
        resolveCityHealth: missingRule('resolveCityHealth'),
        porPctBand: missingRule('porPctBand'),
        porBandLabel: missingRule('porBandLabel'),
        buildCityOnlyW3FlankChips: missingRule('buildCityOnlyW3FlankChips'),
      },
      switchCity: navigate,
      ownerCities: (city) => panelCities().filter((c) => c.ownerId === city.ownerId),
      cityPanelTitle: cityTitle,
    },
    k09a: {},
    paintSections: createCityPanelPainter(() => shown!),
  });

  /** Building card rules from the engine (`get_building_card_rules`) for every catalog building: each display level
   * in the player's city, plus the preview without a city. An answer from another session, or an error, leaves no
   * entry (the card then shows no value). */
  const primeBuildingCards = async (generation: number): Promise<BuildingCardRulesEntry[]> => {
    const queries: BuildingCardRulesQuery[] = [];
    for (const b of staticCatalog().buildings as unknown as ReadonlyArray<{ id: string; maksPoziom?: number }>) {
      const top = Math.max(1, b.maksPoziom ?? 1);
      for (let level = 1; level <= top; level++) {
        queries.push({ buildingId: b.id, hasCity: true, displayLevel: level, ownerId: HUMAN_OWNER_ID });
      }
      queries.push({ buildingId: b.id, hasCity: false, displayLevel: 1, ownerId: HUMAN_OWNER_ID });
    }
    const answers = await Promise.all(queries.map(async (query): Promise<BuildingCardRulesEntry | null> => {
      try {
        const response = await deps.send(getBuildingCardRules(query)) as {
          sessionGeneration?: number; buildingCardRules?: BuildingCardRulesDto;
        };
        if (response.sessionGeneration !== generation || !response.buildingCardRules) return null;
        return { ...query, rules: response.buildingCardRules };
      } catch (error) {
        console.warn('city panel: building card rules:', query.buildingId, error);
        return null;
      }
    }));
    return answers.filter((entry): entry is BuildingCardRulesEntry => entry !== null);
  };

  /** Ends the panel or the order to open it; `hideFrame` = the frame is still on the screen. */
  const end = (focusMap: boolean, hideFrame: boolean): void => {
    clearBuildingCardRulesCache();
    if (!current) return;
    current = null;
    if (!shown) return;
    shown = null;
    if (hideFrame) hideCityPanel();
    deps.camera.restore();
    deps.mapUi.showCity(null);
    deps.panels.setHidden(false);
    deps.coverPage(false);
    if (focusMap) deps.focusMap();
  };

  /** Shows the read city: a new frame, or new values in the same frame. */
  const paint = (city: City): void => {
    const map = getK06aState();
    if (map.activeCity === null) {
      showCityPanelFromDto(
        { id: city.id, owner: city.ownerId, name: city.name, population: city.population, q: city.q, r: city.r } as CityRefDto,
        NO_MAP,
        () => { hideCityPanel(); end(true, false); },
      );
      return;
    }
    setK07aActiveCity(city as unknown as CityK07);
    setK06aActive(city as unknown as CityK06, map.activeMap, map.activeOnClose);
    keepViewState(document.querySelector<HTMLElement>('.civ-ux-frame'), rerender);
  };

  const failed = (wanted: Opening, error: unknown): void => {
    console.warn('city panel:', error);
    if (current !== wanted) return;
    end(false, true);
    const message = String((error as { message?: unknown } | null)?.message ?? error);
    showHintMessage(t('city-panel-open-failed', { message }), 5000);
  };

  /** Reads the city and shows it. `wanted` replaces the current order at once, so an older answer is dropped. */
  const show = async (wanted: Opening): Promise<void> => {
    current = wanted;
    try {
      // The engine changes while a turn is ending; the panel would show a city between two turns.
      while (deps.turnEnd()) await deps.turnEnd();
      if (current !== wanted) return;
      const response = await deps.send({ kind: 'get_city_panel', city_id: wanted.cityId }) as {
        sessionGeneration?: number; result: { state?: unknown };
      };
      if (current !== wanted) return;
      if (response.sessionGeneration !== wanted.generation || deps.sessionGeneration() !== wanted.generation
        || (!shown && !deps.canUse())) {
        // Another game: the values are not for this view. An open panel goes away with its game.
        end(false, true);
        return;
      }
      const dto = decodeCityPanelResponse(response, wanted.cityId);
      if (dto.ownerId !== HUMAN_OWNER_ID) throw new Error(`city ${dto.cityId} is not the player's`);
      // Building card values for this state (prefetch): invalidate first, then store the new entries.
      clearBuildingCardRulesCache();
      const cardEntries = await primeBuildingCards(wanted.generation);
      if (current !== wanted) return;
      if (deps.sessionGeneration() !== wanted.generation) {
        end(false, true);
        return;
      }
      setBuildingCardRulesCache(cardEntries);
      state = response.result.state as CityPanelState;
      const opens = shown === null;
      const moves = shown?.cityId !== dto.cityId;
      shown = dto;
      if (opens) {
        deps.closeChoices();
        deps.panels.hideLists();
        if (state.selectedUnitId != null) deps.panels.dismissSelection(); // `:7211`
        deps.panels.setHidden(true);
        deps.coverPage(true);
      }
      paint({ id: dto.cityId, ownerId: dto.ownerId, population: dto.population, name: dto.name, q: dto.hex.q, r: dto.hex.r });
      if (moves) {
        deps.camera.save();
        deps.camera.focusHex(dto.hex, cityPanelFocusDist(dto.rangeRadius));
        deps.mapUi.showCity(dto.cityId);
      }
      if (wanted.fromMap) deps.shownForMap();
      wanted.fromMap = false;
    } catch (error) {
      failed(wanted, error);
    }
  };

  let reading = false;
  let again = false;
  /** Events that come during a read share the next one, so the last read follows the last event. */
  const refresh = async (): Promise<void> => {
    again = true;
    if (reading) return;
    reading = true;
    while (again) {
      again = false;
      if (!current) continue;
      const { cityId } = current;
      if (shown && frame()?.cities.some((c) => c.id === cityId && c.ownerId === HUMAN_OWNER_ID) === false) {
        end(false, true);
        showHintMessage(t('city-panel-lost'), 5000);
        continue;
      }
      await show({ ...current });
    }
    reading = false;
  };

  return {
    get active() { return current !== null; },
    open(cityId, fromMap) {
      if (!deps.canUse()) return;
      void show({ cityId, generation: deps.sessionGeneration(), fromMap });
    },
    close: (focusMap) => end(focusMap, true),
    refresh: () => { void refresh(); },
    mapClick(q, r) {
      const dto = shown;
      if (!dto) return;
      const [dq, dr] = [q - dto.hex.q, r - dto.hex.r];
      const distance = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
      // The click for a worker (`toggleOkolicaTileOnMap`) has no order in the engine.
      if (distance > 0 && distance <= dto.rangeRadius) {
        showHintMessage(t('city-panel-why-fields'), 3000);
        return;
      }
      end(false, true);
    },
    navigate,
    redraw() {
      if (shown) keepViewState(document.querySelector<HTMLElement>('.civ-ux-frame'), rerender);
    },
  };
}
