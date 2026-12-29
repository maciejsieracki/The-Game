'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { assessVisibleSnapshot, observeCallerPage } = require('../G43-TASK01-OP-OFFER-PAGE-BINDING-01/offer-page-reader.cjs');
const opDir = path.resolve(__dirname,'..','G43-TASK01-OP-OFFER-PAGE-BINDING-01');
const readerSource = fs.readFileSync(path.join(opDir,'offer-page-reader.cjs'),'utf8');

const expectedPageUrl='https://game.example.test/index.html';
const base={pageUrl:expectedPageUrl,pageTitle:'The Game',visibleAudienceCount:1,visibleActivePlayerCount:1,
  activePlayerLabel:'Rome',pageActiveOwnerId:3,visibleOfferCount:2,selectedRowCount:1,rowId:'offer-A',
  modalCount:1,modalInboxId:'offer-A',activeOwnerId:3,fromOwnerId:7,recipientOwnerId:3,
  payerOwnerId:7,amount:12,currency:'surowce',offerTurn:8,currentTurn:8,currentTurnEvidenceCount:1,
  termsRevision:4,buttons:[{action:'accept',label:'Accept',visible:true,enabled:true},{action:'reject',label:'Reject',visible:true,enabled:true}]};
function blocked(name, mutate, opts={}, expectedCode) {
  const snap=structuredClone(base); mutate?.(snap);
  const result=assessVisibleSnapshot(snap,{expectedPageUrl,action:'accept',selectedInboxId:'offer-A',...opts});
  assert.equal(result.verdict,'BLOCK',`${name}: did not block`);
  if(expectedCode) assert.equal(result.code,expectedCode,`${name}: wrong BLOCK code`);
  return {name,code:result.code};
}
const cases=[];
cases.push(blocked('page URL substitution',s=>{s.pageUrl='https://other.example.test/index.html';},{},'PAGE_SUBSTITUTION'));
cases.push(blocked('two similar offers without authentic selected ID',s=>{s.visibleOfferCount=2;s.selectedRowCount=0;s.rowId=null;s.modalInboxId=null;},{selectedInboxId:undefined},'SIMILAR_OFFERS_HAVE_NO_AUTHENTIC_SELECTED_ID'));
cases.push(blocked('selected row identity mismatch',s=>{s.rowId='offer-B';},{},'SELECTED_ROW_MISSING_DUPLICATED_OR_MISMATCHED'));
cases.push(blocked('duplicate matching selected rows',s=>{s.selectedRowCount=2;},{},'SELECTED_ROW_MISSING_DUPLICATED_OR_MISMATCHED'));
cases.push(blocked('modal identity missing on unmodified view',s=>{s.modalInboxId=null;},{},'BUILD_UNMODIFIED_OR_MODAL_SHARED_ID_MISSING'));
cases.push(blocked('two similar offers but wrong modal ID',s=>{s.modalInboxId='offer-B';},{},'MODAL_ROW_ID_MISMATCH'));
cases.push(blocked('active owner key missing',s=>{s.activeOwnerId=null;},{},'DIPLOMACY_VIEW_ACTIVE_OWNER_ID_MISSING'));
cases.push(blocked('page owner substituted',s=>{s.pageActiveOwnerId=4;},{},'ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION'));
cases.push(blocked('offer recipient differs from active player',s=>{s.recipientOwnerId=4;},{},'ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION'));
cases.push(blocked('ambiguous visible active player',s=>{s.visibleActivePlayerCount=2;},{},'ACTIVE_PLAYER_LABEL_MISSING_OR_AMBIGUOUS'));
cases.push(blocked('current turn evidence absent',s=>{s.currentTurn=null;s.currentTurnEvidenceCount=0;},{},'FRESHNESS_TURN_OR_REVISION_MISSING'));
cases.push(blocked('expired offer',s=>{s.currentTurn=9;},{},'OFFER_EXPIRED'));
cases.push(blocked('typed party/price field absent',s=>{s.payerOwnerId=null;},{},'OFFER_PARTY_OR_PRICE_FIELDS_MISSING'));
cases.push(blocked('currency absent',s=>{s.currency=null;},{},'OFFER_PARTY_OR_PRICE_FIELDS_MISSING'));
cases.push(blocked('action not supplied',null,{action:undefined},'DECISION_ACTION_UNSPECIFIED_OR_INVALID'));
cases.push(blocked('requested enabled decision button absent',s=>{s.buttons=s.buttons.filter(b=>b.action!=='accept');},{},'CORRECT_DECISION_BUTTON_MISSING_AMBIGUOUS_OR_DISABLED'));
cases.push(blocked('requested decision button disabled',s=>{s.buttons[0].enabled=false;},{},'CORRECT_DECISION_BUTTON_MISSING_AMBIGUOUS_OR_DISABLED'));
cases.push(blocked('duplicate requested decision buttons',s=>{s.buttons.push({...s.buttons[0]});},{},'CORRECT_DECISION_BUTTON_MISSING_AMBIGUOUS_OR_DISABLED'));

// Exercise the real read-only adapter with an offline page double carrying the
// unmodified-build shape. Assert only the required read methods were called.
const callLog=[];
const page={url(){callLog.push('url');return expectedPageUrl;},async title(){callLog.push('title');return 'The Game';},
  async evaluate(){callLog.push('evaluate');return {visibleAudienceCount:1,visibleActivePlayerCount:1,activePlayerLabel:'Rome',pageActiveOwnerId:null,
    visibleOfferCount:1,selectedRowCount:1,rowId:'offer-A',modalCount:1,modalInboxId:null,fromOwnerId:null,recipientOwnerId:null,
    activeOwnerId:null,payerOwnerId:null,amount:null,currency:null,offerTurn:null,currentTurn:null,currentTurnEvidenceCount:0,termsRevision:null,
    buttons:[{action:'accept',label:'Accept',visible:true,enabled:true}]};},
  click(){callLog.push('click');},goto(){callLog.push('goto');},dispatchEvent(){callLog.push('dispatchEvent');}};
(async()=>{
  const readResult=await observeCallerPage(page,{expectedPageUrl,selectedInboxId:'offer-A',currentTurnSelector:'[data-current-turn]',action:'accept'});
  assert.equal(readResult.verdict,'BLOCK');
  assert.equal(readResult.code,'BUILD_UNMODIFIED_OR_MODAL_SHARED_ID_MISSING');
  assert.deepEqual(callLog,['url','title','evaluate'],'reader called anything beyond non-mutating page inspection');
  assert.doesNotMatch(readerSource,/\.goto\s*\(|\.click\s*\(|dispatchEvent\s*\(|window\./,'reader source contains a navigation/click/private-global call');
  const missingSelector=await observeCallerPage(page,{expectedPageUrl,selectedInboxId:'offer-A',action:'accept'});
  assert.equal(missingSelector.code,'VISIBLE_CURRENT_TURN_SELECTOR_REQUIRED');
  assert.deepEqual(callLog,['url','title','evaluate'],'missing selector should fail before touching page');
  cases.push({name:'read-only caller page adapter performs URL/title/DOM evaluate only',code:'NO_DECISION_ACTION'});
  cases.push({name:'missing current-turn selector refuses before page reads',code:'VISIBLE_CURRENT_TURN_SELECTOR_REQUIRED'});
  console.log(JSON.stringify({verdict:'OFFLINE_NEGATIVE_BINDING_CHECKS_PASS; OP_RESULT_BLOCK_PRESERVED',cases},null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
