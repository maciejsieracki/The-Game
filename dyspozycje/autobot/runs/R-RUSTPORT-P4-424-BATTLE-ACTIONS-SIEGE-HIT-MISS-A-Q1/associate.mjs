import { readFileSync, writeFileSync } from 'node:fs';
const text = readFileSync('424-a-operator/prod-probe.log', 'utf8');
const blows = [...text.matchAll(/^BLOW attacker=UnitRef \{ side: (\w+), idx: (\d+) \} target=UnitRef \{ side: (\w+), idx: (\d+) \} missed=(\w+) hit_pct=([^ ]+) roll=([^ ]+) dmg=([^ ]+) hp_after=([^ ]+) arc=(\w+)/gm)].map((m, i) => ({ index: i, attacker: `${m[1]}[${m[2]}]`, target: `${m[3]}[${m[4]}]`, missed: m[5] === 'true', hitPct: Number(m[6]), roll: Number(m[7]), dmg: Number(m[8]), hpAfter: Number(m[9]), arc: m[10] }));
const shots = [...text.matchAll(/^SHOT t0=([^ ]+) attacker=UnitRef \{ side: (\w+), idx: (\d+) \} target=UnitRef \{ side: (\w+), idx: (\d+) \} land_at=([^\n]+)/gm)].map((m) => ({ t0: Number(m[1]), attacker: `${m[2]}[${m[3]}]`, target: `${m[4]}[${m[5]}]`, landAt: Number(m[6]) }));
const damages = [...text.matchAll(/^DAMAGE t0=([^ ]+) target=UnitRef \{ side: (\w+), idx: (\d+) \} dmg=([^\n]+)/gm)].map((m) => ({ t0: Number(m[1]), target: `${m[2]}[${m[3]}]`, dmg: Number(m[4]) }));
const used = new Set();
const out = shots.map((shot) => {
  const i = blows.findIndex((b) => !used.has(b.index) && b.attacker === shot.attacker && b.target === shot.target);
  if (i >= 0) used.add(blows[i].index);
  const blow = i >= 0 ? blows[i] : null;
  return { shot, blow, callbackDamageAtLand: damages.filter((d) => d.t0 === shot.landAt && d.target === shot.target) };
});
writeFileSync('424-a-operator/prod-association.json', JSON.stringify({ pin: '07d2fbd72f758705f8e1d59cc4968027ffbafe75', associations: out.filter((x) => x.shot.t0 === 138864 || x.shot.t0 === 148944) }, null, 2) + '\n');
console.log(JSON.stringify(out.filter((x) => x.shot.t0 === 138864 || x.shot.t0 === 148944), null, 2));
