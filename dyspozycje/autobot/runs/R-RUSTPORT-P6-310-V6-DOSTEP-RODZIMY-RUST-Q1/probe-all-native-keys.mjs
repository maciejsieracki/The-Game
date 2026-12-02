import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = process.argv[2] ?? '/workspace/scratch/62ccd77a6698/The-Game';
const web = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const files = {
  gold: 'gra/src/game/zloto-access.ts', improvement: 'gra/src/game/terrain-improvements.ts', main: 'gra/src/main.ts',
  territory: 'gra/src/map/territory.ts', okolica: 'gra/src/game/okolica.ts', cache: 'gra/src/game/trade-routes.ts',
  braz: 'gra/src/game/braz-access.ts', iron: 'gra/src/game/zelazo-access.ts', livestock: 'gra/src/game/livestock-unlock.ts',
  goods: 'gra/src/game/diplomacy-goods.ts', params: 'gra/data/miasto-params.json', improvementData: 'gra/data/terrain-improvements.json',
};
function show(file) { return execFileSync('git', ['-C', repo, 'show', `${web}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }
function blob(file) { return execFileSync('git', ['-C', repo, 'rev-parse', `${web}:${file}`], { encoding: 'utf8' }).trim(); }
function takeFunction(source, name) {
  const start = Math.max(source.indexOf(`export function ${name}`), source.indexOf(`function ${name}`));
  assert.notEqual(start, -1, `missing function ${name}`);
  const paramStart = source.indexOf('(', start);
  let parens = 0, sigQuote = '', sigEscape = false, paramEnd = -1;
  for (let i = paramStart; i < source.length; i++) {
    const c = source[i];
    if (sigQuote) { if (sigEscape) sigEscape = false; else if (c === '\\') sigEscape = true; else if (c === sigQuote) sigQuote = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { sigQuote = c; continue; }
    if (c === '(') parens++;
    if (c === ')' && --parens === 0) { paramEnd = i; break; }
  }
  assert.notEqual(paramEnd, -1, `unclosed signature ${name}`);
  const bodyStart = source.indexOf('{', paramEnd + 1);
  let depth = 0, quote = '', lineComment = false, blockComment = false, escape = false;
  for (let i = bodyStart; i < source.length; i++) {
    const c = source[i], n = source[i + 1];
    if (lineComment) { if (c === '\n') lineComment = false; continue; }
    if (blockComment) { if (c === '*' && n === '/') { blockComment = false; i++; } continue; }
    if (quote) { if (escape) { escape = false; continue; } if (c === '\\') { escape = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && n === '/') { lineComment = true; i++; continue; }
    if (c === '/' && n === '*') { blockComment = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1).replace(/^export\s+/, '');
  }
  throw new Error(`unclosed function ${name}`);
}
function takeConstObject(source, name) {
  const start = source.indexOf(`const ${name}`); assert.notEqual(start, -1, `missing const ${name}`);
  const brace = source.indexOf('{', source.indexOf('=', start)); let depth = 0, quote = '', escape = false;
  for (let i = brace; i < source.length; i++) {
    const c = source[i];
    if (quote) { if (escape) escape = false; else if (c === '\\') escape = true; else if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) return source.slice(start, i + 1).replace(/:\s*Readonly<Record<string, string>>/, '');
  }
  throw new Error(`unclosed object ${name}`);
}
function compile(code, names, context = {}) {
  const ctx = vm.createContext(context);
  vm.runInContext(`${stripTypeScriptTypes(code, { mode: 'strip' })}\nglobalThis.api={${names.join(',')}};`, ctx);
  return ctx.api;
}
function fn(src, name) { return takeFunction(src, name); }
const src = Object.fromEntries(Object.entries(files).map(([k,v])=>[k,show(v)]));
const impData = JSON.parse(show(files.improvementData));
const params = JSON.parse(show(files.params));
const rangeMin = params.zasieg_okolicy_baza.wartosc, rangeCap = params.zasieg_okolicy_max.wartosc;
const norm = compile([takeConstObject(src.improvement,'LEGACY_KEY_ALIASES'), fn(src.improvement,'normalizeImprovementKey')].join('\n'), ['normalizeImprovementKey'], { IMPROVEMENTS: impData });
const gold = compile([fn(src.gold,'improvementKeysOnPlaced'), fn(src.gold,'countKopalnieZlota'), fn(src.gold,'empireHasKopalniaZlota')].join('\n'), ['empireHasKopalniaZlota'], { normalizeImprovementKey:norm.normalizeImprovementKey, KOPALNIA_ZLOTA_KEY:'kopalnia_zlota' });
const braz = compile([fn(src.braz,'improvementKeysOnPlaced'), fn(src.braz,'empireHasKopalniaMiedzi'), fn(src.braz,'cityHasPiecHutniczy')].join('\n'), ['empireHasKopalniaMiedzi','cityHasPiecHutniczy'], { normalizeImprovementKey:norm.normalizeImprovementKey, KOPALNIA_MIEDZI_KEY:'kopalnia_miedzi', PIEC_HUTNICZY_BUILDING_ID:'odlewnia_brazu' });
const iron = compile([fn(src.iron,'improvementKeysOnPlaced'), fn(src.iron,'isKopalniaZelazaKey'), fn(src.iron,'empireHasKopalniaNaZlozuZelaza'), fn(src.iron,'cityHasOdlewniaZelaza'), fn(src.iron,'hasZelazoAccess'), fn(src.iron,'ownerHasNativeZelazoAccess')].join('\n'), ['empireHasKopalniaNaZlozuZelaza','ownerHasNativeZelazoAccess'], { normalizeImprovementKey:norm.normalizeImprovementKey, KOPALNIA_ZELAZA_KEY:'kopalnia_zelaza', ZLOZE_ZELAZO_KEY:'zelazo', ODLEWNIA_ZELAZA_BUILDING_ID:'odlewnia_zelaza' });
const livestock = compile([takeConstObject(src.livestock,'IMPROVEMENT_UNLOCKS_LIVESTOCK'), fn(src.livestock,'keysOnPlacedHex'), fn(src.livestock,'improvementMatchesLivestockDeposit'), fn(src.improvement,'hexHasHorseDeposit'), fn(src.livestock,'computeEmpireLivestockUnlocks')].join('\n'), ['computeEmpireLivestockUnlocks'], { normalizeImprovementKey:norm.normalizeImprovementKey, Nakladka:{ZlozeKonia:'KON',ZlozeBydla:'BYDLO',ZlozeOwiec:'OWCE',ZlozeLamy:'LAMA'} });
const mainAccess = fn(src.main,'ownerHasNativeResourceAccess');
const glinianka = fn(src.main,'empireHasGlinianka');
const citySumWrapper = fn(src.main,'citySurowceSumForOwner');
const sumGoods = compile(fn(src.goods,'sumCitySurowce'), ['sumCitySurowce']);
const territory = compile([fn(src.territory,'axialDistance'),fn(src.okolica,'cityRangeForPopulation'),fn(src.territory,'cityTerritoryRadius'),fn(src.territory,'territoryOwnerAt')].join('\n'), ['territoryOwnerAt','cityRangeForPopulation'], { CITY_RANGE_MIN:rangeMin,CITY_RANGE_CAP:rangeCap });
const cache = compile([fn(src.cache,'sameTerritoryNodes'),fn(src.cache,'createOwnerImprovementsCache')].join('\n'), ['createOwnerImprovementsCache']);
const buildNodesSrc = stripTypeScriptTypes(fn(src.main,'buildAllTerritoryNodes'),{mode:'strip'});
const placedSrc = stripTypeScriptTypes(fn(src.main,'placedImprovementsForOwner'),{mode:'strip'});
const accessClean = stripTypeScriptTypes(mainAccess,{mode:'strip'});
function fixture({placements=[], cities:cityInput, built={}, hexes={}}) {
  const cities = cityInput.map(c=>({...c}));
  const cityBuilt = new Map(Object.entries(built));
  const map = { hexes };
  const fortNodes = [];
  const buildAllTerritoryNodes = new Function('cities','fortNodes',`${buildNodesSrc};return buildAllTerritoryNodes;`)(cities,fortNodes);
  const placed = new Map(placements.map(([k,v])=>[k,Array.isArray(v)?v:[v]]));
  Object.defineProperty(placed,'version',{value:1});
  const placedImprovementsOwnerCache = cache.createOwnerImprovementsCache(territory.territoryOwnerAt);
  const placedImprovements = placed;
  const placedImprovementsForOwner = new Function('ownerId','placedImprovementsOwnerCache','placedImprovements','buildAllTerritoryNodes',`${placedSrc};return placedImprovementsForOwner;`)(0,placedImprovementsOwnerCache,placed,buildAllTerritoryNodes);
  const citySurowceSumForOwner = new Function('cities','sumCitySurowce',`${stripTypeScriptTypes(citySumWrapper,{mode:'strip'})};return citySurowceSumForOwner;`)(cities,sumGoods.sumCitySurowce);
  const empireHasGlinianka = new Function('normalizeImprovementKey',`${stripTypeScriptTypes(glinianka,{mode:'strip'})};return empireHasGlinianka;`)(norm.normalizeImprovementKey);
  const ownerHasNativeResourceAccess = new Function(
    'placedImprovementsForOwner','empireHasKopalniaZlota','empireHasKopalniaMiedzi','cityHasPiecHutniczy','cities','cityBuilt',
    'empireHasKopalniaNaZlozuZelaza','map','citySurowceSumForOwner','ownerHasNativeZelazoAccess','empireHasGlinianka','computeEmpireLivestockUnlocks',
    `${accessClean};return ownerHasNativeResourceAccess;`
  )(placedImprovementsForOwner,gold.empireHasKopalniaZlota,braz.empireHasKopalniaMiedzi,braz.cityHasPiecHutniczy,cities,cityBuilt,iron.empireHasKopalniaNaZlozuZelaza,map,citySurowceSumForOwner,iron.ownerHasNativeZelazoAccess,empireHasGlinianka,livestock.computeEmpireLivestockUnlocks);
  return { ownerHasNativeResourceAccess, cities, cityBuilt, map, placed, placedImprovementsForOwner };
}
const baseCities=[{id:'A',q:0,r:0,population:6,ownerId:0,surowce:{zelazo:1}},{id:'B',q:12,r:0,population:6,ownerId:1,surowce:{}}];
const cases={
  braz:{
    positive:{placements:[['1,0','kopalnia_miedzi']],built:{A:['odlewnia_brazu']}},
    noMine:{placements:[],built:{A:['odlewnia_brazu']}},
    noBuilding:{placements:[['1,0','kopalnia_miedzi']],built:{A:[]}},
    foreignMine:{placements:[['12,0','kopalnia_miedzi']],built:{A:['odlewnia_brazu']}},
  },
  zelazo:{
    positive:{placements:[['1,0','kopalnia_zelaza']],built:{A:['odlewnia_zelaza']},hexes:{'1,0':{zloze:'zelazo',wlasciciel:'0'}}},
    wrongDeposit:{placements:[['1,0','kopalnia_zelaza']],built:{A:['odlewnia_zelaza']},hexes:{'1,0':{zloze:'braz',wlasciciel:'0'}}},
    noStock:{placements:[['1,0','kopalnia_zelaza']],cities:baseCities.map(c=>({...c,surowce:{}})),built:{A:['odlewnia_zelaza']},hexes:{'1,0':{zloze:'zelazo',wlasciciel:'0'}}},
    noBuilding:{placements:[['1,0','kopalnia_zelaza']],built:{A:[]},hexes:{'1,0':{zloze:'zelazo',wlasciciel:'0'}}},
    foreignMine:{placements:[['12,0','kopalnia_zelaza']],built:{A:['odlewnia_zelaza']},hexes:{'12,0':{zloze:'zelazo',wlasciciel:'1'}}},
  },
  cegla:{
    positive:{placements:[['1,0','glinianka']],built:{A:['cegielnia']}},
    noBuilding:{placements:[['1,0','glinianka']],built:{A:[]}},
    foreignMine:{placements:[['12,0','glinianka']],built:{A:['cegielnia']}},
  },
  zloto:{
    positive:{placements:[['1,0','kopalnia_zlota']]},
    noMine:{placements:[]},
    foreignMine:{placements:[['12,0','kopalnia_zlota']]},
  },
  kon:{
    positive:{placements:[['1,0','stadnina']],hexes:{'1,0':{zloze:'konie',wlasciciel:'0'}}},
    wrongDeposit:{placements:[['1,0','stadnina']],hexes:{'1,0':{zloze:'zelazo',wlasciciel:'0'}}},
    foreignMine:{placements:[['12,0','stadnina']],hexes:{'12,0':{zloze:'konie',wlasciciel:'1'}}},
  },
};
const expected={braz:{positive:true,noMine:false,noBuilding:false,foreignMine:false},zelazo:{positive:true,wrongDeposit:false,noStock:false,noBuilding:false,foreignMine:false},cegla:{positive:true,noBuilding:false,foreignMine:false},zloto:{positive:true,noMine:false,foreignMine:false},kon:{positive:true,wrongDeposit:false,foreignMine:false}};
const measured={};
const allCases=[];
for(const [key,scenarios] of Object.entries(cases)){
  measured[key]={};
  for(const [name,input] of Object.entries(scenarios)){
    const cities=input.cities??baseCities;
    const f=fixture({cities,...input});
    const expectedNative={};
    for(const queryKey of ['braz','zelazo','cegla','zloto','kon']) {
      expectedNative[queryKey]=f.ownerHasNativeResourceAccess(0,queryKey);
    }
    measured[key][name]=expectedNative[key];
    assert.equal(measured[key][name],expected[key][name],`${key}/${name}: original approved vector`);
    assert.equal(Object.keys(expectedNative).length,5,`${key}/${name}: all five pin queries executed`);
    allCases.push({name:`${key}-${name}`,key,input:{cities,placements:input.placements,built:input.built??{},hexes:input.hexes??{}},expectedNative});
  }
}
assert.equal(allCases.length,18,'expected exactly 18 approved scenarios');
const result={webPin:web,webVectorCommit:'34175f8d856ad2168313bb9df9d607769932294a',range:{minimum:rangeMin,cap:rangeCap},cities:baseCities,cases:allCases,measured,expected,mutations:{foreignOwnerFilter:{coveredBy:'probe-gold-territory.mjs',exit:1}},sourceBlobs:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,blob(v)])),sourceSha256:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,createHash('sha256').update(show(v)).digest('hex')]))};
const outDir=path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(outDir,'v6-five-key-expectations.json'),JSON.stringify(result,null,2)+'\n');
process.stdout.write(JSON.stringify(result,null,2)+'\n');
