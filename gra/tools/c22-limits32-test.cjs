'use strict';
// Limity wojen/sojuszy: silnikowe funkcje polityk oraz wybrane punkty integracji.
// Uruchamianie z gra/: node tools/c22-limits32-test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const root = path.resolve(__dirname, '..');
const entry = path.join(__dirname, '.c22-limits32-entry.ts');
const bundle = path.join(__dirname, '.c22-limits32-bundle.cjs');
const src = (p) => JSON.stringify(path.join(root, 'src', p));
fs.writeFileSync(entry, `export * from ${src('game/war-rules-multiwar')};\nexport * from ${src('game/diplomacy-war-limit')};\nexport * from ${src('game/ai-ai-alliance-limit')};\nexport * from ${src('game/r46-war-order.mjs')};\n`);
let n = 0;
const ok = (value, label) => { assert.ok(value, label); n++; };
const eq = (a, b, label) => { assert.equal(a, b, label); n++; };
try {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent' });
  const M = require(bundle);
  const rules = M.WAR_RULES_PARAMS;
  eq(rules.delayInterCivWarsUntilTurn, 40, 'ordinary war opens at T40');
  eq(rules.maxConcurrentWarsStone, 1, 'Stone R2 = one war');
  eq(rules.maxConcurrentWarsFromBronze, null, 'Bronze+ R2 is unlimited');
  eq(rules.maxEraForcedWarsPerEra, null, 'no global forced-war cap');
  eq(rules.maxEraForcedWarsPerCivPerEra, 1, 'one forced-era participation per civ and era');
  eq(JSON.stringify(rules.enabledForcedWarEras), '["stone","bronze","iron"]', 'three forced-war eras enabled');
  eq(M.evaluateInterCivWarGate({turn:39,attackerEra:2,attackerWarCount:0,targetIsPlayer:false,targetEra:2,targetWarCount:0}), 'delay_r1', 'ordinary war blocked before T40');
  eq(M.evaluateInterCivWarGate({turn:10,attackerEra:2,attackerWarCount:0,targetIsPlayer:false,targetEra:2,targetWarCount:0,eraTag:'bronze'}), 'ok', 'Bronze forced war bypasses R1');
  eq(M.evaluateInterCivWarGate({turn:40,attackerEra:1,attackerWarCount:1,targetIsPlayer:true,targetEra:1,targetWarCount:9}), 'stone_limit_attacker_r2', 'Stone AI limit applies even vs player');
  eq(M.evaluateInterCivWarGate({turn:40,attackerEra:2,attackerWarCount:0,targetIsPlayer:false,targetEra:1,targetWarCount:1}), 'stone_limit_target_r2', 'Stone AI target limit applies');
  eq(M.evaluateInterCivWarGate({turn:40,attackerEra:2,attackerWarCount:8,targetIsPlayer:false,targetEra:2,targetWarCount:8}), 'ok', 'Bronze+ total wars not capped');
  const counts = new Map();
  ok(M.canCivJoinEraForcedWar(counts, 7, 2), 'first participation allowed');
  M.recordEraForcedWarParticipation(counts, 7, 8, 2, 2);
  eq(M.canCivJoinEraForcedWar(counts, 7, 2), false, 'attacker participation counted');
  eq(M.canCivJoinEraForcedWar(counts, 8, 2), false, 'target participation counted');
  ok(M.canCivJoinEraForcedWar(counts, 7, 3), 'new owner era gets separate slot');

  const P = M.WAR_LIMIT_PARAMS;
  eq(P.limitWojenAktywny, true, 'war-type limit active');
  eq(P.maxWojenEpoki, 1, 'one era-type war'); eq(P.maxWojenNaturalnych, 1, 'one natural war');
  eq(M.parseTypWojny(undefined), 'naturalna', 'legacy missing type is natural');
  eq(M.warLimitAllows('naturalna', ['naturalna'], [], P), false, 'attacker natural slot blocks');
  eq(M.warLimitAllows('epoki', [], ['epoki'], P), false, 'defender era slot blocks');
  eq(M.warLimitAllows('naturalna', ['epoki'], [], P), true, 'different type has separate slot');
  eq(M.warLimitAllows('wspolna', ['naturalna'], ['naturalna'], P), true, 'shared war bypasses type slots');
  ok(M.isWarForLimit('pokoj', {truceUntilTurn: 50}), 'truce keeps war slot occupied');
  eq(M.collectWarTypes([{otherId:2,atWar:true,isBarbarian:true,excluded:false,meta:undefined}]).length, 0, 'barbarians excluded');
  eq(M.sharedWarCapAllows(0, P), true, 'first shared war allowed');
  eq(M.sharedWarCapAllows(1, P), false, 'AI shared-war cap is one');

  const ai = new Set([1, 2]); const counted = new Set([0, 1, 2]);
  const input = { deals: [{rodzaj:'alliance',strony:[1,0]}, {rodzaj:'alliance',strony:[1,2]}, {rodzaj:'alliance',strony:[2,3]}], isAlliance:(x)=>x==='alliance', aiCivs:ai, liczoneStrony:counted, maxSojuszy:2 };
  const num = M.liczbaSojuszyCywilizacji(input);
  eq(num.get(1), 2, 'AI counts alliances with player and AI');
  eq(num.get(2), 1, 'AI alliance count is per party');
  eq(M.sojuszLimitPozwala(input, 1, 3), false, 'AI at cap cannot add alliance');
  eq(M.sojuszLimitPozwala(input, 3, 0), true, 'human/uncounted party is not capped by AI general cap');
  eq(M.openingEraTagForSavedStartEpoch('kamien'), 'stone', 'explicit Stone start opts into R46');
  eq(M.openingEraTagForSavedStartEpoch('braz'), null, 'non-Stone start bypasses R46');
  eq(M.canCreateAllianceAtTurn(39, false), false, 'Stone-start alliance shut before T40');
  eq(M.canCreateAllianceAtTurn(40, false), false, 'Stone-start alliance waits for opening war');
  eq(M.canCreateAllianceAtTurn(40, true), true, 'Stone-start alliance opens after first war');
  eq(M.allianceLimitAllows(new Map([[1,1],[2,0]]), 1, 2, new Set([1,2])), false, 'R46 one-ally cap applies to Stone sides');
  eq(M.allianceLimitAllows(new Map([[1,1],[2,0]]), 1, 2, new Set()), true, 'R46 cap absent outside current Stone sides');

  const main = fs.readFileSync(path.join(root, 'src', 'main.ts'), 'utf8');
  ok(main.includes('if (!isMe(declarer) && !warLimitAllowsDeclaration(declarer, victim, \'naturalna\'))'), 'crisis declaration exempts player declarer');
  ok(main.includes('if (result.accepted && result.deal && aiAiAllianceLimitBlokujeDeal(result.deal))'), 'accepted alliance offer is guarded');
  ok(main.includes('if (r46OpeningEraTag() === null) {\n        return true;'), 'Bronze/Iron/unknown starts bypass R46 alliance gate');
  ok(main.includes('warLimitRefuses: (allyId, targetId) => !isHuman(allyId) && !warLimitAllowsDeclaration(allyId, targetId, typWojny, pendingPrincipal)'), 'AI alliance obligations check war limits');
  ok(main.includes('getWarTypFromMeta(getDiploPairMeta(call.attackerId, call.victimId))'), 'accepted human call to arms inherits source war type');
  console.log(`PASS c22-limits32: ${n} assertions`);
} finally {
  for (const f of [entry, bundle]) { try { fs.unlinkSync(f); } catch {} }
}
