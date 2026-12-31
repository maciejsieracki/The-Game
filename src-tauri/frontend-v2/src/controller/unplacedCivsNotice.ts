/**
 * controller/unplacedCivsNotice.ts — the message "N civilisations did not fit on the map"
 * (R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230; approved deviation from the web, owner decision 2026-12-23).
 *
 * The engine counts them when the first city is founded (`startPlan.unplacedCivilizations`, absent for 0),
 * whether main's button or a click in the 3D window founded it. The number stays in the state and in saves,
 * so the message is tied to the moment: the same session was seen without a city and now has one.
 * A loaded game that already has its city therefore says nothing.
 */
import { humanCityOf } from './foundFirstCity.ts';
import type { FirstCityState } from './foundFirstCity.ts';

export interface UnplacedCivsState extends FirstCityState {
  startPlan?: (NonNullable<FirstCityState['startPlan']> & { unplacedCivilizations?: unknown }) | null;
}

/** Returns the observer of every shown state; `show` runs at most once per session generation. */
export function createUnplacedCivsNotice(show: (count: number) => void) {
  let awaiting: number | null = null;
  let done: number | null = null;
  return (state: UnplacedCivsState, sessionGeneration: number): void => {
    if (!humanCityOf(state)) {
      if (done !== sessionGeneration) awaiting = sessionGeneration;
      return;
    }
    if (awaiting !== sessionGeneration) return;
    awaiting = null;
    done = sessionGeneration;
    const count = state.startPlan?.unplacedCivilizations;
    if (typeof count === 'number' && Number.isInteger(count) && count > 0) show(count);
  };
}
