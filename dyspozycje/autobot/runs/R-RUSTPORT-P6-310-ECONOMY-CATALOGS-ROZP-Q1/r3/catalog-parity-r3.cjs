'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const repo = process.argv[2];
const web = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const rust = 'dc287e5411a1547a474e63bb9e00416fd304275d';
const show = (rev, path) => execFileSync('git', ['-C', repo, 'show', `${rev}:${path}`], { encoding: 'buffer', maxBuffer: 1 << 26 });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const files = ['units.json', 'buildings.json', 'econ-params.json', 'civ-matrix.json', 'wonders.json', 'society-params.json', 'terrain-improvements.json'];
const catalogs = files.map(file => {
  const a = show(web, `gra/data/${file}`), b = show(rust, `rust-port/engine/data/${file}`);
  return { file, webBytes: a.length, webSha256: sha(a), rustBytes: b.length, rustSha256: sha(b), byteIdentical: a.equals(b) };
});
const webTerrainModule = show(web, 'gra/src/game/terrain-improvements.ts').toString();
const webLoader = show(web, 'gra/src/data/loader.ts').toString();
const rustTerrainModule = show(rust, 'rust-port/engine/src/data/terrain_map.rs').toString();
const rustLoader = show(rust, 'rust-port/engine/src/data/loader.rs').toString();
const rustImprovements = show(rust, 'rust-port/engine/src/domain/improvements.rs').toString();
const webJson = JSON.parse(show(web, 'gra/data/terrain-improvements.json'));
const rustJson = JSON.parse(show(rust, 'rust-port/engine/data/terrain-improvements.json'));
const webBoats = webJson.lodzie_rybackie.bonus;
const rustBoats = rustJson.lodzie_rybackie.bonus;
assert.ok(webTerrainModule.includes("import improvementsJson from '../../data/terrain-improvements.json'"));
assert.ok(!webLoader.includes('terrain-improvements.json'));
assert.ok(rustTerrainModule.includes('include_str!("../../data/terrain-improvements.json")'));
assert.ok(rustLoader.includes('terrain_improvements: TerrainImprovementsFile => "terrain-improvements.json"'));
assert.notDeepEqual(webBoats, rustBoats);
const result = {
  pins: { web, rust }, catalogs,
  provenance: {
    webStandaloneFile: 'gra/data/terrain-improvements.json',
    webImporter: 'gra/src/game/terrain-improvements.ts',
    webImporterIsSeparateFromGameDataLoader: true,
    rustStaticFile: 'rust-port/engine/data/terrain-improvements.json',
    rustInclude: 'rust-port/engine/src/data/terrain_map.rs',
    rustLoaderField: 'rust-port/engine/src/data/loader.rs',
    rustHasImprovementCatalogParser: /ImprovementCatalog::from_json\(TERRAIN_IMPROVEMENTS_JSON\)/.test(rustImprovements),
    rustCatalogUsedByEngineFunctions: /improvement_catalog\(\)\.row/.test(show(rust, 'rust-port/engine/src/domain/improvement_build.rs').toString()),
  },
  semanticExample: { key: 'lodzie_rybackie.bonus', web: webBoats, rust: rustBoats, equal: JSON.stringify(webBoats) === JSON.stringify(rustBoats) },
};
console.log(JSON.stringify(result, null, 2));
