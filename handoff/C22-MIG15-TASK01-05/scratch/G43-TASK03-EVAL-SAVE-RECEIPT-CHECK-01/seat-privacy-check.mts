type SidePanelEvent={id:string;audienceOwnerIds?:readonly number[];[k:string]:any};
function eventsVisibleToOwner(events: readonly SidePanelEvent[], ownerId: number): SidePanelEvent[] {
      return events.filter(event => !event.audienceOwnerIds || event.audienceOwnerIds.includes(ownerId));
    }
function assert(v:boolean,m:string){if(!v)throw new Error(m)}
const events=[{"id":"truce-war-73-1_2","icon":"⚔","title":"Rozejm wygasł, wojna wraca: Owner 2","subtitle":"Bez pokoju stałego po końcu rozejmu (odmowa lub brak zgody)","kind":"enemy","turnCreated":73,"audienceOwnerIds":[1,2]},{"id":"truce-offer-receipt-expiry-offer-expiry-73","icon":"⚔","title":"Oferta offer-expiry-73: Owner 8 -> Owner 2","subtitle":"Wygasniecie w turze 73; stan relacji: wojna","kind":"diplo","turnCreated":73,"audienceOwnerIds":[2]},{"id":"truce-offer-receipt-refusal-offer-refusal-73","icon":"⚔","title":"Oferta offer-refusal-73: Owner 7 -> Owner 1","subtitle":"Odmowa w turze 73; stan relacji: wojna","kind":"diplo","turnCreated":73,"audienceOwnerIds":[1]}] as SidePanelEvent[];
let activeHumanOwnerId=1;
const seat1=eventsVisibleToOwner(events,activeHumanOwnerId);
assert(seat1.some(e=>e.id==='truce-offer-receipt-refusal-offer-refusal-73'),'seat 1 must see its refusal');
assert(!seat1.some(e=>e.id==='truce-offer-receipt-expiry-offer-expiry-73'),'seat 1 must not see seat 2 expiry');
activeHumanOwnerId=2;
const seat2=eventsVisibleToOwner(events,activeHumanOwnerId);
assert(seat2.some(e=>e.id==='truce-offer-receipt-expiry-offer-expiry-73'),'seat 2 must see its expiry');
assert(!seat2.some(e=>e.id==='truce-offer-receipt-refusal-offer-refusal-73'),'seat 2 must not see seat 1 refusal');
assert(seat2.some(e=>e.id==='truce-war-73-1_2'),'both involved seats see the war return');
assert(eventsVisibleToOwner(events,8).length===0,'non-party seat sees no saved transition cards');
console.log(JSON.stringify({ok:true,activeSeatSequence:[1,2],seat1ReceiptIds:seat1.map(e=>e.id),seat2ReceiptIds:seat2.map(e=>e.id),nonpartyCount:0}));
