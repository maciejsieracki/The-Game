// R-CLAUDE-DATA-REPIN-BUDYNKI-B-20261221: wektory z URUCHOMIONEGO weba (pin 07d2fbd72) dla warstw obrony miasta
// i kolejnosci murow: cityWallDefenseBonusPercent (city-defense.ts), cityHasMurLine / buildingStructuralDefense*
// (building-upgrades.ts), applyCompletedBuildingIds / availableProduction / eraBuildingCatalog (production.ts).
// Uruchomienie (Node 22, z katalogu tego runu, bez builda gra/):
//   node --experimental-transform-types --no-warnings --import ./repin-b-loader-register.mjs \
//        ./gen-budynki-b-vectors.mjs <WEB_ROOT (git archive 07d2fbd72 gra/src gra/data)> <PLIK_WYJSCIA.json>
// Kodowanie liczb: calkowita skonczona = JSON number; niecalkowita = {"$f": String(x)}.
import { writeFileSync, readFileSync } from 'node:fs';
import { join, resolve as presolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const webRoot = presolve(process.argv[2]);
const outFile = presolve(process.argv[3]);
const src = (p) => pathToFileURL(join(webRoot, 'gra/src', p)).href;
const readData = (name) => JSON.parse(readFileSync(join(webRoot, 'gra/data', name), 'utf8'));
const PIN = '07d2fbd72';

const enc = (x) => {
  if (typeof x !== 'number') return x;
  if (Number.isInteger(x)) return x;
  return { $f: String(x) };
};

const CD = await import(src('game/city-defense.ts'));
const BU = await import(src('game/building-upgrades.ts'));
const PR = await import(src('game/production.ts'));
const buildings = readData('buildings.json');
const miasto = readData('miasto-params.json');
const WALL = ['palisada', 'mury_kamienne', 'mury', 'fort', 'baszta'];
const subsets = (arr) => {
  const out = [];
  for (let m = 0; m < 1 << arr.length; m++) out.push(arr.filter((_, i) => (m >> i) & 1));
  return out;
};
const wallSubsets = subsets(WALL);

// 1. cityWallDefenseBonusPercent: parametry realne, bez murKamienny (domyslna 150) i inne wartosci.
const v = (k) => miasto[k]?.wartosc;
const real = { mur: v('bonus_obrona_mur_proc'), murKamienny: v('bonus_obrona_mur_kamienny_proc'),
  cytadela: v('bonus_obrona_cytadela_proc'), baszta: v('bonus_obrona_baszta_proc'), palisada: v('bonus_obrona_palisada_proc') };
const { murKamienny: _omit, ...noKamienny } = real;
const other = { mur: 210, murKamienny: 155, cytadela: 105, baszta: 95, palisada: 99 };
const paramSets = { real, noKamienny, other };
const wallBonus = [];
for (const [pname, p] of Object.entries(paramSets)) {
  for (const built of wallSubsets) {
    wallBonus.push({ params: pname, built, out: enc(CD.cityWallDefenseBonusPercent(built, p)) });
  }
  wallBonus.push({ params: pname, built: null, out: enc(CD.cityWallDefenseBonusPercent(null, p)) });
}

// 2. cityHasMurLine na podzbiorach + obcych id.
const murLine = subsets([...WALL, 'koszary']).map((built) => ({ built, out: BU.cityHasMurLine(built) }));

// 3. buildingStructuralDefenseBonusPercent / Line (miasto-params @ pin).
const structIds = [...WALL, 'teatr', 'palac', '', 'nieznany'];
const structural = structIds.map((id) => ({
  id, percent: enc(BU.buildingStructuralDefenseBonusPercent(id)), line: BU.buildingStructuralDefenseBonusLine(id),
}));
const miastoRaw = Object.fromEntries(['bonus_obrona_palisada_proc', 'bonus_obrona_mur_proc', 'bonus_obrona_mur_kamienny_proc',
  'bonus_obrona_cytadela_proc', 'bonus_obrona_baszta_proc'].map((k) => [k, miasto[k]?.wartosc ?? null]));

// 4. applyCompletedBuildingIds (budynki z buildings.json @ pin).
const links = buildings.map((b) => ({ id: b.id, ...(b.upgradeFrom !== undefined ? { upgradeFrom: b.upgradeFrom } : {}) }));
const applyCompleted = [];
for (const built of subsets([...WALL, 'koszary'])) {
  for (const completed of [...WALL, 'koszary']) {
    applyCompleted.push({ built, completed, out: PR.applyCompletedBuildingIds(built, completed, links) });
  }
}

// 5. availableProduction (tylko budynki: units = []) i eraBuildingCatalog dla kolejnosci murow.
const allTechs = [...new Set(buildings.map((b) => (b.techUnlock ?? '').toString().trim()).filter((t) => t && t !== '-' && t !== '\u2014'))];
const mkItem = (id) => ({ kind: 'budynek', id, nazwa: id, koszt: 40 });
const queues = [[], ...WALL.map((id) => [mkItem(id)]), [mkItem('palisada'), mkItem('mury')]];
const availability = [];
const catalog = [];
let n = 0;
for (const built0 of wallSubsets) {
  for (const extra of [[], ['koszary']]) {
    const built = [...built0, ...extra];
    for (const queue of queues) {
      n++;
      const ctx = { epoch: 4, buildingLevel: 1, builtBuildingIds: built, productionQueue: queue, isCapital: true,
        cityHasCoastOrRiver: true, cityHasRiver: true, showStockGatedUnits: true, showResourceGatedBuildings: true,
        civUnitNacja: 'Grecja' };
      const out = PR.availableProduction({}, { buildings, units: [] }, allTechs, ctx);
      availability.push({ built, queue: queue.map((q) => q.id), out: out.filter((i) => i.kind === 'budynek').map((i) => i.id) });
      for (const epoch of [1, 2, 3]) {
        const cctx = { epoch, buildingLevel: 1, builtBuildingIds: built, productionQueue: queue, isCapital: true };
        const cat = PR.eraBuildingCatalog({ buildings, units: [] }, allTechs, cctx);
        catalog.push({ epoch, built, queue: queue.map((q) => q.id),
          out: cat.map((e) => [e.id, e.status, e.missingTech, e.locationBlocked ?? null]) });
      }
    }
  }
}

const BUILDING_FIELDS = ['id', 'nazwa', 'kategoria', 'kosztBudowy', 'przyrostKosztu', 'epokaWejscia', 'lokalizacja',
  'upgradeFrom', 'suppressed', 'techUnlock', 'wymaganySurowiec', 'odblokowuje', 'wielokrotny', 'wymagania', 'koszt_surowce'];
const buildingsProj = buildings.map((b) => Object.fromEntries(BUILDING_FIELDS.filter((k) => b[k] !== undefined).map((k) => [k, b[k]])));

writeFileSync(outFile, JSON.stringify({
  zrodlo: `city-defense.ts, building-upgrades.ts, production.ts @${PIN} uruchomione z git archive (repin-b-loader-hooks)`,
  pin: PIN, paramSets, wallBonus, murLine, miastoRaw, structural, applyCompleted, allTechs, buildingsProj, availability, catalog,
}) + '\n');
console.log({ wallBonus: wallBonus.length, murLine: murLine.length, structural: structural.length,
  applyCompleted: applyCompleted.length, availability: availability.length, catalog: catalog.length });
