'use strict';
/**
 * ai-war-noattack-r4-patch-bundle.cjs -- R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 runda 4.
 * Nakladka na wynik ai-war-noattack-r3-patch-bundle.cjs (haki r3) + haki TYLKO-ODCZYTOWE r4:
 *   __dbgPhaseLog: per decideAITurn (owner AI) rozkazy move/attack jednostek `civtest*` PO KAZDEJ FAZIE
 *   (decideAITurnCore -> applyHomeWarPriorities -> applyArmySeeksEnemyArmy -> applySiegeRelief) + stan bramki 4b:
 *   czy mgla wlaczona (opts.visibleHexes), czy heks miasta0 widoczny, canEngage, dystans jednostki do miasta0.
 * Uzycie (z gra/): node tools/ai-war-noattack-r4-patch-bundle.cjs <katalog-z-main.js> <katalog-wyjsciowy>
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const [srcDir, outDir] = process.argv.slice(2);
if (!srcDir || !outDir) { console.error('uzycie: <katalog-z-main.js> <katalog-wyjsciowy>'); process.exit(2); }
execFileSync(process.execPath, [path.join(__dirname, 'ai-war-noattack-r3-patch-bundle.cjs'), srcDir, outDir], { stdio: 'inherit' });
const file = path.join(path.resolve(outDir), 'main.js');
let js = fs.readFileSync(file, 'utf8');
const SUM = '(cs) => (cs || []).filter((c) => (c.type === "move" || c.type === "attack") && String(c.unitId).startsWith("civtest")).map((c) => ({ t: c.type, u: c.unitId, q: c.toQ ?? null, r: c.toR ?? null, tc: c.targetCityId ?? null, tg: c.targetUnitId ?? null }))';
const FROM = [
  '      const commands = decideAITurnCore(playerId, units, cities, map, data2, opts);\n      if (opts.defensiveCopy) return commands;\n      const afterHome = applyHomeWarPriorities(commands, playerId, units, cities, map, data2, opts);\n      const afterArmy = applyArmySeeksEnemyArmy(afterHome, playerId, units, cities, map, data2, opts);\n      return applySiegeRelief(afterArmy, playerId, units, cities, map, data2, opts);',
];
const TO = [
  '      const commands = decideAITurnCore(playerId, units, cities, map, data2, opts);\n'
  + '      const __sum = ' + SUM + ';\n'
  + '      const __ph = { owner: playerId, core: __sum(commands) };\n'
  + '      try { const c0 = cities.find((c) => c.id === "city0"); __ph.gate = { fog: opts.visibleHexes !== undefined, cityVisible: c0 ? (opts.visibleHexes === undefined || opts.visibleHexes.has(keyOf(c0.q, c0.r))) : null, cityOwner: c0 ? c0.ownerId : null, canEngage: c0 ? aiCanEngageOwner(opts, c0.ownerId) : null, forcedWar: !!opts.forcedWar, camp: opts.aiGeneralWarCampaign ? { stage: opts.aiGeneralWarCampaign.stage, gen: opts.aiGeneralWarCampaign.generalUnitId ?? null, tgtOwner: opts.aiGeneralWarCampaign.target ? opts.aiGeneralWarCampaign.target.ownerId : null, rally: [opts.aiGeneralWarCampaign.rallyQ, opts.aiGeneralWarCampaign.rallyR] } : null,warAllInTargets: opts.warAllIn ? opts.warAllIn.targets.length : null, clusterTargets: (opts.clusterStateTargets || []).length, d: units.filter((u) => u.ownerId === playerId && String(u.id).startsWith("civtest")).map((u) => ({ id: u.id, q: u.q, r: u.r, dist: c0 ? hexDistance(u.q, u.r, c0.q, c0.r) : null, ruch: u.ruchLeft })) }; } catch (e) { __ph.gateErr = String(e); }\n'
  + '      (window.__dbgPhaseLog ??= []).push(__ph);\n'
  + '      if (opts.defensiveCopy) return commands;\n'
  + '      const afterHome = applyHomeWarPriorities(commands, playerId, units, cities, map, data2, opts);\n'
  + '      __ph.afterHome = __sum(afterHome);\n'
  + '      const afterArmy = applyArmySeeksEnemyArmy(afterHome, playerId, units, cities, map, data2, opts);\n'
  + '      __ph.afterArmy = __sum(afterArmy);\n'
  + '      const __fin = applySiegeRelief(afterArmy, playerId, units, cities, map, data2, opts);\n'
  + '      __ph.final = __sum(__fin);\n'
  + '      return __fin;',
];
for (let i = 0; i < FROM.length; i++) {
  const n = js.split(FROM[i]).length - 1;
  if (n !== 1) { console.error(`wzorzec r4 #${i} wystapil ${n} razy`); process.exit(2); }
  js = js.split(FROM[i]).join(TO[i]);
}
// Hak 2 (r4): ktora linia decideAITurnCore dodala rozkaz jednostce `civtest*` -- stos wywolan (numery linii bundla).
{
  const head = 'function decideAITurnCore(playerId, units, cities, map, data2, opts = {}) {';
  const hi = js.indexOf(head);
  if (hi < 0 || js.indexOf(head, hi + 1) >= 0) { console.error('naglowek decideAITurnCore: nie 1 wystapienie'); process.exit(2); }
  const needle = 'const commands = [];';
  const ni = js.indexOf(needle, hi);
  if (ni < 0 || ni - hi > 3000) { console.error('commands = [] poza oczekiwanym zakresem'); process.exit(2); }
  const wrap = 'const commands = []; { const __op = commands.push.bind(commands); commands.push = (...cs) => { try { for (const c of cs) { if (c && String(c.unitId).startsWith("civtest") && (c.type === "move" || c.type === "attack")) { (window.__dbgPushLog ??= []).push({ u: c.unitId, t: c.type, q: c.toQ ?? null, r: c.toR ?? null, tc: c.targetCityId ?? null, stack: String(new Error().stack).split("\\n").slice(2, 5).map((l) => (l.match(/:(\\d+):\\d+\\)?$/) || [])[1]) }); } } } catch (e) {} return __op(...cs); }; }';
  js = js.slice(0, ni) + wrap + js.slice(ni + needle.length);
}
fs.writeFileSync(file, js);
