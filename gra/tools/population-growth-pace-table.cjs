'use strict';
/**
 * population-growth-pace-table.cjs -- R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1 (r2): tabela z pomiaru na zywo.
 *
 * Tylko odczyt: czyta pliki `seed<S>.jsonl` wygenerowane przez `tools/ai-economy-measure-run.cjs`
 * (metryka `owners[].obywatele` = suma populacji miast właściciela, `owners[].miasta`) i wypisuje tabelę
 * właściciel × tura. Zero zmian gry.
 *
 * Uzycie (z gra/):
 *   node tools/population-growth-pace-table.cjs <katalog-z-seed4242.jsonl> [<katalog-z-seed1337.jsonl> ...]
 */
const fs = require('fs');
const path = require('path');

const TURNS = [2, 10, 20, 30];

function load(dir) {
  const files = fs.readdirSync(dir).filter(f => /^seed\d+\.jsonl$/.test(f));
  if (files.length === 0) throw new Error('brak seed*.jsonl w ' + dir);
  const file = path.join(dir, files[0]);
  const rows = new Map();
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    rows.set(r.turn, r);
  }
  return { seed: files[0].match(/\d+/)[0], rows };
}

function mean(xs) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN; }
function median(xs) {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

for (const dir of process.argv.slice(2)) {
  const { seed, rows } = load(dir);
  console.log(`## ziarno ${seed} (${dir})`);
  console.log('| tura | gracz: miasta / obywatele | AI z 1 miastem: n | AI mediana | AI średnia | AI min–max | AI wszystkie: n / suma obywateli |');
  console.log('|---|---|---|---|---|---|---|');
  for (const t of TURNS) {
    const r = rows.get(t);
    if (!r) continue;
    const pl = r.owners.find(o => o.owner === 0);
    const ai = r.owners.filter(o => o.owner !== 0);
    const ai1 = ai.filter(o => o.miasta === 1).map(o => o.obywatele);
    const sum = ai.reduce((s, o) => s + o.obywatele, 0);
    const minmax = ai1.length ? `${Math.min(...ai1)}–${Math.max(...ai1)}` : '—';
    console.log(`| T${t} | ${pl ? `${pl.miasta} / ${pl.obywatele}` : '—'} | ${ai1.length} | ${ai1.length ? median(ai1) : '—'} | ${ai1.length ? mean(ai1).toFixed(2) : '—'} | ${minmax} | ${ai.length} / ${sum} |`);
  }
  console.log('');
}
