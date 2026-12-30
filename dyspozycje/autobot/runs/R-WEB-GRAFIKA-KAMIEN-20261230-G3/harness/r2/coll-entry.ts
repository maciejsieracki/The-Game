import * as THREE from 'three';
import { G3Model, G3_U } from '/tmp/claude-0/s/652261097068/gk-G3/gra/src/render/kamien-ksztalty-g3';
import { buildRydwanWolyBrazOpus5 } from '/tmp/claude-0/s/652261097068/gk-G3/gra/src/render/braz-rydwan-woly-opus5';

const origAdd = (G3Model.prototype as any).add;
const tag = () => (new Error().stack!.split('\n').slice(2, 8).map((l) => (/at (?:[\w$]+\.)?([\w$<>]+) \(/.exec(l)?.[1] ?? '')).filter((n) => n && !/^(add|rod|aim|limb|buildRydwanWolyBrazOpus5)$/.test(n))).join('<');
let serial = 0;
(G3Model.prototype as any).add = function (...a: any[]) { const m = origAdd.apply(this, a); (m as any).__tag = tag() || 'top'; (m as any).__n = serial++; (m as any).__key = a[1].key; return m; };
const origCl = (G3Model.prototype as any).cluster;
(G3Model.prototype as any).cluster = function (...a: any[]) { const m = origCl.apply(this, a); (m as any).__tag = tag(); (m as any).__n = serial++; (m as any).__key = 'cluster'; return m; };

export function collect() {
  const root = buildRydwanWolyBrazOpus5(0x1e88e5);
  root.updateMatrixWorld(true);
  const out: any[] = [];
  root.traverse((c: any) => {
    if (!c.isMesh) return;
    const g = c.geometry; const p = g.attributes.position; const ix = g.index.array;
    const tris: number[][] = [];
    const v = new THREE.Vector3();
    const pts = [] as number[][];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(c.matrixWorld).divideScalar(G3_U); pts.push([v.x, v.y, v.z]); }
    for (let i = 0; i < ix.length; i += 3) tris.push([...pts[ix[i]]!, ...pts[ix[i+1]]!, ...pts[ix[i+2]]!]);
    out.push({ tag: c.__tag, n: c.__n, key: c.__key, tris });
  });
  return out;
}
