'use strict';
const assert = require('node:assert/strict');
const {preflightGoldOffer, SELECTORS} = require('./preflight.cjs');

class Loc {
  constructor(page, sel, idx=0) { this.p=page; this.sel=sel; this.idx=idx; }
  rows(){return this.p.data[this.sel] ?? []}
  async count(){if(this.sel===`${SELECTORS.giveGold}.selected`) return this.p.data[SELECTORS.giveGold]?.[0]?.selected ? 1 : 0; return this.rows().length}
  nth(i){return new Loc(this.p,this.sel,i)}
  async isVisible(){return !!this.rows()[this.idx]?.visible}
  async innerText(){return this.rows()[this.idx]?.text ?? ''}
  async getAttribute(n){return this.rows()[this.idx]?.attrs?.[n] ?? null}
  async inputValue(){return this.rows()[this.idx]?.value ?? ''}
  async fill(v){this.rows()[this.idx].value=String(v)}
  async click(){this.rows()[this.idx].clicked=true; if(this.sel===SELECTORS.giveGold) this.rows()[this.idx].selected=true}
  async isEnabled(){return !!this.rows()[this.idx]?.enabled}
}
class Page { constructor(data){this.data=data} locator(s){return new Loc(this,s)} }
function fixture({basket=true, parties=['Grecy','Rzymianie'], balance='Dostępne: 40', max='40', hidden=false}={}) {
 const d={}; const add=(s,row)=>d[s]=[row];
 add(SELECTORS.overlay,{visible:basket}); add(BASKET,{visible:basket,text:`${parties.join(' ')} ${balance}`});
 add(SELECTORS.title,{visible:basket,text:`Oferta ${parties.join(' ')}`});
 add(`${BASKET} .cdb-col-title`,{visible:basket,text:'My oddajemy (opcjonalnie)'});
 add(SELECTORS.giveGold,{visible:basket && !hidden,selected:false});
 add(SELECTORS.giveQty,{visible:basket && !hidden,value:'0',attrs:{min:'1',max}});
 add(SELECTORS.submit,{visible:basket,enabled:true});
 return new Page(d);
}
const BASKET= '.civ-diplo-basket';
(async()=>{
 let p=fixture(); let r=await preflightGoldOffer(p,{parties:['Grecy','Rzymianie']});
 assert.equal(r.status,'PREFLIGHT_READY_STOP_BEFORE_SUBMIT'); assert.equal(r.amount,1); assert.equal(r.sendAvailable,true); assert.equal(r.submitInvoked,false); assert.equal(p.data[SELECTORS.giveQty][0].value,'1');
 r=await preflightGoldOffer(fixture({basket:false}),{parties:['Grecy','Rzymianie']}); assert.equal(r.reason,'TRADE_BASKET_NOT_VISIBLE');
 r=await preflightGoldOffer(fixture({parties:['Grecy','Kartagina']}),{parties:['Grecy','Rzymianie']}); assert.equal(r.reason,'BOTH_PARTIES_NOT_VERIFIED');
 r=await preflightGoldOffer(fixture({balance:'Saldo: 0',max:'0'}),{parties:['Grecy','Rzymianie']}); assert.equal(r.reason,'AVAILABLE_BALANCE_UNVERIFIED');
 r=await preflightGoldOffer(fixture({balance:'Skarbiec nieznany'}),{parties:['Grecy','Rzymianie']}); assert.equal(r.reason,'AVAILABLE_BALANCE_UNVERIFIED');
 r=await preflightGoldOffer(fixture({hidden:true}),{parties:['Grecy','Rzymianie']}); assert.equal(r.reason,'PREFLIGHT_UNCERTAIN');
 console.log('PASS offline wrapper: minimum amount, give direction, readback, send availability, wrong party, zero/unknown balance, absent/hidden form; submit never invoked');
})().catch(e=>{console.error(e);process.exitCode=1});



