'use strict';
/**
 * world-detail-coast-river-test.cjs -- R-WEB-MAP-WORLD-DETAIL-TIME-AND-COAST-RIVER-TESTS-Q1.
 * Dla kazdego (typ, ziarno, szczegolowosc) generuje mape przy ustawieniach MAKSYMALNYCH
 * (wszystkie gestosci = 'Dużo', rozmiar Standardowy) i:
 *  - mierzy czas CPU i zegarowy generowania (generujSwiat),
 *  - liczy hash mapy (md5 po posortowanym JSON bez mapGenTimings),
 *  - sprawdza invarianty: lad nie styka sie z morzem, zero krawedzi rzek na czystym morzu,
 *    glowne nurty respektuja bufor morza, ujscia main w odstepach (mouth gap),
 *    liczba heksow plytkiej wody.
 * Wynik: jedna linia JSON na przypadek (stdout). Parametry przez env:
 *   GRA_ROOT (katalog gra/; domyslnie ../ od tools/), WD_SEEDS (csv), WD_TYPES (csv),
 *   WD_DETAILS (csv: undefined|low|medium|high), WD_OUT (katalog na bundle).
 * Uzycie: node tools/world-detail-coast-river-test.cjs
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const GRA = path.resolve(process.env.GRA_ROOT || path.resolve(__dirname, '..'));
const OUT = process.env.WD_OUT || fs.mkdtempSync('/tmp/wf_ecc512b2-wd-');
const SEEDS = (process.env.WD_SEEDS || '42,7,123,4242,99,2026').split(',').map(Number);
const TYPES = (process.env.WD_TYPES || 'kontynenty,pangea').split(',');
const DETAILS = (process.env.WD_DETAILS || 'undefined,low,medium,high').split(',');
const LAND = Number(process.env.WD_LAND || '0.30');
const RIVERS = process.env.WD_RIVERS || 'default';
const W = 168;
const H = 120;
const violations = [];
const shallowByKey = {};

function buildBundle() {
  fs.mkdirSync(OUT, { recursive: true });
  const entry = path.join(OUT, 'entry-' + process.pid + '.ts');
  const bundle = path.join(OUT, 'bundle-' + process.pid + '.cjs');
  const p = (rel) => path.join(GRA, rel).replace(/\\/g, '/');
  fs.writeFileSync(entry, `
export * as G from '${p('src/map/generator')}';
export * as D from '${p('src/map/newGameMapDefaults')}';
export * as H from '${p('src/map/gen-helpers')}';
export { TerenBazowy } from '${p('src/types/hex')}';
export * as R from '${p('src/map/riverGenSwitch')}';
`, 'utf8');
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    outfile: bundle, absWorkingDir: GRA, logLevel: 'silent', resolveExtensions: ['.ts', '.js', '.json'] });
  return require(bundle);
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

function main() {
  const M = buildBundle();
  const { G, D, H: HL, TerenBazowy, R } = M;
  if (RIVERS === 'all') R.setRiverGenPhaseOverride('all');
  const worldDensity = D.worldGenerationPresetFromLabels({
    resources: 'Dużo', rivers: 'Dużo', desert: 'Dużo', forest: 'Dużo', relief: 'Dużo',
  });
  const load = fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).join(' ');
  for (const typ of TYPES) {
    for (const seed of SEEDS) {
      for (const det of DETAILS) {
        const opts = { worldDensity, landFraction: LAND, civTypesCount: 14, cityStatesCount: 2,
          villageRewardsEnabled: true, mapSizeMenuLabel: 'Standardowy' };
        if (det !== 'undefined') opts.worldDetail = det;
        const c0 = process.cpuUsage();
        const t0 = process.hrtime.bigint();
        const gm = G.generujSwiat(seed, 'standardowy', typ, opts);
        const wallMs = Number(process.hrtime.bigint() - t0) / 1e6;
        const cpu = process.cpuUsage(c0);
        const cpuMs = (cpu.user + cpu.system) / 1000;
        const { mapGenTimings, ...mapa } = gm;
        const hash = crypto.createHash('md5').update(JSON.stringify(stable(mapa))).digest('hex');
        const seaDist = HL.buildSeaDistanceField(gm.hexes);
        let oceanRiver = 0;
        let shallow = 0;
        for (const hex of Object.values(gm.hexes)) {
          if (hex.terenBazowy === TerenBazowy.Morze && hex.rzeka?.obecna) oceanRiver++;
          if (hex.terenBazowy === 'plytkie_morze') shallow++;
        }
        let badMain = 0;
        let mainCount = 0;
        for (let i = 0; i < (gm.riverPaths || []).length; i++) {
          if (gm.riverPathKinds?.[i] !== 'main') continue;
          const pth = gm.riverPaths[i];
          if (!pth?.length) continue;
          mainCount++;
          if (!HL.riverPathRespectsSeaBuffer(gm.hexes, pth, seaDist, HL.RIVER_MIN_INLAND_FROM_SEA)) badMain++;
        }
        const maxGap = HL.mainRiverCoastMouthMaxGapForDims(W, H);
        const ocean = HL.oceanConnectedWaterKeys(gm.hexes, W, H);
        const masses = HL.groupLandMassKeys(gm.hexes).filter((m) => m.length >= 8);
        let badGaps = 0;
        let worstGap = 0;
        for (const mass of masses) {
          const r = HL.worstMainRiverCoastMouthGapOnMass(new Set(mass), gm.hexes, gm.riverPaths, gm.riverPathKinds ?? [], W, H, ocean, maxGap);
          if (r.worstGap > worstGap) worstGap = r.worstGap;
          if (!r.ok) badGaps++;
        }
        const lts = landTouchingSea(gm);
        const rec = { root: GRA, load, typ, seed, detail: det, land: LAND, rivers: RIVERS, cpuMs: Math.round(cpuMs), wallMs: Math.round(wallMs),
          hash, landTouchingSea: lts, oceanRiver, mainRivers: mainCount, badMain,
          maxGap, masses: masses.length, badGaps, worstGap, shallow };
        console.log(JSON.stringify(rec));
        // Asercje: kazdy naruszony niezmiennik = FAIL (exit 1).
        if (lts > 0) violations.push(`landTouchingSea=${lts} ${typ} ${seed} ${det}`);
        if (oceanRiver > 0) violations.push(`oceanRiver=${oceanRiver} ${typ} ${seed} ${det}`);
        if (badMain > 0) violations.push(`badMain=${badMain} ${typ} ${seed} ${det}`);
        if (badGaps > 0) violations.push(`badGaps=${badGaps} ${typ} ${seed} ${det}`);
        if (det !== 'undefined') {
          const k = typ + '|' + seed;
          (shallowByKey[k] = shallowByKey[k] || {})[det] = shallow;
        }
      }
      // Asercja monotonicznosci plytkiej wody: low < medium < high.
      const s = shallowByKey[typ + '|' + seed];
      if (s && s.low !== undefined && s.medium !== undefined && s.high !== undefined &&
          !(s.low < s.medium && s.medium < s.high)) {
        violations.push(`shallow-order ${typ} ${seed} low=${s.low} medium=${s.medium} high=${s.high}`);
      }
    }
  }
  const summary = { summary: true, cases: 'see above', violations: violations.length, details: violations };
  console.log(JSON.stringify(summary));
  process.exitCode = violations.length === 0 ? 0 : 1;
}

main();
