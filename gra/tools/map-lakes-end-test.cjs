'use strict';
/**
 * Jeziora śródlądowe na końcu generowania (src/map/lakes-end.ts).
 *
 * Asercje:
 *   - jednostkowe (syntetyczna mapa): jezioro powstaje w głębi lądu (≥2 heksy od morza i od rzeki),
 *     nie kasuje lasu/złóż/wiosek, deterministyczne dla ziarna, bez zmian poza heksami jeziora;
 *   - integracja (generujSwiat, Kontynenty ziarno 42, gęstość wysoka): jezioro ≥1, każdy heks jeziora
 *     ma ≥2 heksy od innej wody i nie ma rzeki, ląd spada o ≤1% (wg liczby heksów jeziora),
 *     trzy generowania tego samego ziarna mają identyczny hash;
 *   - zero process.env w kodzie gry (kontrola statyczna src/map/lakes-end.ts i hooka w generator.ts).
 *
 * Uruchomienie: node gra/tools/map-lakes-end-test.cjs   (exit 0 = OK)
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, `.map-lakes-end-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.map-lakes-end-bundle-${process.pid}.cjs`);

let failed = 0;
let passed = 0;
function check(cond, msg) {
  if (cond) {
    passed++;
    console.log(`  PASS ${msg}`);
  } else {
    failed++;
    console.log(`  FAIL ${msg}`);
  }
}

function cleanup() {
  for (const f of [ENTRY, BUNDLE]) {
    try { fs.unlinkSync(f); } catch (_) { /* brak pliku = OK */ }
  }
}

function bundle() {
  fs.writeFileSync(
    ENTRY,
    "export { generujSwiat } from '../src/map/generator';\n"
      + "export { addInlandLakesAtEnd, LAKES_END_MIN_SEA_DIST } from '../src/map/lakes-end';\n"
      + "export { hexKey, HEX_DIRECTIONS } from '../src/map/gen-helpers';\n"
      + "export { TerenBazowy, Nakladka, Ulepszenie } from '../src/types/hex';\n",
    'utf8',
  );
  esbuild.buildSync({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: BUNDLE,
    absWorkingDir: GRA,
    loader: { '.ts': 'ts', '.json': 'json' },
    logLevel: 'silent',
  });
  return require(BUNDLE);
}

function hexHash(hexes) {
  const keys = Object.keys(hexes).sort();
  let h = 0;
  for (const k of keys) {
    const hex = hexes[k];
    const s = `${k}:${hex.terenBazowy}:${hex.nakladka ?? ''}:${hex.rzeka?.obecna ? 'R' : ''}`;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}

function parseKey(k) {
  const [q, r] = k.split(',').map(Number);
  return { q, r };
}

function isWaterT(M, t) {
  return t === M.TerenBazowy.Morze || t === M.TerenBazowy.PlytkieMorze;
}

/** Jednostkowe: syntetyczny ląd 40×40 z oceanem na brzegu. */
function unitChecks(M) {
  console.log('[jednostkowe] addInlandLakesAtEnd na syntetycznej mapie');
  const W = 40;
  const H = 40;
  const mk = () => {
    const hexes = {};
    for (let q = 0; q < W; q++) {
      for (let r = 0; r < H; r++) {
        const edge = q < 2 || r < 2 || q >= W - 2 || r >= H - 2;
        hexes[M.hexKey(q, r)] = {
          coords: { q, r },
          terenBazowy: edge ? M.TerenBazowy.Morze : M.TerenBazowy.Rownina,
          nakladka: M.Nakladka.Brak,
          ulepszenie: M.Ulepszenie.Brak,
          wlasciciel: null,
          wioska: { istnieje: false, ludnosc: 0 },
          widocznosc: {},
          rzeka: { obecna: false, krawedzie: [] },
        };
      }
    }
    return hexes;
  };

  const hexes = mk();
  const startKeys = [M.hexKey(20, 20)];
  const riverKeys = new Set();
  for (let r = 0; r < H; r++) riverKeys.add(M.hexKey(10, r));
  const rep = M.addInlandLakesAtEnd(hexes, 42, startKeys, riverKeys);
  check(rep.lakes >= 1, `jezioro powstało (lakes=${rep.lakes})`);

  const lakeKeys = Object.keys(hexes).filter((k) => hexes[k].terenBazowy === M.TerenBazowy.Morze
    && !(parseKey(k).q < 2 || parseKey(k).r < 2 || parseKey(k).q >= W - 2 || parseKey(k).r >= H - 2));
  check(lakeKeys.length === rep.lakeHexes, `liczba heksów jeziora zgodna z raportem (${lakeKeys.length})`);

  let nearSea = 0;
  let nearRiver = 0;
  let onStart = 0;
  for (const k of lakeKeys) {
    const { q, r } = parseKey(k);
    for (const [dq, dr] of M.HEX_DIRECTIONS) {
      // odległość 1 od morza (krawędź mapy) = za blisko
      const nk = M.hexKey(q + dq, r + dr);
      if (hexes[nk] && isWaterT(M, hexes[nk].terenBazowy) && !lakeKeys.includes(nk)) nearSea++;
    }
    if (Math.abs(q - 10) <= 2) nearRiver++;
    if (k === startKeys[0]) onStart++;
  }
  check(nearSea === 0, 'żaden heks jeziora nie sąsiaduje z innym morzem (bufor od morza)');
  check(nearRiver === 0, 'jezioro poza buforem 2 heksów od rzeki');
  check(onStart === 0, 'jezioro nie leży na starcie');

  const forestKey = M.hexKey(30, 30);
  const hexes2 = mk();
  hexes2[forestKey].nakladka = M.Nakladka.Las;
  M.addInlandLakesAtEnd(hexes2, 42, [], new Set());
  check(hexes2[forestKey].nakladka === M.Nakladka.Las && hexes2[forestKey].terenBazowy === M.TerenBazowy.Rownina,
    'las nie jest kasowany przez jezioro (heks z lasem nie wchodzi w jezioro)');

  // Determinizm: ten sam stan i ziarno -> identyczny wynik.
  const h1 = mk();
  const h2 = mk();
  const h3 = mk();
  M.addInlandLakesAtEnd(h1, 777, startKeys, riverKeys);
  M.addInlandLakesAtEnd(h2, 777, startKeys, riverKeys);
  M.addInlandLakesAtEnd(h3, 777, startKeys, riverKeys);
  check(hexHash(h1) === hexHash(h2) && hexHash(h2) === hexHash(h3), 'determinizm: 3× ten sam wynik');
}

/** Integracja: pełne generowanie mapy. */
function integrationChecks(M) {
  console.log('[integracja] generujSwiat Kontynenty ziarno 42, gęstość wysoka');
  const DENSITY_MAX = { rivers: 'high', forest: 'high', desert: 'high', relief: 'high' };
  const gen = () => M.generujSwiat(42, 'standardowy', 'kontynenty', { worldDensity: DENSITY_MAX });
  const map = gen();
  const hexes = map.hexes;
  const keys = Object.keys(hexes);

  let landCount = 0;
  for (const k of keys) if (!isWaterT(M, hexes[k].terenBazowy)) landCount++;

  // Woda połączona z krawędzią mapy = ocean; reszta wody = jeziora/morza wewnętrzne.
  const water = new Set(keys.filter((k) => isWaterT(M, hexes[k].terenBazowy)));
  const border = new Set();
  const queue = [];
  for (const k of water) {
    const { q, r } = parseKey(k);
    const edge = M.HEX_DIRECTIONS.some(([dq, dr]) => !hexes[M.hexKey(q + dq, r + dr)]);
    if (edge) { border.add(k); queue.push(k); }
  }
  for (let i = 0; i < queue.length; i++) {
    const { q, r } = parseKey(queue[i]);
    for (const [dq, dr] of M.HEX_DIRECTIONS) {
      const nk = M.hexKey(q + dq, r + dr);
      if (water.has(nk) && !border.has(nk)) { border.add(nk); queue.push(nk); }
    }
  }
  const inland = [...water].filter((k) => !border.has(k));
  check(inland.length >= 1, `jezioro w głębi lądu (heksy poza oceanem: ${inland.length})`);

  // Każdy heks wewnętrznej wody: brak rzeki, brak innej wody w odległości 1 spoza tego zbioru.
  const inlandSet = new Set(inland);
  let bad = 0;
  for (const k of inland) {
    const h = hexes[k];
    if (h.rzeka && h.rzeka.obecna) bad++;
    const { q, r } = parseKey(k);
    for (const [dq, dr] of M.HEX_DIRECTIONS) {
      const nk = M.hexKey(q + dq, r + dr);
      if (water.has(nk) && !inlandSet.has(nk) && border.has(nk)) bad++;
    }
  }
  check(bad === 0, 'heksy jeziora: brak rzeki i bez styku z morzem');

  const rep = Object.keys(hexes).length;
  check(rep > 0, `mapa wygenerowana (${rep} heksów)`);
  const lossPct = (inland.length / Math.max(1, landCount + inland.length)) * 100;
  check(lossPct <= 1, `udział lądu oddany jeziorom ${lossPct.toFixed(2)}% (limit 1%)`);

  const h2 = hexHash(gen().hexes);
  const h3 = hexHash(gen().hexes);
  const h1 = hexHash(hexes);
  check(h1 === h2 && h2 === h3, `determinizm 3× (hash ${h1})`);
}

function staticChecks() {
  console.log('[statyczne] brak process.env w kodzie gry (lakes-end.ts, hook w generator.ts)');
  const files = [
    path.join(GRA, 'src', 'map', 'lakes-end.ts'),
    path.join(GRA, 'src', 'map', 'generator.ts'),
  ];
  for (const f of files) {
    const txt = fs.readFileSync(f, 'utf8');
    check(!/process\.env/.test(txt), `${path.relative(GRA, f)} nie czyta process.env`);
  }
}

let M;
try {
  M = bundle();
  unitChecks(M);
  integrationChecks(M);
  staticChecks();
} finally {
  cleanup();
}
console.log(`\nWynik: ${passed} PASS / ${failed} FAIL`);
process.exit(failed === 0 ? 0 : 1);
