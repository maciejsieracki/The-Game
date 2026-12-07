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
const REF_HASHES = {
  'pangea-Maly-rzNormalnie-s42': 'bf8b9015e3c1711abcc8964c3202e0ae',
  'pangea-Maly-rzDużo-s42': '488f1d90967e39e253171d644bcc1efb',
  'pangea-Standardowy-rzNormalnie-s42': '5b3ccaba1a51c2ef0000a0048e6c766a',
  'pangea-Standardowy-rzDużo-s42': '9e9991672a09dbcb56405bfd96be2d21',
  'kontynenty-Maly-rzNormalnie-s42': '244655f2233ad7b46630c2f1d8059731',
  'kontynenty-Maly-rzDużo-s42': '83cd2890783002900a5601d42e7424e2',
  'kontynenty-Standardowy-rzNormalnie-s42': '4c4dcd24c0146fe2024abbd9152efe94',
  'kontynenty-Standardowy-rzDużo-s42': 'a3d3b9ccdc040a99e17ffaefe8538157',
  'ziemia-Maly-rzNormalnie-s42': '2d9621db3730baf5ed0f7fabfaca37ff',
  'ziemia-Maly-rzDużo-s42': 'd6450391a7222eec7997a24a8f1bad26',
  'ziemia-Standardowy-rzNormalnie-s42': '348151525d7ce6b054499d8b5a96b8bf',
  'ziemia-Standardowy-rzDużo-s42': '88cfd2209bb2f43de86749ac190b3020',
  'pangea-Standardowy-rzDuzo-s7': '777301fdaf8d76ce8ef6fd977d6ca77d',
  'kontynenty-Standardowy-rzDuzo-s7': '6f19db9eaa2975157f151c58fabd68d6',
  'pangea-Standardowy-rzDuzo-pustynDuzo-s42': '218e5f7e25c836debf66206aac02c6e5',
  'pangea-Maly-rzNormalnie-land80-s42': 'd0d077058d74177edce482893d803fff',
  // NOWE skroty (R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 obrona r2): szczegolowosc
  // swiata low/high po przejsciu na shiftCoastBandRings (przesuniecie pasa o -1/+1 pierscien
  // na koncu wybrzeza). Poprzednie skroty (r2: stala szerokosc w thicken + stacking) sa wycofane.
  // Skroty istniejacych konfiguracji (wyzej, bez worldDetail = srednia) NIE zmienione.
  'kontynenty-Standardowy-rzDużo-s42-wdLow': 'ae0b4cde8126cd64e42b887e8a4951e0',
  'kontynenty-Standardowy-rzDużo-s42-wdHigh': '776eeb677c26a4648a17eb0655539280',
  'pangea-Maly-rzNormalnie-s42-wdLow': 'a81b539271c2fcc4da599b1ccd2510f2',
  'pangea-Maly-rzNormalnie-s42-wdHigh': 'd35076094a178a8359194785c98a8ea5',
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
