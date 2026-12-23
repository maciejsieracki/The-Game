// R-CLAUDE-R3D-D3-BITWA-DTO-20261223: wektory weba (pin 07d2fbd72) dla bitew prowadzonych komendami mostu.
//
// Orakul = `p6_k5loop_wiring_a_gen.mjs` (wykonanie całego `battleScene.ts` pinu) uruchomiony na własnych scenariuszach:
//   web.json        <- scenariusze.json: stan końca bitwy (skip i czas rzeczywisty), dane pinu, strażnik SHA-256 pinu.
//   web_ramki.json  <- scenariusze_ramki.json: stan sceny po KAŻDEJ klatce 16 ms (`[vNow, zmiany]`). Generator działa na
//     kopii tymczasowej z dwoma wstawkami: zapis stanu po klatce i dane `units.json`/`counters.json` silnika zamiast
//     pinu (dryf danych D-ADP-4 to nie przedmiot tego testu; kod bitwy = pin). Skrót SHA jest wtedy inny, więc drukowany.
//
// Uruchomienie (Node >= 22, ok. 20 min): node rust-port/engine/tests/r3d_bitwa_dto_gen.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, 'r3d_bitwa_dto_vectors');
const tmp = mkdtempSync(join(tmpdir(), 'r3d-bitwa-'));
const gen = join(here, 'p6_k5loop_wiring_a_gen.mjs');
const run = (script, scenarios, env = {}) => {
  const out = join(tmp, 'out.json');
  execFileSync('node', [script], {
    stdio: 'inherit',
    env: { ...process.env, WIRING_A_EXTRA: join(dir, scenarios), WIRING_A_OUT: out, ...env },
  });
  return JSON.parse(readFileSync(out, 'utf8'));
};

// --- stan końca ---
const src = run(gen, 'scenariusze.json');
const vectors = src.vectors.map((v) => ({
  name: v.name, mode: v.mode, seed: v.seed, battleIndex: v.battleIndex,
  teren: v.input.teren, built: v.input.builtBuildingIds,
  atk: v.input.attacker.map((u) => u.nazwa), def: v.input.defender.map((u) => u.nazwa),
  expect: v.expect,
}));
writeFileSync(join(dir, 'web.json'), JSON.stringify({ pin: src.pin, pinSha256: src.pinSha256, vectors }, null, 1) + '\n');

// --- stan po każdej klatce ---
let text = readFileSync(gen, 'utf8');
const patch = (from, to) => {
  if (text.split(from).length !== 2) throw new Error('kotwica generatora: ' + from);
  text = text.replace(from, () => to);
};
patch('const here = dirname(fileURLToPath(import.meta.url));', `const here = ${JSON.stringify(here)};`);
patch('  showCache.set(p, out);\n', `  if (/^gra\\/data\\/(units|counters)\\.json$/.test(p)) out = readFileSync(join(here, '..', 'data', p.slice(9)), 'utf8');
  showCache.set(p, out);
`);
patch('    for (const cb of q) cb(t);\n  }\n  if (!bs.finished)', `    for (const cb of q) cb(t);
    globalThis.__snap(sc.name, bs);
  }
  if (!bs.finished)`);
const snapshots = join(tmp, 'frames.json');
text = `import { writeFileSync as __write } from 'node:fs';
const __all = {}; const __prev = {};
// Id jednostki jak w DTO: atakujący \`i\`, obrońca \`2^32 + i\` (kolejność rozstawienia).
globalThis.__snap = (name, bs) => {
  const now = {};
  for (const u of [...bs.atk, ...bs.def]) {
    now[(u.side === 'atk' ? 0 : 2 ** 32) + Number(u.bu.id.slice(1))] = [u.q, u.r, u.facing, u.bu.hp, u.morale,
      Number.isFinite(u.ammoLeft) ? u.ammoLeft : null, !!u.routed, !!u.dead, !!u.removed, !!u.onWallWalkway];
  }
  now.wall = [bs.gateHp, !!bs.gateOpen, !!bs.wallEverBreached, [...bs.wallTileHp].sort((a, b) => a[0] - b[0]),
    bs.siegeTowers.filter((t) => t.destroyed).map((t) => t.row)];
  now.scene = [bs.roundNo, !!bs.finished];
  const prev = (__prev[name] ??= {});
  const changed = Object.entries(now).filter(([k, v]) => prev[k] !== JSON.stringify(v));
  for (const [k, v] of changed) prev[k] = JSON.stringify(v);
  if (changed.length) (__all[name] ??= []).push([bs.vNow, Object.fromEntries(changed)]);
};
process.on('exit', () => __write(${JSON.stringify(snapshots)}, JSON.stringify(__all)));
` + text;
const patched = join(tmp, 'gen.mjs');
writeFileSync(patched, text);
run(patched, 'scenariusze_ramki.json', { WIRING_A_PRINT_SHA: '1' });
writeFileSync(join(dir, 'web_ramki.json'), readFileSync(snapshots, 'utf8') + '\n');
rmSync(tmp, { recursive: true });
