import { densityTierFromLabel, DENSITY_MENU_LABELS } from '/tmp/smk3/wt-kand/gra/src/map/newGameMapDefaults.ts';
const labels = [...DENSITY_MENU_LABELS, 'Dużo', 'Duzo', 'high'];
console.log(JSON.stringify({ menuLabels: DENSITY_MENU_LABELS, results: labels.map(l => ({ label: l, codepoints: [...l].map(c => c.codePointAt(0)), tier: densityTierFromLabel(l) })) }, null, 1));
