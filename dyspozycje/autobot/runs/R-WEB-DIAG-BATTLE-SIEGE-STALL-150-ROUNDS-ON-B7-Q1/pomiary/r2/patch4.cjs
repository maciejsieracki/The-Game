const fs = require('fs');
const f = '/home/user/vb-siege-r2/gra/tools/r2-siege-entry.ts';
let s = fs.readFileSync(f, 'utf8');
const a = "    canShootRanged: sv(() => !!scene._rangedTargetInRange(u)),";
if (!s.includes(a)) throw new Error('anchor4');
s = s.replace(a, a + "\n    primaryRanged: u.primaryRanged, restricted: sv(() => !!scene._siegeApproachRestricted(u)), refusedStepToward: sv(() => { const e = scene._nearestEnemy(u); if (!e) return null; const dq = Math.sign(e.q - u.q), dr = Math.sign(e.r - u.r); return { east: !!scene._siegeMoveRefused(u, u.q + dq, u.r), west: !!scene._siegeMoveRefused(u, u.q - dq, u.r), fwdQ: !!scene._siegeMoveRefused(u, u.q + dq, u.r), fwdR: !!scene._siegeMoveRefused(u, u.q, u.r + dr) }; }),");
fs.writeFileSync(f, s);
console.log('patched4');
