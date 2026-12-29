'use strict';
/** Focused #48 v3 regression: additive caps, shared player/AI gates, UI catalog, legacy queues. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const root = path.resolve(__dirname, '..');
const entry = path.join(__dirname, '.cap24-v3-entry.ts');
const bundle = path.join(__dirname, '.cap24-v3-bundle.cjs');
fs.writeFileSync(entry, `
export { cityPopulationCap, cityPopulationCapDisplay, resolvePopulationCapMatrixDelta, loadEconParams } from '../src/game/economy';
export { applyFractionalGrowthV85 } from '../src/game/population-growth-v85';
export { cityBuildingPrereqsMet, availableProduction, eraBuildingCatalog, advanceProduction, insertAtFront } from '../src/game/production';
export { chooseCityProduction, loadDifficultyParams } from '../src/game/ai';
export { advanceCityEconomy } from '../src/game/turn-economy';
export { serializeGame, deserializeGame } from '../src/game/save';
`);
try {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: root, logLevel: 'silent' });
  const M = require(bundle);
  const read = f => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));
  const buildings = read('buildings.json');
  const econParamsRaw = read('econ-params.json');
  const params = M.loadEconParams(econParamsRaw, 'normal');
  const cap = (granary, well, aqueduct, bath, delta = 0) => M.cityPopulationCap(
    aqueduct, granary !== 'none', params, delta, granary === 'ii', well, bath,
  );
  let count = 0;
  const ok = (condition, name) => { assert.ok(condition, name); count++; };

  // 3 granary states × every water-building combination, including invalid legacy facts.
  for (const granary of ['none', 'i', 'ii']) for (const well of [false, true])
    for (const aqueduct of [false, true]) for (const bath of [false, true]) {
      const gb = granary === 'ii' ? 7 : granary === 'i' ? 3 : 0;
      const expected = 5 + gb + (well ? 4 : 0) + (well && aqueduct ? 4 : 0) + (well && aqueduct && bath ? 4 : 0);
      ok(cap(granary, well, aqueduct, bath) === expected, `combination ${granary}/${well}/${aqueduct}/${bath} => ${expected}`);
    }
  ok(cap('none', true, true, true) === 17, 'water chain alone gives 17');
  ok(cap('ii', true, true, true) === 24, 'full standard stack gives 24');
  ok(cap('ii', true, true, true, 2) === 26, 'approved civ delta +2 raises cap to 26');
  ok(cap('ii', true, true, true, 99) === 24, 'unsupported civ delta ignored');
  ok(cap('none', false, false, true) === 5, 'legacy bath without the water chain grants no cap');

  // City-panel threshold rows use the same structure and civ modifier as economy growth.
  const civCases = [['rzymianie', 2], ['grecy', 1], ['zulusi', -1], [undefined, 0]];
  for (const [civKey, delta] of civCases) {
    ok(M.resolvePopulationCapMatrixDelta(civKey) === delta, `panel test civ ${civKey ?? 'none'} resolves ${delta}`);
    for (const granary of ['none', 'i', 'ii']) for (const well of [false, true])
      for (const aqueduct of [false, true]) for (const bathBuilt of [false, true]) {
        const input = { maAkwedukt: aqueduct, maSpichlerz: granary !== 'none',
          maSpichlerzII: granary === 'ii', maStudnia: well, maLaznia: bathBuilt, civKey };
        const panel = M.cityPopulationCapDisplay(input, params);
        const noAquaEconomy = M.cityPopulationCap(false, input.maSpichlerz, params, delta,
          input.maSpichlerzII, well, false);
        const aquaEconomy = M.cityPopulationCap(true, input.maSpichlerz, params, delta,
          input.maSpichlerzII, well, bathBuilt);
        ok(panel.popCapBezAkweduktu === noAquaEconomy, `panel no-Aqueduct cap matches economy ${civKey}/${granary}/${well}/${aqueduct}/${bathBuilt}`);
        ok(panel.popCapSpichlerz === noAquaEconomy, `panel Granary row includes Well/civ delta ${civKey}/${granary}/${well}/${aqueduct}/${bathBuilt}`);
        ok(panel.popCapZAkweduktem === aquaEconomy, `panel Aqueduct cap matches economy ${civKey}/${granary}/${well}/${aqueduct}/${bathBuilt}`);
        ok(panel.popCapAktualny === (aqueduct ? aquaEconomy : noAquaEconomy), `panel current cap matches economy ${civKey}/${granary}/${well}/${aqueduct}/${bathBuilt}`);
      }
  }

  // Actual player growth helper: preserves population above a new cap and never deletes citizens.
  const growth = (pop, granary, well, aqueduct, bath, delta = 0) => M.applyFractionalGrowthV85(
    { population: pop, wzrostUlamkowy: 0.75 }, 100, true, aqueduct, params,
    granary !== 'none', delta, granary === 'ii', well, bath,
  );
  ok(growth(23, 'ii', true, true, true).nowaLudnosc === 24, 'full stack grows 23 → 24');
  ok(growth(24, 'ii', true, true, true).nowaLudnosc === 24, 'full stack stops at 24');
  ok(growth(27, 'none', false, false, true).nowaLudnosc === 27, 'legacy over-cap population remains intact');

  const bath = buildings.find(b => b.id === 'laznia_publiczna');
  const wellDef = buildings.find(b => b.id === 'studnia');
  const aqueductDef = buildings.find(b => b.id === 'akwedukt');
  const gameData = { buildings, units: [], civs: read('civs.json'), econParams: econParamsRaw,
    societyParams: read('society-params.json'), tech: read('tech.json'), aiParams: read('ai-params.json') };
  const allTechs = [...new Set(buildings.map(b => b.techUnlock).filter(t => t && t !== '-' && t !== '—'))];
  const city = { id: 'legacy', ownerId: 1, q: 0, r: 0, population: 12, name: 'Legacy' };
  const eligible = built => M.availableProduction(city, gameData, allTechs, {
    epoch: 10, builtBuildingIds: built, showResourceGatedBuildings: true,
  }).some(i => i.id === 'laznia_publiczna');
  ok(!eligible(['laznia_publiczna']), 'old save cannot queue another Bath without chain');
  ok(!eligible(['studnia']), 'player production blocks Bath after Well only');
  ok(eligible(['studnia', 'akwedukt']), 'player production enables Bath after both completed prerequisites');
  const catalogMissing = M.eraBuildingCatalog(gameData, allTechs, {
    epoch: bath.epokaWejscia, builtBuildingIds: ['studnia'], showResourceGatedBuildings: true,
  }).find(i => i.id === 'laznia_publiczna');
  ok(catalogMissing && catalogMissing.status === 'locked', 'UI building catalog keeps Bath visible but locked');
  ok(M.cityBuildingPrereqsMet('laznia_publiczna', ['studnia', 'akwedukt'], buildings), 'shared AI/player gate accepts full chain');
  ok(!M.cityBuildingPrereqsMet('laznia_publiczna', ['studnia'], buildings), 'shared AI/player gate rejects Well-only state');

  // A stale saved order that reaches completion is returned intact at its paid progress until unlocked.
  const stale = { kolejka: [{ kind: 'budynek', id: 'laznia_publiczna', nazwa: bath.nazwa, koszt: 50 },
    { kind: 'budynek', id: 'akwedukt', nazwa: aqueductDef.nazwa, koszt: 40 }], postep: 45 };
  const loaded = M.deserializeGame(M.serializeGame({ wersja: 3, tura: 9, units: [],
    cities: [{ id: 'legacy', ownerId: 1, q: 0, r: 0, population: 12, name: 'Legacy' }],
    exploredByHuman: [[0, []]], gracze: [], humanOwnerIds: [0], activeHumanOwnerId: 0,
    cityProd: { legacy: stale }, cityBuilt: { legacy: ['laznia_publiczna', 'spichlerz_ii'] } }));
  ok(loaded.cityBuilt.legacy.includes('laznia_publiczna') && loaded.cities[0].population === 12,
    'save/load round trip preserves legacy buildings and population');
  ok(loaded.cityProd.legacy.postep === 45 && loaded.cityProd.legacy.kolejka.length === 2,
    'save/load round trip preserves paid production progress and queue order');
  const loadedBuilt = loaded.cityBuilt.legacy;
  const loadedQueue = loaded.cityProd.legacy;
  ok(cap('ii', false, false, true) === 12 && !M.cityBuildingPrereqsMet('laznia_publiczna', loadedBuilt, buildings),
    'legacy save Bath does not gain water-chain capacity or completion permission');
  const advanced = M.advanceProduction(loadedQueue, 5);
  ok(advanced.completed?.id === 'laznia_publiczna', 'legacy paid Bath order reaches deferred completion');
  const deferred = M.insertAtFront(advanced.prod, advanced.completed, advanced.completed.koszt);
  ok(deferred.kolejka[0].id === 'laznia_publiczna' && deferred.postep === 50,
    'deferred Bath retains full paid work and front position');
  ok(deferred.kolejka[1].id === 'akwedukt' && deferred.kolejka.length === 2,
    'deferral preserves the rest of the paid build queue');
  ok(!M.cityBuildingPrereqsMet(deferred.kolejka[0].id, loadedBuilt, buildings),
    'stale saved queue remains blocked until its same-city chain is complete');
  ok(M.cityBuildingPrereqsMet(deferred.kolejka[0].id, ['studnia', 'akwedukt'], buildings),
    'same saved order is eligible once the chain completes');

  // AI uses the same completed-building gate (without relying on engine callback).
  const aiMap = { szerokoscQ: 4, wysokoscR: 4, hexes: {}, seed: 1, riverPaths: [] };
  const aiCity = [{ id: 'ai', ownerId: 2, q: 1, r: 1, population: 8, name: 'AI' }];
  const aiData = { ...gameData, buildings: [bath], units: [], terrainYields: { terrain_types: [] } };
  const aiDiff = M.loadDifficultyParams(aiData, 2);
  const choose = built => M.chooseCityProduction('ai', aiCity, [], 2, aiData,
    { wojsko: 0, nauka: 0, ekonomia: 0, obrona: 0 }, { cityBuildings: { ai: built }, isProductionAllowed: (_id, itemId) => itemId === 'laznia_publiczna' }, aiMap, aiDiff);
  ok(choose(['studnia']) !== 'laznia_publiczna', 'AI does not choose Bath from Well-only legacy state');
  ok(choose(['studnia', 'akwedukt']) === 'laznia_publiczna', 'AI chooses Bath after both completed prerequisites');

  // Full economy tick for player and AI, then the shared end-turn growth step.
  const turnCities = [
    { id: 'p', ownerId: 0, q: 0, r: 0, population: 23, name: 'P', magazynZywnosci: 0, surowce: {}, poziomRacji: 6, wzrostUlamkowy: 0.99 },
    { id: 'a', ownerId: 2, q: 2, r: 0, population: 23, name: 'A', magazynZywnosci: 0, surowce: {}, poziomRacji: 6, wzrostUlamkowy: 0.99 },
  ];
  const tick = M.advanceCityEconomy(turnCities, { hexes: {} }, gameData, 'normal', [], new Map(),
    new Map([['p', ['spichlerz_ii', 'studnia', 'akwedukt', 'laznia_publiczna']],
      ['a', ['spichlerz_ii', 'studnia', 'akwedukt', 'laznia_publiczna']]]), 3,
    new Set(), new Map([[0, 'grecy'], [2, 'rzymianie']]));
  ok(tick.perCity.length === 2, 'one complete economy tick includes player and AI cities');
  for (const id of ['p', 'a']) {
    const t = tick.perCity.find(x => x.cityId === id);
    const result = M.applyFractionalGrowthV85({ population: t.ludnoscPrzed, wzrostUlamkowy: 0.99 },
      100, true, true, params, true, 0, true, true, true);
    ok(result.nowaLudnosc === 24, `${id} full-turn growth uses the same additive cap`);
  }

  // Guard wiring for actual completion and disabled-row reason in the product UI.
  const mainSrc = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(root, 'src/ui/cityPanel.ts'), 'utf8');
  ok(/cityBuildingPrereqsMet\(completed\.id, blt, data\.buildings\)/.test(mainSrc)
    && /insertAtFront\(prodAfterAdvance, completed, completed\.koszt\)/.test(mainSrc),
    'end-turn completion guard defers old queued buildings without refunding work');
  ok(/CITY_BUILDING_PREREQ_ALL\[entry\.id\]/.test(uiSrc)
    && /formatBuildingCatalogLockHint\(entry, data, techs, brakZasobow, prodCtx\.builtBuildingIds\)/.test(uiSrc),
    'UI lock hint names missing same-city buildings');
  ok(/cityPopulationCapDisplay\(\{[\s\S]*civKey: rawCivKeyForGrowth/.test(uiSrc)
    && /const \{ popCapBezAkweduktu, popCapSpichlerz, popCapZAkweduktem, popCapAktualny \} = popCapDisplay/.test(uiSrc),
    'city panel renders all population thresholds from shared civ-aware economy helper');
  const docsRoot = [path.resolve(root, '../docs'), path.resolve(root, '../../docs')].find(p => fs.existsSync(p));
  assert.ok(docsRoot, 'guide source directory found'); count++;
  const docs6 = fs.readFileSync(path.join(docsRoot, 'PORADNIK-GRACZA/06-miasto-spoleczenstwo.md'), 'utf8');
  const docs3 = fs.readFileSync(path.join(docsRoot, 'PORADNIK-GRACZA/03-pasek-zasobow.md'), 'utf8');
  const wiki = JSON.parse(fs.readFileSync(path.join(root, 'src/data/wikiBundle.json'), 'utf8'));
  ok(docs6.includes('Standardowe maksimum wynosi **24**') && !docs6.includes('maksymalnie **6**'),
    'society guide documents the new cap and no longer claims six');
  ok(docs3.includes('standardowego maksimum 24') && !docs3.includes('limit 6 (bez Akweduktu)'),
    'resource bar guide no longer claims six');
  ok(wiki.encyklopedia?.some?.(x => x.slug === 'akwedukt') || wiki.hasla?.some?.(x => x.slug === 'akwedukt'),
    'generated wiki bundle contains the new Aqueduct page');
  ok(wiki.encyklopedia?.some?.(x => x.slug === 'spichlerz_ii') || wiki.hasla?.some?.(x => x.slug === 'spichlerz_ii'),
    'generated wiki bundle contains the Royal Granary page');
  console.log(`cap24-v3-test: ${count} assertions passed`);
} finally {
  try { fs.unlinkSync(entry); } catch (_) {}
  try { fs.unlinkSync(bundle); } catch (_) {}
}
