// Translated twins of the count labels in `formatPl.ts` (a byte copy of the web pin, so it stays untouched).
// Callers only change the import path; the overlay gate maps it back to './formatPl'. PL output equals formatPl only
// for the re-exported formatLiczbaPl and signedPl. The count labels (formatJednostkiCount, formatMiastaCount,
// formatKolejkiCount) and the army labels built on them (formatArmiaLabel, formatZaznaczArmieLabel) deliberately
// differ from formatPl for CLDR pl "few" numbers (22–24, 32–34, …), see R-CLAUDE-D5-I18N-ODMIANA-PL-20261223.
import { t } from '../i18n';

export { formatLiczbaPl, signedPl } from './formatPl';

const count = (key: string, n: number): string => t(key, { n, shown: String(n) });

export const formatJednostkiCount = (n: number): string => count('fpl-units', n);
export const formatArmiaLabel = (n: number): string => t('fpl-army', { units: formatJednostkiCount(n) });
export const formatMiastaCount = (n: number): string => count('fpl-cities', n);
export const formatKolejkiCount = (n: number): string => count('fpl-queues', n);
export const formatZaznaczArmieLabel = (n: number): string => t('fpl-select-army', { units: formatJednostkiCount(n) });
