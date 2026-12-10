const fs = require('fs');
const f = '/home/user/vb-siege-r2/gra/src/battle/battleScene.ts';
let s = fs.readFileSync(f, 'utf8');
const a = "const stepAllowed = (col: number): boolean => meleeLine && this._effectiveMetaForUnit(ru).doctrine === 'steady'";
if (!s.includes(a)) throw new Error('anchor mutA');
s = s.replace(a, "const stepAllowed = (col: number): boolean => (col === col) || meleeLine && this._effectiveMetaForUnit(ru).doctrine === 'steady'");
fs.writeFileSync(f, s);
console.log('mutA applied (copy only)');
