'use strict';
const assert = require('node:assert/strict');
const op = require('./refusal-cause-fix.cjs');
const expected = {offerId:'offer-7', counterpartyLabel:'Civ A', turn:7};
function state(turn, deadlineTurn, offers=true, warText='Pokój', deadlineText=`wygasa z końcem T${deadlineTurn}`) {
  return {status:'READY',counterparty:'Civ A',turn,warText,offers:offers?[{id:'offer-7',deadlineText,expiresAtTurn:deadlineTurn}]:[],publicSnapshot:{turnText:`Tura ${turn}`,counterpartyText:warText}};
}
const cases=[];
function probe(id, before, after, evidence, want) {
  const got=op.classifyOutcome(before,after,expected,evidence||{});
  const passed=got.status===want;
  cases.push({id,actual:got.status,expected:want,passed,reason:got.reason||got.cause||null});
  return got;
}
const baseChecks=[
 ['confirmed-refusal-before-future-deadline',state(7,9),state(7,9,false),{action:'reject-click-confirmed'},'REFUSAL'],
 ['same-turn-unattributed-disappearance',state(7,9),state(7,9,false),{},'BLOCK'],
 ['refusal-on-due-turn-blocked',state(7,7),state(7,7,false),{action:'reject-click-confirmed'},'BLOCK'],
 ['exact-one-turn-expiration',state(7,8),state(8,8,false),{observation:'turn-boundary'},'EXPIRATION'],
 ['disappearance-before-expiry',state(7,9),state(8,9,false),{observation:'turn-boundary'},'BLOCK'],
 ['disappearance-after-skipped-boundary',state(7,9),state(9,9,false),{observation:'turn-boundary'},'BLOCK'],
 ['relative-deadline-ambiguous',state(7,null,true,'Pokój','wygasa za 2 tury'),state(8,null,false,'Pokój','wygasa za 2 tury'),{observation:'turn-boundary'},'BLOCK']
];
for(const c of baseChecks) assert.equal(probe(...c).status,c[4],c[0]);
const inconsistent=probe('conflicting-text-vs-parsed-deadline',state(7,8,true,'Pokój','wygasa z końcem T9'),state(8,8,false),{observation:'turn-boundary'},'BLOCK');
const normalWarReturn=probe('explicit-war-return-without-rejection',state(7,9,true,'Pokój'),state(7,9,false,'Wojna powróciła'),{event:'war-return'},'WAR_RETURN');
const dual=probe('war-return-and-rejection-signals-conflict',state(7,9,true,'Pokój'),state(7,9,false,'Wojna powróciła'),{action:'reject-click-confirmed',event:'war-return'},'BLOCK');
const findings=cases.filter(x=>!x.passed);
assert.equal(inconsistent.status,'BLOCK');
assert.equal(normalWarReturn.status,'WAR_RETURN');
assert.equal(dual.status,'BLOCK');
console.log(JSON.stringify({result:findings.length?'EVAL_FINDINGS_REPRODUCED':'CAUSE_FIX_INDEPENDENT_CHECKS_PASS',browserUsed:false,cases,findings},null,2));

