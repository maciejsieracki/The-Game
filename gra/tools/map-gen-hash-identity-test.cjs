'use strict';
/**
 * map-gen-hash-identity-test.cjs -- R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1.
 * Test tozsamosci wyniku generatora mapy: dla kazdej konfiguracji generujSwiat()
 * liczy skrot calej mapy (posortowane klucze, rekurencyjnie) i porownuje z zapisanym
 * skrotem referencyjnym (REF_HASHES ponizej). Kazda roznica = FAIL (optymalizacja
 * nie moze zmieniac wygenerowanej mapy).
 *
 * Uzycie:
 *   node tools/map-gen-hash-identity-test.cjs            # porownanie z REF_HASHES
 *   node tools/map-gen-hash-identity-test.cjs --capture  # wypisz skroty do wklejenia w REF_HASHES
 *   node tools/map-gen-hash-identity-test.cjs --only=<id> # jedna konfiguracja (id z CONFIGS)
 *
 * Konfiguracje (>= 12): typ {pangea, kontynenty, ziemia} x rozmiar {Maly, Standardowy}
 * x rzeki {Normalnie, Dużo} przy ziarnie 42, plus ziarno 7 (pangea/kontynenty Standardowy Dużo)
 * i pustynia Dużo (pangea Standardowy Dużo). Pozostale suwaki: Normalnie.
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

const GRA = path.resolve(__dirname, '..');

// Skroty referencyjne (zebrane na bazie 0d3b4cdf0d2a858d5b98f5370c89ba4512fef425).
// R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 (r3): 17 skrotow odswiezonych przez --capture
// na kandydacie z jeziorami (LAKES4/LAKES5: lakes-end.ts zmienia mape). Przed jeziorami
// (1a571aee1) wszystkie 20 zgodne; po jeziorach 17 roznic zamierzonych, 3 bez zmian.
const REF_HASHES = {
  'pangea-Maly-rzNormalnie-s42': 'cabb83c1327568c6afac1941002f9911',
  'pangea-Maly-rzDużo-s42': '1bf3b22103d200ac6564936815494f38',
  'pangea-Standardowy-rzNormalnie-s42': 'fcad2b2cf3473f471ec59288bb199dbf',
  'pangea-Standardowy-rzDużo-s42': '291e3be4926983f7286cd1d96bf22576',
  'kontynenty-Maly-rzNormalnie-s42': '244655f2233ad7b46630c2f1d8059731',
  'kontynenty-Maly-rzDużo-s42': '3f091e8ae45893de52de2866ecb58ae2',
  'kontynenty-Standardowy-rzNormalnie-s42': '2af141b451617dcf6426713f66de4f33',
  'kontynenty-Standardowy-rzDużo-s42': '621194e252c3a349c8be27e285850e4e',
  'ziemia-Maly-rzNormalnie-s42': '2d9621db3730baf5ed0f7fabfaca37ff',
  'ziemia-Maly-rzDużo-s42': 'd6450391a7222eec7997a24a8f1bad26',
  'ziemia-Standardowy-rzNormalnie-s42': 'f05090a89a8ee48c10e1173a5ff9e231',
  'ziemia-Standardowy-rzDużo-s42': '323a0b74b4df597e5b472e68d14f2c27',
  'pangea-Standardowy-rzDuzo-s7': '77cc94b154f18214fcfcf618e3b64865',
  'kontynenty-Standardowy-rzDuzo-s7': '7da62c1a1ca349f3add868672cfa3739',
  'pangea-Standardowy-rzDuzo-pustynDuzo-s42': 'cd6a98ffddc0ecf08dd04e0d6d296f5e',
  'pangea-Maly-rzNormalnie-land80-s42': 'df528643458dc0205417c7b638b321a5',
  // NOWE skroty (R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 obrona r2): szczegolowosc
  // swiata low/high po przejsciu na shiftCoastBandRings (przesuniecie pasa o -1/+1 pierscien
  // na koncu wybrzeza). Poprzednie skroty (r2: stala szerokosc w thicken + stacking) sa wycofane.
  // Skroty istniejacych konfiguracji (wyzej, bez worldDetail = srednia) NIE zmienione.
  'kontynenty-Standardowy-rzDużo-s42-wdLow': '2a37fb729d8b1f55fdf0d6050da70162',
  'kontynenty-Standardowy-rzDużo-s42-wdHigh': 'b1d7dabc79f99ae1857c2e142ccddd69',
  'pangea-Maly-rzNormalnie-s42-wdLow': 'b3ab9da9bd193f2ea2798855273b62c3',
  'pangea-Maly-rzNormalnie-s42-wdHigh': '28bbfac0aa2fbe58fd27c11609666bcb',
};

const CONFIGS = [];
for (const typ of ['pangea', 'kontynenty', 'ziemia']) {
  for (const rozmiar of ['Maly', 'Standardowy']) {
    for (const rivers of ['Normalnie', 'Dużo']) {
      CONFIGS.push({ id: `${typ}-${rozmiar}-rz${rivers}-s42`, typ, rozmiar, rivers, desert: 'Normalnie', seed: 42 });
    }
  }
}
CONFIGS.push({ id: 'pangea-Standardowy-rzDuzo-s7', typ: 'pangea', rozmiar: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie', seed: 7 });
CONFIGS.push({ id: 'kontynenty-Standardowy-rzDuzo-s7', typ: 'kontynenty', rozmiar: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie', seed: 7 });
CONFIGS.push({ id: 'pangea-Standardowy-rzDuzo-pustynDuzo-s42', typ: 'pangea', rozmiar: 'Standardowy', rivers: 'Dużo', desert: 'Dużo', seed: 42 });
// R-WEB-MAP-GEN-SPEEDUP-LAND80: udział lądu 80% na małej mapie (test zachowania przy dużym lądzie).
CONFIGS.push({ id: 'pangea-Maly-rzNormalnie-land80-s42', typ: 'pangea', rozmiar: 'Maly', rivers: 'Normalnie', desert: 'Normalnie', seed: 42, landFraction: 0.80 });
// R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 (runda 2): NOWE konfiguracje szczegolowosci
// swiata (worldDetail low/high) -- skroty NOWE, dopisane jawnie; konfiguracje istniejace (bez worldDetail = srednia) bez zmian.
CONFIGS.push({ id: 'kontynenty-Standardowy-rzDużo-s42-wdLow', typ: 'kontynenty', rozmiar: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie', seed: 42, worldDetail: 'low' });
CONFIGS.push({ id: 'kontynenty-Standardowy-rzDużo-s42-wdHigh', typ: 'kontynenty', rozmiar: 'Standardowy', rivers: 'Dużo', desert: 'Normalnie', seed: 42, worldDetail: 'high' });
CONFIGS.push({ id: 'pangea-Maly-rzNormalnie-s42-wdLow', typ: 'pangea', rozmiar: 'Maly', rivers: 'Normalnie', desert: 'Normalnie', seed: 42, worldDetail: 'low' });
CONFIGS.push({ id: 'pangea-Maly-rzNormalnie-s42-wdHigh', typ: 'pangea', rozmiar: 'Maly', rivers: 'Normalnie', desert: 'Normalnie', seed: 42, worldDetail: 'high' });

function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = stable(v[k]);
    return o;
  }
  return v;
}
function mapHash(gm) {
  // mapGenTimings = czasy faz (zmienne między przebiegami) -- nie są częścią mapy.
  const { mapGenTimings, ...mapa } = gm;
  return crypto.createHash('md5').update(JSON.stringify(stable(mapa))).digest('hex');
}

function buildBundle() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-hash-'));
  const entry = path.join(dir, 'entry.ts');
  const bundle = path.join(dir, 'bundle.cjs');
  fs.writeFileSync(entry, `
export { generujSwiat } from '${path.join(GRA, 'src/map/generator').replace(/\\/g, '/')}';
export { worldGenerationPresetFromLabels } from '${path.join(GRA, 'src/map/newGameMapDefaults').replace(/\\/g, '/')}';
`, 'utf8');
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent' });
  const M = require(bundle);
  return { M, dir };
}

function runConfig(M, c) {
  const worldDensity = M.worldGenerationPresetFromLabels({
    resources: 'Normalnie', rivers: c.rivers, desert: c.desert, forest: 'Normalnie', relief: 'Normalnie',
  });
  const rozmiar = c.rozmiar === 'Maly' ? 'maly' : 'standardowy';
  const typ = c.typ;
  const t0 = process.cpuUsage();
  const gm = M.generujSwiat(c.seed, rozmiar, typ, { worldDensity, landFraction: c.landFraction ?? 0.30, difficulty: 'hard', civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true, mapSizeMenuLabel: c.rozmiar, worldDetail: c.worldDetail });
  const cpu = process.cpuUsage(t0);
  if (process.env.MG_MUTATE === '1') {
    // Mutacja testu czerwieni: zmiana jednego pola heksa musi zmienic skrot.
    const k = Object.keys(gm.hexes).sort()[0];
    gm.hexes[k] = { ...gm.hexes[k], terenBazowy: gm.hexes[k].terenBazowy + '_MUT' };
  }
  return { hash: mapHash(gm), cpuS: (cpu.user + cpu.system) / 1e6 };
}

function main() {
  const args = process.argv.slice(2);
  const capture = args.includes('--capture');
  const onlyArg = args.find((a) => a.startsWith('--only='));
  const only = onlyArg ? onlyArg.slice('--only='.length) : null;
  const { M, dir } = buildBundle();
  let fails = 0;
  try {
    for (const c of CONFIGS) {
      if (only && c.id !== only) continue;
      const { hash, cpuS } = runConfig(M, c);
      if (capture) {
        console.log(`  '${c.id}': '${hash}',`);
        continue;
      }
      const ref = REF_HASHES[c.id];
      const ok = ref === hash;
      if (!ok) fails++;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${c.id} hash=${hash} ref=${ref || 'BRAK'} cpuS=${cpuS.toFixed(1)}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (!capture) {
    console.log(fails === 0 ? 'HASH-IDENTITY: PASS' : `HASH-IDENTITY: FAIL (${fails})`);
    process.exit(fails === 0 ? 0 : 1);
  }
}

main();
