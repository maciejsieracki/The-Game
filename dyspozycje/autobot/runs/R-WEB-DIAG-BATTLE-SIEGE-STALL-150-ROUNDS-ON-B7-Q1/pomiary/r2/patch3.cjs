const fs = require('fs');
const f = '/home/user/vb-siege-r2/gra/tools/r2-siege-entry.ts';
let s = fs.readFileSync(f, 'utf8');
const a = "wall: { siegeWallCol: sv(() => scene.siegeWallCol),";
if (!s.includes(a)) throw new Error('anchor');
s = s.replace(a, "wall: { wallRows: sv(() => { const rows = [...scene.wallTileHp.keys()]; return { n: rows.length, min: Math.min(...rows), max: Math.max(...rows), keys: rows.slice(0, 80).join(' ') }; }), towers: sv(() => scene.siegeTowers.map((t: any) => t.row + (t.destroyed ? 'x' : ''))), siegeWallCol: sv(() => scene.siegeWallCol),");
fs.writeFileSync(f, s);
console.log('patched3');
