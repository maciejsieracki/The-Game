/*
 * routing.cjs — dowód routingu scalenia INT1046 (R-WEB-GRAFIKA-BRAZ-20261230).
 *
 * Dla każdej nazwy PL i EN z units.json buduje model funkcją `buildUnitModel` (dwa kolory gracza)
 * w drzewie scalonym, w bazie i w gałęziach grup, i porównuje geometrię LICZBOWO (tolerancja 1e-6):
 * pozycje i normalne wierzchołków po przekształceniu, pozostałe atrybuty, indeksy, materiały.
 *
 * Porównanie w przestrzeni, a nie po hierarchii, bo G4 przenosi obrót korzenia żetonu na jego dzieci
 * (`wypalYawKorzenia`): bryła jest ta sama, inne są tylko macierze węzłów. Dwa widoki:
 *   mapa  — przestrzeń świata (z obrotem korzenia), czyli to, co widać na mapie i miniaturze;
 *   bitwa — układ lokalny korzenia modelu zbudowanego z `widok='bitwa'` (bitwa nadpisuje obrót korzenia).
 *
 * Grupy scalane teraz: G4 (rozwidlenie e420cfe82), G8 i G9 (a7150ee5e). Baza: main F1045 (07f8a40c5).
 * Oczekiwanie: model = z grupy (G4/G8/G9), która go zmieniła względem swojego rozwidlenia; inaczej = baza.
 * Dodatkowo, informacyjnie: czy modele zmienione przez G1–G3 i G5–G7 są w scalonym takie jak na ich gałęziach.
 *
 * Użycie: node routing.cjs <katalog gra/ scalony> <katalog z drzewami> <plik wyniku.json>
 * Drzewa (`<nazwa>/gra` z `git archive <sha> gra/src gra/data gra/tsconfig.json`): patrz TREES niżej.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const [mergedGra, treesDir, outFile] = process.argv.slice(2);
const esbuild = require(path.resolve(mergedGra, 'node_modules', 'esbuild'));

const TREES = {
  base: '07f8a40c5', f1041: '0136159e5', mb: 'a7150ee5e', g4base: 'e420cfe82',
  g1: '2ef19d4d0', g2: '8aa2a754a', g3: 'd92cdfef1', g4: 'bc690481e', g5: '454e70af2',
  g6: 'e12b82505', g7: '268d1f268', g8: '61d1e90ac', g9: 'c2d443811',
};
const FORK = { g1: 'f1041', g2: 'f1041', g3: 'f1041', g4: 'g4base', g5: 'f1041', g6: 'mb', g7: 'mb', g8: 'mb', g9: 'mb' };
const NEW_GROUPS = ['g4', 'g8', 'g9'];
const OLD_GROUPS = ['g1', 'g2', 'g3', 'g5', 'g6', 'g7'];
const OWNERS = [0x3366ee, 0xdd2222];
const EPS = 1e-6;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'int1046-routing-'));
function load(name, graDir) {
  const out = path.join(tmp, name + '.cjs');
  esbuild.buildSync({
    stdin: {
      contents: "export * as THREE from 'three';\nexport { buildUnitModel } from './src/render/units';\nexport { categoryOf } from './src/units/setup';\n",
      resolveDir: graDir, loader: 'ts', sourcefile: 'entry.ts',
    },
    bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: out, absWorkingDir: graDir,
    nodePaths: [path.resolve(mergedGra, 'node_modules')], logLevel: 'error',
    loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' },
  });
  return require(out);
}

const rawHash = (a) => {
  if (!a) return '-';
  const arr = a.array;
  return `${a.itemSize}:${a.count}:` + crypto.createHash('sha1')
    .update(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength)).digest('hex').slice(0, 12);
};

/** Opis renderowalnych części modelu w kolejności przejścia drzewa. view: 'mapa' | 'bitwa'. */
function describe(T, group, view) {
  group.updateMatrixWorld(true);
  const rootInv = view === 'bitwa' ? group.matrixWorld.clone().invert() : new T.Matrix4();
  const parts = [];
  const v = new T.Vector3();
  group.traverse((o) => {
    if (!o.isMesh && !o.isLine && !o.isSprite && !o.isPoints) return;
    let visible = true;
    for (let p = o; p; p = p.parent) visible = visible && p.visible;
    const g = o.geometry;
    const m = rootInv.clone().multiply(o.matrixWorld);
    const nm = new T.Matrix3().getNormalMatrix(m);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const P = new Float64Array(pos.count * 3);
    const N = new Float64Array(nor ? nor.count * 3 : 0);
    for (let i = 0; i < pos.count; i++) v.fromBufferAttribute(pos, i).applyMatrix4(m).toArray(P, i * 3);
    if (nor) for (let i = 0; i < nor.count; i++) v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize().toArray(N, i * 3);
    const other = Object.keys(g.attributes).sort().filter((k) => k !== 'position' && k !== 'normal')
      .map((k) => k + '=' + rawHash(g.attributes[k])).join(';');
    const mats = [].concat(o.material).map((x) => [x.type, x.color && x.color.getHex(), x.emissive && x.emissive.getHex(),
      x.metalness, x.roughness, x.opacity, x.transparent, x.vertexColors, x.side, x.flatShading].join(',')).join('|');
    const n = g.index ? g.index.count : pos.count;
    const key = [o.type, o.name, visible, mats, other, rawHash(g.index),
      `${g.drawRange.start},${g.drawRange.count}`, JSON.stringify(g.groups),
      o.isInstancedMesh ? rawHash(o.instanceMatrix) : ''].join('#');
    parts.push({ key, P, N, tris: o.isMesh ? Math.min(n, g.drawRange.count === Infinity ? n : g.drawRange.count) / 3 : 0 });
  });
  return { name: group.name, parts, meshes: parts.length, tris: Math.round(parts.reduce((s, p) => s + p.tris, 0)) };
}

function same(a, b) {
  if (a.name !== b.name || a.parts.length !== b.parts.length) return false;
  for (let i = 0; i < a.parts.length; i++) {
    const x = a.parts[i], y = b.parts[i];
    if (x.key !== y.key || x.P.length !== y.P.length || x.N.length !== y.N.length) return false;
    for (let j = 0; j < x.P.length; j++) if (Math.abs(x.P[j] - y.P[j]) > EPS) return false;
    for (let j = 0; j < x.N.length; j++) if (Math.abs(x.N[j] - y.N[j]) > 1e-5) return false;
  }
  return true;
}
const sameBoth = (a, b) => same(a[0], b[0]) && same(a[1], b[1]);

const mods = {};
mods.merged = load('merged', path.resolve(mergedGra));
for (const t of Object.keys(TREES)) mods[t] = load(t, path.resolve(treesDir, t, 'gra'));

const data = JSON.parse(fs.readFileSync(path.join(mergedGra, 'data', 'units.json'), 'utf8'));
const rows = Array.isArray(data) ? data : data.units;

// Poza nazwami z units.json: modele samych kategorii (bez nazwy) — `case` z buildCategoryModel.
const unitsSrc = fs.readFileSync(path.join(mergedGra, 'src', 'render', 'units.ts'), 'utf8');
const catSrc = unitsSrc.slice(unitsSrc.indexOf('function buildCategoryModel('));
const categories = [...new Set([...catSrc.matchAll(/^ {4}case '([a-z_]+)':/gm)].map((m) => m[1]))];
const entries = rows.flatMap((r) => [['pl', String(r['Jednostka'])], ['en', r['Nazwa EN']]]
  .map(([lang, unitName]) => ({ r, pl: String(r['Jednostka']), lang, unitName })));
for (const c of categories) entries.push({ pl: `kategoria:${c}`, lang: 'kat', unitName: undefined, cat: c });

const results = [];
const failures = [];
const conflicts = [];
const oldGroupDiffs = [];
let nonDeterministic = 0;
for (const { r, pl, lang, unitName, cat: fixedCat } of entries) {
  {
    if (!unitName && lang !== 'kat') { failures.push(`${pl}: brak nazwy ${lang}`); continue; }
    const cat = fixedCat ?? mods.merged.categoryOf(pl, String(r['Rola (linia)'] ?? ''), r['Super-jednostka'] === 'TAK', r['Typ']);
    const label = unitName ? String(unitName) : pl;
    const nameArg = unitName ? String(unitName) : undefined;
    for (const view of ['mapa', 'bitwa']) {
      const cache = {};
      const model = (t) => (cache[t] ||= OWNERS.map((c) => {
        const g = mods[t].buildUnitModel(cat, c, nameArg, view);
        return describe(mods[t].THREE, g, view);
      }));
      const merged = model('merged');
      const again = OWNERS.map((c) => describe(mods.merged.THREE, mods.merged.buildUnitModel(cat, c, nameArg, view), view));
      if (!sameBoth(merged, again)) nonDeterministic++;

      const changedBy = NEW_GROUPS.filter((g) => !sameBoth(model(g), model(FORK[g])));
      const mainDelta = changedBy.filter((g) => !sameBoth(model('base'), model(FORK[g])));
      if (changedBy.length > 1) conflicts.push({ name: label, view, reason: 'zmienia więcej niż jedna grupa', changedBy });
      if (mainDelta.length) conflicts.push({ name: label, view, reason: 'zmienia grupa i main od rozwidlenia', changedBy: mainDelta });
      const source = changedBy[0] ?? 'base';
      const ok = sameBoth(merged, model(source));
      if (!ok) failures.push(`${label} [${view}]: scalony różni się od ${source}`);

      for (const g of OLD_GROUPS) {
        if (sameBoth(model(g), model(FORK[g]))) continue;
        if (sameBoth(merged, model(g))) continue;
        oldGroupDiffs.push({ name: label, view, group: g,
          mergedEqualsBase: sameBoth(merged, model('base')), changedNowBy: changedBy });
      }
      const groupsTouching = [...OLD_GROUPS, ...NEW_GROUPS].filter((g) => !sameBoth(model(g), model(FORK[g])));
      results.push({ pl, lang, name: label, view, category: cat, source, ok, groupsTouching,
        model: merged[0].name, meshes: merged[0].meshes, tris: merged[0].tris,
        meshesBefore: model('base')[0].meshes, trisBefore: model('base')[0].tris });
    }
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

const tally = (view) => {
  const c = {};
  for (const x of results.filter((y) => y.view === view)) c[x.source] = (c[x.source] || 0) + 1;
  return c;
};
const summary = {
  trees: TREES, units: rows.length, categories: categories.length, checks: results.length, ok: results.filter((x) => x.ok).length,
  bySourceMapa: tally('mapa'), bySourceBitwa: tally('bitwa'),
  plNamesByNewGroup: Object.fromEntries(['mapa', 'bitwa'].map((view) => [view, Object.fromEntries(NEW_GROUPS.map((g) =>
    [g, results.filter((x) => x.view === view && x.lang === 'pl' && x.source === g).map((x) => x.pl)]))])),
  conflicts, oldGroupDiffs, nonDeterministic, failures,
};
fs.writeFileSync(outFile, JSON.stringify({ summary, results }, null, 1) + '\n');
console.log(JSON.stringify(summary, null, 1));
for (const g of NEW_GROUPS) {
  console.log(g + ': ' + results.filter((x) => x.source === g && x.lang === 'pl' && x.view === 'mapa')
    .map((x) => `${x.pl} [${x.meshesBefore}/${x.trisBefore} -> ${x.meshes}/${x.tris}]`).join('; '));
}
process.exit(failures.length || nonDeterministic ? 1 : 0);
