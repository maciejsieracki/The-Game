'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { observeSequentialStack, readSnapshotInPage } = require('../G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/runner.cjs');

// Independent, minimal source-shaped DOM builder. It deliberately has no app state,
// selection event, delivery record, authoritative membership list, or hidden globals.
const el = (props = {}) => ({ isConnected: true, innerText: '', textContent: '', getClientRects: () => [{}],
  getBoundingClientRect: () => ({width:100,height:20}), querySelectorAll: () => [], getAttribute: () => null, ...props });
function dom({turn='Tura 12 · Rok 400 p.n.e.', hex='B4', ids=['u1'], count=ids.length,
  labels=ids.map((_,i)=>`Unit ${i+1}`), commanders=[], swap=false, noMembershipCards=false, duplicateRoot=false}={}) {
  const cards = ids.map((id,i)=>{
    const name=el({innerText:labels[i]||'',textContent:labels[i]||''});
    const commander=commanders[i];
    const role=el({innerText:'Wódz',textContent:'Wódz'});
    const type=el({innerText:commander||'',textContent:commander||''});
    return el({getAttribute: k => ({'data-unit':id,'data-commander':commander?'true':null,
        'aria-label':commander?`Wódz — ${commander}`:null,title:commander?`Wódz — ${commander}`:null})[k]??null,
      querySelectorAll: s => s==='.ash-card-name' ? (noMembershipCards?[]:[name]) :
        s==='.ash-card-role'&&commander?[role]:s==='.ash-card-commander-type'&&commander?[type]:[]});
  });
  const shown = swap ? [...cards].reverse() : cards;
  const title=el({innerText:`Armia · ${hex}`});
  const meta=el({innerText:`${count} jednostki na heksie`});
  const root=el({querySelectorAll:s=>({'.ash-title':[title],'.ash-cards > .ash-card[data-unit]':shown,'.ash-meta':[meta]})[s]||[]});
  const roots=duplicateRoot?[root,el()]:[root];
  const turnLabel=el({innerText:turn});
  return {querySelectorAll:s=>s==='.civ-army-stack'?roots:s==='.et-turn-lbl'?[turnLabel]:[]};
}
function page(sequence) {
  let i=0;
  return {evaluate:async fn=>{
    const d=sequence[Math.min(i++,sequence.length-1)];
    return vm.runInNewContext(`(${fn.toString()})()`,{document:d,window:{getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1'})},Error});
  }};
}

test('singleton-shaped output is accepted despite no authoritative membership or delivery evidence', async()=>{
  const r=await observeSequentialStack(page([dom(),dom(),dom(),dom()]));
  assert.equal(r.status,'OBSERVED_STABLE');
  assert.equal(r.reads[0].snapshot.count,1);
  assert.equal(r.verified.membershipCountMatchesCards,true);
  assert.equal(Object.hasOwn(r,'deliveryEvidence'),false);
  assert.equal(Object.hasOwn(r,'authoritativeMembership'),false);
});
test('selection-only with unchanged rendered stack is indistinguishable from a delivered selection',async()=>{
  // Four identical visible snapshots contain no selected-unit/event/delivery signal.
  const r=await observeSequentialStack(page([dom({ids:['source'] }),dom({ids:['source']}),dom({ids:['source']}),dom({ids:['source']})]));
  assert.equal(r.status,'OBSERVED_STABLE');
  assert.equal(r.verified.compositionAndOrderStable,true);
  assert.equal(Object.hasOwn(r.verified,'selectionDelivered'),false);
});
test('turn change across the observation window blocks',async()=>{
  await assert.rejects(observeSequentialStack(page([dom(),dom(),dom({turn:'Tura 13 · Rok 400 p.n.e.'}),dom()])),/BLOCK: stack or turn changed/);
});
test('composition, commander/order surrogate, and position changes block',async()=>{
  await assert.rejects(observeSequentialStack(page([dom({ids:['a','b']}),dom({ids:['a','b']}),dom({ids:['a','c']}),dom({ids:['a','b']})])),/BLOCK: stack or turn changed/);
  await assert.rejects(observeSequentialStack(page([dom({ids:['a','b']}),dom({ids:['a','b']}),dom({ids:['b','a']}),dom({ids:['a','b']})])),/BLOCK: stack or turn changed/);
  await assert.rejects(observeSequentialStack(page([dom({hex:'B4'}),dom({hex:'B4'}),dom({hex:'C4'}),dom({hex:'B4'})])),/BLOCK: stack or turn changed/);
});
test('visible commander identity changes between reads block',async()=>{
  const commandDom=name=>dom({ids:['g1'],commanders:[name],labels:['']});
  await assert.rejects(observeSequentialStack(page([commandDom('A'),commandDom('A'),commandDom('B'),commandDom('A')])),/BLOCK: stack or turn changed/);
});
test('missing visible membership cards and count mismatch fail closed',async()=>{
  await assert.rejects(page([dom({ids:['a'],noMembershipCards:true})]).evaluate(readSnapshotInPage),/BLOCK: (?:stack has no visible unit membership cards|visible composition label is missing)/);
  await assert.rejects(page([dom({ids:['a'],count:2})]).evaluate(readSnapshotInPage),/BLOCK: visible stack count does not prove complete card membership/);
});
