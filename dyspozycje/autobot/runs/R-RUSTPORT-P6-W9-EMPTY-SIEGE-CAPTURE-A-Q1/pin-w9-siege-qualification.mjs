import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';

const repo = '/workspace/scratch/62ccd77a6698/run-w9-a-20261202';
const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const gitShow = (path) => execFileSync('git', ['show', `${pin}:${path}`], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const extract = (source, name) => {
  const start = source.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`missing ${name}`);
  let depth = 0;
  let seen = false;
  for (let i = source.indexOf('{', start); i < source.length; i++) {
    if (source[i] === '{') { depth++; seen = true; }
    if (source[i] === '}') {
      depth--;
      if (seen && depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`unterminated ${name}`);
};
const unitPower = gitShow('gra/src/game/unit-power.ts');
const main = gitShow('gra/src/main.ts');
const fort = gitShow('gra/src/game/city-fortification.ts');
const cityBuiltSource = `function cityIsFortified(maMur, builtBuildingIds) { return maMur === true || builtBuildingIds.length > 0; }`;
const src = [
  extract(unitPower, 'isSiegeUnit'),
  extract(fort, 'canCaptureCity'),
  extract(fort, 'autoStormBreach'),
  cityBuiltSource,
  extract(main, 'fortifiedCityCaptureBlocked'),
  `function unitDefFor(u) { return u.def; }`,
].join('\n');
const js = stripTypeScriptTypes(src, { mode: 'strip' });
const api = new Function('cityBuilt', `${js}\nreturn { isSiegeUnit, fortifiedCityCaptureBlocked };`)({ get: () => [] });
const units = JSON.parse(gitShow('gra/data/units.json'));
const row = (name) => units.find((u) => u['Jednostka'] === name);
const taran = row('Taran');
const wojownik = row('Wojownik');
if (!taran || !wojownik) throw new Error('pin units missing Taran/Wojownik');
const city = { id: '900', maMur: true };
const built = { get: () => [] };
const run = (units) => api.fortifiedCityCaptureBlocked(city, units.map((def) => ({ def })));
const report = {
  pin,
  sourceSha256: {
    unitPower: createHash('sha256').update(unitPower).digest('hex'),
    main: createHash('sha256').update(main).digest('hex'),
    units: createHash('sha256').update(gitShow('gra/data/units.json')).digest('hex'),
  },
  categories: {
    Taran: { category: taran['Rola (linia)'], isSiegeUnit: api.isSiegeUnit(taran) },
    Wojownik: { category: wojownik['Rola (linia)'], isSiegeUnit: api.isSiegeUnit(wojownik) },
  },
  sceneRuleOnFortifiedEmptyCity: {
    attackerRosterWithTaran: { blocked: run([taran]), expected: false },
    attackerRosterWithoutMachine: { blocked: run([wojownik]), expected: true },
    offRosterMachine: { blocked: run([wojownik]), expected: true },
  },
};
if (!report.categories.Taran.isSiegeUnit || report.categories.Wojownik.isSiegeUnit || report.sceneRuleOnFortifiedEmptyCity.attackerRosterWithTaran.blocked || !report.sceneRuleOnFortifiedEmptyCity.attackerRosterWithoutMachine.blocked || !report.sceneRuleOnFortifiedEmptyCity.offRosterMachine.blocked) {
  throw new Error(JSON.stringify(report));
}
console.log(JSON.stringify(report, null, 2));
