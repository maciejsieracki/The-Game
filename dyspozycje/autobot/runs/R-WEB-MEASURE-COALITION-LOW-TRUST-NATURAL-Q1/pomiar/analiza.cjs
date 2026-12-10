'use strict';
// Analiza pomiaru koalicji przy progu zaufania 10: formacja, ostrzezenie, wojna, rozpad, migotanie, histogram zaufania.
// Uzycie: node analiza.cjs <katalog-z-coaldbg.jsonl-i-dziennikiem>
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const rd = (f) => {
  const p = path.join(dir, f);
  if (!fs.existsSync(p)) return [];
  return fs.readFileSync(p, 'utf8').split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l));
};
const dbg = rd('coaldbg.jsonl');
const st = rd('coalstate.jsonl');
const dz = rd('dziennik-koalicji.jsonl');

// formacje: przejscia coal null -> nie-null; kazda formacja = (turaUtworzenia, uczestnicy)
const formacje = [];
const rozpady = [];
let prev = null;
for (const r of st) {
  const c = r.coal;
  if (c && (!prev || prev.turaUtworzenia !== c.turaUtworzenia || JSON.stringify(prev.uczestnicy) !== JSON.stringify(c.uczestnicy))) {
    if (!prev || prev.turaUtworzenia !== c.turaUtworzenia) formacje.push({ tura: r.turn, uczestnicy: c.uczestnicy, turaOstrzezenia: c.turaOstrzezenia, turaWojny: c.turaWojny });
  }
  if (!c && prev) rozpady.push({ tura: r.turn, ostatniUczestnicy: prev.uczestnicy, turaUtworzenia: prev.turaUtworzenia });
  prev = c;
}
// trust histogram per tura
const hist = [];
let zeroCount = 0;
for (const r of dbg) {
  const z = (r.kand || []).map(c => c.zaufanie).sort((a, b) => a - b);
  if (!z.length) continue;
  const med = z[Math.floor(z.length / 2)];
  const below = z.filter(v => v < 10).length;
  hist.push({ t: r.t, min: z[0], med, max: z[z.length - 1], lt10: below, n: z.length });
}
const minOf = hist.reduce((a, b) => (b.min < a.min ? b : a), hist[0] || { min: null });
const maxOf = hist.reduce((a, b) => (b.max > a.max ? b : a), hist[0] || { max: null });
// warunki: zdarzenia z coaldbg
const zdarzenia = dbg.filter(r => r.zdarzenie && r.zdarzenie !== 'brak').map(r => ({ t: r.t, z: r.zdarzenie, wypowiedz: r.wypowiedz }));
// migotanie: liczba zdarzen tworzenia (formacje) i rozpadow
const pary = {};
for (const f of formacje) {
  const k = f.uczestnicy.slice().sort((a, b) => a - b).join('-');
  pary[k] = (pary[k] || 0) + 1;
}
const powody = {};
for (const r of dbg) powody[r.powod] = (powody[r.powod] || 0) + 1;
console.log(JSON.stringify({
  katalog: dir,
  wiersze: dbg.length,
  powody,
  formacje,
  rozpady,
  liczbaFormacji: formacje.length,
  liczbaRozpadow: rozpady.length,
  powtorzeniaTegoSamegoZestawu: pary,
  dziennikGracza: dz.map(d => ({ t: d.turn, id: d.id, tytul: d.title })),
  zdarzeniaTury: zdarzenia.slice(0, 40),
  zaufanie_min_w_partii: minOf && { tura: minOf.t, wartosc: minOf.min },
  zaufanie_maks_w_partii: maxOf && { tura: maxOf.t, wartosc: maxOf.max },
  zaufanie_histogram_co5: hist.filter(h => h.t % 5 === 0).map(h => [h.t, h.min, h.med, h.max, h.lt10]),
  liczbaAiZZaufaniemPonizej10_maks: hist.reduce((a, b) => (b.lt10 > a.lt10 ? b : a), { lt10: 0, t: null }),
  liczbaAiZZaufaniemPonizej10_srednia: hist.length ? +(hist.reduce((s, h) => s + h.lt10, 0) / hist.length).toFixed(2) : null,
}, null, 1));
