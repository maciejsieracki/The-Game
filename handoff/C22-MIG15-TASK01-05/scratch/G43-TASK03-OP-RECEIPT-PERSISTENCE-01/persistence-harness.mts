
type SaveGame = any;
type RuntimeUnit = any;
type City = any;
const SAVE_VERSION = 3;
const ME = () => 1;
const Nakladka:any = { Las: 'las' };
const Ulepszenie:any = { Brak: 'brak' };
const isValidMapSnapshot = (_value:any) => false;
const normalizeAmbushField = (_value:any) => {};
const diplomacyRelations = new Map<string,any>();
const warEventLog:any[] = [];
let turn = 73;
function getDiploRelation(a:number,b:number) { return diplomacyRelations.get(a < b ? a+'_'+b : b+'_'+a) ?? {status:'wojna'}; }
function ownerDiploLabel(id:number) { return 'Owner '+id; }
function trimWarEventLog() { if (warEventLog.length > 200) warEventLog.length = 200; }
function refreshD1bHud() {}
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

function recordTruceOfferReceipt(
      inboxId: string,
      fromOwnerId: number,
      toOwnerId: number,
      cause: 'refusal' | 'expiry',
    ): void {
      if (!inboxId || !Number.isSafeInteger(fromOwnerId) || !Number.isSafeInteger(toOwnerId) || fromOwnerId === toOwnerId) return;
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
      });
      trimWarEventLog();
      refreshD1bHud();
    }

function diploPairKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}
function addWarReturnEvent(a:number,b:number) { if (a === ME() || b === ME()) {
            const other = a === ME() ? b : a;
            const evId = `truce-war-${turn}-${diploPairKey(a, b)}`;
            if (!warEventLog.some(e => e.id === evId)) {
              warEventLog.unshift({
                id: evId, icon: '⚔', title: 'Rozejm wygasł, wojna wraca: ' + ownerDiploLabel(other),
                subtitle: 'Bez pokoju stałego po końcu rozejmu (odmowa lub brak zgody)', kind: 'enemy', turnCreated: turn,
              });
              trimWarEventLog();
            }
          } }
function assert(ok:boolean,msg:string) { if (!ok) throw new Error(msg); }
const refusal = { cause:'refusal', id:'persist-refusal-73', from:7, to:1, turn:73 };
const expiry = { cause:'expiry', id:'persist-expiry-73', from:8, to:1, turn:73 };
recordTruceOfferReceipt(refusal.id, refusal.from, refusal.to, 'refusal');
recordTruceOfferReceipt(expiry.id, expiry.from, expiry.to, 'expiry');
addWarReturnEvent(1,9);
const returnWar = warEventLog.find(e=>e.id==='truce-war-73-1_9');
assert(returnWar!==undefined,'actual war-return branch did not emit event');
const eventIds = warEventLog.map(e=>e.id);
assert(eventIds.includes('truce-offer-receipt-refusal-persist-refusal-73'),'refusal receipt not created by actual writer');
assert(eventIds.includes('truce-offer-receipt-expiry-persist-expiry-73'),'expiry receipt not created by actual writer');
assert(eventIds.includes(returnWar.id),'war-return event absent');
const save:any = { wersja:3, tura:73, units:[], cities:[], exploredByHuman:[], gracze:[], humanOwnerIds:[0], activeHumanOwnerId:0, diploRelations:{'1_7':{status:'wojna'},'1_8':{status:'wojna'}}, meta:{diplomacyPairMeta:[['1_7',{truceEndOffer:undefined}],['1_8',{truceEndOffer:undefined}]]}, warEventLog };
const serialized = serializeGame(save);
await import('node:fs/promises').then(fs => fs.writeFile("C:\\Users\\Maciej Sieracki\\C22-Recovery\\migration-C22\\scratch\\G43-TASK03-OP-RECEIPT-PERSISTENCE-01\\roundtrip-save.json", serialized, 'utf8'));
const persistedText = await import('node:fs/promises').then(fs => fs.readFile("C:\\Users\\Maciej Sieracki\\C22-Recovery\\migration-C22\\scratch\\G43-TASK03-OP-RECEIPT-PERSISTENCE-01\\roundtrip-save.json", 'utf8'));
const loaded:any = deserializeGame(persistedText);
assert(persistedText.includes('truce-offer-receipt-refusal-persist-refusal-73'),'receipt absent from serialized bytes');
assert(persistedText.includes('truce-offer-receipt-expiry-persist-expiry-73'),'expiry absent from serialized bytes');
assert(persistedText.includes(returnWar.id),'war-return event absent from serialized bytes');
assert(loaded.meta.diplomacyPairMeta.length===2,'pair metadata did not persist');
const loadedEvents = (loaded as any).warEventLog;
assert(loadedEvents === undefined,'expected current reader to drop unsupported top-level warEventLog');
warEventLog.length = 0;
recordTruceOfferReceipt(refusal.id, refusal.from, refusal.to, 'refusal');
recordTruceOfferReceipt(expiry.id, expiry.from, expiry.to, 'expiry');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-refusal-persist-refusal-73').length===1,'refusal retry missing after load');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-expiry-persist-expiry-73').length===1,'expiry retry missing after load');
recordTruceOfferReceipt(refusal.id, refusal.from, refusal.to, 'refusal');
recordTruceOfferReceipt(expiry.id, expiry.from, expiry.to, 'expiry');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-refusal-persist-refusal-73').length===1,'writer failed in-memory dedupe after reload');
assert(warEventLog.filter(e=>e.id==='truce-offer-receipt-expiry-persist-expiry-73').length===1,'writer failed in-memory dedupe after reload');
// Negative lost-data case: deletion from stored JSON yields a successful load with no receipt state.
const negativeText = persistedText.replace(/,"warEventLog":[[^]*?](?=,|})/, '');
const negativeLoaded:any = deserializeGame(negativeText);
assert(negativeLoaded.warEventLog===undefined,'lost-data case unexpectedly restored receipt log');
console.log(JSON.stringify({ok:true,serializerWriteRead:'actual serializeGame -> scratch file -> actual deserializeGame',receiptEvents:eventIds,actualSnapshotBuilder:{includesWarEventLog:false,pin:{"file":"exact buildSaveGameSnapshot declaration","bytes":28052,"sha256":"387e8d535e50fed361b5299014e30b24220090d20ffdf1b6a2e50945bcfbe96d"}},actualWarReturnBranchPin:{"file":"exact war-return event branch","bytes":544,"sha256":"353afa59891af8782949099b23516a8015edb6b401b6526f9aebca9a9cee44f8"},loadResult:{warEventLog:loadedEvents??null,pairMetaCount:loaded.meta.diplomacyPairMeta.length},postLoadPersistence:'FAIL: actual save builder omits warEventLog and actual reader drops an injected top-level warEventLog',postLoadDedup:'PASS only within new in-memory log: after a post-load re-record, the actual writer suppresses a second call; the pre-save event ID itself was lost',negativeLostData:'PASS: removing warEventLog from stored bytes still loads and has no receipt log',sourcePins:[{"file":"gra/src/game/save.ts","bytes":57213,"sha256":"5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c"},{"file":"gra/src/main.ts","bytes":3120181,"sha256":"bfe79cbb55c7bb3d0ca7f2708be0b5c743c6f38fe842fc4038b8fe120dcb7998"},{"file":"gra/src/game/diplomacy-pn-engine.ts","bytes":23638,"sha256":"1bdb06d8fe2028fedc23c0ab0f70a9c807d020b3605d24fa8baaa14923a52b5c"}],declarationPins:[{"index":0,"file":"exact extracted declaration","bytes":164,"sha256":"6cc7e109ce78a7154d4a59df367d44da76f6a45530a1d7feb6cfa145dedb5f65"},{"index":1,"file":"exact extracted declaration","bytes":260,"sha256":"81c219181ad3b3cf91b0cd40570199e05548fb20266d0d3ad5dc9a0f55f077d5"},{"index":2,"file":"exact extracted declaration","bytes":3387,"sha256":"33f39cbe1e2f08e86a87e50d0c21650628ae3066f42ca2cf9f78af3c7e9693a7"},{"index":3,"file":"exact extracted declaration","bytes":159,"sha256":"bafa946204c1d4749c2a8dc7d2e55a1990d75ec47dbb2639ffbae57e8af5e6aa"},{"index":4,"file":"exact extracted declaration","bytes":6457,"sha256":"65e89e20d9ae070a0f51d6eccef2047f2916394ef352998a32c6098b29178225"},{"index":5,"file":"exact extracted declaration","bytes":895,"sha256":"69cfeb5e59a57b817ec2036849a4151a98b25ebdc9bc8038a40f39c65e4ab13b"},{"index":6,"file":"exact extracted declaration","bytes":99,"sha256":"8b56c2d09d4b1f12d6538acbd3e223831f554be5fb2154d9382fc396f7079440"}]},null,2));
