const fs = require('fs');
const f = '/home/user/vb-siege-r2/gra/tools/r2-siege-entry.ts';
let s = fs.readFileSync(f, 'utf8');
const oldLoop = 'function loop(): void {\n  if (scene.finished) { finish(); return; }';
if (!s.includes(oldLoop)) throw new Error('loop anchor missing');
const sampler = `
// R2 INSTRUMENTACJA (kopia poza repo): co 10 rund od 30 do konca -- stan kazdej jednostki i powod braku ataku.
const samples: any[] = [];
const seenRounds = new Set<number>();
const sv = (fn: () => any) => { try { return fn(); } catch (e) { return 'ERR:' + String((e as any)?.message ?? e).slice(0, 60); } };
function sampleRound(): void {
  const rn: number = scene.roundNo;
  if (rn < 30 || rn % 10 !== 0 || seenRounds.has(rn)) return;
  seenRounds.add(rn);
  const row = (u: any, side: string) => ({
    side, id: String(u.bu?.id), hp: u.bu?.hp, maxHp: u.bu?.maxHp, q: u.q, r: u.r,
    dead: !!u.dead, removed: !!u.removed, routed: !!u.routed, fading: !!u.fadingOut,
    ammo: u.ammoLeft, rangedBase: u.rangedBase, shootingEnabled: u.shootingEnabled,
    range: u.range, moveLeft: u.moveLeft, mounted: !!u.mounted, acted: !!u.acted,
    canShootRanged: sv(() => !!scene._rangedTargetInRange(u)),
    adjTarget: sv(() => { const t = scene._pickAdjacentTargetByPriority(u); return t ? String(t.bu?.id) : null; }),
  });
  samples.push({
    rn,
    wall: { siegeWallCol: sv(() => scene.siegeWallCol), wallEverBreached: sv(() => scene.wallEverBreached), gateOpen: sv(() => scene.gateOpen), towerAtWallRows: sv(() => scene.towerAtWallRows?.size) },
    atk: scene.atk.filter((u: any) => !u.dead).map((u: any) => row(u, 'A')),
    def: scene.def.filter((u: any) => !u.dead).map((u: any) => row(u, 'D')),
    atkDeadCount: scene.atk.filter((u: any) => u.dead).length,
    defDeadCount: scene.def.filter((u: any) => u.dead).length,
  });
  (window as any).__e2e.samples = samples;
}

function loop(): void {
  sampleRound();
  if (scene.finished) { finish(); return; }`;
s = s.replace(oldLoop, sampler);
fs.writeFileSync(f, s);
console.log('patched');
