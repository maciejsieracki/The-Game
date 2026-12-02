import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const show = (p) => execFileSync('git', ['show', `${pin}:${p}`], { cwd: root, encoding: 'utf8' });
const lines = (p) => show(p).split('\n');
const slice = (xs, a, b) => xs.slice(a - 1, b).join('\n');
const scene = lines('gra/src/battle/battleScene.ts');
const combat = lines('gra/src/game/combat.ts');
const core = slice(scene, 8958, 9010);
const helper = slice(combat, 440, 517).replace(/^export /gm, '');
const tw = JSON.parse(show('gra/data/combat-params.json')).tw_v3;
const helpers = new Function('TW', `${stripTypeScriptTypes(helper)}\nreturn {hitChanceTw,rangeDamage,baseDamage};`)({
  hit_base: tw.hit_base, hit_min: tw.hit_min, hit_max: tw.hit_max,
});
const { hitChanceTw, rangeDamage, baseDamage } = helpers;
const fn = new Function(`const f = ${stripTypeScriptTypes(`(function blade(ranged,isCharge,roundAtkCharge,atkMelee,atkShootAcc,defFinalObrona,defArmor,atkMissile,ctrAtkVsDef,cuA,attacker,defender,hitArc,defPenaltyFrac,rangedDamageMultFor,hitChanceTw,rangeDamage,baseDamage,Math,MORALE_HIT_LOSS_SCALE,MORALE_FLANK_HIT,MORALE_REAR_HIT,MORALE_CHARGE_HIT,MORALE_KILL_GAIN){${core}})`)}; return f;`)();
function run(name, r01) {
  const events = [], log = [];
  const attacker = { bu: { id: 'A1', nazwa: 'Archer', hp: 100, maxHp: 100 }, mounted: false };
  const defender = { bu: { id: 'D1', nazwa: 'Target', hp: 20, maxHp: 20 }, dead: false, fadingOut: false, removed: false, routed: false, neverRout: false, morale: 100, fleeMorale: 0 };
  const sceneStub = {
    log,
    _updateHpBar: () => events.push({ cb: 'UpdateHpBar' }),
    _applyMoraleDamage: () => events.push({ cb: 'ApplyMoraleDamage' }),
    _gainMorale: () => events.push({ cb: 'GainMorale' }),
    _pushClash: (_a, _d, dmg, tag) => events.push({ cb: 'PushClash', dmg, tag }),
    _startFade: () => events.push({ cb: 'StartFade' }),
    _shakeAlliesOnLoss: () => events.push({ cb: 'ShakeAllies' }),
    _boostEnemiesOnBreak: () => events.push({ cb: 'BoostEnemies' }),
    _resolveBlowOutcome: (_a, _d, dmg) => { events.push({ cb: 'ResolveBlow', dmg }); return dmg; },
  };
  const M = Object.create(Math); M.random = () => r01;
  const result = fn.call(sceneStub, true, false, 0, 60, 60, 30, 2, 60, 1,
    { weaponDamage: 10, piercing: 0, counterTyp: '', typNazwa: '' }, attacker, defender,
    'front', 0, () => 1, hitChanceTw, rangeDamage, baseDamage, M, 100, 8, 15, 15, 6);
  return { name, pin, r01, hitPct: 60 + tw.hit_base - 30, roll: r01 * 100, result, hpAfter: defender.bu.hp, callbacks: events, log };
}
const out = {
  pin,
  fragmentSha256: createHash('sha256').update(core).digest('hex'),
  formula: 'hitPct=clamp(TW.hit_base+atkShootAcc-defFinalObrona,hit_min,hit_max); miss iff roll>=hitPct; hit computes rangeDamage then callback path',
  cases: [run('MISS', 0.99), run('HIT', 0.10)],
};
writeFileSync('424-a-operator/web-probe.json', JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
