// Translated twins of the count labels in `formatPl.ts` (a byte copy of the web pin, so it stays untouched).
// Callers only change the import path; the overlay gate maps it back to './formatPl'. PL output equals formatPl.
import { t } from '../i18n';

export { formatLiczbaPl, signedPl } from './formatPl';

const count = (key: string, n: number): string => t(key, { n, shown: String(n) });

export const formatJednostkiCount = (n: number): string => count('fpl-units', n);
export const formatArmiaLabel = (n: number): string => t('fpl-army', { units: formatJednostkiCount(n) });
export const formatMiastaCount = (n: number): string => count('fpl-cities', n);
export const formatKolejkiCount = (n: number): string => count('fpl-queues', n);
export const formatZaznaczArmieLabel = (n: number): string => t('fpl-select-army', { units: formatJednostkiCount(n) });
