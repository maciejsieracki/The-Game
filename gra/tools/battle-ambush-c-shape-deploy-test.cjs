'use strict';
// R-WEB-BATTLE-AMBUSH-C-SHAPE-DEPLOY-Q1 (Q98): strefa rozstawienia zastawiajacego w ksztalcie litery C.
// Regula: zastawiajacy (gracz i AI symetrycznie) nie moze stanac w odleglosci 1 pola od zaskoczonych
// (jedno pole odstepu) ani za tylem zaskoczonych (otwarta strona C). Zaskoczeni: bez zmian.
// Uruchomienie: node gra/tools/battle-ambush-c-shape-deploy-test.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const esbuild = require(path.join(__dirname, '..', 'node_modules', 'esbuild'));

async function loadBattleScene() {
  const result = await esbuild.build({
    stdin: {
      contents: "import { BattleScene } from './src/battle/battleScene.ts'; module.exports = { BattleScene };",
      resolveDir: path.join(__dirname, '..'), sourcefile: 'ambush-c-shape-entry.ts',
    },
    bundle: true, platform: 'node', format: 'cjs', target: 'es2020',
    alias: { three: path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.cjs') },
    plugins: [{
      name: 'stub-battle-deps',
      setup(build) {
        let seq = 0;
        const stub = (re, contents) => {
          const ns = 'stub-' + (seq++);
          build.onResolve({ filter: re }, () => ({ path: ns, namespace: ns }));
          build.onLoad({ filter: /.*/, namespace: ns }, () => ({ contents, loader: 'js' }));
        };
        stub(/render\/units/, "import * as THREE from 'three'; export const buildUnitModel = () => new THREE.Group();");
        stub(/brandAssets/, 'export const civIconSvg = () => ""; export const brandIconSvg = () => "";');
        stub(/leaderPortraits/, 'export const leaderPortraitUrl = () => ""; export const leaderName = () => ""; export const civIconIdFromCivLabel = () => "";');
        stub(/muzyka-antyczna/, 'export const startVictoryMusic = () => {}; export const startDefeatMusic = () => {}; export const startBattleMusic = () => {};');
        stub(/brandTokenVars/, 'export const CIV_BRAND_SCOPE_VARS = {}; export const ensureBrandRootTokens = () => {};');
      },
    }],
    write: false, logLevel: 'silent',
  });
  const module = { exports: {} };
  vm.runInNewContext(result.outputFiles[0].text, { module, exports: module.exports, require, console, process, globalThis, setTimeout, clearTimeout }, { filename: 'battleScene.ts' });
  return module.exports.BattleScene;
}

async function loadPureAllowed() {
  const pure = await esbuild.build({
    stdin: { contents: "export { ambushCShapeAllowed } from './src/battle/ambushDeploy.ts';", resolveDir: path.join(__dirname, '..'), sourcefile: 'ambush-c-pure.ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'es2020', write: false, logLevel: 'silent',
  });
  const m = { exports: {} };
  vm.runInNewContext(pure.outputFiles[0].text, { module: m, exports: m.exports, require, console, process, globalThis }, { filename: 'ambushDeploy.ts' });
  return m.exports.ambushCShapeAllowed;
}

function makeScene(BattleScene, { control, surprised }) {
  const scene = Object.create(BattleScene.prototype);
  scene.terrainMap = { passable: () => true, at: () => 'plains' };
  scene.occByKey = new Map();
  scene._deployPlayerSideOpt = control;
  if (surprised !== undefined) scene._ambushSurprisedSide = surprised;
  scene.scene = { add() {} };
  scene.ownedGeos = [];
  scene.ownedMats = [];
  scene._deployZoneMeshes = [];
  return scene;
}

let checks = 0;
function ok(cond, msg) { assert.ok(cond, msg); checks++; console.log('  OK   ' + msg); }

async function main() {
  const allowed = await loadPureAllowed();
  const BattleScene = await loadBattleScene();

  // (1) Regula czysta (ambushCShapeAllowed). Blok zaskoczonych atk: kolumny 10..12, wiersz 5.
  ok(typeof allowed === 'function', 'eksport ambushCShapeAllowed istnieje w ambushDeploy.ts');
  const surpAtk = [{ col: 10, row: 5 }, { col: 11, row: 5 }, { col: 12, row: 5 }];
  ok(allowed(12, 4, surpAtk, 'atk') === false, 'C: pole sasiadujace (wiersz 4 obok frontu) odrzucone -- brak odstepu');
  ok(allowed(13, 4, surpAtk, 'atk') === false, 'C: pole po przekatnej od frontu (dystans 1) odrzucone');
  ok(allowed(12, 3, surpAtk, 'atk') === true, 'C: pole w odleglosci 2 od zaskoczonych dozwolone (jedno pole odstepu)');
  ok(allowed(11, 7, surpAtk, 'atk') === true, 'C: flanka (wiersz 7, dystans 2) dozwolona');
  ok(allowed(14, 5, surpAtk, 'atk') === true, 'C: czolo (kolumna 14, za frontem) dozwolone');
  ok(allowed(8, 5, surpAtk, 'atk') === false, 'C: tyl zaskoczonych (kolumna 8) zamkniety');
  ok(allowed(9, 9, surpAtk, 'atk') === false, 'C: tyl zamkniety takze poza wierszem bloku');
  ok(allowed(8, 5, [], 'atk') === true, 'brak zaskoczonych = brak ograniczenia');
  const surpDef = [{ col: 20, row: 5 }, { col: 21, row: 5 }];
  ok(allowed(18, 5, surpDef, 'def') === true, 'C def: czolo (kolumna 18) dozwolone');
  ok(allowed(23, 5, surpDef, 'def') === false, 'C def: tyl (kolumna 23 za najwieksza kolumna bloku) zamkniety');
  ok(allowed(19, 5, surpDef, 'def') === false, 'C def: pole sasiadujace odrzucone');
  // Granice tylu (kolumna rowna minC / maxC, poza wierszami bloku) -- zabijaja mutacje c>=minC -> c>minC i c<=maxC -> c<maxC.
  ok(allowed(10, 9, surpAtk, 'atk') === true, 'C atk: kolumna rowna minC (10), poza wierszami bloku, dozwolona');
  ok(allowed(12, 9, surpAtk, 'atk') === true, 'C atk: kolumna rowna maxC (12), poza wierszami bloku, dozwolona');
  ok(allowed(9, 9, surpAtk, 'atk') === false, 'C atk: kolumna minC-1 (9) zamknieta -- granica tylu po drugiej stronie');
  ok(allowed(21, 9, surpDef, 'def') === true, 'C def: kolumna rowna maxC (21), poza wierszami bloku, dozwolona');
  ok(allowed(20, 9, surpDef, 'def') === true, 'C def: kolumna rowna minC (20), poza wierszami bloku, dozwolona');
  ok(allowed(22, 9, surpDef, 'def') === false, 'C def: kolumna maxC+1 (22) zamknieta');

  // Wspolne wspolrzedne sceny: kolumna srodkowa pola i wiersz srodkowy z realnej sceny (bez stalych modulu).
  const probe = makeScene(BattleScene, { control: 'def', surprised: 'atk' });
  // Linia 3 jednostek: indeks 1 = wiersz srodkowy (PLAY_MID_ROW).
  const midRow = probe._ambushIdealCells(3, 0, 0)[1].row;
  const colMin = probe._ambushIdealCells(1, -100000, 0)[0].col;
  const colMax = probe._ambushIdealCells(1, 100000, 0)[0].col;
  const colMid = Math.floor((colMin + colMax) / 2);
  ok(colMax - colMin >= 6, `pole bitwy ma szerokosc >= 7 kolumn (min ${colMin}, max ${colMax})`);
  const blockAtk = [
    { col: colMid - 1, row: midRow - 1 }, { col: colMid - 1, row: midRow }, { col: colMid - 1, row: midRow + 1 },
    { col: colMid, row: midRow },
  ];

  // (2) Scena: strefa gracza-zastawiajacego (control=def, zaskoczony=atk) respektuje C.
  const amb = makeScene(BattleScene, { control: 'def', surprised: 'atk' });
  amb._ambushSurprisedCells = blockAtk;
  ok(amb._inDeployPlayerZone(colMid, midRow + 1) === false, 'scena: zastawiajacy-gracz NIE stoi obok zaskoczonych (strefa C)');
  ok(amb._inDeployPlayerZone(colMid + 1, midRow + 2) === true, 'scena: zastawiajacy-gracz stoi w odstepie 1 pola (dozwolone)');
  ok(amb._inDeployPlayerZone(colMin, midRow) === false, 'scena: zastawiajacy-gracz nie stoi za tylem zaskoczonych');
  const ambNoCells = makeScene(BattleScene, { control: 'def', surprised: 'atk' });
  ok(ambNoCells._inDeployPlayerZone(colMin, midRow) === true, 'scena: bez danych o zaskoczonych strefa jak dotad (cale pole)');

  // Wlasnosc globalna: kazda komorka strefy gracza-zastawiajacego spelnia regule C.
  let zoneCells = 0, violations = 0;
  for (let c = colMin; c <= colMax; c++) {
    for (let r = 0; r <= midRow * 2 + 2; r++) {
      if (!amb._inDeployPlayerZone(c, r)) continue;
      zoneCells++;
      if (!allowed(c, r, blockAtk, 'atk')) violations++;
    }
  }
  ok(zoneCells > 0 && violations === 0, `strefa gracza-zastawiajacego: ${zoneCells} pol, 0 naruszen reguly C (naruszen: ${violations})`);

  // (3) Zastawiajacy AI (control=def, zaskoczony=def, AI = atk): pozycje idealne spelniaja C.
  const blockDef = [
    { col: colMid + 1, row: midRow - 1 }, { col: colMid + 1, row: midRow }, { col: colMid + 1, row: midRow + 1 },
    { col: colMid, row: midRow },
  ];
  const ai = makeScene(BattleScene, { control: 'def', surprised: 'def' });
  ai._ambushSurprisedCells = blockDef;
  const n = 4;
  const idealRow = new Array(n).fill(0);
  const idealCol = new Array(n).fill(0);
  const units = Array.from({ length: n }, (_, i) => ({ i }));
  ai._applyAmbushDeployIdeal('atk', units, idealRow, idealCol, colMin, 1);
  const bad = idealCol.map((c, i) => [c, idealRow[i]]).filter(([c, r]) => !allowed(c, r, blockDef, 'def'));
  ok(bad.length === 0, `zastawiajacy AI: pozycje idealne spelniaja strefe C (zlych: ${bad.length})`);

  // (4) Zaskoczony (strona linii) bez filtra C: ideal = ambushLineIdeal przy frontie 12 i rankStep -1.
  const surp = makeScene(BattleScene, { control: 'atk', surprised: 'atk' });
  surp._ambushSurprisedCells = blockAtk;
  const r2 = new Array(3), c2 = new Array(3);
  surp._applyAmbushDeployIdeal('atk', [{}, {}, {}], r2, c2, colMid, -1);
  ok(c2.every(c => c === colMid) && r2.join(',') === [midRow - 1, midRow, midRow + 1].join(','),
    'zaskoczony: szyk linii (3 w szeregu wokol srodka) nie jest filtrowany przez strefe C');

  // (5) Pelna sciezka _placeUnits (start bitwy z zasadzki): pole _ambushSurprisedCells wypelnia sie
  // w realnym przebiegu (zabija mutacje "linia 5718 wylaczona") i pozycje REALNE zastawiajacego
  // spelniaja regule C wzgledem REALNEGO bloku zaskoczonych (nie tylko idealnego).
  const unitAt = (id, cat, name) => ({ id, nazwa: name, kategoria: cat, ownerColor: '#48c', hp: 100, maxHp: 100, morale: 100,
    stats: { Jednostka: name, Atak: 8, Obrona: 8, Pancerz: 2, Ruch: 4 } });
  const roster = (n, prefix) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push(unitAt(prefix + 'i' + i, 'miecznik', 'Wojownik'));
    out.push(unitAt(prefix + 'leader', 'dowodca', 'Wodz'));
    return out;
  };
  const fullScene = (control, surprised) => {
    const sc = makeScene(BattleScene, { control, surprised });
    sc._deployMode = true; sc.deployPhase = false; sc.siegeWallCol = -1;
    sc._deployMeleeLines = 1; sc._deployArcherLines = 1;
    sc._playerControlSide = () => control;
    sc._updateHpBar = sc._updateMoraleBar = sc._updateAmmoBar = () => {};
    sc._debugRecordSiegeColumns = sc._repositionSiegeAttackers = () => {};
    sc._placeSiegeDefenders = () => []; sc._savedAtkBUs = sc._savedDefBUs = [];
    sc.terrainMap = { passable: () => true, at: () => 'plains' };
    return sc;
  };
  for (const control of ['atk', 'def']) for (const N of [2, 5, 14, 30]) {
    const sc = fullScene(control, 'atk');
    const atkR = roster(N, 'a'), defR = roster(N + 4, 'd');
    sc._placeUnits(atkR, defR, false);
    ok(Array.isArray(sc._ambushSurprisedCells) && sc._ambushSurprisedCells.length === atkR.length,
      `_placeUnits (N=${N}, control=${control}, zaskoczony=atk): _ambushSurprisedCells wypelnione (${sc._ambushSurprisedCells && sc._ambushSurprisedCells.length} pol)`);
    const realSurprised = sc.atk.map(u => ({ col: u.q, row: u.r }));
    const ambusherUnits = sc.def;
    const badIdeal = ambusherUnits.filter(u => !allowed(u.q, u.r, sc._ambushSurprisedCells, 'atk'));
    ok(badIdeal.length === 0, `_placeUnits (N=${N}, control=${control}): zastawiajacy (def) spelnia C wzgledem bloku IDEALNEGO (zlych: ${badIdeal.length})`);
    const badReal = ambusherUnits.filter(u => !allowed(u.q, u.r, realSurprised, 'atk'));
    ok(badReal.length === 0, `_placeUnits (N=${N}, control=${control}): zastawiajacy (def) spelnia C wzgledem REALNYCH pozycji zaskoczonych (zlych: ${badReal.length})`);
  }

  console.log(`\nWYNIK: ${checks} OK / 0 FAIL`);
}

main().catch(e => { console.error('FAIL', e && e.message ? e.message : e); process.exit(1); });
