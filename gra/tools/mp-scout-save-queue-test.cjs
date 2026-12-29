'use strict';

// TASK09 bounded regression: real save serialization plus the current main.ts
// recruitment completion gate and its production/manpower helpers. No browser,
// UI callback, campaign, or product source mutation is involved.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const MAIN = path.join(GRA, 'src', 'main.ts');
const mainSource = fs.readFileSync(MAIN, 'utf8');
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-scout-save-queue-'));
let pass = 0;
function check(label, condition, detail) {
  assert.ok(condition, `${label}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`);
  pass++;
}

try {
  const entry = path.join(tmp, 'entry.ts');
  const bundle = path.join(tmp, 'bundle.cjs');
  fs.writeFileSync(entry, [
    `export { serializeGame, deserializeGame } from ${JSON.stringify(path.join(GRA, 'src/game/save.ts'))};`,
    `export { empireManpowerLedger, unitManpowerCostForType } from ${JSON.stringify(path.join(GRA, 'src/game/manpower.ts'))};`,
    `export { advanceRecruitmentGated } from ${JSON.stringify(path.join(GRA, 'src/game/production.ts'))};`,
  ].join('\n'));
  esbuild.buildSync({ entryPoints: [entry], outfile: bundle, bundle: true, platform: 'node', format: 'cjs', target: 'node20', logLevel: 'silent' });
  const H = require(bundle);

  const ledgerStart = mainSource.indexOf('function manpowerLedgerForOwner(ownerId: number) {');
  const ledgerEnd = mainSource.indexOf('\n    /** Free grants may create a new reservation', ledgerStart);
  assert.ok(ledgerStart >= 0 && ledgerEnd > ledgerStart, 'current main.ts owner-ledger helper anchor');
  const ledgerCode = esbuild.transformSync(mainSource.slice(ledgerStart, ledgerEnd), { loader: 'ts', target: 'es2022' }).code;

  const gateStart = mainSource.indexOf('const recMpLedger = manpowerLedgerForOwner(city.ownerId);');
  const gateEndAnchor = 'prodFinal = recResult.prod;';
  const gateEnd = mainSource.indexOf(gateEndAnchor, gateStart) + gateEndAnchor.length;
  assert.ok(gateStart >= 0 && gateEnd > gateStart, 'current main.ts turn completion gate anchors');
  const gateCode = esbuild.transformSync(mainSource.slice(gateStart, gateEnd), { loader: 'ts', target: 'es2022' }).code;

  function fixture() {
    const city = { id: 'city-scout', ownerId: 0, population: 10, manpower: 0 };
    const units = Array.from({ length: 11 }, (_, i) => ({
      id: `living-${i}`, ownerId: 0, typeId: 'Wojownik', hp: 100, hpMax: 100,
    }));
    const prod = {
      kolejka: [{ kind: 'budynek', id: 'Dom', nazwa: 'Dom', koszt: 100 }],
      postep: 42,
      rekrutacja: [
        { kind: 'jednostka', id: 'Zwiadowca', nazwa: 'Zwiadowca', koszt: 50, manpowerCostPaid: 0, postep: 7 },
        { kind: 'jednostka', id: 'Wojownik', nazwa: 'Wojownik', koszt: 50, manpowerCostPaid: 1000, postep: 11 },
      ],
    };
    const cities = [city];
    const cityProd = new Map([[city.id, prod]]);
    const makeLedger = new Function(
      'cities', 'units', 'cityProd', 'empireEpochForOwner', 'civManpowerMultsForOwner', 'empireManpowerLedger',
      `${ledgerCode}; return manpowerLedgerForOwner;`,
    )(cities, units, cityProd, () => 1, () => ({ maxMult: 1, costMult: 1 }), H.empireManpowerLedger);
    return { city, cities, units, prod, cityProd, makeLedger };
  }

  function completeOne(state) {
    const result = new Function(
      'city', 'cities', 'prodFinal', 'recStackFree', 'recMaxPerTurn', 'isCityUnderSiege',
      'manpowerLedgerForOwner', 'advanceRecruitmentGated', 'empireEpochForOwner',
      'recMpMults', 'unitManpowerCostForType',
      `${gateCode}; return recResult;`,
    )(
      state.city, state.cities, state.cityProd.get(state.city.id), 10, 1, () => false,
      state.makeLedger, H.advanceRecruitmentGated, () => 1,
      { maxMult: 1, costMult: 1 }, H.unitManpowerCostForType,
    );
    state.cityProd.set(state.city.id, result.prod);
    state.prod = result.prod;
    return result;
  }

  function saveRoundTrip(state) {
    const save = {
      wersja: 3,
      tura: 19,
      units: state.units,
      cities: state.cities,
      exploredByHuman: [],
      gracze: [],
      humanOwnerIds: [0],
      activeHumanOwnerId: 0,
      cityProd: Object.fromEntries(state.cityProd),
    };
    return H.deserializeGame(H.serializeGame(save));
  }

  function resume(saved) {
    const state = fixture();
    state.city = saved.cities.find(city => city.id === 'city-scout');
    state.cities[0] = state.city;
    state.units.splice(0, state.units.length, ...saved.units);
    state.prod = saved.cityProd['city-scout'];
    state.cityProd.set(state.city.id, state.prod);
    return state;
  }

  const uninterrupted = fixture();
  const initialLedger = uninterrupted.makeLedger(0);
  check('fixture uses the real zero-cost Scout and positive-cost control',
    H.unitManpowerCostForType('Zwiadowca', 1, 1, 1) === 0
      && H.unitManpowerCostForType('Wojownik', 1, 1, 1) === 1000);
  check('owner is over cap before turn completion',
    initialLedger.maximum === 10000 && initialLedger.occupiedLiving === 11000 && initialLedger.overLimit > 0,
    initialLedger);
  check('queued paid orders are recorded distinctly',
    initialLedger.reservedOrders === 1000
      && uninterrupted.prod.rekrutacja[0].manpowerCostPaid === 0
      && uninterrupted.prod.rekrutacja[1].manpowerCostPaid === 1000,
    initialLedger);

  const saved = saveRoundTrip(uninterrupted);
  const resumed = resume(saved);
  const savedQueue = resumed.prod.rekrutacja;
  check('serialize/deserialize keeps Scout zero reservation, queue progress, paid suffix, and Work progress',
    savedQueue.length === 2
      && savedQueue[0].id === 'Zwiadowca' && savedQueue[0].manpowerCostPaid === 0 && savedQueue[0].postep === 7
      && savedQueue[1].id === 'Wojownik' && savedQueue[1].manpowerCostPaid === 1000 && savedQueue[1].postep === 11
      && resumed.prod.postep === 42 && resumed.prod.kolejka[0].id === 'Dom');

  const preSaveResult = completeOne(uninterrupted);
  const postSaveResult = completeOne(resumed);
  check('ordinary current-main gate completes the zero-MP FIFO prefix while owner remains over cap',
    preSaveResult.completed.length === 1 && preSaveResult.completed[0].id === 'Zwiadowca'
      && postSaveResult.completed.length === 1 && postSaveResult.completed[0].id === 'Zwiadowca');
  check('positive-cost paid suffix remains queued with its progress after completion and reload',
    uninterrupted.prod.rekrutacja.length === 1 && uninterrupted.prod.rekrutacja[0].id === 'Wojownik'
      && uninterrupted.prod.rekrutacja[0].postep === 11
      && resumed.prod.rekrutacja.length === 1 && resumed.prod.rekrutacja[0].id === 'Wojownik'
      && resumed.prod.rekrutacja[0].postep === 11);
  check('save/reload and uninterrupted completion produce the same queue and independent Work state',
    JSON.stringify(resumed.prod) === JSON.stringify(uninterrupted.prod)
      && resumed.prod.postep === 42 && resumed.prod.kolejka[0].id === 'Dom');

  const result = {
    test: 'TASK09 zero-MP Scout save/queue completion bounded regression',
    assertions: pass,
    currentMainSha256: sha256(mainSource),
    extractedGateSha256: sha256(mainSource.slice(gateStart, gateEnd)),
    save: 'real serializeGame/deserializeGame round trip',
    completion: 'exact current main.ts end-turn gate and real advanceRecruitmentGated helper',
    fixture: {
      manpowerMaximum: initialLedger.maximum,
      livingManpower: initialLedger.occupiedLiving,
      overLimit: initialLedger.overLimit,
      paidReservations: initialLedger.reservedOrders,
      queued: ['Zwiadowca:paid=0:progress=7', 'Wojownik:paid=1000:progress=11'],
      completed: preSaveResult.completed.map(item => item.id),
      remaining: uninterrupted.prod.rekrutacja.map(item => item.id),
    },
    limitations: 'Synthetic Node fixture. Does not launch UI/browser, exercise City/Army rendered rows, execute the entire turn loop, or observe live unit spawn/map placement.',
  };
  console.log(JSON.stringify(result, null, 2));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
