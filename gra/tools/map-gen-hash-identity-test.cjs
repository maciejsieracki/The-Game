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
// Skroty referencyjne: stan kandydata po integracji z main 118dbc683 (merge LAKES5 25d8c2cd3).
// Kazda zmiana wzgledem main = wylacznie teren->Morze (jezioro), zob. runs/R-WEB-INTEG-LAKES-ON-RIVERS-FALA992-Q1/hash-identity-diff.md.
const REF_HASHES = {
  'pangea-Maly-rzNormalnie-s42': '944183a2096aad8724c5100dd4d1ebdb',
  'pangea-Maly-rzDużo-s42': '8858319863b477aafa9351a14618eade',
  'pangea-Standardowy-rzNormalnie-s42': 'c6fe5ad3e4ef4f27956b78ca60690ed5',
  'pangea-Standardowy-rzDużo-s42': '54051f7d1486a8253f55095f42429c24',
  'kontynenty-Maly-rzNormalnie-s42': '83554eb42dc5c63951c84ce554cd8db7',
  'kontynenty-Maly-rzDużo-s42': '764033d6f1569f5c6ca6bea74c048d9c',
  'kontynenty-Standardowy-rzNormalnie-s42': '000ffc4ee7f2cb4e44c745379369e048',
  'kontynenty-Standardowy-rzDużo-s42': '8c5569446dea8384f5a57eb63369a537',
  'ziemia-Maly-rzNormalnie-s42': '62dc6627c928d5d8b1ec1809efe19239',
  'ziemia-Maly-rzDużo-s42': 'e52bd2e0ffaa80da1d9470be6ad4ca15',
  'ziemia-Standardowy-rzNormalnie-s42': 'bcb956e05f671765b0db16f79564f005',
  'ziemia-Standardowy-rzDużo-s42': 'dfddb08261a0fcf9417077fe38068ee0',
  'pangea-Standardowy-rzDuzo-s7': 'e7616eff367a16a24d7904aa5255fa1a',
  'kontynenty-Standardowy-rzDuzo-s7': '89401415c594b1b50aade37f3b35cc50',
  'pangea-Standardowy-rzDuzo-pustynDuzo-s42': '774acf2c08edabc689b98b2fbb5b5b1a',
  'pangea-Maly-rzNormalnie-land80-s42': '8a24502fa150179c98cfbb93bb0a7f93',
  'kontynenty-Standardowy-rzDużo-s42-wdLow': 'f888d32016a0814247bc6fe3fb81f30d',
  'kontynenty-Standardowy-rzDużo-s42-wdHigh': 'd6801b48c435dc5e4c97e92321dc64d2',
  'pangea-Maly-rzNormalnie-s42-wdLow': 'fb6e85aaca6276d9eda6c8d1e156272e',
  'pangea-Maly-rzNormalnie-s42-wdHigh': 'ff63cfd9fd743bc03c51d4208d4f626a',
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
