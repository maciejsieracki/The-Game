// Oracle of R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230 (stage A, city Science), web pin 07d2fbd72.
// Runs the real web `foundCityAt` and `advanceCityEconomy` on the inputs written by the Rust test
// `dump_nauka_inputs` and stores the Science of every city. The web sources come from `git archive` of the pin into a
// work directory outside the repository (no build and no dev server in gra/).
//
// Usage: node gen-nauka.mjs <REPO_ROOT> <WORK_DIR> <ESBUILD_MAIN_JS> <NODE_MODULES>
// <NODE_MODULES> holds `three` (the version of the pin's gra/package.json), imported by the web bundle.
// Reads nauka-inputs.json and writes nauka-expected.json next to this file.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [repoRoot, workDir, esbuildMain, nodeModules] = process.argv.slice(2);
if (!repoRoot || !workDir || !esbuildMain || !nodeModules) {
  throw new Error('usage: <REPO_ROOT> <WORK_DIR> <ESBUILD_MAIN_JS> <NODE_MODULES>');
}
const here = dirname(fileURLToPath(import.meta.url));
const PIN = execFileSync('git', ['-C', repoRoot, 'rev-parse', '07d2fbd72'], { encoding: 'utf8' }).trim();
rmSync(workDir, { recursive: true, force: true });
mkdirSync(workDir, { recursive: true });
execFileSync('git', ['-C', repoRoot, 'archive', '-o', join(workDir, 'pin.tar'), PIN, 'gra/src', 'gra/data']);
execFileSync('tar', ['-xf', join(workDir, 'pin.tar'), '-C', workDir]);
const esbuild = await import(pathToFileURL(esbuildMain).href);
const built = await esbuild.build({
  stdin: {
    contents: [
      "export { advanceCityEconomy } from './turn-economy';",
      "export { foundCityAt } from './cities';",
      "export { freshOwnerDefaultPodzialHandlu } from './empire-handel-split';",
      "export { aiSeedPodzialHandlu } from './ai';",
      "export { loadGameData } from '../data/loader';",
    ].join('\n'),
    resolveDir: join(workDir, 'gra/src/game'), loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', loader: { '.json': 'json', '.png': 'dataurl' }, nodePaths: [nodeModules],
});
const bundleFile = join(workDir, 'web-bundle.mjs');
writeFileSync(bundleFile, built.outputFiles[0].text);
const web = await import(pathToFileURL(bundleFile).href);
const data = web.loadGameData();

// Terrain of the port's playable tiles, as `render_frame::build_terrain` maps them; forest is a separate overlay.
const TERRAIN = {
  Grassland: 'laka', Plains: 'rownina', Hills: 'wzgorza', Mountains: 'gory', // i18n-allow: web terrain keys
  Desert: 'pustynia', Polar: 'polarny', ShallowWater: 'plytkie_morze', Water: 'morze', // i18n-allow: web terrain keys
};
const DIFFICULTY = { 'Łatwy': 'easy', Normalny: 'normal', Trudny: 'hard' };

function webMap(s) {
  const hexes = {};
  for (const [q, r, terrain, forest] of s.tiles) {
    const terenBazowy = TERRAIN[terrain];
    const nakladka = forest ? 'las' : 'brak';
    hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy, nakladka, rzeka: { obecna: false } };
  }
  for (const [q, r, river, deposit] of s.features) {
    const hex = hexes[`${q},${r}`];
    if (!hex) continue;
    hex.rzeka = { obecna: river };
    if (deposit !== null) hex.zloze = deposit;
  }
  for (const [q, r, one, many] of s.improvements) {
    const hex = hexes[`${q},${r}`];
    if (!hex) continue;
    if (one !== null) hex.ulepszenie = one;
    if (many !== null) hex.ulepszenia = many;
  }
  return { szerokoscQ: 1000, wysokoscR: 1000, hexes, seed: 1, rzeki: [], riverPaths: [] };
}

const all = JSON.parse(readFileSync(join(here, 'nauka-inputs.json'), 'utf8'));
const scenarios = {};
for (const [name, s] of Object.entries(all)) {
  if (s.epochId !== 'kamien') throw new Error(`${name}: only the Stone epoch start is modelled`);
  const difficulty = DIFFICULTY[s.difficulty];
  if (!difficulty) throw new Error(`${name}: unknown difficulty ${s.difficulty}`);
  const map = webMap(s);
  const cities = s.cities.map((c) => {
    // The founding values come from the web founding function; the list is empty only to skip distance checks.
    const city = web.foundCityAt(c.q, c.r, c.owner, [], map, `city-${c.id}`);
    if (!city) throw new Error(`${name}: the web refuses to found city ${c.id}`);
    city.id = String(c.id);
    city.population = c.population;
    return city;
  });
  const built = new Map(s.cities.map((c) => [String(c.id), c.built]));
  const civs = new Map(Object.entries(s.civs).filter(([, v]) => v).map(([k, v]) => [Number(k), v]));
  const human = new Set(s.cities.filter((c) => c.human).map((c) => c.owner));
  const handel = new Map(s.cities.map((c) => [c.owner,
    human.has(c.owner) ? web.freshOwnerDefaultPodzialHandlu() : web.aiSeedPodzialHandlu()]));
  const humanTechs = s.techs[String([...human][0])] ?? [];
  const result = web.advanceCityEconomy(
    cities, map, data, difficulty, [], new Map(), built, 1, new Set(humanTechs), civs, new Map(),
    () => 1, (owner) => new Set(s.techs[String(owner)] ?? []), 'wysoki', new Map(), new Map(), new Map(), new Map(),
    () => false, undefined, undefined, handel,
  );
  scenarios[name] = Object.fromEntries(result.perCity.map((t) => [t.cityId, t.nauka]));
}
writeFileSync(join(here, 'nauka-expected.json'), `${JSON.stringify({ pin: PIN, scenarios }, null, 1)}\n`);
console.log(JSON.stringify(scenarios));
