#!/usr/bin/env node
'use strict';
/**
 * SAVESTATEFIX natural AI pre-battle save/load evidence validator.
 * Usage: node validate-repro.cjs <control.json> <roundtrip.json>
 * This validates captured browser evidence; it does not create/inject game state.
 */
const fs = require('node:fs');
const [controlPath, roundtripPath] = process.argv.slice(2);
if (!controlPath || !roundtripPath) {
  console.error('usage: node validate-repro.cjs <no-save-control.json> <ui-save-load.json>');
  process.exit(2);
}
const fail = [];
function read(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { fail.push(`${p}: ${e.message}`); return {}; } }
const a = read(controlPath), b = read(roundtripPath);
function req(cond, msg) { if (!cond) fail.push(msg); }
function isNaturalAiIncoming(run) {
  const x = run.incomingAttack || {};
  return x.source === 'production-ai-attack' && Number.isInteger(x.attackerOwnerId)
    && x.attackerOwnerId > 0 && x.defenderOwnerId === 0 && x.commandType === 'attack'
    && x.preBattleVisible === true && x.aiCmdResumePresent === true
    && Number.isInteger(x.resumeOwnerIdx) && Number.isInteger(x.resumeCmdIdx);
}
req(isNaturalAiIncoming(a), 'control is missing a natural production AI attack with visible pre-battle and non-null resume tuple');
req(isNaturalAiIncoming(b), 'roundtrip is missing a natural production AI attack with visible pre-battle and non-null resume tuple');
req(a.fixture?.id && a.fixture.id === b.fixture?.id, 'fixture IDs must match');
req(a.fixture?.seed !== undefined && a.fixture.seed === b.fixture?.seed, 'fixture seed must match');
req(a.fixture?.forcedState === false && b.fixture?.forcedState === false, 'forced-state fixture is disqualified');
req(a.incomingAttack?.attackerOwnerId === b.incomingAttack?.attackerOwnerId, 'AI attacker owner differs');
req(a.incomingAttack?.commandDigest === b.incomingAttack?.commandDigest, 'suspended AI command digest differs');
req(a.incomingAttack?.resumeOwnerIdx === b.incomingAttack?.resumeOwnerIdx && a.incomingAttack?.resumeCmdIdx === b.incomingAttack?.resumeCmdIdx, 'resume tuple indices differ');
req(a.save?.path === 'none' && a.save?.clicked === false, 'control must continue without saving');
req(b.save?.buttonVisible === true && b.save?.path === 'prebattle-ui' && b.save?.clicked === true && b.save?.success === true,
  'roundtrip must record visible pre-battle Save clicked through UI and successful production save');
req(b.load?.path === 'production-load-ui' && b.load?.success === true, 'roundtrip must use successful production load UI');
req(a.trace?.startDigest && b.trace?.loadedDigest, 'missing trace start / loaded digest');
req(a.trace?.startDigest === b.trace?.loadedDigest, 'loaded world state does not match control pre-battle state');
const trace = (run) => Array.isArray(run.trace?.aiCommands) ? run.trace.aiCommands : null;
const ta = trace(a), tb = trace(b);
req(ta && tb, 'missing AI command traces');
if (ta && tb) {
  req(ta.length > 0 && tb.length > 0, 'AI command traces must be non-empty');
  req(JSON.stringify(ta) === JSON.stringify(tb), 'resumed AI command trace differs from no-save control');
  for (const [label, t] of [['control', ta], ['roundtrip', tb]]) {
    const ids = t.map(x => x.commandId);
    req(ids.every(x => typeof x === 'string' && x.length), `${label} trace has command without stable commandId`);
    req(new Set(ids).size === ids.length, `${label} trace contains duplicated command IDs`);
  }
}
const summary = { control: controlPath, roundtrip: roundtripPath, qualified: fail.length === 0, errors: fail };
console.log(JSON.stringify(summary, null, 2));
process.exit(fail.length ? 1 : 0);
