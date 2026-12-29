'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('./baseline-source.cjs');
const expected = { offerId:'diplo-pend-4-accepted-peace-12-0', turn:12, playerLabel:'Ateny', inboxDetail:'inbox', diplomacyDetail:'row' };
let clicks = [];
function el(text,attrs={},role='',children=[]){return {innerText:text,isConnected:true,disabled:false,role,getClientRects:()=>[1],getAttribute:n=>attrs[n]??null,click(){clicks.push(role)},querySelectorAll:s=>role==='aud'?children.filter(x=>s==='.da-card.you .da-civname'?x.role==='player':s==='.da-negot[data-negot-id]'?x.role==='row':false):children.filter(x=>s==='.approve'?x.role==='approve':s==='.decline'?x.role==='decline':false)}}
const player=el('Ateny',{},'player'), accept=el('Accept',{},'approve'), decline=el('Decline',{},'decline'), row=el('row',{'data-negot-id':expected.offerId},'row',[accept,decline]), aud=el('aud',{},'aud',[player,row]), inbox=el('inbox',{'data-id':expected.offerId},'inbox');
const document={querySelector:s=>s==='.civ-diplo-aud'?aud:null,querySelectorAll:s=>s==='.sp-event[data-id]'?[inbox]:[]};
const page={evaluate(callback,arg){const c=vm.createContext({document,structuredClone});return vm.runInContext(`(${callback.toString()})(structuredClone(__argument))`,Object.assign(c,{__argument:arg}));}};
(async()=>{const result=await source.clickFresh(page,expected,'.decline'); assert.equal(result.status,'BLOCK','red contract: substituted valid .decline selector must be rejected'); assert.deepEqual(clicks,[]); console.log('RED_BASELINE_UNEXPECTEDLY_PASSED');})().catch(e=>{console.error(e.message);process.exitCode=1;});
