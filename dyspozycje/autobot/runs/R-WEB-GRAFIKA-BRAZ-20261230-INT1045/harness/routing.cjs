/*
 * routing.cjs — dowód routingu scalenia INT1045 (R-WEB-GRAFIKA-BRAZ-20261230).
 *
 * Dla każdej nazwy PL i EN z units.json buduje model funkcją `buildUnitModel` w sześciu drzewach
 * i porównuje sygnaturę (geometria, materiały, macierze świata, nazwa żetonu):
 *   mb   — wspólna baza gałęzi grup (a7150ee5e),
 *   base — main przed grupami, ROBOCZA F1044 (e420cfe82),
 *   g5 / g6 / g7 — commity Final Control grup,
 *   merged — drzewo po scaleniu.
 * Oczekiwanie: model = z gałęzi grupy, która go zmieniła względem mb; w pozostałych = base.
 *
 * Użycie: node routing.cjs <katalog gra/ scalony> <katalog z drzewami mb,base,g5,g6,g7> <plik wyniku.json>
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const [mergedGra, treesDir, outFile] = process.argv.slice(2);
const esbuild = require(path.resolve(mergedGra, 'node_modules', 'esbuild'));
const TREES = ['mb', 'base', 'g5', 'g6', 'g7'];
const dirs = { merged: path.resolve(mergedGra) };
for (const t of TREES) dirs[t] = path.resolve(treesDir, t, 'gra');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'int1045-routing-'));
function load(name, graDir) {
  const out = path.join(tmp, name + '.cjs');
  esbuild.buildSync({
    stdin: {
      contents: "export { buildUnitModel } from './src/render/units';\nexport { categoryOf } from './src/units/setup';\n",
      resolveDir: graDir, loader: 'ts', sourcefile: 'entry.ts',
    },
    bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: out, absWorkingDir: graDir,
    nodePaths: [path.resolve(mergedGra, 'node_modules')], logLevel: 'error',
    loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' },
  });
  return require(out);
}

const round = (v) => (Math.round(v * 1e6) / 1e6).toString();
function attrHash(h, a) {
  if (!a) { h.update('-'); return; }
  h.update(`${a.itemSize}:${a.count}:`);
  const arr = a.array;
  h.update(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength));
}
function signature(group) {
  const h = crypto.createHash('sha1');
  group.updateMatrixWorld(true);
  let meshes = 0, tris = 0;
  h.update('name=' + group.name);
  group.traverse((o) => {
    h.update(`|${o.type};${o.name};${o.visible};${o.matrixWorld.elements.map(round).join(',')}`);
    if (!o.isMesh && !o.isLine && !o.isSprite && !o.isPoints) return;
    const g = o.geometry;
    if (o.isMesh) {
      meshes++;
      const n = g.index ? g.index.count : g.attributes.position.count;
      tris += Math.min(n, g.drawRange.count === Infinity ? n : g.drawRange.count) / 3;
    }
    for (const k of Object.keys(g.attributes).sort()) { h.update(k); attrHash(h, g.attributes[k]); }
    attrHash(h, g.index);
    h.update(`dr=${g.drawRange.start},${g.drawRange.count};gr=${JSON.stringify(g.groups)}`);
    for (const m of [].concat(o.material)) {
      h.update([m.type, m.color && m.color.getHex(), m.emissive && m.emissive.getHex(), m.metalness,
        m.roughness, m.opacity, m.transparent, m.vertexColors, m.side, m.flatShading].join(','));
    }
    if (o.isInstancedMesh) attrHash(h, o.instanceMatrix);
  });
  return { sig: h.digest('hex').slice(0, 16), name: group.name, meshes, tris: Math.round(tris) };
}

const mods = {};
for (const [name, dir] of Object.entries(dirs)) mods[name] = load(name, dir);

const data = JSON.parse(fs.readFileSync(path.join(dirs.merged, 'data', 'units.json'), 'utf8'));
const rows = Array.isArray(data) ? data : data.units;
const OWNERS = [0x3366ee, 0xdd2222];

const results = [];
const failures = [];
let nonDeterministic = 0;
for (const r of rows) {
  const pl = String(r['Jednostka']);
  for (const [lang, unitName] of [['pl', pl], ['en', r['Nazwa EN']]]) {
    if (!unitName) { failures.push(`${pl}: brak nazwy ${lang}`); continue; }
    const cat = mods.merged.categoryOf(pl, String(r['Rola (linia)'] ?? ''), r['Super-jednostka'] === 'TAK', r['Typ']);
    const sigs = {};
    const info = {};
    for (const t of Object.keys(mods)) {
      const parts = OWNERS.map((c) => signature(mods[t].buildUnitModel(cat, c, String(unitName))));
      sigs[t] = parts.map((p) => p.sig).join('+');
      info[t] = parts[0];
    }
    const again = OWNERS.map((c) => signature(mods.merged.buildUnitModel(cat, c, String(unitName))).sig).join('+');
    if (again !== sigs.merged) nonDeterministic++;
    const changedBy = ['g5', 'g6', 'g7'].filter((g) => sigs[g] !== sigs.mb);
    const mainChanged = sigs.base !== sigs.mb;
    if (changedBy.length > 1) failures.push(`${unitName}: zmienia więcej niż jedna grupa (${changedBy})`);
    if (changedBy.length && mainChanged) failures.push(`${unitName}: zmienia grupa i main (F1043/F1044)`);
    const source = changedBy[0] ?? 'base';
    const ok = sigs.merged === sigs[source];
    if (!ok) failures.push(`${unitName}: scalony ${sigs.merged} != ${source} ${sigs[source]}`);
    results.push({ pl, lang, name: unitName, category: cat, source, mainChanged, ok, sig: sigs.merged,
      model: info.merged.name, meshes: info.merged.meshes, tris: info.merged.tris,
      trisBefore: info.base.tris, meshesBefore: info.base.meshes });
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

const count = {};
for (const x of results) count[x.source] = (count[x.source] || 0) + 1;
const summary = {
  units: rows.length, names: results.length, ok: results.filter((x) => x.ok).length,
  bySource: count, mainChangedNames: results.filter((x) => x.mainChanged).length,
  plEnDiffer: rows.map((r) => String(r['Jednostka'])).filter((pl) => {
    const [a, b] = results.filter((x) => x.pl === pl);
    return a && b && a.sig !== b.sig;
  }),
  nonDeterministic, failures,
};
fs.writeFileSync(outFile, JSON.stringify({ summary, results }, null, 1) + '\n');
console.log(JSON.stringify(summary, null, 1));
for (const g of ['g5', 'g6', 'g7']) {
  console.log(g + ': ' + results.filter((x) => x.source === g && x.lang === 'pl')
    .map((x) => `${x.pl} [${x.meshesBefore}/${x.trisBefore} -> ${x.meshes}/${x.tris}]`).join('; '));
}
process.exit(failures.length || nonDeterministic ? 1 : 0);
