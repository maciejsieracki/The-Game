/**
 * controller/cityListMount.ts — the list of the player's cities in the session view (topic
 * R-CLAUDE-R3D-D2-LISTA-MIAST-PRZYCISK-20261224). Web at pin 07d2fbd72: the list is created in `mountD1bHud`
 * (`gra/src/main.ts:26530-26542`), its rows come from `buildPlayerCityListEntries` (`:8190-8215`), the toolbar toggle
 * is `onOpenCities` (`:26649-26661`), and a row opens the city panel through `openCityPanelForPlayer` (`:7195`).
 *
 * The list is one per window, like the diplomacy list (`diploListMount.ts`): it stays open over an end of turn and goes
 * away with its game (new game, load, error screen). The medallion that opens it belongs to `cameraFocusPanels.ts`.
 *
 * Every value comes from the engine. `get_state` gives the id, owner, name, population and position of each city;
 * `render_session` gives the production front of each city (`badge.prodItemName`) and the units with their garrison
 * flag. Fields that the engine does not send (production progress and cost, the "queue empty" badge) are left out of
 * the entries, so the panel does not show them.
 */
import { t } from '../i18n';
import type { RenderSessionSnapshot } from '../rendering/renderPayload.ts';
import { createCityListHud } from '../ui/cityListHud';
import type { CityListEntry, CityListHudApi } from '../ui/cityListHud';
import type { EngineCommand } from './bridgeTypes.ts';

/** Part of `PlayableCity` (`rust-port/engine/src/domain/playable.rs:733`) read here. */
export interface ListCity {
  id: number;
  ownerId: number;
  name: string;
  population: number;
  isCapital: boolean;
  position: { x: number; y: number };
}

/** Part of `CityViewDto` (`rust-port/view-model/src/owners.rs:166`) read here, with `badge` (`owners.rs:125`). */
interface FrameCity {
  id: number;
  ownerId: number;
  badge?: { prodItemName: string | null; isCapital: boolean };
}

/** Part of `UnitViewDto` (`rust-port/view-model/src/units.rs:12`) read here. */
interface FrameUnit {
  ownerId: number;
  hex: { q: number; r: number };
  inGarnizon: boolean;
}

/** What the list shows: the cities of the state and the frame of the same session. */
export interface CityListSource {
  viewerId: number;
  cities: ListCity[];
  frameCities: FrameCity[];
  units: FrameUnit[];
}

/**
 * Web `buildPlayerCityListEntries` (`main.ts:8190`) for the player's cities, in the order of the state. Web `garnizon`
 * (`garnizonCountForCity`, `main.ts:17478`) counts the units of the owner on the hex with `inGarnizon`; the same filter
 * runs here on the frame. The production name is the engine's `badge.prodItemName`. Progress, cost and the empty-queue
 * badge have no source in the engine, so they are absent.
 */
export function cityListEntries(source: CityListSource): CityListEntry[] {
  return source.cities
    .filter((city) => city.ownerId === source.viewerId)
    .map((city): CityListEntry => {
      const badge = source.frameCities.find((frameCity) => frameCity.id === city.id)?.badge;
      const garrison = source.units.filter((unit) => unit.ownerId === city.ownerId && unit.inGarnizon
        && unit.hex.q === city.position.x && unit.hex.r === city.position.y).length;
      const production = badge?.prodItemName ?? null;
      return {
        id: String(city.id),
        name: city.name,
        population: city.population,
        ...(production !== null ? { productionName: production } : {}),
        garrison,
        ...(garrison > 0 ? { metaLine: t('bpan-garrison', { count: garrison }) } : {}),
        isCapital: badge?.isCapital ?? city.isCapital,
      };
    });
}

export interface CityListPanelDeps {
  send(command: EngineCommand): Promise<{ result: { state?: unknown }; sessionGeneration?: number }>;
  /** Generation of the shown session, 0 = none. */
  sessionGeneration(): number;
  /** `render_session` of the given session, decoded. */
  renderSession(sessionGeneration: number): Promise<RenderSessionSnapshot>;
  /** Web `openCityPanelForPlayer` (`main.ts:7195`) for a row: the lists close, the panel of the city opens. */
  openCity(cityId: number): void;
  /** The list was opened or closed, or has new values: the medallion shows both. */
  changed(): void;
}

export interface CityListPanel {
  isOpen(): boolean;
  /** Reads the engine; `false` = there is no answer for the shown session. */
  read(): Promise<boolean>;
  /** Shows the values read last. */
  open(): void;
  close(): void;
  /** The shown session has a new state: an open list is read again and shows it in place. */
  refresh(): void;
  /** Another session comes: the list goes away with its values. */
  drop(): void;
  /** Texts again after a language change. */
  redraw(): void;
}

/** Call once per window. */
export function createCityListPanel(deps: CityListPanelDeps): CityListPanel {
  let shown: CityListSource | null = null;
  let hud: CityListHudApi | null = null;
  const isOpen = (): boolean => hud?.isOpen() ?? false;
  const entries = (): CityListEntry[] => (shown ? cityListEntries(shown) : []);

  const readOnce = async (): Promise<boolean> => {
    const generation = deps.sessionGeneration();
    if (generation === 0) return false;
    const response = await deps.send({ kind: 'get_state' });
    const rendered = await deps.renderSession(generation);
    // The answer of another game is not for this view.
    if (response.sessionGeneration !== generation || rendered.sessionGeneration !== generation
      || deps.sessionGeneration() !== generation) return false;
    const frame = rendered.frame as unknown as { viewer: { ownerId: number }; cities: FrameCity[]; units: FrameUnit[] };
    const { cities } = response.result.state as { cities: ListCity[] };
    shown = { viewerId: frame.viewer.ownerId, cities, frameCities: frame.cities, units: frame.units };
    hud?.update();
    deps.changed();
    return true;
  };

  let reading: Promise<boolean> | null = null;
  let again = false;
  /** Reads that come during a read share the next one, so the last read is the one that stays. */
  const read = (): Promise<boolean> => {
    again = true;
    reading ??= (async () => {
      try {
        let done = false;
        while (again) {
          again = false;
          done = await readOnce();
        }
        return done;
      } finally {
        reading = null;
      }
    })();
    return reading;
  };

  return {
    isOpen,
    read,
    open() {
      hud ??= createCityListHud({
        getCities: entries,
        onSelectCity: (cityId) => {
          hud?.hide();
          deps.openCity(Number(cityId));
        },
        onClose: deps.changed,
      });
      hud.show();
      deps.changed();
    },
    close: () => hud?.hide(),
    refresh() {
      if (!isOpen()) return;
      read().catch((error: unknown) => {
        console.warn('city list:', error);
        // Old values must not pass for the present ones.
        shown = null;
        hud?.hide();
        deps.changed();
      });
    },
    drop() {
      shown = null;
      hud?.hide();
      deps.changed();
    },
    redraw() { hud?.update(); },
  };
}
