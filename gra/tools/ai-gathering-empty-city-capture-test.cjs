'use strict';
// R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-FIX-Q1 (decyzja Q57=C):
// jednostka AI w zbiórce kampanii generała, stojąca obok PUSTEGO miasta wroga w stanie wojny,
// przejmuje je w tej turze (move z targetCityId) zamiast iść do wodza.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const ROOT = path.resolve(__dirname, '..');
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-empty-city-capture-'));
const entry = path.join(workDir, 'entry.ts');
const bundle = path.join(workDir, 'bundle.cjs');
fs.writeFileSync(entry, `export { decideAITurn } from ${JSON.stringify(path.join(ROOT, 'src/game/ai'))};
export { reconcileAiGeneralWarCampaign, recordAiGeneralGatherTurn } from ${JSON.stringify(path.join(ROOT, 'src/game/ai-general-war-campaign'))};
export { hexDistance as hexDistanceForTest } from ${JSON.stringify(path.join(ROOT, 'src/units/setup'))};
`, 'utf8');
try {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent' });
} catch (error) { console.error(error.message || error); process.exit(1); }
const M = require(bundle);
let passed = 0, failed = 0;
function check(label, ok, detail) {
  if (ok) { passed++; console.log('PASS:', label); }
  else { failed++; console.error('FAIL:', label, detail ?? ''); }
}
function unit(id, q, r, extra = {}) {
  return { id, ownerId: 1, typeId: 'Wojownik', category: 'miecznik', q, r,
    ruch: 2, ruchLeft: 2, hp: 30, isGeneral: false, ...extra };
}
function enemyUnit(id, q, r) {
  return { id, ownerId: 2, typeId: 'Wojownik', category: 'miecznik', q, r,
    ruch: 2, ruchLeft: 2, hp: 30, isGeneral: false };
}
function makeMap(w = 22, h = 10) {
  const hexes = {};
  for (let q = 0; q < w; q++) for (let r = 0; r < h; r++) hexes[`${q},${r}`] = {
    coords: { q, r }, terenBazowy: 'laka', nakladka: 'brak', ulepszenie: 'brak', wlasciciel: null,
    wioska: { istnieje: false, ludnosc: 0 }, widocznosc: {}, rzeka: { obecna: false, krawedzie: [] },
  };
  return { szerokoscQ: w, wysokoscR: h, hexes, seed: 1, riverPaths: [] };
}
const data = { units: [{ Jednostka: 'Wojownik', Typ: 'Melee', Health: 30, Ruch: 2 }], buildings: [],
  terrainYields: { terrain_types: [] }, aiParams: {} };
function makeCities(extraEnemy = {}) {
  return [
    { id: 'home', ownerId: 1, q: 3, r: 4, population: 5, budynki: [] },
    { id: 'enemy-empty', ownerId: 2, q: 18, r: 4, population: 5, budynki: [], ...extraEnemy },
  ];
}
// Kampania w etapie zbiórki: wódz stoi na swoim punkcie zbiórki, zbiórka trwa (stage gathering).
function gatheringOpts(turn, extra = {}) {
  const leader = unit('general-1', 3, 4, { isGeneral: true });
  const campaign = {
    stage: 'gathering', generalUnitId: leader.id, rallyQ: leader.q, rallyR: leader.r,
    gatherTurnsCompleted: 1, lastGatherTurn: turn - 1, turn,
    target: { ownerId: 2, cityId: 'enemy-empty', q: 18, r: 4 },
  };
  return { leader, opts: { currentTurn: turn, aiGeneralWarCampaign: campaign, ...extra } };
}
const map = makeMap();

// --- Scenariusz z FAKTY: jednostka obok pustego miasta wroga w zbiórce przejmuje je od razu.
{
  const { leader, opts } = gatheringOpts(5);
  const scout = unit('infantry-adjacent', 17, 4);
  const units = [leader, scout];
  const cmds = M.decideAITurn(1, units, makeCities(), map, data, opts);
  check('gathering: unit adjacent to EMPTY enemy city captures it this turn (move with targetCityId)',
    cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === 'enemy-empty'
      && c.toQ === 18 && c.toR === 4),
    JSON.stringify(cmds));
  check('gathering: capture order does not put the capturing unit on the general march',
    !cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === undefined));
  check('gathering: campaign stays in gathering (no state change caused by capture)',
    opts.aiGeneralWarCampaign.stage === 'gathering');
}

// --- Kontrola 2: miasto Z obrońcą nie jest przejmowane w zbiórce (jednostka wróga na heksie miasta).
{
  const { leader, opts } = gatheringOpts(5);
  const scout = unit('infantry-adjacent', 17, 4);
  const defender = enemyUnit('enemy-defender', 18, 4);
  const cmds = M.decideAITurn(1, [leader, scout, defender], makeCities(), map, data, opts);
  check('gathering control: city with an enemy unit on its hex is not captured (defender present)',
    !cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === 'enemy-empty'),
    JSON.stringify(cmds));
}

// --- Kontrola 3: miasto z murem nie jest pustym miastem do przejęcia w zbiórce.
{
  const { leader, opts } = gatheringOpts(5);
  const scout = unit('infantry-adjacent', 17, 4);
  const cmds = M.decideAITurn(1, [leader, scout], makeCities({ maMur: true }), map, data, opts);
  check('gathering control: walled (maMur) empty city is not captured in gathering',
    !cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === 'enemy-empty'));
}

// --- Kontrola 4: jednostka NIE przy mieście (dystans 2) zbiera się jak dotąd, nie opuszcza zbiórki.
{
  const { leader, opts } = gatheringOpts(5);
  const far = unit('infantry-far', 16, 4);
  const cmds = M.decideAITurn(1, [leader, far], makeCities(), map, data, opts);
  check('gathering control: unit two hexes from empty city keeps mustering toward the General',
    cmds.some(c => c.type === 'move' && c.unitId === far.id && c.targetCityId === undefined)
      && !cmds.some(c => c.type === 'move' && c.unitId === far.id && c.targetCityId === 'enemy-empty'));
}

// --- Kontrola 5: brak wojny z właścicielem miasta -> brak przejęcia z zbiórki.
{
  const { leader, opts } = gatheringOpts(5, { canEngageOwner: () => false });
  const scout = unit('infantry-adjacent', 17, 4);
  const cmds = M.decideAITurn(1, [leader, scout], makeCities(), map, data, opts);
  check('gathering control: no war with owner -> no empty-city capture',
    !cmds.some(c => c.type === 'move' && c.targetCityId === 'enemy-empty'));
}

// --- Kontrola 6: dwie jednostki obok TEGO SAMEGO pustego miasta (18,4) -> tylko jedna przejmuje
// w tej turze; druga (18,3, sąsiad miasta, dystans 1) zostaje w zbiórce i idzie do wodza.
// Mutacja usuwająca !claimedCityIds.has(c.id) musi być wykryta przez tę kontrolę.
{
  const { leader, opts } = gatheringOpts(5);
  const a = unit('infantry-a', 17, 4);
  const b = unit('infantry-b', 18, 3);
  const cmds = M.decideAITurn(1, [leader, a, b], makeCities(), map, data, opts);
  const capturing = cmds.filter(c => c.type === 'move' && c.targetCityId === 'enemy-empty');
  check('gathering: at most one unit claims the same empty city per turn (exactly one here)',
    capturing.length === 1, JSON.stringify(capturing));
  check('gathering control: the second adjacent unit (not claiming) keeps mustering toward the General',
    cmds.some(c => c.type === 'move' && c.unitId === b.id && c.targetCityId === undefined),
    JSON.stringify(cmds));
}

// --- Kontrola 7: miasto z palisadą (budynek obronny w cityBuildings) nie jest przejmowane w zbiórce.
{
  const { leader, opts } = gatheringOpts(5, { cityBuildings: { 'enemy-empty': ['palisada'] } });
  const scout = unit('infantry-adjacent', 17, 4);
  const cmds = M.decideAITurn(1, [leader, scout], makeCities(), map, data, opts);
  check('gathering control: city with palisada (cityBuildings) is not captured in gathering',
    !cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === 'enemy-empty'),
    JSON.stringify(cmds));
}

// --- Kontrola 8: miasto poza widocznością gracza (visibleHexes bez jego heksu) nie jest przejmowane.
{
  const { leader, opts } = gatheringOpts(5, { visibleHexes: new Set() });
  const scout = unit('infantry-adjacent', 17, 4);
  const cmds = M.decideAITurn(1, [leader, scout], makeCities(), map, data, opts);
  check('gathering control: city not visible to the AI is not captured in gathering',
    !cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === 'enemy-empty'),
    JSON.stringify(cmds));
}

// --- Kontrola 9: bramka wojny z WŁAŚCICIELEM pustego miasta (helper, nie kampania).
// Kampania celuje w właściciela 2 (wojna jest). Obok jednostki stoi PUSTE miasto właściciela 3,
// z którym AI NIE jest w stanie wojny (canEngageOwner: o !== 3) i które jest PIERWSZE na liście
// miast (helper bierze pierwsze pasujące). Bez bramki wojny helper wybrałby je -> mutacja usuwająca
// aiCanEngageOwner z helpera musi tu failować. Oczekiwane: przejęcie tylko miasta właściciela 2.
{
  const { leader, opts } = gatheringOpts(5, { canEngageOwner: o => o !== 3 });
  const scout = unit('infantry-adjacent', 17, 4);
  const cities = [
    { id: 'third-empty', ownerId: 3, q: 16, r: 4, population: 5, budynki: [] },
    { id: 'home', ownerId: 1, q: 3, r: 4, population: 5, budynki: [] },
    { id: 'enemy-empty', ownerId: 2, q: 18, r: 4, population: 5, budynki: [] },
  ];
  check('gathering control fixture: third-empty is adjacent to the scout (hex distance 1)',
    M.hexDistanceForTest(17, 4, 16, 4) === 1);
  const cmds = M.decideAITurn(1, [leader, scout], cities, map, data, opts);
  check('gathering control: adjacent EMPTY city of an owner we are NOT at war with is not captured',
    !cmds.some(c => c.type === 'move' && c.targetCityId === 'third-empty'), JSON.stringify(cmds));
  check('gathering control: war-owner empty city is still captured when the non-war city is also adjacent',
    cmds.some(c => c.type === 'move' && c.unitId === scout.id && c.targetCityId === 'enemy-empty'),
    JSON.stringify(cmds));
}

console.log(`\nai-gathering-empty-city-capture: ${passed} passed, ${failed} failed`);
try { fs.rmSync(workDir, { recursive: true, force: true }); } catch { /* ignore */ }
if (failed > 0) process.exit(1);
