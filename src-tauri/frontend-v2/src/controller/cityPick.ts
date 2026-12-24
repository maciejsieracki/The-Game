/**
 * controller/cityPick.ts — "city or unit?" after a click on an own city with units in the 3D map window
 * (R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223). Web: `gra/src/main.ts:32606-32636` @07d2fbd72; the window
 * itself is the ported `ui/cityUnitPick.ts`.
 *
 * The map window reads the click and the values of the engine (`src-tauri/src/gpu3d/city_pick.rs`), this window
 * shows the choice and answers: `cityPickShown` brings `main` to the front, `cityPickClosed` gives the map its
 * clicks back. From the click to that answer the map takes no click, wheel or drag.
 *
 * An end of turn leaves the choice open with the values of the click: the web never closes it on that path
 * (`advanceSeat`, `:43815`; `endActiveHumanTurn`, `:43587`). The choice then acts on the new state of the engine.
 */
import { hideCityUnitPick, showCityUnitPick } from '../ui/cityUnitPick';
import type { CameraFocusPanels, FocusSessionState } from './cameraFocusPanels.ts';
import { HUMAN_OWNER_ID } from './foundFirstCity.ts';
import type { Transport } from './transport.ts';

/** `CITY_PICK_EVENT` in `city_pick.rs`. */
export const EVENT_CITY_PICK = 'map3d://city-pick';

/** `CityPick` in `city_pick.rs`: the state at the moment of the click. */
interface CityPickData {
  id: number;
  sessionGeneration: number;
  cityId: number;
  cityName: string;
  cityPopulation: number;
  /** All own units in the city; `unitId` = the representative, the one that a click selects. */
  unitIds: number[];
  unitId: number;
  unitLabel: string;
  unitHealthPercent?: number;
  unitRuchLeft: number;
  unitRuchMax: number;
}

/** `ToMain` in `city_pick.rs`. */
type CityPickEvent =
  | { kind: 'open'; pick: CityPickData }
  /** The player clicked the map again: in the web that click lands on the backdrop and cancels. */
  | { kind: 'close'; id: number };

/** `FromMain` in `city_pick.rs`. */
type CityPickAnswer =
  | { kind: 'cityPickShown'; id: number }
  /** `focusMap`: the player goes on in the map window. */
  | { kind: 'cityPickClosed'; id: number; focusMap: boolean };

export interface CityPickDeps {
  transport: Pick<Transport, 'invoke' | 'listen'>;
  /** The game of the 3D map is shown and no load is running. */
  canUse(): boolean;
  /** The running end of turn, `null` = none. */
  turnEnd(): Promise<void> | null;
  /** Generation of the shown session. */
  sessionGeneration(): number;
  panels: Pick<CameraFocusPanels, 'readState' | 'selectUnitIf' | 'hideLists'>;
  /** Web `openCityPanelForPlayer` (`:7195`); `false` = no panel was opened. */
  openCityPanel(cityId: string): boolean;
}

export interface CityPick {
  /** From the click to the choice; web `isCityUnitPickOpen`. */
  readonly active: boolean;
  /** Closes without a choice. `focusMap` as in the answer; it counts only when the window was already shown. */
  close(focusMap: boolean): void;
}

/** Call once per window. */
export function createCityPick(deps: CityPickDeps): CityPick {
  let current: CityPickData | null = null;
  let shown = false;

  const answer = (input: CityPickAnswer): void => {
    deps.transport.invoke<void>('gpu3d_input', { input }).catch(() => {});
  };

  const close = (focusMap: boolean): void => {
    if (!current) return;
    const { id } = current;
    const wasShown = shown;
    current = null;
    shown = false;
    hideCityUnitPick();
    answer({ kind: 'cityPickClosed', id, focusMap: focusMap && wasShown });
  };

  /** The clicked session is still that of the engine (`generation`) and of this window. */
  const sameGame = (pick: CityPickData, generation: number | undefined): boolean => deps.canUse()
    && generation === pick.sessionGeneration
    && deps.sessionGeneration() === pick.sessionGeneration;

  /** The unit is still the player's and in the clicked city, also the player's. */
  const unitInCity = (pick: CityPickData, state: FocusSessionState): boolean => {
    const city = state.cities.find((c) => c.id === pick.cityId && c.ownerId === HUMAN_OWNER_ID);
    return city !== undefined
      && state.units.some((u) => u.id === pick.unitId && u.ownerId === HUMAN_OWNER_ID
        && u.position.x === city.position.x && u.position.y === city.position.y);
  };

  const selectUnit = async (pick: CityPickData): Promise<void> => {
    await deps.turnEnd(); // it drops the selection (`:43720`)
    await deps.panels.selectUnitIf(pick.unitId, (state, generation) => sameGame(pick, generation) && unitInCity(pick, state));
  };

  const open = async (pick: CityPickData): Promise<void> => {
    close(false);
    current = pick;
    // While a turn is ending the panels are rebuilt and the engine changes: ask after it.
    let read: Awaited<ReturnType<typeof deps.panels.readState>>;
    do {
      await deps.turnEnd();
      read = await deps.panels.readState();
      if (current !== pick) return;
    } while (deps.turnEnd());
    // Only the game is checked: the web shows the window at once, so a unit or a city lost since the click, in a turn
    // that ended meanwhile, does not take it away. `selectUnit` checks the unit.
    if (!read || !sameGame(pick, read.sessionGeneration)) {
      close(false);
      return;
    }
    deps.panels.hideLists(); // `dismissMapOverlayModes`, `:32478`
    shown = true;
    showCityUnitPick({
      cityName: pick.cityName,
      cityPopulation: pick.cityPopulation,
      unitLabel: pick.unitLabel,
      unitHealthPercent: pick.unitHealthPercent,
      unitRuchLeft: pick.unitRuchLeft,
      unitRuchMax: pick.unitRuchMax,
      stackCount: pick.unitIds.length,
      onCity: () => close(!deps.openCityPanel(String(pick.cityId))),
      onUnit: () => {
        close(true);
        void selectUnit(pick);
      },
      onCancel: () => close(true),
    });
    answer({ kind: 'cityPickShown', id: pick.id });
  };

  deps.transport.listen<CityPickEvent>(EVENT_CITY_PICK, (event) => {
    if (event.kind === 'open') void open(event.pick);
    else if (current?.id === event.id) close(false);
  }).catch(() => {});

  return {
    get active() { return current !== null; },
    close,
  };
}
