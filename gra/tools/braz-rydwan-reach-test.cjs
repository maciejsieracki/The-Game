/**
 * R-WEB-GRAFIKA-BRAZ-20261230-G3 — zasięg rąk załogi i budżet trójkątów
 * rydwanów konnych (konny, kapadokijski).
 *
 * Ręka załoganta to dwa odcinki 0,30 + 0,29. `elbowIK` przycina odległość
 * tylko dla łokcia, więc dłoń postawiona dalej niż 0,59 od barku rozciąga
 * przedramię. Test podmienia `elbowIK` w `braz-rydwan-czesci.ts` na wersję
 * zapisującą każdą odległość bark-dłoń.
 *
 * Uruchomienie (z gra/): node tools/braz-rydwan-reach-test.cjs
 */
'use strict';
const path = require('node:path');
const esbuild = require('esbuild');

const SRC = path.resolve(__dirname, '../src/render');
const G3 = path.join(SRC, 'kamien-ksztalty-g3.ts');
const MAX_TRIS = 30000;

const spy = {
  name: 'spy-elbow-ik',
  setup(b) {
    b.onResolve({ filter: /kamien-ksztalty-g3$/ }, (a) => (
      a.importer.endsWith('braz-rydwan-czesci.ts') ? { path: 'ik', namespace: 'spy' } : null
    ));
    b.onLoad({ filter: /.*/, namespace: 'spy' }, () => ({
      loader: 'ts',
      resolveDir: SRC,
      contents: `
        export * from ${JSON.stringify(G3)};
        import { elbowIK as real } from ${JSON.stringify(G3)};
        export function elbowIK(S, H, pole, l1, l2) {
          globalThis.__reach.push({ d: H.distanceTo(S), max: l1 + l2, side: Math.sign(S.x) });
          return real(S, H, pole, l1, l2);
        }`,
    }));
  },
};

const UNITS = [
  { name: 'konny', fn: 'buildRydwanKonnyBrazOpus5', hands: 4 },
  { name: 'kapadokijski', fn: 'buildRydwanKapadokijskiOpus5', hands: 6 },
];

let pass = 0, fail = 0;
function check(label, ok) {
  if (ok) pass++; else fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
}

(async () => {
  for (const u of UNITS) {
    const res = await esbuild.build({
      entryPoints: [path.join(SRC, `braz-rydwan-${u.name}-opus5.ts`)],
      bundle: true, format: 'cjs', platform: 'node', write: false, plugins: [spy], logLevel: 'warning',
      nodePaths: [path.resolve(__dirname, '../node_modules')],
    });
    const mod = { exports: {} };
    new Function('module', 'exports', 'require', res.outputFiles[0].text)(mod, mod.exports, require);
    globalThis.__reach = [];
    const token = mod.exports[u.fn](0xd23b2e);
    check(`${u.name}: zmierzone ręce = ${u.hands}`, globalThis.__reach.length === u.hands);
    globalThis.__reach.forEach((r, i) => {
      check(`${u.name}: ręka ${i + 1} (${r.side > 0 ? 'lewa' : 'prawa'}) bark-dłoń ${r.d.toFixed(3)} <= ${r.max.toFixed(2)}`, r.d <= r.max);
    });
    let tris = 0;
    token.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    check(`${u.name}: trójkąty ${tris} < ${MAX_TRIS}`, tris < MAX_TRIS);
  }
  console.log(`\n${pass} PASS, ${fail} FAIL`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
