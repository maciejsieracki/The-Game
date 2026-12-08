'use strict';
/**
 * world-detail-test.cjs -- R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1.
 * Szczegolowosc swiata (kreator) steruje WYLACZNIE szerokoscia pasa plytkiej wody przy
 * lądzie: niska = o 1 pierscien wezszy, srednia = swiat jak dotad (bez zmian), wysoka =
 * o 1 pierscien szerszy (shiftCoastBandRings; delta = coastWidthFromWorldDetail - 2).
 *
 * Sprawdza (maly kontynent i pangea, ziarno 42):
 *  1. coastWidthFromWorldDetail: low->1, medium->2, brak->2, high->3.
 *  2. medium jawnie == brak pola (swiat jak dzis, bez zmiany skrotu).
 *  3. Determinizm: to samo ziarno + ta sama szczegolowosc = ta sama mapa (x2).
 *  4. Liczba heksow Plytkie Morze rosnie: low < medium < high (kontynenty i pangea).
 *  5. Zaden heks lądu nie styka sie z Morzem (kontynenty, low/medium/high).
 *
 * Uzycie: node tools/world-detail-test.cjs
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

const GRA = path.resolve(__dirname, '..');
const SEED = 42;

function buildBundle() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-test-'));
  const entry = path.join(dir, 'entry.ts');
  const bundle = path.join(dir, 'bundle.cjs');
  const p = (rel) => path.join(GRA, rel).replace(/\\/g, '/');
  fs.writeFileSync(entry, `
export { generujSwiat } from '${p('src/map/generator')}';
export { worldGenerationPresetFromLabels, coastWidthFromWorldDetail } from '${p('src/map/newGameMapDefaults')}';
`, 'utf8');
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent' });
  return { M: require(bundle), dir };
}

function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = stable(v[k]);
    return o;
  }
  return v;
}

function mapHash(gm) {
  const { mapGenTimings, ...mapa } = gm;
  return crypto.createHash('md5').update(JSON.stringify(stable(mapa))).digest('hex');
}

function gen(M, worldDetail, typ = 'kontynenty') {
  const worldDensity = M.worldGenerationPresetFromLabels({
    resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie',
  });
  const opts = { worldDensity, landFraction: 0.30, difficulty: 'hard', civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true, mapSizeMenuLabel: 'Maly' };
  if (worldDetail !== undefined) opts.worldDetail = worldDetail;
  return M.generujSwiat(SEED, 'maly', typ, opts);
}

/** Kontrola invariantu: zaden heks lądu nie styka sie z Morzem (bufor wybrzeża). */
function landTouchingSea(gm) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  const isLand = (t) => t !== 'morze' && t !== 'plytkie_morze';
  let bad = 0;
  for (const [key, h] of Object.entries(gm.hexes)) {
    if (!isLand(h.terenBazowy)) continue;
    const [q, r] = key.split(',').map(Number);
    for (const [dq, dr] of dirs) {
      const nb = gm.hexes[(q + dq) + ',' + (r + dr)];
      if (nb && nb.terenBazowy === 'morze') { bad++; break; }
    }
  }
  return bad;
}

function countShallow(gm) {
  let n = 0;
  for (const h of Object.values(gm.hexes)) if (h.terenBazowy === 'plytkie_morze') n++;
  return n;
}

function main() {
  const { M, dir } = buildBundle();
  let fails = 0;
  const check = (ok, label) => {
    if (!ok) fails++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}`);
  };
  try {
    check(M.coastWidthFromWorldDetail('low') === 1 && M.coastWidthFromWorldDetail('medium') === 2
      && M.coastWidthFromWorldDetail(undefined) === 2 && M.coastWidthFromWorldDetail('high') === 3,
    'mapowanie szerokosci pasa: low=1 medium=2 brak=2 high=3');

    const hNone = mapHash(gen(M, undefined));
    const hMed = mapHash(gen(M, 'medium'));
    check(hNone === hMed, 'medium jawnie == brak pola (swiat jak dotad)');

    const hLow1 = mapHash(gen(M, 'low'));
    const hLow2 = mapHash(gen(M, 'low'));
    check(hLow1 === hLow2, 'determinizm: low x2 ta sama mapa');
    const hHigh1 = mapHash(gen(M, 'high'));
    const hHigh2 = mapHash(gen(M, 'high'));
    check(hHigh1 === hHigh2, 'determinizm: high x2 ta sama mapa');

    const sLow = countShallow(gen(M, 'low'));
    const sMed = countShallow(gen(M, 'medium'));
    const sHigh = countShallow(gen(M, 'high'));
    check(sLow < sMed && sMed < sHigh, `plytka woda low<medium<high (${sLow} < ${sMed} < ${sHigh})`);

    // Pangea (ta sama ziarno): dawniej niska == średnia, wysoka bez 3. pasa (przebieg pangea
    // wycinał pierścienie). Teraz szerokość pasa musi działać także tu.
    const pLow = countShallow(gen(M, 'low', 'pangea'));
    const pMed = countShallow(gen(M, 'medium', 'pangea'));
    const pHigh = countShallow(gen(M, 'high', 'pangea'));
    check(pLow < pMed && pMed < pHigh, `pangea: plytka woda low<medium<high (${pLow} < ${pMed} < ${pHigh})`);

    // Invariant bufora: zaden heks lądu nie styka sie z Morzem (kontynenty, wszystkie poziomy).
    const lt = [gen(M, 'low'), gen(M, 'medium'), gen(M, 'high')].map(landTouchingSea);
    check(lt.every((n) => n === 0), `ląd nie styka się z Morzem (low/medium/high: ${lt.join('/')})`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(fails === 0 ? 'WORLD-DETAIL: PASS' : `WORLD-DETAIL: FAIL (${fails})`);
  process.exit(fails === 0 ? 0 : 1);
}

main();
