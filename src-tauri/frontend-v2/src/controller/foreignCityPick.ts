/**
 * controller/foreignCityPick.ts — "information or diplomacy?" after a click on a visible foreign city with no unit
 * selected in the 3D map window (R-CLAUDE-R3D-D2-FOREIGN-CITY-CLICK-20270101). Web: `gra/src/main.ts:13289-13305`
 * (`offerForeignCityInteraction`) and `:32613-32623` @07d2fbd72; the window itself is the ported
 * `ui/cityForeignPick.ts`.
 *
 * The map window reads the click and the values of the city (`src-tauri/src/gpu3d/foreign_city_pick.rs`); this
 * window shows the choice and answers with the same commands as the choice "city or unit?" (`controller/cityPick.ts`):
 * `cityPickShown` brings `main` to the front, `cityPickClosed` gives the map its clicks back. "Information" opens the hex
 * panel of the city; "diplomacy" is still missing its target in the port (D6-98), see the note at `onDiplomacy`.
 */
import { hideCityForeignPick, showCityForeignPick } from '../ui/cityForeignPick';
import type { Transport } from './transport.ts';

/** `FOREIGN_CITY_PICK_EVENT` in `foreign_city_pick.rs`. */
export const EVENT_FOREIGN_CITY_PICK = 'map3d://foreign-city-pick';

/** `ForeignCityPick` in `foreign_city_pick.rs`: the state at the moment of the click. */
interface ForeignCityPickData {
  id: number;
  sessionGeneration: number;
  cityId: number;
  cityName: string;
  cityPopulation: number;
  /** Hex of the city; the information choice opens its hex panel. */
  q: number;
  r: number;
  civName: string;
  diplomacyAvailable: boolean;
}

/** `ToMain` in `foreign_city_pick.rs`. */
type ForeignCityPickEvent =
  | { kind: 'open'; pick: ForeignCityPickData }
  /** The player clicked the map again: in the web that click lands on the backdrop and cancels. */
  | { kind: 'close'; id: number };

/** `FromMain` in `city_pick.rs`, the answers of the same gate. */
type ForeignCityPickAnswer =
  | { kind: 'cityPickShown'; id: number }
  /** `focusMap`: the player goes on in the map window. */
  | { kind: 'cityPickClosed'; id: number; focusMap: boolean };

export interface ForeignCityPickDeps {
  transport: Pick<Transport, 'invoke' | 'listen'>;
  /** The game of the 3D map is shown and no load is running. */
  canUse(): boolean;
  /** Generation of the shown session. */
  sessionGeneration(): number;
  /** Opens the hex panel of `hex` in `main` (web `showForeignCityHexContext`, `main.ts:13284`). */
  showHex(hex: { q: number; r: number }): void;
}

export interface ForeignCityPick {
  /** From the click to the choice; web `isCityForeignPickOpen`. */
  readonly active: boolean;
  /** Closes without a choice. `focusMap` as in the answer; it counts only when the window was already shown. */
  close(focusMap: boolean): void;
}

/** Call once per window. */
export function createForeignCityPick(deps: ForeignCityPickDeps): ForeignCityPick {
  let current: ForeignCityPickData | null = null;
  let shown = false;

  const answer = (input: ForeignCityPickAnswer): void => {
    deps.transport.invoke<void>('gpu3d_input', { input }).catch(() => {});
  };

  const close = (focusMap: boolean): void => {
    if (!current) return;
    const { id } = current;
    const wasShown = shown;
    current = null;
    shown = false;
    hideCityForeignPick();
    answer({ kind: 'cityPickClosed', id, focusMap: focusMap && wasShown });
  };

  const open = (pick: ForeignCityPickData): void => {
    close(false);
    // The web shows the window at once; only a game that is no longer the shown one is left out.
    if (!deps.canUse() || deps.sessionGeneration() !== pick.sessionGeneration) {
      answer({ kind: 'cityPickClosed', id: pick.id, focusMap: false });
      return;
    }
    current = pick;
    shown = true;
    showCityForeignPick({
      cityName: pick.cityName,
      civName: pick.civName,
      cityPopulation: pick.cityPopulation,
      diplomacyAvailable: pick.diplomacyAvailable,
      // "Information" opens the hex panel of the city, as the web does. The choice then closes and the map gets its clicks.
      onInfo: () => {
        deps.showHex({ q: pick.q, r: pick.r });
        close(true);
      },
      // MISSING (D6-98): the diplomacy audience is not mounted in the port (web `openDiplomacyAudience`, `main.ts:25326`).
      // Until D6-98 the button only closes the choice.
      onDiplomacy: () => close(true),
      onCancel: () => close(true),
    });
    answer({ kind: 'cityPickShown', id: pick.id });
  };

  deps.transport.listen<ForeignCityPickEvent>(EVENT_FOREIGN_CITY_PICK, (event) => {
    if (event.kind === 'open') open(event.pick);
    else if (current?.id === event.id) close(false);
  }).catch(() => {});

  return {
    get active() { return current !== null; },
    close,
  };
}
