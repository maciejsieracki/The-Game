// R-BITWA-DEAD-UNIT-DISAPPEARS-Q2 (runda 2): end-to-end AUTO / Skip battle with a per-frame
// scene-graph "ghost" invariant. Query: ?mode=auto|skip|manualskip|midskip &siege=1
import { BattleScene } from '../src/battle/battleScene.ts';
import { buildTestArmies, PRESETS } from '../src/battle/testBattle.ts';
import units from '../data/units.json';
import counters from '../data/counters.json';
import terrainCombat from '../data/terrain-combat.json';

const q = new URLSearchParams(location.search);
const siege = q.has('siege');
const MAX_DIFF_COMBAT_MULT = 1 + 0.05; // ai-params.json trudnosc_poziom3_bonus_walka (Trudny), max level
const mode = q.get('mode') ?? 'auto';
// B3 (R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1, r3): hybrydy (Hastati) rzucaja oszczepy tylko w zwarciu (zasieg 1), wiec w oblezeniu
// z murem nie zadaja obrazen -- scenariusz bez machin oblezniczych (B4) nie daje zabic (kills=0 w 150 rundach, pomiar r3), a test wymaga kills > 0,
// ZALEZNOSC OD B4 (#382, machiny oblezenicze i mury): decyzja orkiestratora r4 -- wyjatek inzynierski AKCEPTOWANY, Hastati NIE wracaja do fixtury; po B4 (machiny) mozna wrocic do oryginalnego skladu.
// zeby inwariant "duch" byl w ogole sprawdzany. W oblezeniu zamieniamy wiec Hastati atakujacych na Procarzy (strzelcy), zachowujac liczbe jednostek.
if (siege) { const pre: any = (PRESETS as any).oblezenie_duze; pre.attacker = pre.attacker.map((a: any) => a.unitTypeId === 'Hastati' ? { ...a, unitTypeId: 'Procarz' } : a); }
const armies = buildTestArmies(units, siege ? 'oblezenie_duze' : 'bitwa_duza_pole');
if (q.has('weak')) {
  // Fragile armies: most blows are lethal, so AUTO/Skip produce MANY kills (bounded run time).
  for (const side of [armies.attacker, armies.defender]) {
    for (const bu of side as any[]) { bu.hp = Math.max(1, Math.round(bu.maxHp * 0.12)); }
  }
}
const scene: any = new BattleScene({
  attacker: armies.attacker, defender: armies.defender, teren: armies.teren,
  data: { units, counters, terrainCombat, cywilizacje: [] },
  attackerCivLabel: 'Rzym', defenderCivLabel: 'Grecja',
  // R-BITWA-DEAD-UNIT-DISAPPEARS-Q2 r2: MAX AI difficulty = Trudny (trudnosc_poziom3_bonus_walka 0.05 -> x1.05),
  // applied to both sides so the battle runs at the highest combat multiplier the game can produce.
  attackerDifficultyCombatMult: MAX_DIFF_COMBAT_MULT, defenderDifficultyCombatMult: MAX_DIFF_COMBAT_MULT,
  ...(siege ? { siege: { defCiv: 'grecy' as const, builtBuildingIds: ['mury'] } } : {}),
} as any);
scene.renderer.setPixelRatio(0.1);
// norender: the invariant reads the scene graph, not pixels; skipping the GL draw keeps swiftshader from
// starving the siege battle (auto:siege produced 0 kills in 500 s with drawing on).
if (q.has('norender')) scene.renderer.render = () => {};

const violations: string[] = [];
const stats = { frames: 0, maxDeadSeen: 0, orphanMax: 0, checks: 0, hp0Alive: 0, deadVisible: 0, deadAttached: 0 };
const seenKill = new Set<string>();

function check(tag: string): void {
  stats.checks++;
  const all = [...scene.atk, ...scene.def];
  const live = new Set<unknown>();
  let dead = 0;
  for (const u of all) {
    const gone = u.dead || u.removed || u.bu.hp <= 0;
    if (!gone || (u.routed && !u.removed && u.bu.hp > 0)) { live.add(u.group); continue; }
    dead++;
    if (u.bu.hp <= 0 && !u.removed) { stats.hp0Alive++; violations.push(`${tag}: hp<=0 not removed ${u.bu.id} dead=${u.dead} fading=${u.fadingOut} routed=${u.routed}`); }
    if (u.group.parent !== null || u.hpBarGroup.parent !== null) { stats.deadAttached++; violations.push(`${tag}: dead still attached ${u.bu.id} removed=${u.removed}`); }
    if (u.group.visible || u.hpBarGroup.visible) { stats.deadVisible++; violations.push(`${tag}: dead still visible ${u.bu.id}`); }
    if (scene.occByKey.get(`${u.q},${u.r}`) === u) violations.push(`${tag}: dead holds tile ${u.bu.id}`);
    seenKill.add(u.bu.id);
  }
  stats.maxDeadSeen = Math.max(stats.maxDeadSeen, dead);
  // Orphan scan: any unit-model group in the scene graph that belongs to no live unit.
  let orphans = 0;
  for (const c of scene.scene.children as any[]) {
    const isModel = c.userData && c.userData['mats'] !== undefined;
    if (isModel && !live.has(c)) { orphans++; violations.push(`${tag}: orphan model group in scene (${c.name || c.uuid})`); }
  }
  stats.orphanMax = Math.max(stats.orphanMax, orphans);
}

const api: any = { scene, logTail: () => scene.log.slice(-6), endWinner: () => scene._endWinner, violations, stats, mode, siege, done: false, ready: true, check, seenKill };
(window as any).__e2e = api;

// manualnoskip: NO skip() and NO AI toggle. Every player-style command goes through the same public entry
// points a click uses: _doAttack on an adjacent enemy, otherwise one _doMove step toward the nearest enemy.
// One command per idle moment (scene not busy), for both sides, until the scene finishes on its own.
function driveManual(): void {
  const live = (arr: any[]) => arr.filter((u: any) => !u.dead && !u.removed && u.bu.hp > 0);
  for (const ru of [...live(scene.atk), ...live(scene.def)] as any[]) {
    const foes = live(ru.side === 'atk' ? scene.def : scene.atk) as any[];
    if (!foes.length) return;
    const adj = scene._adjacentEnemy(ru);
    if (adj) { scene._doAttack(ru, adj, () => {}); return; }
    let near = foes[0];
    for (const f of foes) { if (Math.abs(f.q - ru.q) + Math.abs(f.r - ru.r) < Math.abs(near.q - ru.q) + Math.abs(near.r - ru.r)) near = f; }
    const key: string | null = scene._stepToward(ru, near);
    if (key) { const [c, r] = key.split(',').map(Number); scene._doMove(ru, c, r, () => {}); return; }
  }
}

function loop(): void {
  stats.frames++;
  if (mode === 'manualnoskip' && !scene.busy && !scene.finished) driveManual();
  if (violations.length < 50) check('frame' + stats.frames);
  if (scene.finished) { if (violations.length < 50) check('final'); api.done = true; return; }
  requestAnimationFrame(loop);
}

if (q.has('mutate')) {
  // Mutation proof: scene removal becomes a no-op, the invariant MUST turn red.
  scene._removeUnitFromScene = function (ru: any) { ru.removed = true; ru.dead = true; };
}
scene.play(() => {});
scene._setSpeedIdx(9, { clamp: true });
if (mode === 'auto') {
  if (scene._manualMode) scene._toggleManualMode();
} else if (mode === 'skip') {
  scene.skip();
} else if (mode === 'manualnoskip') {
  // manual mode stays on; the driver below issues the commands
} else if (mode === 'manualskip') {
  setTimeout(() => scene.skip(), 1500);
} else if (mode === 'midskip') {
  if (scene._manualMode) scene._toggleManualMode();
  setTimeout(() => scene.skip(), 4000);
}
requestAnimationFrame(loop);
