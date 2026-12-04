'use strict';
/**
 * oboz-lowiecki-any-forest-test.cjs — bramka tematu
 * R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1 (zgłoszenie właściciela 2026-12-04).
 *
 * GOAL: obóz łowiecki buduje się na KAŻDYM heksie lasu (nakładka Las, dowolny teren bazowy),
 * który należy do terytorium gracza, BEZ wcześniejszego tartaku na tym heksie. Poza lasem
 * i poza granicami państwa — nie. Tech Łowiectwo nadal wymagany.
 *
 * Zakres sprawdzany tu (wszystkie punkty egzekwowania):
 *  • silnik gracza: qualifies() (buildImprovementQualifier) + createImprovementBuildApi.canBuild
 *  • commit: computeImprovementBuildImpact
 *  • tooltip heksu (hexContextTooltip → „Możliwe ulepszenia”)
 *  • automat AI: pickAutoImprovements (ta sama funkcja co planCityImprovements w ai.ts)
 *  • tekst CivPedia: data/terrain-improvements.json (teren/warunek)
 *
 * Mutacje (ręczne, opisane w raporcie): przywrócenie gate'u tartaku, usunięcie warunku lasu,
 * usunięcie warunku granic → ten test MUSI być czerwony.
 *
 * Uruchamiaj z gra/:  node tools/oboz-lowiecki-any-forest-test.cjs
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const SRC = process.env.OBOZ_SRC_DIR || path.resolve(__dirname, '..', 'src');
const ENTRY = path.resolve(__dirname, '.oboz-anyforest-entry.ts');
const BUNDLE = path.resolve(__dirname, '.oboz-anyforest-bundle.cjs');

fs.writeFileSync(ENTRY, `
export { generateMap } from ${JSON.stringify(SRC + '/map/generator')};
export {
  buildImprovementQualifier,
  createImprovementBuildApi,
  computeImprovementBuildImpact,
} from ${JSON.stringify(SRC + '/map/improvement-build')};
export { pickAutoImprovements, AI_IMPROVEMENT_PRIORITY } from ${JSON.stringify(SRC + '/game/auto-improvements')};
export { buildHexContextTooltipHtml } from ${JSON.stringify(SRC + '/ui/hexContextTooltip')};
export { TerenBazowy, Nakladka } from ${JSON.stringify(SRC + '/types/hex')};
`, 'utf8');

// Ten sam commitowany stub brandAssets co pozostałe testy tooltipa (import.meta.glob w CJS).
const BRAND_STUB = path.resolve(__dirname, '.stubs', 'hex-tooltip-zloze-brandAssets-stub.ts');
if (!fs.existsSync(BRAND_STUB)) {
  console.error('[oboz-lowiecki-any-forest] brak stuba brandAssets: ' + BRAND_STUB);
  process.exit(1);
}
const stubBrandAssetsPlugin = {
  name: 'stub-brand-assets',
  setup(build) {
    build.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: BRAND_STUB }));
  },
};

let M, TerenBazowy, Nakladka;
async function buildBundle() {
  await esbuild.build({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    outfile: BUNDLE, loader: { '.ts': 'ts', '.json': 'json' },
    absWorkingDir: path.resolve(__dirname, '..'),
    plugins: [stubBrandAssetsPlugin], logLevel: 'warning',
  });
  delete require.cache[require.resolve(BUNDLE)];
  M = require(BUNDLE);
  ({ TerenBazowy, Nakladka } = M);
  LAND_UNDERLAYS = [
    TerenBazowy.Laka, TerenBazowy.Rownina, TerenBazowy.Wzgorza,
    TerenBazowy.Gory, TerenBazowy.Pustynia, TerenBazowy.Polarny,
  ];
}

let pass = 0, fail = 0;
const ok = (cond, name, extra) => {
  if (cond) { pass++; console.log(`  [OK] ${name}`); }
  else { fail++; console.log(`  [FAIL] ${name}${extra ? ' :: ' + extra : ''}`); }
};

let LAND_UNDERLAYS = [];

function synthMap(cells) {
  const hexes = {};
  cells.forEach((c, i) => {
    const q = i, r = 0;
    hexes[`${q},${r}`] = {
      coords: { q, r },
      terenBazowy: c.teren,
      nakladka: c.nakladka ?? Nakladka.Brak,
      zloze: c.zloze,
      wysokosc: 0.5,
      rzeka: { obecna: false },
    };
  });
  return { hexes, width: cells.length, height: 1, riverPaths: [], starts: [] };
}

/** Stan gry: terytorium gracza = heksy o indeksach z `inBorder` (domyślnie wszystkie lądowe). */
function stateFor(map, { placed, inBorder, techs, era } = {}) {
  const nodes = [];
  for (const hk of Object.keys(map.hexes)) {
    const h = map.hexes[hk];
    if (!h || h.terenBazowy === TerenBazowy.Morze) continue;
    const idx = h.coords.q;
    if (inBorder && !inBorder(idx)) continue;
    nodes.push({ q: h.coords.q, r: h.coords.r, ownerId: 0, cityId: 'c0' });
  }
  return {
    map,
    cityNodes: [{ q: 0, r: 0, pop: 1, level: 1 }],
    territoryNodes: nodes,
    playerOwnerIdNum: 0,
    placedImprovements: placed ?? new Map(),
    researchedTechs: techs ?? new Set(['lowiectwo', 'Łowiectwo']),
    playerEra: era ?? 1,
  };
}

async function main() {
  await buildBundle();

  console.log('\n=== CZĘŚĆ 1 — GRACZ: las BEZ tartaku, w granicach ===');
  {
    const cells = LAND_UNDERLAYS.map(teren => ({ teren, nakladka: Nakladka.Las }));
    cells.push({ teren: TerenBazowy.Rownina, nakladka: Nakladka.Brak }); // idx 6: nie-las
    const smap = synthMap(cells);
    const st = stateFor(smap);
    const qual = M.buildImprovementQualifier(st);
    const api = M.createImprovementBuildApi(st, { activeKey: 'oboz_lowiecki' });
    for (let i = 0; i < LAND_UNDERLAYS.length; i++) {
      ok(qual('oboz_lowiecki', i, 0) === true,
        `qualifies: las na podłożu ${LAND_UNDERLAYS[i]} BEZ tartaku, w granicach -> DOSTĘPNY`);
      ok(api.canBuild('oboz_lowiecki', i, 0) === true,
        `canBuild: las na podłożu ${LAND_UNDERLAYS[i]} BEZ tartaku -> true`);
    }
    ok(qual('oboz_lowiecki', 6, 0) === false,
      'qualifies: nie-las (równina bez nakładki) -> NIEDOSTĘPNY');
    ok(api.canBuild('oboz_lowiecki', 6, 0) === false,
      'canBuild: nie-las -> false');
    ok(M.computeImprovementBuildImpact('oboz_lowiecki', smap.hexes['0,0'], []) !== null,
      'commit: las BEZ tartaku w existing -> impact != null (budowalny)');
    ok(M.computeImprovementBuildImpact('oboz_lowiecki', smap.hexes['6,0'], []) === null,
      'commit: nie-las -> impact == null (blokada zostaje)');
    const noTechApi = M.createImprovementBuildApi(stateFor(smap, { techs: new Set(['obrobka drewna']) }), { activeKey: 'oboz_lowiecki' });
    ok(noTechApi.createBuildRequest('oboz_lowiecki', 0, 0) === null,
      'bez technologii Łowiectwo obóz nadal NIEDOSTĘPNY (tech zostaje wymagany)');
    ok(M.createImprovementBuildApi(st, { activeKey: 'oboz_lowiecki' }).createBuildRequest('oboz_lowiecki', 0, 0) !== null,
      'manualny build request na lesie bez tartaku istnieje (z technologią)');
  }

  console.log('\n=== CZĘŚĆ 2 — GRANICE PAŃSTWA ===');
  {
    // idx 0: las w granicach; idx 1: las POZA granicami (sąsiad, nie-terytorium gracza)
    const smap = synthMap([
      { teren: TerenBazowy.Rownina, nakladka: Nakladka.Las },
      { teren: TerenBazowy.Rownina, nakladka: Nakladka.Las },
    ]);
    const st = stateFor(smap, { inBorder: idx => idx === 0 });
    const qual = M.buildImprovementQualifier(st);
    const api = M.createImprovementBuildApi(st, { activeKey: 'oboz_lowiecki' });
    ok(qual('oboz_lowiecki', 0, 0) === true, 'las W granicach bez tartaku -> DOSTĘPNY');
    ok(qual('oboz_lowiecki', 1, 0) === false, 'las POZA granicami bez tartaku -> NIEDOSTĘPNY (qualifies)');
    ok(api.canBuild('oboz_lowiecki', 1, 0) === false, 'las POZA granicami -> canBuild=false');
  }

  console.log('\n=== CZĘŚĆ 3 — TOOLTIP HEKSU ===');
  {
    const tooltipListsCamp = (hex, map) => {
      const html = M.buildHexContextTooltipHtml({
        q: hex.coords.q, r: hex.coords.r, hex, esc: v => String(v), currentEra: 99, map,
      });
      return typeof html === 'string' && html.includes('Obóz łowiecki');
    };
    for (const teren of LAND_UNDERLAYS) {
      const hex = {
        coords: { q: 0, r: 0 }, terenBazowy: teren, nakladka: Nakladka.Las,
        ulepszenia: [], rzeka: { obecna: false },
      };
      ok(tooltipListsCamp(hex, { hexes: { '0,0': hex }, riverPaths: [] }),
        `tooltip: las na podłożu ${teren} BEZ tartaku pokazuje Obóz łowiecki`);
    }
    const flatHex = {
      coords: { q: 0, r: 0 }, terenBazowy: TerenBazowy.Rownina, nakladka: Nakladka.Brak,
      ulepszenia: [], rzeka: { obecna: false },
    };
    ok(!tooltipListsCamp(flatHex, { hexes: { '0,0': flatHex }, riverPaths: [] }),
      'tooltip: nie-las NIE pokazuje Obóz łowiecki');
  }

  console.log('\n=== CZĘŚĆ 4 — AUTOMAT AI (pickAutoImprovements, 10 tur, bez tartaków) ===');
  {
    // Mała, lądowa mapa ze światem pełnym lasu; miasto AI z terytorium; zero tartaków na starcie.
    const cells = [];
    for (let i = 0; i < 12; i++) {
      cells.push({ teren: LAND_UNDERLAYS[i % LAND_UNDERLAYS.length], nakladka: Nakladka.Las });
    }
    cells.push({ teren: TerenBazowy.Rownina, nakladka: Nakladka.Brak });
    const smap = synthMap(cells);
    const territoryNodes = [];
    for (let i = 0; i < cells.length; i++) {
      territoryNodes.push({ q: i, r: 0, ownerId: 1, cityId: 'c1' });
    }
    const placed = new Map();
    const picked = { camps: 0, onNonForest: 0, firstTurn: null, campsBeforeTartak: 0 };
    const TECHS = new Set([
      'Łowiectwo', 'Rolnictwo', 'Oswojenie zwierząt', 'Obróbka drewna', 'Garncarstwo',
      'Murarstwo', 'Brązownictwo', 'Hutnictwo żelaza', 'Jeździectwo', 'Koło', 'Waluta',
      'Wojskowość', 'Żegluga', 'Gospodarka wodna', 'Drogi brukowane', 'Matematyka',
    ]);
    for (let t = 1; t <= 10; t++) {
      const picks = M.pickAutoImprovements({
        cities: [{ id: 'c1', ownerId: 1, q: 0, r: 0, population: 8 }],
        ownerId: 1, map: smap, territoryNodes,
        placedImprovements: placed,
        pracaAvailable: 100000,
        unlockedTechs: TECHS,
        pracaSurplusThreshold: 0,
        pracaBudgetPercent: 100,
        skipWyrab: true,
        playerEra: 3,
        priorityOverride: M.AI_IMPROVEMENT_PRIORITY,
      });
      for (const p of picks) {
        const hk = `${p.q},${p.r}`;
        const prev = placed.get(hk) ?? [];
        if (prev.includes(p.key)) continue;
        if (p.key === 'oboz_lowiecki') {
          picked.camps++;
          if (picked.firstTurn === null) picked.firstTurn = t;
          if (!prev.includes('tartak')) picked.campsBeforeTartak++;
          if (smap.hexes[hk].nakladka !== Nakladka.Las) picked.onNonForest++;
        }
        placed.set(hk, [...prev, p.key]);
      }
      if (!picks.length && t > 3) break;
    }
    console.log(`  [info] AI: obozów=${picked.camps} (bez tartaku na heksie: ${picked.campsBeforeTartak}), pierwsza tura=${picked.firstTurn}`);
    ok(picked.camps > 0, 'AI: stawia obóz łowiecki na lesie BEZ tartaku (automat dopuszcza)');
    ok(picked.onNonForest === 0, 'AI: obóz nigdy nie stoi poza lasem');
  }

  console.log('\n=== CZĘŚĆ 5 — TEKST (data/terrain-improvements.json, tech-cards-top5.json) ===');
  {
    const dataDir = path.resolve(__dirname, '..', 'data');
    const row = JSON.parse(fs.readFileSync(path.join(dataDir, 'terrain-improvements.json'), 'utf8')).oboz_lowiecki || {};
    const blob = `${row.teren || ''} ${row.warunek || ''}`;
    ok(!/tartak/i.test(blob), 'CivPedia teren/warunek obozu NIE wspominają wymogu tartaku', blob.slice(0, 160));
    const cards = fs.readFileSync(path.join(dataDir, 'tech-cards-top5.json'), 'utf8');
    ok(!/Obóz łowiecki[^"\n]*Tartak/.test(cards), 'karta tech „Obóz łowiecki” nie wymaga Tartaku');
  }

  console.log('\n=== WYNIK ===');
  console.log(`oboz-lowiecki-any-forest-test: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
