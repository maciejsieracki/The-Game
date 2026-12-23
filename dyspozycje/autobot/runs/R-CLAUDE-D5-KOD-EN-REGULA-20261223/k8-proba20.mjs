// Systematic sample of 20 per root (positions floor((k+0.5)*N/20) in scan order, newest first).
// Uzycie: node k8-proba20.mjs <wejscie.jsonl> [root1,root2,...]
// Wejscie = wyjscie k8-slownik-pomiar.mjs (ten sam format wiersza: sha, file, text, roots, pl).
// N dla kazdego rdzenia = liczba wierszy z tym rdzeniem w WEJSCIU (wypisywane w naglowku ## root N=...).
// Bez argumentu wejscia skrypt czyta scan-hits.jsonl z biezacego katalogu (stara konwencja R3).
import { readFileSync } from 'node:fs';
const INPUT = process.argv[2] ?? 'scan-hits.jsonl';
const rows = readFileSync(INPUT, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const roots = [...new Set(rows.flatMap((r) => r.roots))];
const wanted = process.argv[3] ? process.argv[3].split(',') : roots;
for (const root of wanted) {
  const list = rows.filter((r) => r.roots.includes(root));
  const N = list.length;
  console.log(`## ${root} N=${N}`);
  for (let k = 0; k < 20; k++) {
    const h = list[Math.floor(((k + 0.5) * N) / 20)];
    console.log(`${k + 1}|${h.sha.slice(0, 9)}|${h.file}|${h.pl ? 'PL' : 'ascii'}|${h.text.trim().slice(0, 105).trimEnd()}`);
  }
}
