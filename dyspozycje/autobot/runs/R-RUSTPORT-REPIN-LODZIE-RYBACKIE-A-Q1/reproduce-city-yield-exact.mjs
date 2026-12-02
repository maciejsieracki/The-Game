import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../the-game');
const pin = 'a063997827f7bed2082529a408fa369f571c8442';
const temp = mkdtempSync(resolve(here, 'city-probe-tmp-'));
const archive = resolve(temp, 'web-pin.tar');
const webRoot = resolve(temp, 'webroot');
const dataDir = resolve(webRoot, 'gra/data');
const bundlePath = resolve(temp, 'exact-city-bundle.mjs');
const outPath = resolve(here, 'city-yield-exact-source.json');
try {
  execFileSync('git', ['-C', repo, 'archive', '--format=tar', `--output=${archive}`, pin, 'gra/src', 'gra/data'], { stdio: 'inherit' });
  execFileSync('mkdir', ['-p', webRoot]);
  execFileSync('tar', ['-xf', archive, '-C', webRoot]);
  const entry = resolve(temp, 'entry.ts');
  writeFileSync(entry, `export { cityYieldPerTurn, tileYield, loadEconParams, buildTerrainYields } from './webroot/gra/src/game/economy.ts';\nexport { setEraRebalanceEnabledForTest, setWzrostSurowcowZEpoka, isEraRebalanceImprovementFlat } from './webroot/gra/src/game/econ-era-rebalance.ts';\n`);
  const require = createRequire(import.meta.url);
  const esbuildPath = process.env.ESBUILD_API || resolve(here, 'city-deps/node_modules/esbuild');
  const esbuild = require(esbuildPath);
  const built = await esbuild.build({
    entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node',
    logLevel: 'error', metafile: true, loader: { '.json': 'json', '.png': 'dataurl' },
    plugins: [{ name: 'export-private-table-builder-in-memory', setup(build) {
      build.onLoad({ filter: /game[\\/]economy\.ts$/ }, (args) => {
        const source = readFileSync(args.path, 'utf8');
        const anchor = 'function buildTerrainYields()';
        if (source.split(anchor).length !== 2) throw new Error('expected exactly one buildTerrainYields declaration');
        return { contents: source.replace(anchor, 'export function buildTerrainYields()'), loader: 'ts' };
      });
    } }],
  });
  writeFileSync(bundlePath, built.outputFiles[0].text);
  const E = await import(pathToFileURL(bundlePath).href);
  unlinkSync(bundlePath);
  const rawParams = JSON.parse(readFileSync(resolve(dataDir, 'econ-params.json'), 'utf8'));
  const params = E.loadEconParams(rawParams, 'normal');
  const city = {
    id: 'target-city', ludnosc: 0, zdrowie: 0, czyStolica: false,
    maSpichlerz: false, maAkwedukt: false, magazynZywnosci: 0,
    specjalisci: [], kolejkaProdukcji: [],
    podziałHandlu: { procentNauka: 60, procentPieniadz: 30, procentLuksus: 10 },
    podziałPracy: { procentBudynki: 50 },
  };
  const tile = {
    terenBazowy: 'plytkie_morze', nakladka: 'brak', maRzeke: false,
    wlascicielEra: 3, ulepszeniaKeys: ['lodzie_rybackie'], ulepszenieKey: 'lodzie_rybackie',
  };
  const ctx = { wojskoZuzycieZywnosci: 0, strataFraction: 0, maMlyn: false, maCegielnia: false, maTargowisko: false, maMennica: false };
  function run(setting) {
    E.setEraRebalanceEnabledForTest(null);
    E.setWzrostSurowcowZEpoka(setting);
    const tileOut = E.tileYield(tile);
    const cityOut = E.cityYieldPerTurn(city, [tile], [], params, ctx);
    return {
      setting: setting === undefined ? 'missing/legacy-save' : setting,
      flat: E.isEraRebalanceImprovementFlat(),
      tile: tileOut,
      city: Object.fromEntries(['praca','pieniadz','zywnosc','nauka','luksus','kultura','zywnoscBrutto','handelBrutto','pracaTerenu','pracaBudynkow','pieniadzBudynkow','drewnoTerenu','kamienTerenu','glinaTerenu','rudaTerenu','rudaZelazaTerenu'].map(k => [k, cityOut[k]])),
    };
  }
  const cases = [run(undefined), run(false), run(true)];
  const expected = [{food:9,work:8,trade:8},{food:9,work:8,trade:8},{food:11,work:10,trade:10}];
  for (let i=0;i<cases.length;i++) {
    const c=cases[i], x=expected[i];
    if (c.tile.zywnosc!==x.food || c.tile.praca!==x.work || c.tile.handel!==x.trade || c.city.zywnoscBrutto!==x.food || c.city.pracaTerenu!==x.work || c.city.handelBrutto!==x.trade) throw new Error(`actual cityYieldPerTurn mismatch case ${i}: ${JSON.stringify(c)}`);
  }
  const result = {
    pin,
    method: 'actual exported cityYieldPerTurn and tileYield from bundled exact Web source; imported real helpers and data',
    fixture: { owner: 7, ownerEra: 3, terrain: 'plytkie_morze', overlay: 'brak', river: false, improvements: ['lodzie_rybackie'], population: 0, buildings: [] },
    data: { baseCoast: { food: 3, work: 2, trade: 2 }, boatBonusFood: 6 },
    sourceInputs: Object.keys(built.metafile.inputs).map(p => p.includes('/gra/') ? p.slice(p.indexOf('gra/')) : 'entry.ts').sort(),
    cases,
    deltaGrowthMinusFlat: Object.fromEntries(Object.keys(cases[0].city).map(k => [k, cases[2].city[k] - cases[0].city[k]])),
  };
  writeFileSync(outPath, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({outPath,cases:cases.map(c=>({setting:c.setting,flat:c.flat,tile:c.tile,city:{zywnoscBrutto:c.city.zywnoscBrutto,pracaTerenu:c.city.pracaTerenu,handelBrutto:c.city.handelBrutto,praca:c.city.praca,nauka:c.city.nauka,pieniadz:c.city.pieniadz}})),delta:result.deltaGrowthMinusFlat},null,2));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
