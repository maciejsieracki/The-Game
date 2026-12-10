'use strict';
// Tabele z rv-measure3. Uzycie: node summ3.cjs label1=file1 label2=file2 ...
const fs = require('fs');
const recs = [];
for (const a of process.argv.slice(2)) {
  const [label, file] = a.split('=');
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) if (line.trim()) recs.push({ label, ...JSON.parse(line) });
}
const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
const groups = {};
for (const r of recs) (groups[`${r.size}|${r.level}|${r.label}`] = groups[`${r.size}|${r.level}|${r.label}`] || []).push(r);
const out = [];
out.push('| rozmiar | poziom | wersja | map | rzek (sr.) | pól rzek (sr.) | duże | średnie | małe | krótkie | drzewa kompletne / częściowe (sr.) | masy 5–8: z rzeką/wszystkich | 9–56 | 57+ | czas ms (sr.) | load (sr.) |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const k of Object.keys(groups).sort()) {
  const g = groups[k]; const [size, level, label] = k.split('|');
  const kind = (n) => avg(g.map((r) => r.kinds[n] || 0)).toFixed(1);
  const cl = (i) => `${avg(g.map((r) => r.classes[i].withRiver)).toFixed(1)}/${avg(g.map((r) => r.classes[i].masses)).toFixed(1)}`;
  out.push(`| ${size} | ${level} | ${label} | ${g.length} | ${avg(g.map((r) => r.nPaths)).toFixed(1)} | ${avg(g.map((r) => r.pathHexes)).toFixed(0)} | ${kind('main')} | ${kind('medium')} | ${kind('tributary')} | ${kind('short')} | ${avg(g.map((r) => r.completeTrees)).toFixed(1)} / ${avg(g.map((r) => r.partialTrees)).toFixed(1)} | ${cl(0)} | ${cl(1)} | ${cl(2)} | ${avg(g.map((r) => r.ms)).toFixed(0)} | ${avg(g.map((r) => (r.load0 + r.load1) / 2)).toFixed(2)} |`);
}
out.push('');
out.push('Per mapa (surowe): size|level|wersja|typ|ziarno -> rzek, duże/średnie/małe/krótkie, kompletne/częściowe, lądy bez rzeki (5–8 / 9–56 / 57+), ms, nieutworzone (hierarchia: main/medium/tributary/short), R3e skrócone pola/odpadłe gałęzie, max prób');
for (const r of recs.sort((a, b) => (`${a.size}${a.level}${a.label}${a.type}${a.seed}`).localeCompare(`${b.size}${b.level}${b.label}${b.type}${b.seed}`))) {
  const nr = r.classes.map((c) => c.masses - c.withRiver).join('/');
  const rm = r.removed ? `${r.removed.main}/${r.removed.medium}/${r.removed.tributary}/${r.removed.short}` : '-';
  const cl = r.clearance ? `${r.clearance.trimmedCells}/${r.clearance.droppedBranches}` : '-';
  const at = r.attempts ? `${r.attempts.mainTraceMax}/${r.attempts.treeBuildMax}` : '-';
  out.push(`${r.size}|${r.level}|${r.label}|${r.type}|${r.seed} -> ${r.nPaths} rzek (${r.kinds.main || 0}/${r.kinds.medium || 0}/${r.kinds.tributary || 0}/${r.kinds.short || 0}), drzewa ${r.completeTrees}/${r.partialTrees}, bez rzeki ${nr}, ${r.ms} ms, nieutw. ${rm}, R3e ${cl}, próby ${at}`);
}
console.log(out.join('\n'));
