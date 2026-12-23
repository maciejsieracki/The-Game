// Systematic sample of 20 per root (positions floor((k+0.5)*N/20) in scan order, newest first).
import { readFileSync } from 'node:fs';
const rows = readFileSync('scan-hits.jsonl', 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const roots = [...new Set(rows.flatMap((r) => r.roots))];
const wanted = process.argv[2] ? process.argv[2].split(',') : roots;
for (const root of wanted) {
  const list = rows.filter((r) => r.roots.includes(root));
  const N = list.length;
  console.log(`## ${root} N=${N}`);
  for (let k = 0; k < 20; k++) {
    const h = list[Math.floor(((k + 0.5) * N) / 20)];
    console.log(`${k + 1}|${h.sha.slice(0, 9)}|${h.file}|${h.pl ? 'PL' : 'ascii'}|${h.text.trim().slice(0, 105)}`);
  }
}
