// node web-one.mjs <plain|instr> <size> <typ> <land|default> <seed> <case-out.json> : one map per process
import fs from 'node:fs';
const [, , kind, size, typ, land, seedS, outF] = process.argv; const seed = +seedS;
const web = await import(`./web-${kind}.mjs`);
globalThis.__d4rand = 0; globalThis.__cnt = {}; const ph = []; let cur = null;
globalThis.__phase = (k) => { const c = process.cpuUsage().user / 1e6, w = performance.now() / 1e3; if (cur) ph.push([cur[0], c - cur[1], w - cur[2]]); cur = [k, c, w]; };
const T0 = process.cpuUsage().user, W0 = performance.now(); globalThis.__c = (k) => { const v = globalThis.__cnt[k] = (globalThis.__cnt[k] || 0) + 1;
  // Milestone line every 5M expanded A* hexes, so a run cut by the time limit still leaves its amount of work.
  if (k === 'x.aStarTarget_expanded' && v % 5000000 === 0) console.log(`milestone aStarTarget_expanded=${v} cpu_s=${((process.cpuUsage().user - T0) / 1e6).toFixed(1)} wall_s=${((performance.now() - W0) / 1e3).toFixed(1)} aStarSea_expanded=${globalThis.__cnt['x.aStarSea_expanded']} force_candidates=${globalThis.__cnt['d.force_candidates']} force_failed=${globalThis.__cnt['d.force_failed'] || 0}`); }; globalThis.__n = (k, n) => { globalThis.__cnt[k] = (globalThis.__cnt[k] || 0) + n; };
const landFraction = land === 'default' ? web.defaultLandFractionPercentForTyp(typ) / 100 : +land / 100;
const genOpts = { worldDensity: { ...web.DEFAULT_WORLD_DENSITY }, mapSizeMenuLabel: size, landFraction, difficulty: 'normal',
  civTypesCount: web.defaultCivTypesFromMapLabel(size), cityStatesCount: web.clampMiastaPanstwaCount(web.defaultMiastaPanstwaFromMapLabel(size)), villageRewardsEnabled: true };
function fnv(text) { let h = 0xcbf29ce484222325n; let hi = 0xcbf29ce4, lo = 0x84222325;
  for (const b of Buffer.from(text, 'utf8')) { lo = (lo ^ b) >>> 0; const l = lo * 0x1b3; hi = (Math.imul(hi, 0x1b3) + Math.floor(l / 0x100000000) + ((lo << 8) >>> 0)) >>> 0; lo = l >>> 0; }
  return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0'); }
const info = console.info; console.info = () => {};
const c0 = process.cpuUsage(), t0 = performance.now();
const map = web.generujSwiat(seed, web.rozmiarFromMenuLabel(size), typ, genOpts);
const c = process.cpuUsage(c0), wall = (performance.now() - t0) / 1e3; console.info = info;
const E = Object.entries(map.hexes), per = (f) => E.map(([k, h]) => `${k}=${f(h)}\n`).join('');
const parts = { keys: E.map(([k]) => `${k}\n`).join(''), terrain: per((h) => h.terenBazowy), overlay: per((h) => h.nakladka),
  rivers: per((h) => `${h.rzeka.obecna ? 1 : 0}:${h.rzeka.krawedzie.join(',')}`), deposits: per((h) => `${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`),
  villages: per((h) => (h.wioska.istnieje ? 1 : 0)), riverPaths: map.riverPaths.map((p, i) => `${map.riverPathKinds[i]}:${p.map((x) => `${x.q},${x.r}`).join(';')}\n`).join(''),
  starts: map.startPositions.map((p) => `${p.q},${p.r}\n`).join(''), randCalls: `${globalThis.__d4rand}\n` };
const full = fnv(Object.entries(parts).map(([k, v]) => `#${k}\n${v}`).join(''));
if (outF) fs.writeFileSync(outF, JSON.stringify({ name: `${size}-${typ}-${land}-${seed}`, typ, seed, width: map.szerokoscQ, height: map.wysokoscR, genOpts, full,
  parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, fnv(v)])), randCalls: globalThis.__d4rand }, null, 1));
console.log(`wall_s=${wall.toFixed(3)}\nuser_s=${(c.user / 1e6).toFixed(2)}\nsys_s=${(c.system / 1e6).toFixed(2)}\nrand_calls=${globalThis.__d4rand}\nfull=${full}`);
for (const [n, a, b] of ph) console.log(`phase ${n} cpu=${a.toFixed(3)} wall=${b.toFixed(3)}`);
for (const [n, v] of Object.entries(globalThis.__cnt).sort()) console.log(`count ${n}=${v}`);
