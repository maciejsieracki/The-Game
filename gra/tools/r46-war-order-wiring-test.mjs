import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { allianceEraLimitAllows, canCreateAllianceAtTurn, canDeclareWarAtR46, hasOpeningEraWarStarted, maxAlliancesForEra, openingEraTagForSavedStartEpoch } from '../src/game/r46-war-order.mjs';
const main = await readFile(new URL('../src/main.ts', import.meta.url), 'utf8');
const rules = JSON.parse(await readFile(new URL('../data/war-rules-params.json', import.meta.url), 'utf8'));
const has = (pattern, label) => assert.ok(pattern.test(main), label);

// Keep R46's Stone-start opening semantics and timing checks.
assert.equal(openingEraTagForSavedStartEpoch('kamien'), 'stone');
assert.equal(openingEraTagForSavedStartEpoch('braz'), null);
assert.equal(canDeclareWarAtR46({ turn: 39, startTurn: 0, requestedEraTag: 'stone', openingEraTag: 'stone', openingEraWarStarted: false }), true);
assert.equal(canDeclareWarAtR46({ turn: 39, startTurn: 0, requestedEraTag: null, openingEraTag: 'stone', openingEraWarStarted: false }), false);
assert.equal(canCreateAllianceAtTurn(39, false), false);
assert.equal(canCreateAllianceAtTurn(40, true), true);
assert.equal(hasOpeningEraWarStarted('stone', new Map(), { stone: true }), true);

// Universal alliance capacities: the limit is evaluated for both parties independently.
assert.deepEqual([1, 2, 3, 4].map(era => maxAlliancesForEra(era)), [1, 2, 3, 3]);
const epoch = id => ({ 1: 1, 2: 2, 3: 3, 4: 4 }[id]);
for (const [owner, cap] of [[1, 1], [2, 2], [3, 3], [4, 3]]) {
  assert.equal(allianceEraLimitAllows(new Map([[owner, cap - 1]]), owner, 99, epoch), true, `owner ${owner} below alliance capacity`);
  assert.equal(allianceEraLimitAllows(new Map([[owner, cap]]), owner, 99, epoch), false, `owner ${owner} at alliance capacity`);
}
assert.equal(allianceEraLimitAllows(new Map([[1, 0], [2, 2]]), 1, 2, epoch), false, 'target party capacity blocks alliance');

// Wiring: player and AI alliance paths use the shared era policy; planner receives per-owner capacity.
has(/allianceEraLimitAllows\(counts, a, b, empireEpochForOwner\)/, 'alliance creation checks both parties by current era');
has(/maxSojuszyDlaOwner: oid => maxAlliancesForEra\(empireEpochForOwner\(oid\)\)/, 'alliance planner applies 1/2/3/3 capacity by owner era');
has(/import \{[^}]*allianceEraLimitAllows[^}]*maxAlliancesForEra[^}]*\} from '\.\/game\/r46-war-order\.mjs';/, 'universal era policy imported');
has(/if \(cmd\.type === 'wypowiedz_wojne' && r46OpeningEraTag\(\) !== null && !canDeclareWarAtR46\(/, 'actual war declarations retain Stone opening gate');
has(/r46OpeningEraTag\(\),[\s\S]*?openingEraWarStarted: r46OpeningEraWarStarted\(\)/, 'opening gate receives saved start era and started marker');
has(/function restoreGameFromSave\(saved: SaveGame\): void \{\n\s+_lastNewGameParams = saved\.meta\?\.newGameParams[\s\S]{0,180}null;/, 'legacy save does not infer Stone start');
has(/r46StoneOpeningWarStarted: true/, 'opening marker saved');
has(/r46StoneOpeningWarStarted = saved\.meta\?\.r46StoneOpeningWarStarted === true/, 'opening marker restored');
has(/function applyProposalOutcomeImpl\([\s\S]{0,800}?if \(result\.accepted && result\.deal && aiAiAllianceLimitBlokujeDeal\(result\.deal\)\)/, 'accepted alliance deals are live-revalidated against both owners');
has(/function applyAiAiAllianceProposalCmd\([\s\S]{0,400}?if \(!aiAiAllianceLimitPozwala\(proponent, cel\)\) return;/, 'direct AI alliance proposals use shared capacity gate');
has(/function tickAiAiAllianceRequests\(\): void \{\n\s+if \(!isAiAiAllianceTickEnabled\(\)\) return;\n\s+if \(r46OpeningEraTag\(\) !== null && !canCreateAllianceAtTurn\(turn, r46OpeningEraWarStarted\(\), WAR_RULES_PARAMS\.delayInterCivWarsUntilTurn, r46OpeningEraTag\(\)\)\) return;/, 'AI alliance request tick uses Stone opening timing');
has(/function r46OpeningEraWarStarted\(\): boolean \{[\s\S]{0,300}?hasOpeningEraWarStarted\('stone', forcedEraWarDeclaredByTag, \{/, 'legacy opening fallback checks successful forced-era declaration marker');
has(/forcedEraWarDeclaredByTag\.clear\(\);\n\s+r46StoneOpeningWarStarted = saved\.meta\?\.r46StoneOpeningWarStarted === true;/, 'restore clears and restores forced-era and Stone opening markers');
has(/forcedEraWarDeclaredByTag\.set\(\n\s+declaredEraTag,/, 'successful forced-era declaration updates persisted era marker');
has(/warRulesForcedEraDeclared: Array\.from\(forcedEraWarDeclaredByTag\.entries\(\)\)/, 'forced-era declaration marker is saved');

assert.equal(rules.delayInterCivWarsUntilTurn, 40, 'Stone opening timing remains turn 40');
assert.equal(rules.eraForcedWarStartTurnsFromEra.stone, 40);
assert.equal(rules.eraForcedWarStartTurnsFromEra.bronze, 0);
assert.equal(rules.eraForcedWarStartTurnsFromEra.iron, 0);
assert.deepEqual(rules.eraForcedWarIgnoreR1, ['bronze', 'iron']);
console.log('r46-war-order-wiring: assertions passed');
