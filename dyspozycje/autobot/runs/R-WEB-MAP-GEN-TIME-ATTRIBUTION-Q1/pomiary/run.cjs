// usage: node run.cjs <bundle.cjs> <typ> <sizeLabel> <rivers: high|medium|low> <seed>
const os = require('os');
const crypto = require('crypto');
const [bundle, typ, size, rivers, seed] = process.argv.slice(2);
const M = require(bundle);
const dims = M.ROZMIAR_DIMS[M.rozmiarFromMenuLabel(size)];
const wd = { resources: 'medium', forest: 'medium', desert: 'medium', relief: 'medium', rivers };
const opts = { worldDensity: wd, mapSizeMenuLabel: size };
const load0 = os.loadavg()[0];
const c0 = process.cpuUsage();
const w0 = performance.now();
const map = M.generateMap(dims[0], dims[1], Number(seed), typ, opts);
const wallMs = performance.now() - w0;
const cpu = process.cpuUsage(c0);
const load1 = os.loadavg()[0];
const parts = [];
for (const k of Object.keys(map.hexes).sort()) {
  const h = map.hexes[k];
  parts.push(`${k}:${h.terenBazowy}:${h.nakladka}:${h.zloze ?? ''}`);
}
const hash = crypto.createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 16);
console.log(JSON.stringify({
  typ, size, rivers, seed: Number(seed), dims, hash,
  cpuS: +((cpu.user + cpu.system) / 1e6).toFixed(2),
  wallS: +(wallMs / 1000).toFixed(2),
  load0: +load0.toFixed(2), load1: +load1.toFixed(2),
  phases: map.mapGenTimings ?? null,
}));
