'use strict';
const KEY='C22/MIG15/TASK04/G43/OP/RECRUIT-UI-BINDING/01';
function blocked(status,details={}){return{taskKey:KEY,status,readOnly:true,clickCount:0,approvalPath:false,pointAuthorized:false,pointCommitAllowed:false,mapStateEstablished:false,workflow:'STOP',p8:'HOLD',...details};}
function n(value){if(value===null||value===undefined)return null;const t=String(value).replace(/[\s\u00a0\u202f]/g,'').replace(',','.');const out=Number(t);return Number.isFinite(out)?out:null;}
function parseBasket(text){const s=String(text||'');const m=/Koszyk:\s*([\d\s.,]+)\s*¤\s*\/\s*([\d\s.,]+)\s*¤\s*·\s*([\d\s.,]+)\s+rekrutów\s*\/\s*([\d\s.,]+)\s+dostępnych/i.exec(s);const q=/Wybrane w koszyku:\s*(\d+)/i.exec(s);return m?{goldCost:n(m[1]),goldAvailable:n(m[2]),manpowerCost:n(m[3]),manpowerAvailable:n(m[4]),selectedQuantity:q?Number(q[1]):null}:null;}
function parseRowMeta(text){const m=/([\d\s.,]+)\s*¤\s*·\s*miasta:\s*(\d+)\s*\/\s*(\d+)/i.exec(String(text||''));return m?{unitGoldCost:n(m[1]),capableCities:Number(m[2]),totalCities:Number(m[3])}:null;}
function summarizePublicSnapshot(snapshot,unitId){
 if(!snapshot||!snapshot.rootPresent)return blocked('BLOCK_CONTROLS_MISSING',{reason:'no mounted [data-erp-root] public recruitment controls'});
 const row=(snapshot.rows||[]).find(x=>x.unitId===unitId);
 if(!row)return blocked('BLOCK_SELECTED_UNIT_ROW_MISSING',{unitId});
 if(!snapshot.hasAllGoControl||!row.hasQtyControl||!row.hasRowGoControl)return blocked('BLOCK_CONTROLS_MISSING',{unitId});
 const meta=parseRowMeta(row.metaText);const basket=parseBasket(snapshot.summaryText);const debug=snapshot.debug||null;
 const debugRows=Array.isArray(debug?.rows)?debug.rows:null;const debugRow=debugRows?.find(x=>x.id===unitId)||null;const cityInputs=Array.isArray(debug?.cityInputs)?debug.cityInputs:null;
 const integrityBlock=(status,details={})=>blocked(status,{unitId,...details});
 if(!Number.isFinite(row.quantity)||row.quantity<0||!Number.isFinite(row.displayedSelected)||row.displayedSelected!==row.quantity)
  return integrityBlock('BLOCK_SELECTED_QUANTITY_MISMATCH',{quantity:row.quantity,displayedSelected:row.displayedSelected});
 const allRows=snapshot.rows||[];const draftTotal=allRows.reduce((sum,r)=>sum+(Number(r.quantity)||0),0);
 if(basket?.selectedQuantity!==null&&basket?.selectedQuantity!==undefined&&basket.selectedQuantity!==draftTotal)
  return integrityBlock('BLOCK_SELECTED_BASKET_MISMATCH',{visibleSelectedTotal:basket.selectedQuantity,draftTotal});
 if(debugRows&&!debugRow)return integrityBlock('BLOCK_SELECTED_DEBUG_ROW_MISSING',{debugRowIds:debugRows.map(x=>x.id)});
 if(debugRows&&row.queued!==debugRow.queued)
  return integrityBlock('BLOCK_QUEUED_SNAPSHOT_MISMATCH',{visibleQueued:row.queued,debugQueued:debugRow.queued});
 const sourcesAgree=!debugRow||!meta||(debugRow.capableCities===meta.capableCities&&debugRow.totalCities===meta.totalCities&&debugRow.koszt===meta.unitGoldCost);
 const queueByCity=cityInputs?cityInputs.map(c=>({cityId:c.cityId,canRecruit:!!c.canRecruit,queuedOfType:Number(c.queuedOfType)||0,queueLength:Number(c.queueLength)||0,blockedReason:c.blockedReason||null})):null;
 if(cityInputs){
  if(!Array.isArray(debug?.playerCityIds))return integrityBlock('BLOCK_PLAYER_CITY_ALLOWLIST_MISSING');
  const allowed=new Set(debug.playerCityIds);const inputIds=cityInputs.map(c=>c.cityId);const foreign=inputIds.filter(id=>!allowed.has(id));
  if(foreign.length)return integrityBlock('BLOCK_FOREIGN_RETRY_CITY_INPUT',{foreignCityIds:foreign,playerCityIds:debug.playerCityIds});
  if(new Set(inputIds).size!==inputIds.length||new Set(debug.playerCityIds).size!==debug.playerCityIds.length)
   return integrityBlock('BLOCK_DUPLICATE_RETRY_CITY_ID',{cityInputIds:inputIds,playerCityIds:debug.playerCityIds});
  if(inputIds.length!==allowed.size||inputIds.some(id=>!allowed.has(id)))
   return integrityBlock('BLOCK_RETRY_CITY_ALLOWLIST_MISMATCH',{cityInputIds:inputIds,playerCityIds:debug.playerCityIds});
  if(debugRow&&cityInputs.reduce((sum,c)=>sum+(Number(c.queuedOfType)||0),0)!==debugRow.queued)
   return integrityBlock('BLOCK_CITY_QUEUE_TOTAL_MISMATCH',{cityQueuedTotal:cityInputs.reduce((sum,c)=>sum+(Number(c.queuedOfType)||0),0),debugQueued:debugRow.queued});
 }
 const remainingCities=queueByCity?queueByCity.filter(c=>c.canRecruit&&c.queuedOfType===0).map(c=>c.cityId):null;
 const matches=[...String(snapshot.messageText||'').matchAll(/przyjęto\s+(\d+)\s+z\s+(\d+)\s*([×x])?\s*([^.!\n]*)/gi)];
 const unitMatch=[...matches].reverse().find(m=>m[3]&&(!m[4]||m[4].trim().toLowerCase().includes(String(unitId).toLowerCase())));
 const acceptedMatch=unitMatch||matches.at(-1);
 const partialResult=acceptedMatch?{accepted:Number(acceptedMatch[1]),requested:Number(acceptedMatch[2]),level:unitMatch?'unit':'aggregate-message',message:snapshot.messageText}:
  {status:snapshot.messageText?'VISIBLE_MESSAGE_NO_UNIT_COUNT':'NOT_OBSERVED',message:snapshot.messageText||''};
 if(!sourcesAgree)return integrityBlock('BLOCK_PUBLIC_DEBUG_MISMATCH',{publicMeta:meta,debugRow});
 if(basket&&debugRows){
  let expectedGold=0,expectedManpower=0;
  for(const candidate of allRows){const qty=Number(candidate.quantity)||0;if(qty<=0)continue;const d=debugRows.find(x=>x.id===candidate.unitId);const m=parseRowMeta(candidate.metaText);
   if(!d||!m||d.koszt!==m.unitGoldCost||d.capableCities!==m.capableCities||d.totalCities!==m.totalCities||!Number.isFinite(d.manpowerCost))
    return integrityBlock('BLOCK_BASKET_ROW_INPUT_MISMATCH',{candidateUnitId:candidate.unitId,publicMeta:m,debugRow:d});
   expectedGold+=qty*d.koszt;expectedManpower+=qty*d.manpowerCost;
  }
  if(basket.selectedQuantity!==draftTotal||basket.goldCost!==expectedGold||basket.manpowerCost!==expectedManpower||
      !Number.isFinite(basket.goldAvailable)||basket.goldAvailable<0||!Number.isFinite(basket.manpowerAvailable)||basket.manpowerAvailable<0)
   return integrityBlock('BLOCK_BASKET_ARITHMETIC_MISMATCH',{basket,expected:{selectedQuantity:draftTotal,goldCost:expectedGold,manpowerCost:expectedManpower}});
 }
 const capable=debugRow?.capableCities??meta?.capableCities??null;const total=debugRow?.totalCities??meta?.totalCities??null;
 return{taskKey:KEY,status:debugRow&&cityInputs?'READ_ONLY_SNAPSHOT_COMPLETE':'READ_ONLY_PUBLIC_UI_ONLY',unitId,
  selected:{quantity:row.quantity,displayedSelected:row.displayedSelected,capableCities:capable,totalCities:total},
  costs:{unitGold:debugRow?.koszt??meta?.unitGoldCost??null,unitManpower:debugRow?.manpowerCost??null,
    basketGold: basket?.goldCost??null,goldAvailable:basket?.goldAvailable??null,
    basketManpower:basket?.manpowerCost??null,manpowerAvailable:basket?.manpowerAvailable??null,
    visibleBasketParsed:!!basket},
  purchaseAvailability:{rowButtonEnabled:row.goDisabled===false,allButtonEnabled:snapshot.allGoDisabled===false,
    canQueueAny:typeof capable==='number'&&capable>0&&snapshot.selectedGeneral===true,
    selectedGeneral:snapshot.selectedGeneral,shortfall:row.shortfallText||''},
  partialResult:{...partialResult,remainingDraftQuantity:row.quantity,
    remainingCitiesForRetry:remainingCities,remainingCityCount:remainingCities?.length??null,
    eligibleCityInputs:queueByCity},
  lastMessage:snapshot.messageText||'',readOnly:true,clickCount:0,approvalPath:false,pointAuthorized:false,
  pointCommitAllowed:false,mapStateEstablished:false,uiQualification:'NOT_TESTED'};
}
function collectPublicSnapshot(unitId){
 const root=document.querySelector('[data-erp-root]');if(!root)return{url:location.href,rootPresent:false};
 const rows=[...root.querySelectorAll('[data-unit]')].map(el=>{
  const input=el.querySelector('[data-erp="qty"]');const selected=el.querySelector('[data-erp-selected]');
  const queued=el.querySelector('[data-erp-queued]');const go=el.querySelector('[data-erp="go"]');
  const meta=el.querySelector('.erp-info > .erp-meta');const short=el.querySelector('[data-erp-row-shortfall]');
   return{unitId:el.getAttribute('data-unit'),quantity:input?Number(input.value):0,displayedSelected:selected?Number(selected.textContent):null,
   hasQtyControl:!!input,hasRowGoControl:!!go,queued:Number(queued?.textContent||0),metaText:meta?.innerText||meta?.textContent||'',goDisabled:go?!!go.disabled:null,shortfallText:short?.textContent?.trim()||''};
 });
 const debugApi=window.__empireRecruitTestDebug;let debug=null;
 if(debugApi&&typeof debugApi.rows==='function'&&typeof debugApi.cityInputs==='function'){
  const dbgRows=debugApi.rows();const city=debugApi.cityInputs(unitId);
  debug={rows:dbgRows,cityInputs:city?.inputs||null,cost:city?.koszt??null,
   playerCityIds:typeof debugApi.playerCityIds==='function'?debugApi.playerCityIds():null,
   gold:typeof debugApi.gold==='function'?debugApi.gold():null};
 }
 const all=root.querySelector('[data-erp="go-all"]');const genSelected=[...root.querySelectorAll('[data-erp="gen"]')].some(x=>x.getAttribute('aria-pressed')==='true');
 return{url:location.href,rootPresent:true,rows,summaryText:root.querySelector('[data-erp-summary]')?.innerText||'',
  messageText:root.querySelector('[data-erp-msg]')?.innerText?.trim()||'',hasAllGoControl:!!all,allGoDisabled:all?!!all.disabled:null,selectedGeneral:genSelected,debug};
}
async function readExistingPage({existingPage,unitId,expectedUrl}){
 if(!existingPage||typeof existingPage.url!=='function'||typeof existingPage.evaluate!=='function'||typeof existingPage.mainFrame!=='function'||typeof existingPage.on!=='function'||typeof existingPage.off!=='function')return blocked('BLOCK_EXISTING_PAGE_REQUIRED');
 const startUrl=existingPage.url();if(expectedUrl&&startUrl!==expectedUrl)return blocked('BLOCK_PAGE_URL_MISMATCH',{expectedUrl,observedUrl:startUrl});
 let navigated=false;const main=existingPage.mainFrame();
 const onNav=frame=>{if(main&&frame===main)navigated=true;};
 try{
  existingPage.on('framenavigated',onNav);
  const snapshot=await existingPage.evaluate(collectPublicSnapshot,unitId);
  if(navigated||existingPage.url()!==startUrl||snapshot.url!==startUrl)return blocked('BLOCK_PAGE_CHANGED_DURING_READ');
  return{...summarizePublicSnapshot(snapshot,unitId),pageUrl:startUrl,onePageObject:true};
 }catch(error){return blocked('BLOCK_READ_FAILED',{reason:String(error?.message||error)});}
 finally{try{existingPage.off('framenavigated',onNav);}catch{}}
}
module.exports={KEY,parseBasket,parseRowMeta,summarizePublicSnapshot,collectPublicSnapshot,readExistingPage};
