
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
  const stamped: SaveGame = { ...s, wersja: SAVE_VERSION };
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
const payload={wersja:3,tura:73,units:[],cities:[],exploredByHuman:[],gracze:[],humanOwnerIds:[1],activeHumanOwnerId:1,diplomacyTransitionEvents:[{id:'truce-offer-receipt-refusal-red',icon:'⚔',title:'Offer',subtitle:'Refusal',kind:'diplo',turnCreated:73,audienceOwnerIds:[1]}]};
const before=deserializeGame(serializeGame(payload));
if(before.diplomacyTransitionEvents!==undefined)throw new Error('baseline unexpectedly persisted receipts');
console.log(JSON.stringify({red:true,baseline:'9941 pre-patch serializer',fieldAfterLoad:before.diplomacyTransitionEvents,baselinePin:{"file":"baseline HEAD:src/game/save.ts","bytes":57213,"sha256":"5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c"}}));
