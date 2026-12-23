// Frequency of Polish words (with diacritics) in the 23,440 hit fragments; folded to ASCII.
import { readFileSync } from 'node:fs';
const rows = readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const fold = (w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase();
const PL = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const docFreq = new Map(); const rawForms = new Map(); let total = 0;
for (const r of rows) for (const h of r.hits) {
  total++;
  const words = new Set((h.fragment.match(/[\p{L}]+/gu) || []).filter((w) => PL.test(w)));
  for (const w of words) {
    const f = fold(w);
    docFreq.set(f, (docFreq.get(f) || 0) + 1);
    if (!rawForms.has(f)) rawForms.set(f, new Map());
    rawForms.get(f).set(w, (rawForms.get(f).get(w) || 0) + 1);
  }
}
const top = [...docFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 45);
console.log('hits total', total, 'distinct folded Polish words', docFreq.size);
for (const [f, n] of top) console.log(String(n).padStart(6), f.padEnd(16), [...rawForms.get(f).keys()].slice(0, 3).join(' '));
