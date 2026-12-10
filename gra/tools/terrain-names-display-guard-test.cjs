'use strict';
/**
 * node gra/tools/terrain-names-display-guard-test.cjs
 * R-WEB-UI-TERRAIN-NAMES-AUDIT-AND-LIVE-RENDER-Q1 (K2): strażnik spójności nazw terenów w UI.
 * Panel podziału heksów (src/main.ts, lista celów ruchu) miał własną kopię mapy etykiet z
 * innym zapisem tego samego terenu ('Śnieg' zamiast 'Polarny'). Test wymusza jedno źródło
 * (src/map/terrain-names.ts -> TEREN_LABEL_PL) i brak kolejnych lokalnych kopii w main.ts.
 * Test statyczny (bez buildu, bez przeglądarki).
 */
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
const tn = fs.readFileSync(path.join(GRA, 'src/map/terrain-names.ts'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.error('FAIL:', m); } };

ok(!/'Śnieg'/.test(main), 'main.ts nadal zawiera etykietę Śnieg (rozjazd z Polarny)');
ok(!/const terrainNames: Record<string, string>/.test(main), 'main.ts ma lokalną kopię mapy nazw terenów');
ok(/TEREN_LABEL_PL\[hex\.terenBazowy\]/.test(main), 'panel podziału heksów nie używa TEREN_LABEL_PL');
ok(/import \{ TEREN_LABEL_PL \} from '\.\/map\/terrain-names';/.test(main), 'main.ts nie importuje TEREN_LABEL_PL');
ok(/labelPl: 'Polarny'/.test(tn), 'źródło nazw: Polarny nie ma etykiety Polarny');

console.log(`terrain-names-display-guard: PASS=${pass} FAIL=${fail}`);
process.exit(fail ? 1 : 0);
