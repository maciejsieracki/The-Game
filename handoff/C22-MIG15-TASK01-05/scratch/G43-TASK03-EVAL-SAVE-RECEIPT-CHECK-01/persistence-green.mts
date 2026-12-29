
type SaveGame = any;
type RuntimeUnit = any;
type City = any;
type LedgerHistorySave = any;
type PersistedDiplomacyTransitionEvent = {id:string;icon:string;title:string;subtitle:string;kind:'enemy'|'diplo';turnCreated:number;audienceOwnerIds:number[]};
type SidePanelEvent = {id:string;icon:string;title:string;subtitle?:string;kind:'enemy'|'diplo'|'info'|'city'|'unit'|'science'|'culture';turnCreated?:number;audienceOwnerIds?:readonly number[];[k:string]:any};
const SAVE_VERSION = 3;
const MAX_PERSISTED_DIPLOMACY_TRANSITION_EVENTS = 8;
const Nakladka:any={Las:'las'}, Ulepszenie:any={Brak:'brak'};
const isValidMapSnapshot = (_v:any)=>false;
const normalizeAmbushField = (_v:any)=>{};
const isHuman=(id:number)=>id===1||id===2;
const ME=()=>1;
let turn=73;
const warEventLog:SidePanelEvent[]=[];
const diplomacyRelations = new Map<string,any>([['1_2',{status:'wojna'}],['1_7',{status:'wojna'}],['2_7',{status:'wojna'}]]);
const getDiploRelation=(a:number,b:number)=>diplomacyRelations.get(a<b?a+'_'+b:b+'_'+a)??{status:'wojna'};
const ownerDiploLabel=(id:number)=>'Owner '+id;
const trimWarEventLog=()=>{while(warEventLog.length>8)warEventLog.pop()};
const refreshD1bHud=()=>{};

function setAwareReplacer(_key: string, value: unknown): unknown {
  if (value instanceof Set) {
    return Array.from(value as Set<unknown>);
  }
  return value;
}

function readVersion(obj: unknown): number {
  if (obj !== null && typeof obj === 'object' && 'wersja' in obj) {
    const v = (obj as { wersja: unknown }).wersja;
    if (typeof v === 'number' && Number.isFinite(v)) {
      return v;
    }
  }
  return NaN;
}

function sanitizePersistedDiplomacyTransitionEvents(
  input: unknown,
  humanOwnerIds: unknown,
): PersistedDiplomacyTransitionEvent[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const humans = new Set(
    Array.isArray(humanOwnerIds)
      ? humanOwnerIds.filter((id): id is number => Number.isSafeInteger(id) && id >= 0)
      : [],
  );
  const seen = new Set<string>();
  const output: PersistedDiplomacyTransitionEvent[] = [];
  for (const raw of input) {
    if (output.length >= MAX_PERSISTED_DIPLOMACY_TRANSITION_EVENTS) break;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    const id = item.id;
    const validId = typeof id === 'string'
      && id.length <= 160
      && (/^truce-offer-receipt-(?:refusal|expiry)-[A-Za-z0-9._:-]{1,128}$/.test(id)
        || /^truce-war-[0-9]+-[0-9]+_[0-9]+$/.test(id));
    if (!validId || seen.has(id as string)) continue;
    if (typeof item.icon !== 'string' || item.icon.length > 12
        || typeof item.title !== 'string' || item.title.length > 240
        || typeof item.subtitle !== 'string' || item.subtitle.length > 480
        || (item.kind !== 'enemy' && item.kind !== 'diplo')
        || !Number.isSafeInteger(item.turnCreated) || (item.turnCreated as number) < 0) continue;
    if (!Array.isArray(item.audienceOwnerIds)) continue;
    const audience = [...new Set(item.audienceOwnerIds.filter(
      (id): id is number => Number.isSafeInteger(id) && id >= 0 && humans.has(id),
    ))].slice(0, 2);
    if (audience.length === 0) continue;
    seen.add(id as string);
    output.push({
      id: id as string,
      icon: item.icon,
      title: item.title,
      subtitle: item.subtitle,
      kind: item.kind,
      turnCreated: item.turnCreated as number,
      audienceOwnerIds: audience,
    });
  }
  return output;
}

function migrateLegacyFarmsOnForestInSave(g: SaveGame): number {
  const FARMA = 'farma';
  const touched = new Set<string>();
  const snap = g.mapSnapshot;
  /** Klucze "q,r" heksów z nakładką Las — jedyne źródło wiedzy o lesie w zapisie. */
  const forestHexKeys = new Set<string>();

  if (snap && Array.isArray(snap.dict)) {
    const dict = snap.dict;
    const lasIdx = dict.indexOf(Nakladka.Las);
    const farmaIdx = dict.indexOf(FARMA);
    const forestRows = new Set<number>();
    if (lasIdx >= 0) {
      for (let i = 0; i < snap.n; i++) {
        if (snap.nakladkaIdx[i] === lasIdx) {
          forestRows.add(i);
          forestHexKeys.add(`${snap.q[i]},${snap.r[i]}`);
        }
      }
    }
    if (farmaIdx >= 0 && forestRows.size > 0) {
      let brakIdx = dict.indexOf(Ulepszenie.Brak);
      if (brakIdx < 0) { brakIdx = dict.length; dict.push(Ulepszenie.Brak); }
      const markTouched = (row: number): void => {
        touched.add(`${snap.q[row]},${snap.r[row]}`);
      };

      // (1a) kolumna gęsta `ulepszenieIdx` — legacy pojedyncze pole heksa.
      for (const row of forestRows) {
        if (snap.ulepszenieIdx[row] === farmaIdx) {
          snap.ulepszenieIdx[row] = brakIdx;
          markTouched(row);
        }
      }
      // (1b) kolumna rzadka `ulepszenia` — lista warstw; pusta lista znika z kolumny.
      const keepHexIdx: number[] = [];
      const keepVal: number[][] = [];
      for (let k = 0; k < snap.ulepszenia.hexIdx.length; k++) {
        const row = snap.ulepszenia.hexIdx[k]!;
        let val = snap.ulepszenia.val[k]!;
        if (forestRows.has(row) && val.includes(farmaIdx)) {
          val = val.filter(d => d !== farmaIdx);
          markTouched(row);
        }
        if (val.length > 0) { keepHexIdx.push(row); keepVal.push(val); }
      }
      snap.ulepszenia.hexIdx = keepHexIdx;
      snap.ulepszenia.val = keepVal;
      // (1c) kolumna rzadka `improvementKey` — „ostatnia warstwa" heksa.
      const keepKeyIdx: number[] = [];
      const keepKeyVal: number[] = [];
      for (let k = 0; k < snap.improvementKey.hexIdx.length; k++) {
        const row = snap.improvementKey.hexIdx[k]!;
        const val = snap.improvementKey.val[k]!;
        if (forestRows.has(row) && val === farmaIdx) { markTouched(row); continue; }
        keepKeyIdx.push(row);
        keepKeyVal.push(val);
      }
      snap.improvementKey.hexIdx = keepKeyIdx;
      snap.improvementKey.val = keepKeyVal;
    }
  }

  // (2) rejestr warstw gracza w `meta.placedImprovements`.
  const meta = g.meta as { placedImprovements?: unknown } | undefined;
  const entries = meta?.placedImprovements;
  if (forestHexKeys.size > 0 && Array.isArray(entries)) {
    const out: unknown[] = [];
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length < 2) { out.push(entry); continue; }
      const hexKey = String(entry[0]);
      if (!forestHexKeys.has(hexKey)) { out.push(entry); continue; }
      const raw = entry[1];
      const layers = (Array.isArray(raw) ? raw : [raw]).map(v => String(v));
      const kept = layers.filter(k => k !== FARMA);
      if (kept.length === layers.length) { out.push(entry); continue; }
      touched.add(hexKey);
      if (kept.length > 0) out.push([hexKey, kept]);
    }
    (meta as { placedImprovements?: unknown }).placedImprovements = out;
  }

  return touched.size;
}

function serializeGame(s: SaveGame): string {
  const stamped: SaveGame = {
    ...s,
    wersja: SAVE_VERSION,
    diplomacyTransitionEvents: sanitizePersistedDiplomacyTransitionEvents(
      s.diplomacyTransitionEvents,
      s.humanOwnerIds,
    ),
  };
  return JSON.stringify(stamped, setAwareReplacer);
}

function deserializeGame(json: string): SaveGame {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (e) {
    throw new Error('deserializeGame: niepoprawny JSON (' + String(e) + ')');
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('deserializeGame: oczekiwano obiektu zapisu');
  }

  const ver = readVersion(parsed);
  if (Number.isNaN(ver)) {
    throw new Error('deserializeGame: brak lub niepoprawne pole wersja');
  }
  // R-HOTSEAT-ETAP7-SAVELOAD-Q1 (ABC-4): próg TWARDY `< 3`, celowo NIE
  // generyczne `< SAVE_VERSION` — v3 jest jednorazowym cięciem nakazanym przez
  // właściciela (bez migracji v2->v3), nie precedensem "każdy stary zapis
  // zawsze odrzucony". Przyszłe pola opcjonalne nadal mogą być dodawane bez
  // bumpu SAVE_VERSION (patrz komentarz przy polu `tradeRoutes` niżej) — ten
  // strażnik dotyczy WYŁĄCZNIE granicy 2->3 (`gracz`/`explored` ->
  // `gracze`/`exploredByHuman`/`humanOwnerIds`/`activeHumanOwnerId`).
  // Musi wyprzedzić destrukturyzację niżej: bez tego strażnika `saved.gracze`
  // byłoby `undefined` dla zapisu v2, a pętla po nim dałaby cicho zero
  // graczy zamiast czytelnego błędu (dokładnie zachowanie zakazane ABC-4).
  if (ver < 3) {
    throw new IncompatibleSaveFormatError(ver);
  }
  if (ver > SAVE_VERSION) {
    throw new Error(
      'deserializeGame: wersja zapisu ' + ver +
      ' jest nowsza niz obslugiwana ' + SAVE_VERSION,
    );
  }

  // Defensive normalization: guarantee the array-shaped fields are arrays so
  // downstream code never crashes on a malformed but version-valid payload.
  const obj = parsed as Partial<SaveGame> & { wersja: number };
  const obj2 = parsed as any;
  // R-WEB-ARMY-AMBUSH-ACTION-CORE-Q1: pole `ambush` inne niż `true` (śmieci, `null`) = brak zasadzki.
  // Normalizacja na ścieżce WCZYTANIA (deserializeGame jest wejściem wszystkich ścieżek wczytania).
  if (Array.isArray(obj.units)) {
    for (const u of obj.units) {
      if (u !== null && typeof u === 'object') normalizeAmbushField(u as { ambush?: unknown });
    }
  }
  const save: SaveGame = {
    wersja: ver,
    tura: typeof obj.tura === 'number' ? obj.tura : 1,
    wzrostLudnosciPaceV85: obj2.wzrostLudnosciPaceV85 === 'wolny'
      || obj2.wzrostLudnosciPaceV85 === 'normalny'
      || obj2.wzrostLudnosciPaceV85 === 'wysoki'
      ? obj2.wzrostLudnosciPaceV85
      : undefined,
    seed: typeof obj.seed === 'number' ? obj.seed : undefined,
    units: Array.isArray(obj.units) ? (obj.units as RuntimeUnit[]) : [],
    cities: Array.isArray(obj.cities) ? (obj.cities as City[]) : [],
    exploredByHuman: Array.isArray(obj2.exploredByHuman) ? obj2.exploredByHuman : [],
    gracze: Array.isArray(obj2.gracze) ? obj2.gracze : [],
    humanOwnerIds: Array.isArray(obj2.humanOwnerIds) ? obj2.humanOwnerIds : [0],
    activeHumanOwnerId: typeof obj2.activeHumanOwnerId === 'number' ? obj2.activeHumanOwnerId : 0,
    // R-WEB-HOTSEAT-LOAD-MIDROUND-SEATS-FINISHED-RESET-FIX-Q1: opcjonalne; walidacja przy wczytaniu.
    hotSeatFinishedOwnerIds: Array.isArray(obj2.hotSeatFinishedOwnerIds) ? obj2.hotSeatFinishedOwnerIds : undefined,
    cityProd:       obj2.cityProd,
    cityBuilt:      obj2.cityBuilt,
    aiResearchDone: Array.isArray(obj2.aiResearchDone) ? obj2.aiResearchDone : undefined,
    diploRelations: obj2.diploRelations,
    sharedWarGranted: Array.isArray(obj2.sharedWarGranted) ? obj2.sharedWarGranted : undefined,
    sharedEnemyWarSince: (obj2.sharedEnemyWarSince && typeof obj2.sharedEnemyWarSince === "object" && !Array.isArray(obj2.sharedEnemyWarSince)) ? obj2.sharedEnemyWarSince : undefined,
    sharedWarOfferLastTurn: (obj2.sharedWarOfferLastTurn && typeof obj2.sharedWarOfferLastTurn === "object" && !Array.isArray(obj2.sharedWarOfferLastTurn)) ? obj2.sharedWarOfferLastTurn : undefined,
    sharedWarMemory: (obj2.sharedWarMemory && typeof obj2.sharedWarMemory === "object" && !Array.isArray(obj2.sharedWarMemory)) ? obj2.sharedWarMemory : undefined,
    diploCoalition: (obj2.diploCoalition && typeof obj2.diploCoalition === "object" && !Array.isArray(obj2.diploCoalition)) ? obj2.diploCoalition : undefined,
    autoMarch: obj2.autoMarch,
    plannedMarches: obj2.plannedMarches,
    recruitFollowGeneralDefault: typeof obj2.recruitFollowGeneralDefault === 'boolean'
      ? obj2.recruitFollowGeneralDefault : undefined,
    recruitGeneralId: typeof obj2.recruitGeneralId === 'string' && obj2.recruitGeneralId.length > 0
      ? obj2.recruitGeneralId : undefined,
    recruitGeneralNoticeShown: obj2.recruitGeneralNoticeShown === true ? true : undefined,
    rallyPoints: obj2.rallyPoints,
    tradeRoutes: Array.isArray(obj2.tradeRoutes) ? obj2.tradeRoutes : undefined,
    // R-WEB-SAVE-LOAD-LEDGER-HISTORY-LOST-AFTER-LOAD-Q1: deserializeGame buduje obiekt z jawnej listy pól;
    // bez tej linii dziennik „Skąd zapasy” (resourceLedgerHistory) ginie przy KAŻDYM wczytaniu z magazynu
    // (loadFromLocal -> deserializeGame), choć jest w zapisie. Stary zapis bez pola = undefined = pusty dziennik.
    resourceLedgerHistory: Array.isArray(obj2.resourceLedgerHistory) ? obj2.resourceLedgerHistory : undefined,
    diplomacyTransitionEvents: sanitizePersistedDiplomacyTransitionEvents(
      obj2.diplomacyTransitionEvents,
      Array.isArray(obj2.humanOwnerIds) ? obj2.humanOwnerIds : [0],
    ),
    meta: obj.meta,
    mapQuality: obj2.mapQuality,
    renderQuality: obj2.renderQuality,
    mapDetailQuality: obj2.mapDetailQuality,
    worldDetail: obj2.worldDetail === 'low' || obj2.worldDetail === 'high' ? obj2.worldDetail : 'medium',
    // Stary zapis (sprzed tej naprawy) nie ma tego pola -- undefined tutaj
    // jest SYGNAŁEM dla loadMapForSave, żeby wrócić do regeneracji z seed
    // (wsteczna kompatybilność). Malformowany snapshot traktujemy tak samo
    // jak brak -- isValidMapSnapshot go odrzuca zamiast wywalać się dalej
    // na czytaniu np. hexes.
    mapSnapshot: isValidMapSnapshot(obj2.mapSnapshot) ? obj2.mapSnapshot : undefined,
  };
  // R-ULEPSZENIA-FARMA-LESIE-USUN-ISTNIEJACE-Q1: migracja stanu przy WCZYTANIU —
  // farmy postawione wg uchylonej reguły z 2026-07-21 znikają z heksów z lasem,
  // zanim ładunek zapisu dotrze do silnika. Normalizacja ładunku, jak defensywne
  // porządkowanie pól wyżej — nadal bez I/O i bez efektów poza `save`.
  // Jedyne wejście na WSZYSTKICH ścieżkach wczytania (localStorage/IndexedDB przez
  // loadFromLocal, plik autozapisu przez fsa-autosave.ts::loadFsaAutosaveFile).
  migrateLegacyFarmsOnForestInSave(save);
  return save;
}
function recordTruceOfferReceipt(
      inboxId: string,
      fromOwnerId: number,
      toOwnerId: number,
      cause: 'refusal' | 'expiry',
    ): void {
      if (!inboxId || !Number.isSafeInteger(fromOwnerId) || !Number.isSafeInteger(toOwnerId)
          || fromOwnerId === toOwnerId || (!isHuman(fromOwnerId) && !isHuman(toOwnerId))) return;
      const eventId = `truce-offer-receipt-${cause}-${inboxId}`;
      if (warEventLog.some(event => event.id === eventId)) return;
      const relation = getDiploRelation(fromOwnerId, toOwnerId);
      warEventLog.unshift({
        id: eventId,
        icon: '\u2694',
        title: `Oferta ${inboxId}: ${ownerDiploLabel(fromOwnerId)} -> ${ownerDiploLabel(toOwnerId)}`,
        subtitle: `${cause === 'refusal' ? 'Odmowa' : 'Wygasniecie'} w turze ${turn}; stan relacji: ${relation.status}`,
        kind: 'diplo',
        turnCreated: turn,
        audienceOwnerIds: [fromOwnerId, toOwnerId].filter(ownerId => isHuman(ownerId)),
      });
      trimWarEventLog();
      refreshD1bHud();
    }

function isPersistedDiplomacyTransitionEventId(id: string): boolean {
      return id.startsWith('truce-offer-receipt-refusal-')
        || id.startsWith('truce-offer-receipt-expiry-')
        || id.startsWith('truce-war-');
    }

function diplomacyTransitionEventsForSave(
      events: readonly SidePanelEvent[],
      humanOwnerIds: readonly number[],
    ): PersistedDiplomacyTransitionEvent[] {
      const humanSet = new Set(humanOwnerIds);
      return events
        .filter(event => isPersistedDiplomacyTransitionEventId(event.id)
          && Array.isArray(event.audienceOwnerIds)
          && event.audienceOwnerIds.some(ownerId => humanSet.has(ownerId)))
        .slice(0, MAX_PERSISTED_DIPLOMACY_TRANSITION_EVENTS)
        .map(event => ({
          id: event.id,
          icon: event.icon,
          title: event.title,
          subtitle: event.subtitle ?? '',
          kind: event.kind === 'enemy' ? 'enemy' as const : 'diplo' as const,
          turnCreated: Number.isSafeInteger(event.turnCreated) && (event.turnCreated as number) >= 0
            ? event.turnCreated as number : turn,
          audienceOwnerIds: [...new Set((event.audienceOwnerIds ?? []).filter(ownerId => humanSet.has(ownerId)))].slice(0, 2),
        }));
    }

function restoreDiplomacyTransitionEvents(
      events: SidePanelEvent[],
      savedEvents: unknown,
      humanOwnerIds: readonly number[],
    ): void {
      for (let i = events.length - 1; i >= 0; i--) {
        if (isPersistedDiplomacyTransitionEventId(events[i]!.id)) events.splice(i, 1);
      }
      if (!Array.isArray(savedEvents)) return;
      const humanSet = new Set(humanOwnerIds);
      const seen = new Set<string>();
      const restored: SidePanelEvent[] = [];
      for (const raw of savedEvents) {
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
        const event = raw as Partial<PersistedDiplomacyTransitionEvent>;
        if (typeof event.id !== 'string' || !isPersistedDiplomacyTransitionEventId(event.id)
            || seen.has(event.id) || typeof event.icon !== 'string' || typeof event.title !== 'string'
            || typeof event.subtitle !== 'string' || (event.kind !== 'enemy' && event.kind !== 'diplo')
            || !Number.isSafeInteger(event.turnCreated) || !Array.isArray(event.audienceOwnerIds)) continue;
        const audienceOwnerIds = [...new Set(event.audienceOwnerIds.filter(
          (ownerId): ownerId is number => Number.isSafeInteger(ownerId) && humanSet.has(ownerId),
        ))].slice(0, 2);
        if (!audienceOwnerIds.length) continue;
        seen.add(event.id);
        restored.push({
          id: event.id,
          icon: event.icon,
          title: event.title,
          subtitle: event.subtitle,
          kind: event.kind,
          turnCreated: event.turnCreated as number,
          audienceOwnerIds,
        });
        if (restored.length >= MAX_PERSISTED_DIPLOMACY_TRANSITION_EVENTS) break;
      }
      events.unshift(...restored);
      while (events.length > MAX_PERSISTED_DIPLOMACY_TRANSITION_EVENTS) events.pop();
    }

function dismissPersistedDiplomacyTransitionEvent(events: SidePanelEvent[], id: string): boolean {
      if (!isPersistedDiplomacyTransitionEventId(id)) return false;
      const idx = events.findIndex(event => event.id === id);
      if (idx >= 0) events.splice(idx, 1);
      return true;
    }

function eventsVisibleToOwner(events: readonly SidePanelEvent[], ownerId: number): SidePanelEvent[] {
      return events.filter(event => !event.audienceOwnerIds || event.audienceOwnerIds.includes(ownerId));
    }

function diploPairKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}
function addWarReturnEvent(a:number,b:number){if (a === ME() || b === ME()) {
            const other = a === ME() ? b : a;
            const evId = `truce-war-${turn}-${diploPairKey(a, b)}`;
            if (!warEventLog.some(e => e.id === evId)) {
              warEventLog.unshift({
                id: evId, icon: '⚔', title: 'Rozejm wygasł, wojna wraca: ' + ownerDiploLabel(other),
                subtitle: 'Bez pokoju stałego po końcu rozejmu (odmowa lub brak zgody)', kind: 'enemy', turnCreated: turn,
                audienceOwnerIds: [a, b].filter(ownerId => isHuman(ownerId)),
              });
              trimWarEventLog();
            }
          }}
function assert(ok:boolean,msg:string){if(!ok)throw new Error(msg)}
const base={wersja:3,tura:73,units:[],cities:[],exploredByHuman:[],gracze:[],humanOwnerIds:[1,2],activeHumanOwnerId:1,meta:{label:'test'}};
warEventLog.length=0;
recordTruceOfferReceipt('offer-refusal-73',7,1,'refusal');
recordTruceOfferReceipt('offer-expiry-73',8,2,'expiry');
recordTruceOfferReceipt('third-party-only',7,8,'expiry');
addWarReturnEvent(1,2);
warEventLog.unshift({id:'transient-hud-73',icon:'i',title:'Transient',subtitle:'transient',kind:'info',turnCreated:73});
assert(warEventLog.length===4,'third-party receipt was emitted or event count wrong');
let selected=diplomacyTransitionEventsForSave(warEventLog,base.humanOwnerIds);
assert(selected.length===3,'transient/unauthorized event leaked into durable channel');
assert(selected.every(e=>Object.keys(e).sort().join(',')==='audienceOwnerIds,icon,id,kind,subtitle,title,turnCreated'),'transient UI fields persisted');
assert(eventsVisibleToOwner(warEventLog,1).every(e=>!e.audienceOwnerIds||e.audienceOwnerIds.includes(1)),'owner 1 visibility leaked');
assert(eventsVisibleToOwner(warEventLog,2).every(e=>!e.audienceOwnerIds||e.audienceOwnerIds.includes(2)),'owner 2 visibility leaked');
assert(eventsVisibleToOwner(warEventLog,8).every(e=>!e.audienceOwnerIds),'nonparty visibility leaked');
let serialized=serializeGame({...base,diplomacyTransitionEvents:selected});
await import('node:fs/promises').then(fs=>fs.writeFile("C:\\Users\\Maciej Sieracki\\C22-Recovery\\migration-C22\\scratch\\G43-TASK03-EVAL-SAVE-RECEIPT-CHECK-01\\roundtrip-save.json",serialized,'utf8'));
let loaded=deserializeGame(await import('node:fs/promises').then(fs=>fs.readFile("C:\\Users\\Maciej Sieracki\\C22-Recovery\\migration-C22\\scratch\\G43-TASK03-EVAL-SAVE-RECEIPT-CHECK-01\\roundtrip-save.json",'utf8')));
assert(loaded.diplomacyTransitionEvents?.length===3,'saved receipts did not survive load');
warEventLog.length=0;
restoreDiplomacyTransitionEvents(warEventLog,loaded.diplomacyTransitionEvents,loaded.humanOwnerIds);
assert(warEventLog.length===3,'restore count mismatch');
restoreDiplomacyTransitionEvents(warEventLog,loaded.diplomacyTransitionEvents,loaded.humanOwnerIds);
assert(warEventLog.length===3,'repeated restore duplicated records');
recordTruceOfferReceipt('offer-refusal-73',7,1,'refusal');
recordTruceOfferReceipt('offer-expiry-73',8,2,'expiry');
addWarReturnEvent(1,2);
assert(warEventLog.filter(e=>e.id.startsWith('truce-offer-receipt-')).length===2,'transition writer duplicated saved receipt IDs');
assert(warEventLog.filter(e=>e.id==='truce-war-73-1_2').length===1,'war-return branch duplicated after load');
serialized=serializeGame({...base,diplomacyTransitionEvents:diplomacyTransitionEventsForSave(warEventLog,base.humanOwnerIds)});
loaded=deserializeGame(serialized);
warEventLog.length=0; restoreDiplomacyTransitionEvents(warEventLog,loaded.diplomacyTransitionEvents,loaded.humanOwnerIds);
assert(warEventLog.length===3,'second save/load duplicated or lost records');
assert(dismissPersistedDiplomacyTransitionEvent(warEventLog,'truce-offer-receipt-refusal-offer-refusal-73'),'receipt dismiss failed');
assert(dismissPersistedDiplomacyTransitionEvent(warEventLog,'truce-war-73-1_2'),'war-return dismiss failed');
const afterDismiss=diplomacyTransitionEventsForSave(warEventLog,base.humanOwnerIds);
assert(afterDismiss.length===1 && afterDismiss[0].id==='truce-offer-receipt-expiry-offer-expiry-73','dismissed records re-entered save');
const dismissedLoad=deserializeGame(serializeGame({...base,diplomacyTransitionEvents:afterDismiss}));
warEventLog.length=0; restoreDiplomacyTransitionEvents(warEventLog,dismissedLoad.diplomacyTransitionEvents,dismissedLoad.humanOwnerIds);
assert(warEventLog.length===1 && warEventLog[0].id==='truce-offer-receipt-expiry-offer-expiry-73','dismiss did not survive save/load');
const many=Array.from({length:10},(_,i)=>({id:'truce-offer-receipt-expiry-bound-'+i,icon:'⚔',title:'Offer '+i,subtitle:'Expiry',kind:'diplo',turnCreated:70+i,audienceOwnerIds:[1]}));
assert(deserializeGame(serializeGame({...base,diplomacyTransitionEvents:many})).diplomacyTransitionEvents?.length===8,'record bound not applied');
const malformed=deserializeGame(JSON.stringify({...base,diplomacyTransitionEvents:[{id:'bad',icon:'x',title:'bad',subtitle:'bad',kind:'info',turnCreated:73,audienceOwnerIds:[1]},null,{id:'truce-offer-receipt-expiry-foreign',icon:'⚔',title:'foreign',subtitle:'Expiry',kind:'diplo',turnCreated:73,audienceOwnerIds:[7,8]}]}));
assert(malformed.diplomacyTransitionEvents?.length===0,'malformed/unauthorized records were accepted');
const wrongType=deserializeGame(JSON.stringify({...base,diplomacyTransitionEvents:'bad'}));
assert(wrongType.diplomacyTransitionEvents===undefined,'wrong-type field fabricated a receipt list');
const legacy=deserializeGame(JSON.stringify({...base}));
assert(legacy.diplomacyTransitionEvents===undefined,'legacy save fabricated transition history');
warEventLog.push({id:'truce-offer-receipt-expiry-stale',icon:'⚔',title:'stale',subtitle:'x',kind:'diplo',turnCreated:1,audienceOwnerIds:[1]});
restoreDiplomacyTransitionEvents(warEventLog,legacy.diplomacyTransitionEvents,legacy.humanOwnerIds);
assert(warEventLog.every(e=>!isPersistedDiplomacyTransitionEventId(e.id)),'legacy restore kept stale/fabricated transition event');
console.log(JSON.stringify({ok:true,green:['refusal/expiry/war-return write-read','repeat save/load no duplicates','legacy omission no fabricated history','malformed and unauthorized records rejected','max eight records','party-only visibility','durable dismissal'],wiringPins:[{"file":"exact buildSaveGameSnapshot declaration","bytes":28160,"sha256":"e6cb9b9845332f204e7f83f38d5ff4df1d997c6186565cdf4bebf25456f2428e"},{"file":"exact restoreGameFromSave declaration","bytes":90030,"sha256":"383dd4775045baf83b465f55492d3560262a8ace8ef7ab32417e86d24b365e6b"},{"file":"exact collectTurnEventsUncached declaration","bytes":5070,"sha256":"c3b186310a1c0e5274355b5568afb842a22c7323313d18d091e58a0a24ea04b5"},{"file":"exact handleSidePanelEventDismiss declaration","bytes":3849,"sha256":"ffcc115270c939c30e8947bdbbea81c70ea248008bcb1d4fb681b9bdeb44699c"}],redBaselinePin:{"file":"baseline HEAD:src/game/save.ts","bytes":57213,"sha256":"5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c"},saveSourcePin:{"file":"gra/src/game/save.ts","bytes":59956,"sha256":"0339cdcef3942035bfcb16e0bd05ea9aba5ca01f00726416e12c3e38979669ac"},mainSourcePins:[{"file":"gra/src/main.ts","bytes":3124483,"sha256":"8aabd08ecc91c6aec200ea18e9e299c5fe89865fd2acc14d674d21686c3f91bf"},{"file":"gra/src/game/diplomacy-pn-engine.ts","bytes":23638,"sha256":"1bdb06d8fe2028fedc23c0ab0f70a9c807d020b3605d24fa8baaa14923a52b5c"}]},null,2));
