/**
 * Texts of the end screen of a battle (R-CLAUDE-R3D-D2-BITWA-PANELE-20261224): `locales/<lang>/battle-end.ftl` of this
 * folder. The shared `locales/` was outside the scope of that topic, so the gates of the shared keys do not see these;
 * `controller/siegeEnd.test.mjs` checks them (same keys and variables in both languages, all used).
 * To move them: the two files into the shared folder, `tBattle` -> `t`.
 */
import { t } from './index.ts';
import type { MessageArgs } from './index.ts';

export type BattleEndKey =
  | 'bend-victory' | 'bend-defeat' | 'bend-draw' | 'bend-title' | 'bend-your-losses' | 'bend-enemy-losses'
  | 'bend-loot' | 'bend-loot-gold' | 'bend-loot-unavailable' | 'bend-back-to-map' | 'bend-replay'
  | 'bend-details' | 'bend-hint' | 'bend-hint-no-replay' | 'bend-replay-unavailable' | 'bend-destroyed'
  | 'bend-routed' | 'bend-survived' | 'bend-fled' | 'bend-none' | 'bend-people-after'
  | 'bend-back-to-summary' | 'bend-attacker' | 'bend-defender' | 'bend-result-victory' | 'bend-result-draw'
  | 'bend-player' | 'bend-opponent';

export const tBattle = (key: BattleEndKey, args?: MessageArgs): string => t(key, args);
