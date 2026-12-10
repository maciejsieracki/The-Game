'use strict';
/**
 * R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1 (B4): TEST zasad machin oblezniczych, murow i amunicji obroncy
 * na PRAWDZIWEJ scenie bitwy (Chromium, scenariusze sc=siege-* w battle-engagement-lock-entry).
 *  M1: katapulta, taran i wieza nie atakuja jednostek; katapulta zaatakowana wrecz ginie od pierwszego ciosu;
 *      taran i wieza od pierwszego ciosu nie gina; machiny nie wiaza sie w zwarciu (brak zblokowania).
 *  M2: lucznik na murze nie wiaze sie z jednostka lądową pod murem, dopoki wrog nie wszedl na mur;
 *      jednostka lądowa pod murem nie uderza wrecz w obronce na murze i stoi, az brama bedzie otwarta;
 *      po otwarciu bramy ataki wracaja.
 *  P1: obronca w bitwie o mury ma nieograniczona amunicje (pociski nie maleja); bez murow maleja.
 * Uruchom z gra/: node tools/battle-siege-machines-walls-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const QUERIES = [
  'sc=siege-cata-no-unit-strike',
  'sc=siege-ram-no-unit-strike',
  'sc=siege-tower-no-unit-strike',
  'sc=siege-machine-first-blow&kind=FxCatapult',
  'sc=siege-machine-first-blow&kind=FxRam&hp=1',
  'sc=siege-machine-first-blow&kind=FxTower&hp=1',
  'sc=siege-unit-control-first-blow',
  'sc=siege-wall-archer-not-locked',
  'sc=siege-wall-archer-locked-when-climbed',
  'sc=siege-land-wall-hold-then-gate',
  'sc=siege-def-ammo-walls',
  'sc=siege-def-ammo-nowalls',
  'sc=siege-atk-ammo-wall',
];

(async () => {
  const fails = [];
  const results = await runProbes(QUERIES, { maxMs: 120000 });
  const get = (q) => {
    const r = results[q];
    if (!r || !r.result) {
      fails.push(`${q}: brak wyniku (${r && r.error ? String(r.error).slice(0, 160) : 'brak'})`);
      return null;
    }
    console.log('SONDA ' + q + ' ' + JSON.stringify(r.result));
    return r.result;
  };
  const x = QUERIES.map(get);

  // M1: machiny atakujacego nie zadaja obrazen jednostce i nie wiaza sie w zwarciu
  [0, 1, 2].forEach(i => {
    const r = x[i]; if (!r) return;
    if (r.dmgToUnit !== 0) fails.push(`M1 ${r.kind} zadal ${r.dmgToUnit} obrazen jednostce (ma byc 0)`);
    if (r.mEng !== 0 || r.dEng !== 0) fails.push(`M1 ${r.kind} zwiazany w zwarciu (m=${r.mEng}, d=${r.dEng}, ma byc 0)`);
  });
  // M1: katapulta zaatakowana wrecz ginie od pierwszego ciosu; taran i wieza przezywaja pierwszy cios
  if (x[3]) {
    if (!x[3].dead) fails.push(`M1 katapulta zaatakowana wrecz NIE zginela od pierwszego ciosu (hp=${x[3].hpAfter})`);
    if (x[3].aEng !== 0 || x[3].mEng !== 0) fails.push(`M1 zwarcie z katapulta (a=${x[3].aEng}, m=${x[3].mEng}, ma byc 0)`);
  }
  if (x[4] && x[4].dead) fails.push('M1 taran zginal od pierwszego ciosu (ma przezyc)');
  if (x[5] && x[5].dead) fails.push('M1 wieza oblezna zginela od pierwszego ciosu (ma przezyc)');
  if (x[6] && x[6].dead) fails.push('kontrola: zwykla jednostka 1000 HP zginela od jednego ciosu');
  // M2: lucznik na murze nie zwiera sie z jednostka pod murem; po wejsciu wroga na mur zwiera sie
  if (x[7] && (x[7].wEng !== 0 || x[7].aEng !== 0)) {
    fails.push(`M2 lucznik na murze zwiazany z jednostka pod murem przed wejsciem wroga (w=${x[7].wEng}, a=${x[7].aEng}, ma byc 0)`);
  }
  if (x[8] && !(x[8].wEng >= 1 && x[8].aEng >= 1)) {
    fails.push(`kontrola M2: po wejsciu wroga na mur brak zwarcia (w=${x[8].wEng}, a=${x[8].aEng})`);
  }
  // M2: jednostka pod murem nie uderza w obronce na murze i stoi, az brama bedzie otwarta
  if (x[9]) {
    if (x[9].attemptsBeforeGate !== 0) fails.push(`M2 jednostka pod murem probowala ciosu w obronce na murze przed otwarciem bramy (proby=${x[9].attemptsBeforeGate}, ma byc 0)`);
    if (!x[9].standsUnderWall) fails.push('M2 jednostka pod murem ruszyla sie zamiast stac');
    if (!(x[9].attemptsAfterGate >= 1)) fails.push(`M2 po otwarciu bramy ataki nie wrocily (proby=${x[9].attemptsAfterGate}, ma byc >= 1)`);
  }
  // P1: obronca w bitwie o mury nie zuzywa amunicji; bez murow zuzywa
  if (x[10] && x[10].ammoAfterTwoShots !== 3) fails.push(`P1 obronca w bitwie o mury zuzyl pociski (zapas 3 -> ${x[10].ammoAfterTwoShots}, ma byc 3)`);
  if (x[11] && x[11].ammoAfterTwoShots !== 1) fails.push(`P1 kontrola bez murow: pociski nie zmalaly (zapas 3 -> ${x[11].ammoAfterTwoShots}, ma byc 1)`);

  // P1 (kontrola): pociski atakujacego przy murze maleja normalnie (nieskonczone tylko dla obroncy)
  if (x[12] && x[12].ammoAfterTwoShots !== 1) fails.push(`P1 atakujacy przy murze: pociski nie zmalaly (zapas 3 -> ${x[12].ammoAfterTwoShots}, ma byc 1)`);

  const pe = Object.values(results).flatMap(v => v.pageErrors || []);
  if (pe.length) fails.push('pageErrors: ' + pe.slice(0, 3).join(' | '));
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-siege-machines-walls-test (' + QUERIES.length + ' scenariuszy)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
