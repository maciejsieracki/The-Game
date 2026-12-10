const fs = require('fs');
const f = '/home/user/vb-siege-r2/gra/tools/r2-siege-entry.ts';
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('anchor missing: ' + a.slice(0, 60)); s = s.replace(a, b); };
// sample every 5 rounds from round 1
rep('if (rn < 30 || rn % 10 !== 0 || seenRounds.has(rn)) return;', 'if (rn % 5 !== 0 || seenRounds.has(rn)) return;');
// richer per-unit diagnostics: nearest enemy, neighbour passability and occupancy
rep("    adjTarget: sv(() => { const t = scene._pickAdjacentTargetByPriority(u); return t ? String(t.bu?.id) : null; }),\n  });",
`    adjTarget: sv(() => { const t = scene._pickAdjacentTargetByPriority(u); return t ? String(t.bu?.id) : null; }),
    nearest: sv(() => { const e = scene._nearestEnemy(u); return e ? { id: String(e.bu?.id), q: e.q, r: e.r, d: Math.abs(e.q - u.q) + Math.abs(e.r - u.r) } : null; }),
    nb: sv(() => [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]].map(([dq,dr]) => {
      const cq = u.q + dq, cr = u.r + dr;
      const occ = [...scene.atk, ...scene.def].some((o: any) => !o.dead && o !== u && o.q === cq && o.r === cr);
      return cq + ',' + cr + ':' + (scene._passableForUnit(u, cq, cr) ? 'P' : 'X') + (occ ? 'occ' : '');
    }).join(' ')),
  });`);
fs.writeFileSync(f, s);
console.log('patched2');
