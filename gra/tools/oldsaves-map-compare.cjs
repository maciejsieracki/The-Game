'use strict';
/**
 * oldsaves-map-compare.cjs -- R-WEB-OLDSAVES-MAP-REGEN-SCALE-Q1 (runda 2).
 * Porownuje mapSnapshot zapisu BAZY (zrodlo) z mapa ZYWA po wczytaniu na KANDYDACIE
 * (odczytana przez ponowny zapis: <wynik>.resave.json). Tylko odczyt, zero zmian gry.
 *
 * Uzycie: node tools/oldsaves-map-compare.cjs <zapis-bazy.json> <resave.json> [<etykieta>]
 */
const fs = require('fs');

const [, , baseSavePath, resavePath, label = 'porownanie'] = process.argv;
const WATER = new Set(['morze', 'plytkie_morze']);

function decode(snap) {
  const d = snap.dict;
  const hexes = new Map();
  for (let i = 0; i < snap.n; i++) {
    const key = snap.q[i] + ',' + snap.r[i];
    hexes.set(key, {
      teren: d[snap.terenIdx[i]],
      nakladka: d[snap.nakladkaIdx[i]],
      ulepszenie: d[snap.ulepszenieIdx[i]],
      wlasciciel: snap.wlascicielIdx[i] < 0 ? null : d[snap.wlascicielIdx[i]],
      wioskaIstnieje: snap.wioskaIstnieje[i],
      wioskaLudnosc: snap.wioskaLudnosc[i],
      rzekaObecna: snap.rzekaObecna[i],
    });
  }
  const krawedzie = new Map();
  snap.rzekaKrawedzie.hexIdx.forEach((hi, k) => {
    const key = snap.q[hi] + ',' + snap.r[hi];
    krawedzie.set(key, JSON.stringify(snap.rzekaKrawedzie.val[k]));
  });
  const riverHexes = new Set();
  for (const path of snap.riverPaths || []) for (const p of path) riverHexes.add(p.q + ',' + p.r);
  return { hexes, krawedzie, riverHexes, riverPaths: snap.riverPaths || [], szerokoscQ: snap.szerokoscQ, wysokoscR: snap.wysokoscR };
}

const base = JSON.parse(fs.readFileSync(baseSavePath, 'utf8'));
const resave = JSON.parse(fs.readFileSync(resavePath, 'utf8'));
const A = decode(base.mapSnapshot);
const B = decode(resave.mapSnapshot);

const fields = ['teren', 'nakladka', 'ulepszenie', 'wlasciciel', 'wioskaIstnieje', 'wioskaLudnosc', 'rzekaObecna'];
const diffByField = Object.fromEntries(fields.map((f) => [f, 0]));
let hexDiff = 0; let onlyA = 0; let onlyB = 0; let krawDiff = 0; const changedHexes = [];
const total = A.hexes.size;
for (const [key, a] of A.hexes) {
  const b = B.hexes.get(key);
  if (!b) { onlyA++; continue; }
  let any = false;
  for (const f of fields) if (a[f] !== b[f]) { diffByField[f]++; any = true; }
  if ((A.krawedzie.get(key) || null) !== (B.krawedzie.get(key) || null)) { krawDiff++; any = true; }
  if (any) { hexDiff++; if (changedHexes.length < 5000) changedHexes.push(key); }
}
for (const key of B.hexes.keys()) if (!A.hexes.has(key)) onlyB++;

// Miasta i jednostki: teren pod nimi w mapie bazy (zrodlo zapisu) i w mapie zywej po wczytaniu.
const cityRows = base.cities.map((c) => {
  const key = c.q + ',' + c.r;
  const a = A.hexes.get(key); const b = B.hexes.get(key);
  return { id: c.id, owner: c.ownerId, q: c.q, r: c.r, tereneBaza: a ? a.teren : null, tereneWczytane: b ? b.teren : null,
    wodaBaza: a ? WATER.has(a.teren) : null, wodaWczytane: b ? WATER.has(b.teren) : null,
    zmienionyTeren: !!(a && b && a.teren !== b.teren) };
});
const unitRows = base.units.map((u) => {
  const key = u.q + ',' + u.r;
  const a = A.hexes.get(key); const b = B.hexes.get(key);
  return { id: u.id, owner: u.ownerId, typ: u.typeId, q: u.q, r: u.r, wodaBaza: a ? WATER.has(a.teren) : null, wodaWczytane: b ? WATER.has(b.teren) : null };
});
const cityOnWaterNow = cityRows.filter((c) => c.wodaWczytane === true).length;
const cityOnWaterBase = cityRows.filter((c) => c.wodaBaza === true).length;
const cityTerrainChanged = cityRows.filter((c) => c.zmienionyTeren).length;
const unitOnWaterNow = unitRows.filter((u) => u.wodaWczytane === true).length;
const unitOnWaterBase = unitRows.filter((u) => u.wodaBaza === true).length;
const unitTerrainChanged = unitRows.filter((u) => u.wodaBaza !== u.wodaWczytane).length;

// Rzeki: liczba heksow sieci rzek przed i po.
let riverOnlyA = 0; let riverOnlyB = 0; let riverBoth = 0;
for (const k of A.riverHexes) (B.riverHexes.has(k) ? riverBoth++ : riverOnlyA++);
for (const k of B.riverHexes) if (!A.riverHexes.has(k)) riverOnlyB++;
const riverRowsCityAffected = cityRows.filter((c) => {
  const k = c.q + ',' + c.r; return A.riverHexes.has(k) !== B.riverHexes.has(k);
}).length;

const out = {
  label,
  baseSave: baseSavePath,
  resave: resavePath,
  seedBase: base.seed,
  seedResave: resave.seed,
  mapSizeBase: [A.szerokoscQ, A.wysokoscR],
  mapSizeResave: [B.szerokoscQ, B.wysokoscR],
  hexesBase: total,
  hexesResave: B.hexes.size,
  hexesOnlyInBase: onlyA,
  hexesOnlyInResave: onlyB,
  hexesDifferent: hexDiff,
  hexesDifferentPct: +(100 * hexDiff / total).toFixed(2),
  diffByField,
  riverEdgeDiffHexes: krawDiff,
  riverHexesBase: A.riverHexes.size,
  riverHexesResave: B.riverHexes.size,
  riverHexesBoth: riverBoth,
  riverHexesOnlyBase: riverOnlyA,
  riverHexesOnlyResave: riverOnlyB,
  riverPathCountBase: A.riverPaths.length,
  riverPathCountResave: B.riverPaths.length,
  cities: cityRows.length,
  citiesOnWaterInBaseMap: cityOnWaterBase,
  citiesOnWaterAfterLoad: cityOnWaterNow,
  citiesTerrainChanged: cityTerrainChanged,
  citiesOnRiverHexChanged: riverRowsCityAffected,
  units: unitRows.length,
  unitsOnWaterInBaseMap: unitOnWaterBase,
  unitsOnWaterAfterLoad: unitOnWaterNow,
  unitsTerrainClassChanged: unitTerrainChanged,
  citiesOnWaterAfterLoadList: cityRows.filter((c) => c.wodaWczytane === true).slice(0, 20),
  citiesTerrainChangedList: cityRows.filter((c) => c.zmienionyTeren).slice(0, 20),
  changedHexesSample: changedHexes.slice(0, 20),
};
console.log(JSON.stringify(out, null, 2));
