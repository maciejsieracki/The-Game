'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const op = require('../G41-TASK03-DEFENSE-CAUSE-CONFLICT-01/refusal-cause-fix.cjs');
const source = fs.readFileSync(path.join(__dirname,'..','host-task14-cfbe3ae0-02','index.html'),'utf8');
const expected = {offerId:'offer-7',counterpartyLabel:'Civ A',turn:7};
function state(turn, deadlineTurn, offers=true, warText='Pokój', deadlineText=`wygasa z końcem T${deadlineTurn}`) {
  return {status:'READY',counterparty:'Civ A',turn,warText,offers:offers?[{id:'offer-7',deadlineText,expiresAtTurn:deadlineTurn}]:[],publicSnapshot:{turnText:`Tura ${turn}`,counterpartyText:warText}};
}
const cases=[];
function record(id, actual, want, reason=null) {
  const passed=actual.status===want;
  cases.push({id,actual:actual.status,expected:want,passed,reason:actual.reason||actual.cause||reason});
  assert.equal(actual.status,want,`${id}: ${JSON.stringify(actual)}`);
}
record('ordinary-confirmed-refusal',op.classifyOutcome(state(7,9),state(7,9,false),expected,{action:'reject-click-confirmed'}),'REFUSAL');
record('unconfirmed-same-turn-removal',op.classifyOutcome(state(7,9),state(7,9,false),expected,{}),'BLOCK');
record('refusal-on-due-turn',op.classifyOutcome(state(7,7),state(7,7,false),expected,{action:'reject-click-confirmed'}),'BLOCK');
record('exact-next-turn-expiration',op.classifyOutcome(state(7,8),state(8,8,false),expected,{observation:'turn-boundary'}),'EXPIRATION');
record('early-removal',op.classifyOutcome(state(7,9),state(8,9,false),expected,{observation:'turn-boundary'}),'BLOCK');
record('skipped-expiry-boundary',op.classifyOutcome(state(7,9),state(9,9,false),expected,{observation:'turn-boundary'}),'BLOCK');
record('contradictory-deadline-text-number',op.classifyOutcome(state(7,8,true,'Pokój','wygasa z końcem T9'),state(8,8,false),expected,{observation:'turn-boundary'}),'BLOCK');
record('conflicting-rejection-and-war-return',op.classifyOutcome(state(7,9,true,'Pokój'),state(7,9,false,'Wojna powróciła'),expected,{action:'reject-click-confirmed',event:'war-return'}),'BLOCK');
record('ordinary-war-return',op.classifyOutcome(state(7,9,true,'Pokój'),state(7,9,false,'Wojna powróciła'),expected,{event:'war-return'}),'WAR_RETURN');
const fnAt=source.indexOf('function dre(n){');
assert.notEqual(fnAt,-1,'frozen build missing visible negotiation metadata renderer');
const fn=source.slice(fnAt,fnAt+450);
assert.ok(fn.includes('wygasa w tej turze'),'frozen renderer text changed: same-turn label');
assert.ok(fn.includes('wygasa za ${n.expiresInTurns}'),'frozen renderer text changed: relative-turn label');
const actualVisibleLabels=['wygasa w tej turze','wygasa za 1 turę','wygasa za 2 tur'];
for(const label of actualVisibleLabels) {
 const parsed=op.parseDeadlineTurn(label);
 assert.equal(parsed,null,`real visible relative label unexpectedly parsed: ${label}`);
 const s=state(7,null,true,'Pokój',label);
 record(`actual-visible-label:${label}`,op.classifyOutcome(s,state(7,null,false,'Pokój',label),expected,{action:'reject-click-confirmed'}),'BLOCK');
}
assert.ok(!fn.includes('wygasa z końcem T'),'renderer unexpectedly advertises absolute expiry copy');
console.log(JSON.stringify({result:'INDEPENDENT_CHECKS_PASS_WITH_UI_COMPATIBILITY_BLOCK',browserUsed:false,cases,visibleUi:{renderer:'function dre(n)',labels:actualVisibleLabels,exactAbsoluteParserMatch:false,sourceContainsAbsolutePhrase:false}},null,2));
