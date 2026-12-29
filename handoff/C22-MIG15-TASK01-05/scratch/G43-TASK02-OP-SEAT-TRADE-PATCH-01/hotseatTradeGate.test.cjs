'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {hotseatTradeOpenGate, hotseatTradeAcceptGate} = require('./game/hotseatTradeGate.ts');
function accept(overrides={}) {
  return hotseatTradeAcceptGate({activeOwnerId:2,proposerOwnerId:1,responderOwnerId:2,awaitingOwnerId:2,
    humanOwnerIds:[1,2],authorOwnerId:1,actionId:'handel',payload:{giveItems:[{typ:'zloto',id:'zloto',ilosc:4}],receiveItems:[]},
    ownerOfCity:id=>({capitalA:1,capitalB:2}[id]),treasuryOf:id=>id===1?10:7,...overrides});
}
// RED/GREEN cases exercise the production pure gate that main.ts wires at open/accept.
assert.equal(hotseatTradeOpenGate(1,1,2,[1,2],[2]),'ok');
assert.equal(hotseatTradeOpenGate(2,2,1,[1,2],[1]),'ok');
assert.equal(hotseatTradeOpenGate(2,1,2,[1,2],[2]),'stale-sender');
assert.equal(hotseatTradeOpenGate(1,1,2,[1],[2]),'bad-seat-pair'); // solo regression
assert.equal(hotseatTradeOpenGate(1,1,2,[1,2],[]),'not-contacted');
assert.equal(accept(),'ok');
assert.equal(accept({activeOwnerId:1}),'wrong-recipient');
assert.equal(accept({proposerOwnerId:2,responderOwnerId:1,authorOwnerId:2,awaitingOwnerId:1,activeOwnerId:1}),'ok');
assert.equal(accept({proposerOwnerId:1,responderOwnerId:2,authorOwnerId:2,awaitingOwnerId:1,activeOwnerId:1,
  payload:{giveItems:[{typ:'zloto',id:'zloto',ilosc:6}],receiveItems:[]},treasuryOf:id=>id===2?7:0}),'ok');
assert.equal(accept({actionId:'handel',payload:{giveItems:[{typ:'miasto',id:'capitalA'}],receiveItems:[]}}),'city-action-forbidden');
assert.equal(accept({actionId:'pokoj',payload:{giveItems:[],receiveItems:[{typ:'miasto',id:'capitalB'}]}}),'city-action-forbidden');
assert.equal(accept({actionId:'pokoj',payload:{giveItems:[{typ:'miasto',id:'capitalB'}],receiveItems:[]}}),'city-not-owned');
assert.equal(accept({payload:{giveItems:[{typ:'zloto',id:'zloto',ilosc:6}],receiveItems:[]},treasuryOf:()=>5}),'insufficient-gold');
assert.equal(accept({payload:{resourceTradeMode:'per_turn',turns:3,giveItems:[{typ:'zloto',id:'zloto',ilosc:4}],receiveItems:[]},treasuryOf:()=>10}),'insufficient-gold');
assert.equal(accept({actionId:'pokoj',payload:{giveItems:[{typ:'miasto',id:'capitalA'}],receiveItems:[]}}),'ok');
const main = fs.readFileSync(path.join(__dirname,'main.ts'),'utf8');
const frozen = fs.readFileSync(path.join(__dirname,'source-main.ts'),'utf8');
assert.match(frozen,/proposerOwnerId:\s*0,\s*responderOwnerId:\s*ownerId/); // RED baseline
assert.doesNotMatch(frozen,/hotseatTradeOpenGate/);
assert.match(main,/function buildProposalFromPayload\([\s\S]*?proposerOwnerId: number/);
assert.match(main,/actionId: cywAction as import\('\.\/game\/diplomacy-proposals'\)\.ProposalActionId,\s*proposerOwnerId,/);
assert.doesNotMatch(main,/proposerOwnerId: 0,\s*responderOwnerId: ownerId/);
assert.match(main,/hotseatTradeOpenGate\(\s*ME\(\), meId, otherOwnerId/);
assert.match(main,/onAcceptNegotiation: \(negotiationId: string\) => handleNegotiationAccept\(negotiationId, undefined, openedByOwnerId\)/);
assert.match(main,/buildProposalEvalContext\(ME\(\), ownerId, undefined, uiPayload\)/);
assert.match(main,/playerSkarbiec: Math\.floor\(ownerTreasury\(ME\(\)\)\)/);
assert.match(main,/if \(idx < 0\) return;[\s\S]{0,160}const entry = negotiationTable\[idx\]!;/);
console.log('PASS RED/GREEN frozen-source gates: baseline owner-0/no-route defect; patched production gates both directions, stale sender, unauthorized recipient, solo/contact regressions, city ownership/action, one-shot and per-turn gold');


