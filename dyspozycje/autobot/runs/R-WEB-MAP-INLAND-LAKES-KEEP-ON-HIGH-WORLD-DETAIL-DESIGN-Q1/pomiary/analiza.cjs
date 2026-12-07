const fs = require('fs');
const S = '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q-inland';
const rows = fs.readFileSync(S + '/out/wyniki.jsonl', 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
const key = (r) => r.variant + ':' + r.typ + ':' + r.seed;
const rec = {}; const nodel = {};
for (const r of rows) (r.variant === 'rec' ? rec : nodel)[r.typ + ':' + r.seed] = r;
const keys = Object.keys(rec).sort();
const out = [];
out.push('## Mapa: rec (usuwanie jezior dziś) vs nodel (bez usuwania)');
out.push('| mapa | ms rec | ms nodel | load rec | load nodel | woda rec | woda nodel | lądu rec | lądu nodel | heksy z dostępem do wody (rec) | (nodel) | jeziora nodel | rzeki rec | rzeki nodel |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const W = (c) => (c.morze || 0) + (c.plytkie_morze || 0);
const sumComps = {};
const agg = { comps: 0, hexes: 0, rivTouch: 0, tiny: 0 };
const allComps = [];
for (const k of keys) {
  const a = rec[k]; const b = nodel[k];
  const landA = a.landHexes; const landB = b ? b.landHexes : NaN;
  out.push(`| ${k} | ${a.totalMs} | ${b ? b.totalMs : '-'} | ${a.load1} | ${b ? b.load1 : '-'} | ${W(a.counts)} | ${b ? W(b.counts) : '-'} | ${landA} | ${landB} | ${a.landWithFw} | ${b ? b.landWithFw : '-'} | ${b ? b.lakeCount : '-'} | ${a.riverPaths} | ${b ? b.riverPaths : '-'} |`);
  for (const c of a.comps) { allComps.push({ ...c, map: k }); }
}
out.push('');
out.push('## Składowe jezior usuwane dziś (rec), per mapa');
out.push('| mapa | składowych | heksów razem | 1 heks | 2 heksy | 3–5 | 6–20 | 21–100 | >100 | dotyka rzeki |');
out.push('|---|---|---|---|---|---|---|---|---|---|');
for (const k of keys) {
  const cs = rec[k].comps;
  const n = cs.length; const h = cs.reduce((s, c) => s + c.n, 0);
  const b = (f) => cs.filter(f).length;
  out.push(`| ${k} | ${n} | ${h} | ${b((c) => c.n === 1)} | ${b((c) => c.n === 2)} | ${b((c) => c.n >= 3 && c.n <= 5)} | ${b((c) => c.n >= 6 && c.n <= 20)} | ${b((c) => c.n >= 21 && c.n <= 100)} | ${b((c) => c.n > 100)} | ${b((c) => c.riv)} |`);
}
out.push('');
out.push('## Reguły zostawiania (heksy wody zostają jeziorem zamiast lądu) — suma po 7 mapach');
const rules = {
  'R0 dziś: usuń wszystko': (c) => false,
  'R1 zostaw ≥3 heksy': (c) => c.n >= 3,
  'R2 zostaw ≥6 heksów': (c) => c.n >= 6,
  'R3 zostaw ≥6 i nie przy rzece': (c) => c.n >= 6 && !c.riv,
  'R4 zostaw ≥3 i nie przy rzece': (c) => c.n >= 3 && !c.riv,
  'R5 zostaw ≥21 heksów': (c) => c.n >= 21,
  'R6 zostaw nie przy rzece (dowolny rozmiar)': (c) => !c.riv,
};
out.push('| reguła | jezior zostaje (suma 7 map) | heksów wody zostaje | średnio jezior/mapę | średnio heksów/mapę |');
out.push('|---|---|---|---|---|');
const nMaps = keys.length;
for (const [name, keep] of Object.entries(rules)) {
  const kept = allComps.filter((c) => keep(c));
  const hx = kept.reduce((s, c) => s + c.n, 0);
  out.push(`| ${name} | ${kept.length} | ${hx} | ${(kept.length / nMaps).toFixed(1)} | ${(hx / nMaps).toFixed(1)} |`);
}
out.push('');
out.push('Mapy: ' + keys.join(', '));
out.push('');
out.push('## Wszystkie składowe (rec): mapa, etap wywołania, rozmiar, dotyka rzeki');
out.push('```');
for (const c of allComps) out.push(`${c.map} etap=${c.stage} n=${c.n} riv=${c.riv}`);
out.push('```');
process.stdout.write(out.join('\n') + '\n');
