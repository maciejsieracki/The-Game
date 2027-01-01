/**
 * controller/fogToggle.ts - fog switches F / M (R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101).
 *
 * Web: `toggleDevFogFull` (`main.ts:13577`, F) and `toggleDevRevealAllLand` (`main.ts:13592`, M), pin `07d2fbd72`.
 * This module only sends the bridge command and reads the new flags from the `fogToggle` answer. The switching
 * rules (F-off clears the land reveal, M-on forces the fog) live in the engine (`PlayableFogSession`), not here.
 * The F/M keys and the toast belong to the UI layer (D2); this file neither draws nor reads the DOM.
 * The web guard `if (galleryOn) return;` (`main.ts:13578`, `:13593`) is UI-side (D2): the engine has no gallery
 * state and switches unconditionally, so the UI must not call `sendFogToggle` while the gallery is open.
 */
import type { EngineCommand, FogToggleDto } from './bridgeTypes';
import { fogToggleCommand } from './bridgeTypes';

export { fogToggleCommand };

/** `fog` = F (`toggle_dev_fog_full`), `land` = M (`toggle_dev_reveal_all_land`). */
export type FogSwitch = 'fog' | 'land';

export interface FogToggleDeps {
  /** `controller.send`: one `engine_command` envelope; the answer carries `fogToggle`. */
  send: (command: EngineCommand) => Promise<{ fogToggle?: FogToggleDto }>;
}

/**
 * Sends one fog switch and returns the new `{ fogOn, revealAllLand }` flags from the answer.
 * An answer without `fogToggle` breaks the bridge contract, so it throws instead of guessing the state.
 */
export async function sendFogToggle(deps: FogToggleDeps, switchKind: FogSwitch): Promise<FogToggleDto> {
  const response = await deps.send(fogToggleCommand(switchKind));
  if (!response.fogToggle) {
    throw new Error(`toggle_dev_fog: missing fogToggle in the answer (${switchKind})`);
  }
  return { fogOn: response.fogToggle.fogOn, revealAllLand: response.fogToggle.revealAllLand };
}
