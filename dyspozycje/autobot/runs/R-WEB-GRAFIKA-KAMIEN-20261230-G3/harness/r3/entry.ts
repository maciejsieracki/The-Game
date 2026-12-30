import * as THREE from 'three';
import { G3Model, G3_U } from 'SRC/kamien-ksztalty-g3';
import { buildEgyptianArcherOpus5, buildSumerianArcherOpus5 } from 'SRC/kamien-lucznicy-opus5';
import { buildRydwanWolyBrazOpus5 } from 'SRC/braz-rydwan-woly-opus5';
const P: any = G3Model.prototype;
P.finish = function () { return this.root; };
const where = () => new Error().stack!.split('\n').slice(2, 10).map((l) => (/at (?:[\w$]+\.)?([\w$<>]+) \(/.exec(l)?.[1] ?? '')).filter((n) => n && !/^(add|rod|aim|limb|cluster|where)$|^build|finish|collect|forEach/.test(n)).join('<') || 'top';
const oAdd = P.add; P.add = function (...a: any[]) { const m = oAdd.apply(this, a); m.userData = { key: a[1].key, fn: where(), tint: JSON.stringify(a[2]) }; return m; };
const oCl = P.cluster; P.cluster = function (...a: any[]) { const m = oCl.apply(this, a); m.userData = { key: 'cluster', fn: where() }; return m; };
export function collect(u: string) {
  const root = (u === 'egipt' ? buildEgyptianArcherOpus5 : u === 'sumer' ? buildSumerianArcherOpus5 : buildRydwanWolyBrazOpus5)(0x1e88e5);
  root.updateMatrixWorld(true);
  const out: any[] = [];
  root.traverse((c: any) => {
    if (!c.isMesh) return;
    const p = c.geometry.attributes.position, ix = c.geometry.index.array, v = new THREE.Vector3();
    const pts: number[][] = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld).divideScalar(G3_U); pts.push([v.x, v.y, v.z]); }
    const tris: number[][] = [];
    for (let i = 0; i < ix.length; i += 3) tris.push([...pts[ix[i]]!, ...pts[ix[i + 1]]!, ...pts[ix[i + 2]]!]);
    const w = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld).divideScalar(G3_U);
    let isHead = false, ox = 0;
    for (let a = c.parent; a; a = a.parent) { if (Math.abs(a.position.y - 1.72) < 1e-6) isHead = true; if (Math.abs(Math.abs(a.position.x) - 0.37) < 1e-6 && a.position.y === 0) ox = Math.sign(a.position.x); }
    out.push({ ...c.userData, pos: [w.x, w.y, w.z], tris, isHead, ox });
  });
  return out;
}
