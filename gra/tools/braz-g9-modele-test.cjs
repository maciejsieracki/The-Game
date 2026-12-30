'use strict';
/**
 * braz-g9-modele-test.cjs — R-WEB-GRAFIKA-BRAZ-20261230-G9: Galera i Wieża oblężnicza.
 *
 * Sprawdza na PRAWDZIWYM `buildUnitModel` (bundel esbuild, bez przeglądarki):
 *  - routing: obie jednostki dają nowy model (2-4 meshe, budżet trójkątów),
 *  - zwrot: przód (+Z) — taran galery i pomost zrzutowy wieży z przodu, pchacze z tyłu,
 *    korzeń bez obrotu (widok bitwy nadpisuje `rotation.y`),
 *  - kolor gracza: materiał w kolorze właściciela ma istotny udział geometrii
 *    i zmienia się razem z kolorem; geometria nie zależy od koloru,
 *  - gabaryt: wysokość <= 0,78·HEX_R (tabliczka jednostki), spód przy podłożu,
 *  - liny galery nie przecinają głów załogi (pozy `plyniecie` i `atak`),
 *  - pokład, platformy i nogi załogi nie wychodzą poza zewnętrzne poszycie
 *    kadłuba (przekrój klepek płaszczyzną z = const; obie pozy).
 *
 * Usage (z gra/): node tools/braz-g9-modele-test.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const GRA = path.resolve(__dirname, '..');
const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));

const entry = `
  export { buildUnitModel } from './src/render/units';
  export { HEX_R } from './src/render/hexutil';
  export { G3Model } from './src/render/kamien-ksztalty-g3';
  export { buildGaleraBrazG9 } from './src/render/braz-g9-galera';
  export * as THREE from 'three';
`;

let fails = 0;
const ok = (cond, msg) => { if (!cond) fails++; console.log((cond ? 'PASS ' : 'FAIL ') + msg); };

(async () => {
  const out = path.join(os.tmpdir(), `braz-g9-modele-${process.pid}.cjs`);
  await esbuild.build({
    stdin: { contents: entry, resolveDir: GRA, loader: 'ts' }, bundle: true, format: 'cjs', platform: 'node', outfile: out, logLevel: 'error',
    loader: { '.json': 'json', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.mp3': 'dataurl', '.svg': 'dataurl', '.css': 'empty' },
  });
  const { buildUnitModel, buildGaleraBrazG9, G3Model, HEX_R, THREE } = require(out);
  fs.unlinkSync(out);

  const OWNER = 0x2f6fe0;
  const info = (category, color, name) => {
    const t = buildUnitModel(category, color, name);
    t.updateMatrixWorld(true);
    let meshes = 0, tris = 0, ownerTris = 0;
    const ownerBox = new THREE.Box3(), pos = [];
    const want = new THREE.Color(color);
    t.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      tris += n;
      const own = !o.material.vertexColors && o.material.color.getHex() === want.getHex();
      if (own) { ownerTris += n; ownerBox.union(new THREE.Box3().setFromObject(o)); }
      pos.push(...g.attributes.position.array);
    });
    return { t, meshes, tris, ownerTris, box: new THREE.Box3().setFromObject(t), ownerBox, sig: pos.join(',') };
  };

  for (const [category, name, minTris, maxTris] of [
    ['galera', 'Galera', 10000, 36000],
    ['obleznicza', 'Wieża oblężnicza', 10000, 30000],
  ]) {
    const a = info(category, OWNER, name);
    const b = info(category, 0xd23b2e, name);
    ok(a.meshes >= 2 && a.meshes <= 4, `${name}: ${a.meshes} meshy (2-4)`);
    ok(a.tris >= minTris && a.tris <= maxTris, `${name}: ${a.tris} trójkątów (${minTris}-${maxTris})`);
    ok(a.t.rotation.y === 0, `${name}: korzeń bez obrotu`);
    ok(a.box.max.y <= 0.78 * HEX_R, `${name}: wysokość ${(a.box.max.y / HEX_R).toFixed(3)} HEX_R <= 0,78`);
    ok(a.box.min.y >= -0.06 * HEX_R, `${name}: spód ${(a.box.min.y / HEX_R).toFixed(3)} HEX_R >= -0,06`);
    ok(a.box.max.x - a.box.min.x <= 0.8 * HEX_R && a.box.max.z - a.box.min.z <= 1.2 * HEX_R, `${name}: mieści się w heksie`);
    ok(a.ownerTris / a.tris >= 0.04, `${name}: kolor gracza ${(100 * a.ownerTris / a.tris).toFixed(1)}% trójkątów (>= 4%)`);
    ok(b.ownerTris === a.ownerTris, `${name}: drugi kolor gracza przejmuje te same części`);
    ok(a.sig === b.sig, `${name}: geometria niezależna od koloru gracza`);
  }

  // zwrot: taran (brąz) wystaje przed dziób na +Z — najdalszy punkt modelu to +Z
  const zExtremes = (name, category, yFrom, yTo) => {
    const t = buildUnitModel(category, OWNER, name);
    t.updateMatrixWorld(true);
    let lo = Infinity, hi = -Infinity;
    const p = new THREE.Vector3();
    t.traverse((o) => {
      if (!o.isMesh) return;
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
        if (p.y < yFrom * HEX_R || p.y > yTo * HEX_R || Math.abs(p.x) > 0.04 * HEX_R) continue;
        lo = Math.min(lo, p.z); hi = Math.max(hi, p.z);
      }
    });
    return { lo: lo / HEX_R, hi: hi / HEX_R };
  };
  const ram = zExtremes('Galera', 'galera', 0.025, 0.08);
  ok(ram.hi > 0.53 && ram.hi > -ram.lo, `Galera: taran na +Z przy linii wody (z ${ram.lo.toFixed(2)}..${ram.hi.toFixed(2)})`);
  const tower = buildUnitModel('obleznicza', OWNER, 'Wieża oblężnicza');
  const tb = new THREE.Box3().setFromObject(tower);
  ok(-tb.min.z > tb.max.z, `Wieża: pchacze za wieżą (−Z dalej niż +Z: ${(tb.min.z / HEX_R).toFixed(2)} / ${(tb.max.z / HEX_R).toFixed(2)})`);

  // pokład, platformy i nogi załogi w obrysie kadłuba. Zewnętrzne poszycie =
  // klepki (bez listew, które z definicji odstają). Liczone z geometrii, nie z
  // formuły linii kadłuba: klepki cięte płaszczyzną z = const, półszerokość na
  // wysokości y (powyżej nadburcia i poniżej stępki — na skraju przekroju).
  const hullCheck = (root, poza) => {
    const toBody = root.children[0].matrixWorld.clone().invert();
    const triangles = (o) => {
      const g = o.geometry, p = g.attributes.position;
      const mat = toBody.clone().multiply(o.matrixWorld);
      const n = g.index ? g.index.count : p.count;
      const out = [];
      for (let i = 0; i < n; i += 3) {
        out.push([0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(p, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(mat)));
      }
      return out;
    };
    const hullTris = [];
    const parts = new Map([['g9:poklad', []], ['g9:platforma', []], ['g9:noga-stojaca', []], ['g9:noga-siedzaca', []]]);
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name === 'g9:poszycie') hullTris.push(...triangles(o));
      else parts.get(o.name)?.push(o);
    });
    const slices = new Map();
    const slice = (z) => {
      const key = z.toFixed(3);
      if (slices.has(key)) return slices.get(key);
      const segs = [];
      for (const t of hullTris) {
        const pts = [];
        for (let i = 0; i < 3; i++) {
          const a = t[i], b = t[(i + 1) % 3];
          if ((a.z - z) * (b.z - z) < 0) pts.push(a.clone().lerp(b, (z - a.z) / (b.z - a.z)));
          else if (a.z === z) pts.push(a);
        }
        if (pts.length >= 2) segs.push([pts[0], pts[1]]);
      }
      slices.set(key, segs);
      return segs;
    };
    const halfBeam = (z, y, side) => {
      const segs = slice(z).filter(([a, b]) => side * a.x >= 0 && side * b.x >= 0);
      if (!segs.length) return 0;
      const ys = segs.flatMap(([a, b]) => [a.y, b.y]);
      const yc = Math.min(Math.max(y, Math.min(...ys) + 1e-4), Math.max(...ys) - 1e-4);
      let best = 0;
      for (const [a, b] of segs) {
        if ((a.y - yc) * (b.y - yc) > 0 || a.y === b.y) continue;
        best = Math.max(best, side * (a.x + (b.x - a.x) * (yc - a.y) / (b.y - a.y)));
      }
      return best;
    };
    // próbki: wierzchołki i punkty na trójkątach (siatka barycentryczna 1/4)
    const worst = (meshes) => {
      let max = -Infinity;
      const p = new THREE.Vector3();
      for (const o of meshes) {
        for (const [a, b, c] of triangles(o)) {
          for (let i = 0; i <= 4; i++) {
            for (let j = 0; j <= 4 - i; j++) {
              p.set(0, 0, 0).addScaledVector(a, i / 4).addScaledVector(b, j / 4).addScaledVector(c, (4 - i - j) / 4);
              max = Math.max(max, Math.abs(p.x) - halfBeam(p.z, p.y, p.x < 0 ? -1 : 1));
            }
          }
        }
      }
      return max;
    };
    ok(hullTris.length >= 8 * 80, `Galera ${poza}: poszycie z 8 klepek (${hullTris.length} trójkątów)`);
    for (const [name, label, count] of [
      ['g9:poklad', 'deski pokładu', 14], ['g9:platforma', 'platformy i ich progi', 4],
      ['g9:noga-stojaca', 'nogi i stopy wojownika i sternika', 12], ['g9:noga-siedzaca', 'nogi siedzącej załogi', 52],
    ]) {
      const meshes = parts.get(name);
      const w = worst(meshes);
      ok(meshes.length === count && w <= 0.002, `Galera ${poza}: ${label} (${meshes.length}/${count}) w obrysie poszycia, największe wyjście ${w.toFixed(3)} j.a. (<= 0,002)`);
    }
  };

  // liny (sztagi, wanty, szoty) nie przecinają głów załogi galery — obie pozy.
  // Model bez scalania (finish podmieniony), żeby głowy i liny były osobnymi meshami.
  const finish = G3Model.prototype.finish;
  G3Model.prototype.finish = function () { return this.root; };
  for (const poza of ['plyniecie', 'atak']) {
    const root = buildGaleraBrazG9(OWNER, poza);
    root.updateMatrixWorld(true);
    const heads = [], ropes = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox();
      const s = o.geometry.boundingBox.getSize(new THREE.Vector3());
      // głowa postaci = klocek 0,6 × 0,55 × 0,54; jej grupa niesie też włosy / hełm
      if (Math.abs(s.x - 0.6) < 0.005 && Math.abs(s.y - 0.55) < 0.005 && Math.abs(s.z - 0.54) < 0.005) heads.push(o.parent);
      else if (s.x <= 0.02 && s.z <= 0.02 && s.y >= 0.4) ropes.push(o);
    });
    const hits = [];
    heads.forEach((h) => {
      const inv = h.matrixWorld.clone().invert();
      const headBox = new THREE.Box3();
      h.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.computeBoundingBox();
        headBox.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)));
      });
      const scale = h.getWorldScale(new THREE.Vector3()).x;
      for (const rope of ropes) {
        const bb = rope.geometry.boundingBox;
        const toHead = inv.clone().multiply(rope.matrixWorld);
        const a = new THREE.Vector3(0, bb.min.y, 0).applyMatrix4(toHead);
        const b = new THREE.Vector3(0, bb.max.y, 0).applyMatrix4(toHead);
        const radius = (bb.max.x - bb.min.x) / 2 * rope.getWorldScale(new THREE.Vector3()).x / scale;
        const box = headBox.clone().expandByScalar(radius);
        const hit = new THREE.Ray(a, b.clone().sub(a).normalize()).intersectBox(box, new THREE.Vector3());
        if (box.containsPoint(a) || (hit && a.distanceTo(hit) <= a.distanceTo(b))) {
          const p = new THREE.Vector3().setFromMatrixPosition(root.children[0].matrixWorld.clone().invert().multiply(h.matrixWorld));
          hits.push(`głowa (${p.toArray().map((n) => n.toFixed(2))})`);
        }
      }
    });
    ok(heads.length === 15 && ropes.length >= 6, `Galera ${poza}: znaleziono ${heads.length} głów (15) i ${ropes.length} lin (>= 6)`);
    ok(hits.length === 0, `Galera ${poza}: liny nie przecinają głów (${hits.length ? hits.join('; ') : 'brak przecięć'})`);
    hullCheck(root, poza);
  }
  G3Model.prototype.finish = finish;

  // inne machiny oblężnicze bez zmiany modelu
  const siege = (n) => { let m = 0; buildUnitModel('obleznicza', OWNER, n).traverse((o) => { if (o.isMesh) m++; }); return m; };
  ok(siege('Katapulta') > 4 && siege('Taran') > 4, 'Taran i Katapulta nie korzystają z modelu wieży');

  console.log(fails ? `braz-g9-modele-test: ${fails} FAIL` : 'braz-g9-modele-test: WSZYSTKO PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
