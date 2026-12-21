'use strict';
/**
 * R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1.
 *
 *  D1. poziomy gęstości rzek: liczba PÓL rzek ściśle high > medium > low na każdej mapie (Standardowy 168×120: Kontynenty, Ziemia,
 *      Wyspy, Pangea × ziarna 42/7/777; dodatkowo Kontynenty 84×60 × 42/7/777 — mapa testu river-interior-coverage-test);
 *  D2. różnica jest WYRAŹNA: high ≥ MIN_RATIO × medium i medium ≥ MIN_RATIO × low (MIN_RATIO = 1,03);
 *  D3. liczniki per klasa (duża / średnia / mała) i poziom: kandydaci = utworzone + nieutworzone, nieutworzone = brak rodzica +
 *      brak miejsca ≥ 2 pól + inny. „inny” = 0 jest ASERCJĄ tylko dla dużej rzeki (główna ma realne odrzucenia: finalizacja,
 *      bufor morza). Dla średniej/małej kod nie ma ścieżki „inny” (próba gałęzi kończy się albo złączem z pełnym limitem,
 *      albo brakiem gałęzi ≥ 2 pól = „brak miejsca”), więc ich „inny” jest tylko INFO — asercja byłaby tautologią (zarzut Evaluatora 2).
 *      Tabela do --out <plik.json>;
 *  D4. ostatnia, POLUZOWANA próba głównej (relaxedTry) na 3 realnych przybrzeżnych polach × 3 próby (0 = ścisła, 3 = ścisła,
 *      4 = ostatnia): ścisłe próby nie dają trasy, ostatnia daje trasę ≥ 2 pól i jest oznaczona jako poluzowana; mutacja
 *      relaxedTry = false w generatorze czerwieni ten test.
 *
 * Poziom gęstości = Dużo/Normalnie/Mało (wszystkie trzy to przedmiot testu). Uruchomienie: node tools/river-level-density-test.cjs [--quick] [--out plik.json]
 *   --quick: tylko Kontynenty 84×60 (3 ziarna) + 168×120 ziarno 42 (4 typy).
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const crypto = require('crypto');

const GRA = path.resolve(__dirname, '..');
const BUNDLE = path.join(__dirname, '.river-level-density-bundle.cjs');
const ENTRY = path.join(__dirname, '.river-level-density-entry.ts');
const MIN_RATIO = 1.03;
const TIERS = ['low', 'medium', 'high'];
/** D5 (zarzut Evaluatora 5): „Mało” ma być BIT-IDENTYCZNE z bazą b8e312917 (sprzed R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1).
 *  Skrót = md5(JSON.stringify(riverPaths)) wygenerowanej mapy „Mało” (rivers: low); wartości policzone na bazie b8e312917
 *  (generator bazy: git show b8e312917:gra/src/map/gen-helpers.ts; odtworzenie: md5 riverPaths z generateMap, rivers 'low').
 *  Klucz: typ:szerokość:ziarno. */
const MALO_BASE_PATHS_MD5 = {
  'kontynenty:84:42': '7c119285390eb25ac6d5b94281e5660e',
  'kontynenty:84:7': '5068b7e272ff26afd4db6e015f54a548',
  'kontynenty:168:7': '2f3db5aab885281ac637b0c34809a415',
  'pangea:168:7': '55260a10892b721123b36c36f0485fe0',
  'wyspy:168:42': '3b173aa705d2f1ab74538843762ed9ab',
};

function buildBundle() {
  fs.writeFileSync(ENTRY,
    `export { generateMap } from '../src/map/generator';
export { groupLandMassKeys, getRiverMainOutcomeStats, getRiverBranchOutcomeStats, testRiverMainAttempt, RIVER_MAX_ATTEMPTS, RIVER_TECH_MIN_LEN, buildSeaDistanceField } from '../src/map/gen-helpers';
export { TerenBazowy } from '../src/types/hex';`, 'utf8');
  esbuild.buildSync({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent',
  });
}

function genMap(M, typ, w, h, seed, tier) {
  return M.generateMap(w, h, seed, typ, {
    mapSizeMenuLabel: 'Standardowy', landFraction: 0.3,
    worldDensity: { rivers: tier, forest: 'medium', desert: 'medium', relief: 'medium' },
  });
}

// ── tryb potomny: jedna mapa → jedna linia JSON ─────────────────────────────────────────────
if (process.argv[2] === '--one') {
  const [typ, w, h, seed, tier] = process.argv.slice(3);
  const M = require(BUNDLE);
  M.getRiverMainOutcomeStats(true);
  M.getRiverBranchOutcomeStats(true);
  const map = genMap(M, typ, Number(w), Number(h), Number(seed), tier);
  const keys = new Set();
  for (const p of map.riverPaths ?? []) for (const c of p ?? []) keys.add(`${c.q},${c.r}`);
  const kinds = {};
  for (const k of map.riverPathKinds ?? []) kinds[k] = (kinds[k] ?? 0) + 1;
  console.log(JSON.stringify({
    typ, w: Number(w), h: Number(h), seed: Number(seed), tier,
    riverHexes: keys.size, paths: (map.riverPaths ?? []).length, kinds,
    pathsMd5: crypto.createHash('md5').update(JSON.stringify(map.riverPaths ?? [])).digest('hex'),
    main: M.getRiverMainOutcomeStats(true), branch: M.getRiverBranchOutcomeStats(true),
  }));
  process.exit(0);
}

let pass = 0;
let fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`); }
  else { fail++; console.log(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}

function runChild(c) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [__filename, '--one', c.typ, String(c.w), String(c.h), String(c.seed), c.tier], { env: process.env });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', () => {
      const line = out.split('\n').find((l) => l.startsWith('{'));
      if (!line) return reject(new Error(`pomiar ${JSON.stringify(c)} bez wyniku: ${err.slice(0, 400)}`));
      resolve(JSON.parse(line));
    });
  });
}

async function runAll(jobs, concurrency) {
  const results = new Array(jobs.length);
  let next = 0;
  async function worker() { while (next < jobs.length) { const i = next++; results[i] = await jobs[i](); } }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

/** D4: relaxedTry na realnych przybrzeżnych polach (ujścia głównych rzek z wygenerowanej mapy). */
function relaxedTryTest(M) {
  const map = genMap(M, 'kontynenty', 84, 60, 42, 'high');
  const W = 84;
  const H = 60;
  const hexes = map.hexes;
  // Czysta mapa terenu: bez znaczników rzek (próba ma zależeć tylko od odstępu od cudzych rzek, nie od rzek mapy).
  for (const hex of Object.values(hexes)) if (hex && hex.rzeka) hex.rzeka = { obecna: false, krawedzie: [] };
  const isWater = (hex) => !hex || hex.terenBazowy === M.TerenBazowy.Morze || hex.terenBazowy === M.TerenBazowy.PlytkieMorze;
  const mouths = [];
  const kinds = map.riverPathKinds ?? [];
  (map.riverPaths ?? []).forEach((p, i) => {
    if (kinds[i] !== 'main' || !p || p.length < 4) return;
    // Ujście = ostatnie pole LĄDU ścieżki (pole przybrzeżne, z którego generator startuje trasowanie).
    let m = null;
    for (let k = p.length - 1; k >= 0 && !m; k--) {
      const t = hexes[`${p[k].q},${p[k].r}`]?.terenBazowy;
      if (t !== undefined && !isWater(hexes[`${p[k].q},${p[k].r}`]) && t !== M.TerenBazowy.Wybrzeze) m = p[k];
    }
    if (m && mouths.length < 3 && !mouths.some((x) => Math.abs(x.q - m.q) + Math.abs(x.r - m.r) < 12)) mouths.push({ q: m.q, r: m.r });
  });
  check(mouths.length === 3, 'D4 znaleziono 3 realne ujścia głównych rzek (pola przybrzeżne)', JSON.stringify(mouths));
  const ring = (c, d) => {
    const out = [];
    for (let dq = -d; dq <= d; dq++) {
      for (let dr = Math.max(-d, -dq - d); dr <= Math.min(d, -dq + d); dr++) {
        if (Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr)) !== d) continue;
        const q = c.q + dq;
        const r = c.r + dr;
        if (q < 0 || r < 0 || q >= W || r >= H) continue;
        if (!isWater(hexes[`${q},${r}`])) out.push(`${q},${r}`);
      }
    }
    return out;
  };
  const maxAtt = M.RIVER_MAX_ATTEMPTS;
  for (const mouth of mouths) {
    // Cudze rzeki tworzą pierścień lądu wokół pola przybrzeżnego (odległość 1): ścisły odstęp (RIVER_TREE_MAIN_SEP) odcina każdy
    // krok wzrostu, odstęp poluzowany (1) go przepuszcza (zmierzone: ścisłe 0/0 pól, ostatnia poluzowana 23–44 pola).
    const foreign = new Set(ring(mouth, 1));
    const attempts = [0, 3, maxAtt - 1];
    const res = attempts.map((a) => M.testRiverMainAttempt(hexes, W, H, mouth, a, false, foreign, 1234 + a));
    const tag = `(${mouth.q},${mouth.r})`;
    check(!res[0].relaxedTry && !res[1].relaxedTry, `D4 ${tag}: próby 0 i 3 są ścisłe (relaxedTry=false)`);
    check(res[0].raw.length < M.RIVER_TECH_MIN_LEN && res[1].raw.length < M.RIVER_TECH_MIN_LEN,
      `D4 ${tag}: ścisłe próby nie dają trasy`, `długości ${res[0].raw.length}/${res[1].raw.length}`);
    check(res[2].relaxedTry === true, `D4 ${tag}: ostatnia próba (${maxAtt - 1}) jest poluzowana`);
    check(res[2].raw.length >= M.RIVER_TECH_MIN_LEN, `D4 ${tag}: poluzowana próba daje trasę >= ${M.RIVER_TECH_MIN_LEN} pól`, `długość ${res[2].raw.length}`);
    const withMain = M.testRiverMainAttempt(hexes, W, H, mouth, maxAtt - 1, true, foreign, 1234);
    check(withMain.relaxedTry === false, `D4 ${tag}: gdy rzeka już powstała, ostatnia próba NIE jest poluzowana`);
  }
}

async function main() {
  const quick = process.argv.includes('--quick');
  const outIdx = process.argv.indexOf('--out');
  const outFile = outIdx > 0 ? process.argv[outIdx + 1] : null;
  buildBundle();
  const M = require(BUNDLE);
  const cases = [];
  const maps = [];
  for (const seed of [42, 7, 777]) maps.push({ typ: 'kontynenty', w: 84, h: 60, seed });
  for (const typ of ['kontynenty', 'ziemia', 'wyspy', 'pangea']) {
    for (const seed of quick ? [42] : [42, 7, 777]) maps.push({ typ, w: 168, h: 120, seed });
  }
  for (const m of maps) for (const tier of TIERS) cases.push({ ...m, tier });

  relaxedTryTest(M);
  if (process.argv.includes('--d4-only')) {
    try { fs.unlinkSync(ENTRY); fs.unlinkSync(BUNDLE); } catch { /* ok */ }
    console.log(`WYNIK: ${pass} pass / ${fail} fail`);
    process.exit(fail > 0 ? 1 : 0);
  }

  const rows = await runAll(cases.map((c) => () => runChild(c)), 4);
  const by = new Map();
  rows.forEach((r) => by.set(`${r.typ}:${r.w}:${r.seed}:${r.tier}`, r));
  const table = [];
  for (const m of maps) {
    const g = (t) => by.get(`${m.typ}:${m.w}:${m.seed}:${t}`);
    const lo = g('low').riverHexes;
    const me = g('medium').riverHexes;
    const hi = g('high').riverHexes;
    const tag = `${m.typ} ${m.w}x${m.h} ziarno ${m.seed}`;
    check(lo < me && me < hi, `D1 ${tag}: pól rzek Mało < Normalnie < Dużo`, `${lo} < ${me} < ${hi}`);
    const maloRef = MALO_BASE_PATHS_MD5[`${m.typ}:${m.w}:${m.seed}`];
    if (maloRef) check(g('low').pathsMd5 === maloRef, `D5 ${tag}: Mało bit-identyczne z bazą (md5 riverPaths)`, g('low').pathsMd5);
    check(me >= lo * MIN_RATIO && hi >= me * MIN_RATIO,
      `D2 ${tag}: różnica wyraźna (każdy poziom ≥ ${MIN_RATIO}× niższego)`, `Normalnie/Mało ${(me / lo).toFixed(3)}, Dużo/Normalnie ${(hi / me).toFixed(3)}`);
    for (const t of TIERS) {
      const r = g(t);
      table.push(r);
      const classes = { duża: r.main, średnia: r.branch.medium, mała: r.branch.tributary };
      for (const [cls, s] of Object.entries(classes)) {
        const nc = s.notCreated;
        const reasons = (s.notCreatedNoParent ?? 0) + s.notCreatedNoRoom + s.notCreatedOther;
        check(s.candidates === s.created + nc && nc === reasons,
          `D3 ${tag} ${t} klasa ${cls}: kandydaci = utworzone + nieutworzone, nieutworzone = brak rodzica + brak miejsca + inny`,
          `${s.candidates} = ${s.created} + ${nc}; rodzic ${s.notCreatedNoParent ?? 0} + miejsce ${s.notCreatedNoRoom} + inny ${s.notCreatedOther}`);
        if (cls === 'duża') check(s.notCreatedOther === 0, `D3 ${tag} ${t} klasa ${cls}: powód „inny” = 0`, `inny ${s.notCreatedOther}`);
        else if (s.notCreatedOther !== 0) { fail++; console.log(`FAIL D3 ${tag} ${t} klasa ${cls}: powód „inny” ${s.notCreatedOther} (błąd do zbadania)`); }
        else console.log(`INFO D3 ${tag} ${t} klasa ${cls}: powód „inny” = 0 (ścieżki „inny” dla gałęzi nie istnieją w kodzie — bez asercji)`);
      }
    }
  }
  if (outFile) fs.writeFileSync(outFile, JSON.stringify(table, null, 1));
  try { fs.unlinkSync(ENTRY); fs.unlinkSync(BUNDLE); } catch { /* ok */ }
  console.log(`WYNIK: ${pass} pass / ${fail} fail`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
