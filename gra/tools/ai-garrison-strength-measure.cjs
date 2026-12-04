'use strict';
/**
 * R-WEB-AI-GARRISON-WEAKEST-UNIT-MEASURE-Q1 -- analiza OFFLINE zapisow-migawek (tylko odczyt, zero zmian gry).
 *
 * Wejscie: katalog z plikami snap-t<N>.json / res-t<N>.json (migawki z ai-garrison-measure-run.cjs, SNAP_DUMP).
 * Dla kazdej tury i kazdego wlasciciela AI (poza humanOwnerIds):
 *  - garnizon WG REGULY GRY: getCityGarrisonUnitIds (gra/src/game/ai-city-garrison.ts) z sila aiUnitCombatStrength (ai.ts);
 *  - najsilniejsza kwalifikujaca sie jednostka tego wlasciciela NA HEKSIE miasta (sufit "moglby byc" na tym heksie);
 *  - najsilniejsza kwalifikujaca sie jednostka tego wlasciciela w odleglosci <= --area (domyslnie 3) od miasta.
 * Sila i reguly pochodza z kodu gry (bundle esbuild z wejsciem poza repo, zrodla tylko czytane).
 * Nic nie jest kopiowane do gra/src.
 *
 * Uzycie: node tools/ai-garrison-strength-measure.cjs --dir <abs-katalog> --seed <S> --out <abs-plik.json> [--area 3]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const esbuild = require('esbuild');

const GRA = path.resolve(__dirname, '..');
function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const DIR = path.resolve(arg('dir', '.'));
const SEED = arg('seed', '0');
const OUT = path.resolve(arg('out', path.join(DIR, 'garrison-table.json')));
const AREA = parseInt(arg('area', '3'), 10);

// 1) Bundle regul gry (wejscie tymczasowe poza repo).
const entryDir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-garrison-bundle-'));
const entry = path.join(entryDir, 'entry.ts');
const garrisonSrc = path.join(GRA, 'src/game/ai-city-garrison');
fs.writeFileSync(entry,
  "export { aiUnitCombatStrength } from '" + path.join(GRA, 'src/game/ai') + "';\n" +
  "export { getCityGarrisonUnitIds, isGarrisonEligibleUnit } from '" + garrisonSrc + "';\n");
const built = esbuild.buildSync({ entryPoints: [entry], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
const { aiUnitCombatStrength, getCityGarrisonUnitIds, isGarrisonEligibleUnit } = mod.exports;
const data = { units: JSON.parse(fs.readFileSync(path.join(GRA, 'data/units.json'), 'utf8')) };
fs.rmSync(entryDir, { recursive: true, force: true });

// 2) Ostatnia wersja pliku dla kazdej tury (nadpisania przez wznowienie wygrywaja).
const byTurn = new Map();
for (const f of fs.readdirSync(DIR)) {
  const m = /^(snap|res)-t(\d+)\.json$/.exec(f);
  if (!m) continue;
  const t = parseInt(m[2], 10);
  const full = path.join(DIR, f);
  const mt = fs.statSync(full).mtimeMs;
  if (!byTurn.has(t) || byTurn.get(t).mt < mt) byTurn.set(t, { file: full, mt });
}

function hexDist(aq, ar, bq, br) {
  const dq = Math.abs(aq - bq), dr = Math.abs(ar - br), ds = Math.abs((-aq - ar) - (-bq - br));
  return Math.max(dq, dr, ds);
}
const strengthOf = u => aiUnitCombatStrength(u, data);

const turns = [...byTurn.keys()].sort((a, b) => a - b);
const rows = [];
for (const t of turns) {
  const o = JSON.parse(fs.readFileSync(byTurn.get(t).file, 'utf8'));
  const human = new Set(o.humanOwnerIds || [0]);
  const units = o.units;
  const owners = [...new Set(o.cities.map(c => c.ownerId))].filter(id => !human.has(id)).sort((a, b) => a - b);
  for (const ow of owners) {
    const cities = o.cities.filter(c => c.ownerId === ow);
    const garrisonMap = getCityGarrisonUnitIds(cities, units, ow, strengthOf);
    const eligible = units.filter(u => u.ownerId === ow && isGarrisonEligibleUnit(u));
    const row = { seed: Number(SEED), turn: t, owner: ow, cities: cities.length, cityNoGarrison: 0,
      cityWithGarrison: 0, cityMultiOnHex: 0, onHexWeaker: 0, areaWeaker: 0,
      gapOnHexSum: 0, gapAreaSum: 0, garrisonStrengthSum: 0, samples: [] };
    for (const c of cities) {
      const onHex = eligible.filter(u => u.q === c.q && u.r === c.r);
      const gid = garrisonMap.get(c.id);
      if (!gid) { row.cityNoGarrison++; continue; }
      row.cityWithGarrison++;
      const gu = onHex.find(u => u.id === gid);
      const gs = strengthOf(gu);
      row.garrisonStrengthSum += gs;
      const maxHex = Math.max(...onHex.map(strengthOf));
      const areaU = eligible.filter(u => hexDist(c.q, c.r, u.q, u.r) <= AREA);
      const maxArea = Math.max(...areaU.map(strengthOf));
      if (onHex.length >= 2) {
        row.cityMultiOnHex++;
        if (maxHex > gs) { row.onHexWeaker++; row.gapOnHexSum += maxHex - gs; }
      }
      if (maxArea > gs) { row.areaWeaker++; row.gapAreaSum += maxArea - gs; }
      if (row.samples.length < 3) row.samples.push({ city: c.id, garrison: gu.typeId, gs, onHexMax: maxHex, areaMax: maxArea, onHexCount: onHex.length });
    }
    rows.push(row);
  }
}
fs.writeFileSync(OUT, JSON.stringify({ schema: 1, seed: SEED, area: AREA, dir: DIR, turns, rows }, null, 1));
console.log('[garrison] seed=' + SEED + ' tur=' + turns.length + ' wierszy=' + rows.length + ' -> ' + OUT);
