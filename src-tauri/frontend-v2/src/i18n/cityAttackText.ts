/**
 * i18n/cityAttackText.ts — texts of `controller/cityAttack.ts` that no `locales/` file has
 * (R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224). The topic may add keys only under `src/i18n`; to move them, put both
 * `city-attack.ftl` files into `locales/<lang>/` and use `t` instead of this function.
 */
import { createI18n, sourcesFromGlob } from './core.ts';
import type { MessageArgs } from './core.ts';
import { getLanguage } from './index';

const own = createI18n(sourcesFromGlob(import.meta.glob('./*/*.ftl', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>));

/** The text of `key` in the language of the window. */
export function attackText(key: string, args?: MessageArgs): string {
  own.setLanguage(getLanguage());
  return own.t(key, args);
}
