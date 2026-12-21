'use strict';
/**
 * Jeziora śródlądowe na końcu generowania (src/map/lakes-end.ts).
 *
 * Asercje (każda sprawdzana w PĘTLI po wielu ziarnach, żeby pojedynczy szczęśliwy
 * układ nie maskował wadliwej reguły):
 *   - jednostkowe, scenariusz WĄSKI (12×60, rzeka w pionie, ocean na obu brzegach):
 *       * jezioro ≥3 heksy od każdego heksu rzeki (bufor 2 heksy),
 *       * żaden heks jeziora nie sąsiaduje z wodą spoza jeziora (bufor 2 heksy od morza),
 *       * jezioro powstaje w większości ziaren (test nie jest pusty),
 *       * poza heksami jeziora mapa się nie zmienia;
 *   - jednostkowe, scenariusz SZEROKI (40×40, losowy las / złoża / wioski, rzeka, start):
 *       * jezioro nie kasuje lasu, złóż ani wiosek (heks jeziora miał nakładkę Brak i brak wioski),
 *       * jezioro ≥3 heksy od rzeki i poza buforem 2 heksów od startu,
 *       * jezioro ≥2 heksy od morza;
 *   - determinizm: ten sam stan i ziarno → identyczny wynik (3×);
 *   - integracja (generujSwiat, Kontynenty ziarno 42, gęstość wysoka):
 *       * jezioro ≥1, każdy heks jeziora ≥3 od rzeki i ≥2 od morza,
 *       * rzeki bez zmian względem kandydata rzek 502f6108b (wartości zmierzone na kandydacie, patrz BASE_RIVER;
 *         odświeżone w R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1 r2, dowód: runs/.../pin-refresh-proof.md): liczba heksów rzek,
 *         liczba ścieżek i hash pozycji heksów rzecznych,
 *       * ląd spada o ≤1% (wg liczby heksów jeziora),
 *       * trzy generowania tego samego ziarna mają identyczny hash;
 *   - statyczne: brak process.env w kodzie gry (lakes-end.ts i hook w generator.ts).
 *
 * Uruchomienie: node gra/tools/map-lakes-end-test.cjs   (exit 0 = OK)
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, `.map-lakes-end-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.map-lakes-end-bundle-${process.pid}.cjs`);

/**
 * Wartości rzek zmierzone na kandydacie rzek 502f6108b bez jezior (generujSwiat, Kontynenty, ziarno 42,
 * gęstość wysoka, wszystkie cztery suwaki „high”): 3725 heksów, 626 ścieżek, hash b5d4a2e3. Poprzednie piny
 * (3287 / 497 / f43965fd) pochodziły sprzed poziomów gęstości rzek (kandydat zmienia liczbę rzek dla tej konfiguracji,
 * zamierzone wg river-level-density-test). Jeziora nie mogą zmieniać rzek: wynik z jeziorami ma te same liczby i hash.
 */
const BASE_RIVER = { riverHexes: 3725, riverPaths: 626, riverKeysHash: 'b5d4a2e3' };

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

function strHash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

function hexHash(hexes) {
  const keys = Object.keys(hexes).sort();
  const parts = keys.map((k) => {
    const hex = hexes[k];
    return `${k}:${hex.terenBazowy}:${hex.nakladka ?? ''}:${hex.rzeka?.obecna ? 'R' : ''}`;
  });
  return strHash(parts.join('|'));
}

function parseKey(k) {
  const [q, r] = k.split(',').map(Number);
  return { q, r };
}

function axialDist(aq, ar, bq, br) {
  const dq = aq - bq;
  const dr = ar - br;
  const ds = -(aq + ar) + (bq + br);
  return Math.max(Math.abs(dq), Math.abs(dr), Math.abs(ds));
}

function isWaterT(M, t) {
  return t === M.TerenBazowy.Morze || t === M.TerenBazowy.PlytkieMorze;
}

/** Mapa W×H z oceanem o szerokości 2 na brzegach. */
function makeMap(M, W, H) {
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
}

function snapshot(hexes) {
  const out = {};
  for (const k of Object.keys(hexes)) {
    const h = hexes[k];
    out[k] = {
      t: h.terenBazowy,
      n: h.nakladka,
      u: h.ulepszenie,
      w: !!(h.wioska && h.wioska.istnieje),
      r: !!(h.rzeka && h.rzeka.obecna),
    };
  }
  return out;
}

/** Wspólny sprawdzacz jednego przebiegu: zwraca liczniki naruszeń. */
function auditRun(M, before, hexes, rep, riverKeys, startKeys) {
  const lakeSet = new Set();
  for (const k of Object.keys(hexes)) {
    if (hexes[k].terenBazowy === M.TerenBazowy.Morze && before[k].t !== M.TerenBazowy.Morze) lakeSet.add(k);
  }
  const res = { lakes: rep.lakes, lakeHexes: lakeSet.size, riverViol: 0, seaViol: 0, protViol: 0,
    startViol: 0, changedOther: 0, lakeHexCountMismatch: rep.lakeHexes !== lakeSet.size ? 1 : 0 };
  const riverArr = [...riverKeys].map(parseKey);
  for (const k of lakeSet) {
    const { q, r } = parseKey(k);
    for (const rv of riverArr) if (axialDist(q, r, rv.q, rv.r) < 3) { res.riverViol++; break; }
    for (const [dq, dr] of M.HEX_DIRECTIONS) {
      const nk = M.hexKey(q + dq, r + dr);
      if (hexes[nk] && isWaterT(M, hexes[nk].terenBazowy) && !lakeSet.has(nk)) { res.seaViol++; break; }
    }
    if (before[k].n !== M.Nakladka.Brak || before[k].w || before[k].r) res.protViol++;
    for (const sk of startKeys) {
      const s = parseKey(sk);
      if (axialDist(q, r, s.q, s.r) <= 2) { res.startViol++; break; }
    }
  }
  for (const k of Object.keys(hexes)) {
    if (lakeSet.has(k)) continue;
    const h = hexes[k];
    const b = before[k];
    if (h.terenBazowy !== b.t || h.nakladka !== b.n || h.ulepszenie !== b.u
      || !!(h.wioska && h.wioska.istnieje) !== b.w || !!(h.rzeka && h.rzeka.obecna) !== b.r) {
      res.changedOther++;
    }
  }
  return res;
}

/** Scenariusz WĄSKI: rzeka w pionie w q=6, ocean na brzegach; jedyne legalne miejsca przy rzece i morzu. */
function unitNarrow(M) {
  console.log('[jednostkowe, wąski] rzeka w q=6, 12×60, 60 ziaren');
  const W = 12;
  const H = 60;
  const riverKeys = new Set();
  const build = () => {
    const hexes = makeMap(M, W, H);
    for (let r = 2; r < H - 2; r++) {
      const k = M.hexKey(6, r);
      hexes[k].rzeka = { obecna: true, krawedzie: [] };
    }
    for (let r = 2; r < H - 2; r++) riverKeys.add(M.hexKey(6, r));
    return hexes;
  };
  const startKeys = [];
  let lakes = 0;
  let seedsWithLake = 0;
  let riverViol = 0;
  let seaViol = 0;
  let changedOther = 0;
  let protViol = 0;
  let countMismatch = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const hexes = build();
    // Las, złoża i wioska w kolumnie q=3 (jedyne legalne miejsca przy morzu) — jezioro nie może ich skasować.
    for (let r = 2; r < H - 2; r++) {
      if (r % 9 === 4) hexes[M.hexKey(3, r)].nakladka = M.Nakladka.Las;
      if (r === 27) hexes[M.hexKey(3, r)].nakladka = M.Nakladka.ZlozeRudy;
    }
    hexes[M.hexKey(3, 40)].wioska = { istnieje: true, ludnosc: 1 };
    const before = snapshot(hexes);
    const rep = M.addInlandLakesAtEnd(hexes, seed, startKeys, riverKeys);
    const a = auditRun(M, before, hexes, rep, riverKeys, startKeys);
    lakes += a.lakes;
    if (a.lakes > 0) seedsWithLake++;
    riverViol += a.riverViol;
    seaViol += a.seaViol;
    changedOther += a.changedOther;
    protViol += a.protViol + a.lakeHexCountMismatch;
    countMismatch += a.lakeHexCountMismatch;
  }
  check(seedsWithLake >= 30, `jezioro powstaje w większości ziaren (${seedsWithLake}/60, jeziora łącznie ${lakes})`);
  check(riverViol === 0, `każdy heks jeziora ≥3 heksy od rzeki, czyli bufor 2 heksy (naruszeń: ${riverViol})`);
  check(seaViol === 0, `żaden heks jeziora nie styka się z wodą spoza jeziora, czyli bufor 2 heksy od morza (naruszeń: ${seaViol})`);
  check(changedOther === 0, `poza heksami jeziora mapa się nie zmienia (zmian: ${changedOther})`);
  check(protViol === 0, `las, złoża i wioski nie są kasowane (naruszeń: ${protViol})`);
  check(countMismatch === 0, 'liczba heksów jeziora zgodna z raportem');
}

/** Scenariusz SZEROKI: losowy las/złoża/wioski, rzeka w q=10, start w środku. */
function unitWide(M) {
  console.log('[jednostkowe, szeroki] 40×40, losowy las/złoża/wioski, rzeka, start, 40 ziaren');
  const W = 40;
  const H = 40;
  const riverKeys = new Set();
  for (let r = 0; r < H; r++) riverKeys.add(M.hexKey(10, r));
  const startKeys = [M.hexKey(30, 30)];
  let lakes = 0;
  let seedsWithLake = 0;
  let riverViol = 0;
  let seaViol = 0;
  let protViol = 0;
  let startViol = 0;
  let changedOther = 0;
  let countMismatch = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const hexes = makeMap(M, W, H);
    for (let r = 0; r < H; r++) {
      const k = M.hexKey(10, r);
      hexes[k].rzeka = { obecna: true, krawedzie: [] };
    }
    // Losowe nakładki i wioski (niezależny PRNG od ziarna jezior).
    let s = (seed * 2654435761) >>> 0;
    const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (const k of Object.keys(hexes)) {
      const h = hexes[k];
      if (isWaterT(M, h.terenBazowy)) continue;
      const roll = rnd();
      if (roll < 0.3) h.nakladka = M.Nakladka.Las;
      else if (roll < 0.35) h.nakladka = M.Nakladka.ZlozeGliny;
      else if (roll < 0.37) h.wioska = { istnieje: true, ludnosc: 1 };
    }
    const before = snapshot(hexes);
    const rep = M.addInlandLakesAtEnd(hexes, seed, startKeys, riverKeys);
    const a = auditRun(M, before, hexes, rep, riverKeys, startKeys);
    lakes += a.lakes;
    if (a.lakes > 0) seedsWithLake++;
    riverViol += a.riverViol;
    seaViol += a.seaViol;
    protViol += a.protViol;
    startViol += a.startViol;
    changedOther += a.changedOther;
    countMismatch += a.lakeHexCountMismatch;
  }
  check(seedsWithLake >= 10, `jezioro powstaje w części ziaren (${seedsWithLake}/40, jeziora łącznie ${lakes})`);
  check(riverViol === 0, `każdy heks jeziora ≥3 heksy od rzeki (naruszeń: ${riverViol})`);
  check(seaViol === 0, `każdy heks jeziora ≥2 heksy od morza (naruszeń: ${seaViol})`);
  check(protViol === 0, `jezioro nie kasuje lasu, złóż ani wiosek (naruszeń: ${protViol})`);
  check(startViol === 0, `jezioro poza buforem 2 heksów od startu (naruszeń: ${startViol})`);
  check(changedOther === 0, `poza heksami jeziora mapa się nie zmienia (zmian: ${changedOther})`);
  check(countMismatch === 0, 'liczba heksów jeziora zgodna z raportem');
}

/** Determinizm: ten sam stan i ziarno → identyczny wynik (3×). */
function unitDeterminism(M) {
  console.log('[jednostkowe] determinizm 3×');
  const riverKeys = new Set();
  for (let r = 0; r < 60; r++) riverKeys.add(M.hexKey(6, r));
  const mk = () => {
    const hexes = makeMap(M, 12, 60);
    for (let r = 0; r < 60; r++) if (riverKeys.has(M.hexKey(6, r))) hexes[M.hexKey(6, r)].rzeka = { obecna: true, krawedzie: [] };
    return hexes;
  };
  const h1 = mk();
  const h2 = mk();
  const h3 = mk();
  M.addInlandLakesAtEnd(h1, 777, [], riverKeys);
  M.addInlandLakesAtEnd(h2, 777, [], riverKeys);
  M.addInlandLakesAtEnd(h3, 777, [], riverKeys);
  const x = hexHash(h1);
  check(x === hexHash(h2) && hexHash(h2) === hexHash(h3), `determinizm: 3× ten sam wynik (hash ${x})`);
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

  const riverHexKeys = keys.filter((k) => hexes[k].rzeka && hexes[k].rzeka.obecna);
  const riverArr = riverHexKeys.map(parseKey);
  let riverViol = 0;
  let seaViol = 0;
  for (const k of inland) {
    const { q, r } = parseKey(k);
    for (const rv of riverArr) if (axialDist(q, r, rv.q, rv.r) < 3) { riverViol++; break; }
    for (const [dq, dr] of M.HEX_DIRECTIONS) {
      const nk = M.hexKey(q + dq, r + dr);
      if (water.has(nk) && !inland.includes(nk)) { seaViol++; break; }
    }
  }
  check(riverViol === 0, `heksy jeziora ≥3 heksy od rzeki (naruszeń: ${riverViol})`);
  check(seaViol === 0, `heksy jeziora ≥2 heksy od morza (naruszeń: ${seaViol})`);

  // Rzeki bez zmian względem kandydata 502f6108b (liczby i pozycje; piny w BASE_RIVER).
  const riverKeysHash = strHash(riverHexKeys.slice().sort().join('|'));
  const riverPaths = (map.riverPaths || []).length;
  check(BASE_RIVER.riverHexes !== null, 'wartości bazowe rzek ustalone (BASE_RIVER)');
  check(riverHexKeys.length === BASE_RIVER.riverHexes, `rzeki: liczba heksów bez zmian (${riverHexKeys.length} vs baza ${BASE_RIVER.riverHexes})`);
  check(riverPaths === BASE_RIVER.riverPaths, `rzeki: liczba ścieżek bez zmian (${riverPaths} vs baza ${BASE_RIVER.riverPaths})`);
  check(riverKeysHash === BASE_RIVER.riverKeysHash, `rzeki: pozycje heksów bez zmian (hash ${riverKeysHash} vs baza ${BASE_RIVER.riverKeysHash})`);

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
  unitNarrow(M);
  unitWide(M);
  unitDeterminism(M);
  integrationChecks(M);
  staticChecks();
} finally {
  cleanup();
}
console.log(`\nWynik: ${passed} PASS / ${failed} FAIL`);
process.exit(failed === 0 ? 0 : 1);
