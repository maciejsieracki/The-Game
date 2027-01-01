#!/usr/bin/env node
/**
 * mutate-k08c-literals.mjs — mutacje literałów w kopiach pinu partii K08C (owned/purchase/praca),
 * R-CLAUDE-D5-HARNESS-CZERWONE-K-B (runda 2). Dla każdej mutacji: w JEDNEJ linii bloku `// pin … ` … `// pin-end`
 * dopisywany jest znak `~` na końcu PIERWSZEGO literału tekstowego ('…' o długości >= 2, bez `${`, nie będącego
 * nazwą znacznika HTML, np. 'div' — R4: mutacja nazwy znacznika rzucała wyjątek w el() i dawała EXIT 2 zamiast pomiaru).
 * Uruchomienie odpowiedniego `run-k08c-*.mjs --pin-dir <PIN>`. ZABITA = harness EXIT 1; EXIT 0 = PRZEŻYŁA;
 * inne = NIE_ZMIERZONO. Pliki są przywracane bajt w bajt po każdej mutacji.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`): node tools/dom-harness/mutate-k08c-literals.mjs --pin-dir <PIN_DIR> [--batch owned|praca]
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const argOf = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const PIN_DIR = argOf('--pin-dir');
const BATCH = argOf('--batch') ?? 'owned';
if (!PIN_DIR) { console.error('Użycie: node tools/dom-harness/mutate-k08c-literals.mjs --pin-dir <PIN_DIR> [--batch owned|praca]'); process.exit(2); }

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONT = resolve(HERE, '../..');
const CFG = {
  owned: { harness: 'run-k08c-owned-purchase-pin.mjs', files: ['src/ui/cityPanel/k08b-owned.ts', 'src/ui/cityPanel/k08b-purchase.ts'] },
  praca: { harness: 'run-k08c-praca-pin.mjs', files: ['src/ui/cityPanel/k08c-praca.ts'] },
}[BATCH];
if (!CFG) { console.error(`nieznana partia: ${BATCH}`); process.exit(2); }

// K08C-MUT r1: 'details' i 'summary' dopisane do TAGI (nazwy znaczników HTML, jak w R4): mutacja nazwy znacznika
// w el('details', …) rzuca wyjątek (EXIT 2), więc mierzony jest pierwszy literał niebędący znacznikiem w tej samej linii.
// R4: pierwszy literał tekstowy, który NIE jest nazwą znacznika HTML (np. 'div' w el('div', …)). Mutacja nazwy znacznika
// ('div~') rzuca wyjątek w el() → harness EXIT 2 → mutant NIE_ZMIERZONY (brak pomiaru treści); wcześniej trafiało to w 7 mutantów praca.
const TAGI = new Set(['div', 'span', 'button', 'label', 'input', 'select', 'option', 'p', 'a', 'b', 'i', 'small', 'strong', 'ul', 'li', 'table', 'tr', 'td', 'img', 'svg', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'details', 'summary']);
const firstTextLit = (l) => {
  for (const m of l.matchAll(/'([^'\\$]{2,})'/g)) {
    if (!TAGI.has(m[1])) return { idx: m.index, lit: m[1] };
  }
  return null;
};
// R7: nazwane powody przeżyć (klucz: partia → plik:linia). Bez wpisu przeżycie jest NIEUZASADNIONE.
const PRZEZYCIA = JSON.parse(readFileSync(join(HERE, 'mutate-k08c-przezycia.json'), 'utf8'));
// K08C-MUT r2: mutanty nazwy znacznika HTML z przypisanym ID (np. owned:78 el('details'), owned:80 el('summary')) są
// NIEZMIERZALNE (R4): 'details~' rzuca InvalidCharacterError w el() → EXIT 2. Nie podstawiamy wtedy innego literału
// (wcześniej TAGI+=details/summary mierzyło ' bld-group-empty' pod ID 78 i liczyło to jako ZABITE). Status NIEZMIERZONO,
// powód z mutate-k08c-przezycia.json → nieZmierzoneNazwaZnacznika. Status NIEZMIERZONO nie przechodzi bramki (exit 1).
const NZ = PRZEZYCIA.nieZmierzoneNazwaZnacznika?.[BATCH] ?? {};
const mutants = [];
for (const rel of CFG.files) {
  const path = join(FRONT, rel);
  const lines = readFileSync(path, 'utf8').split('\n');
  let inBlock = false;
  lines.forEach((l, i) => {
    if (/^\/\/ pin [0-9a-f]+ gra\/src\/ui\/cityPanel\.ts:/.test(l)) inBlock = true;
    else if (l === '// pin-end') inBlock = false;
    // R7: linie komentarza (//…) pomijane — literał w komentarzu nie zmienia kodu (mutant równoważny z założenia, nie mierzymy).
    else if (inBlock && !/^\s*\/\//.test(l) && firstTextLit(l)) mutants.push({ rel, line: i, text: l, ...firstTextLit(l) });
  });
}

const run = () => spawnSync(process.execPath, [join(HERE, CFG.harness), '--pin-dir', resolve(PIN_DIR)], { cwd: FRONT, encoding: 'utf8' });
const base = run();
if (base.status !== 0) { console.error(`BASELINE FAIL: ${CFG.harness} EXIT ${base.status}`); process.exit(2); }

const results = [];
const originals = new Map();
try {
  for (const [k, m] of mutants.entries()) {
    const idNz = `${m.rel.split('/').pop()}:${m.line + 1}`;
    if (NZ[idNz]) { results.push({ id: idNz, status: 'NIEZMIERZONO', exit: null, powod: NZ[idNz], text: m.text.trim().slice(0, 120) }); continue; }
    const path = join(FRONT, m.rel);
    if (!originals.has(path)) originals.set(path, readFileSync(path));
    const orig = originals.get(path).toString('utf8');
    const lines = orig.split('\n');
    const cut = m.idx + 1 + m.lit.length; // tuż przed zamykającym apostrofem literału
    lines[m.line] = m.text.slice(0, cut) + '~' + m.text.slice(cut);
    writeFileSync(path, lines.join('\n'));
    const r = run();
    writeFileSync(path, originals.get(path));
    const status = r.status === 1 ? 'ZABITA' : r.status === 0 ? 'PRZEZYLA' : 'NIE_ZMIERZONO';
    const id = `${m.rel.split('/').pop()}:${m.line + 1}`;
    // R7: przeżycie jest dopuszczalne tylko z nazwanym powodem (plik:linia) w mutate-k08c-przezycia.json.
    const powod = status === 'PRZEZYLA' ? (PRZEZYCIA[BATCH]?.[id] ?? null) : undefined;
    results.push({ id, status, exit: r.status, ...(powod !== undefined ? { powod } : {}), text: m.text.trim().slice(0, 120) });
  }
} finally {
  for (const [p, b] of originals) writeFileSync(p, b);
}
const count = (s) => results.filter((r) => r.status === s).length;
console.log(JSON.stringify({ batch: BATCH, mutacji: results.length, zabite: count('ZABITA'), przezyly: count('PRZEZYLA'), przezylyUzasadnione: results.filter((r) => r.status === 'PRZEZYLA' && r.powod).length, nieZmierzone: count('NIE_ZMIERZONO'), wyniki: results }, null, 2));
process.exit(results.length > 0 && results.every((r) => r.status === 'ZABITA' || (r.status === 'PRZEZYLA' && r.powod)) ? 0 : 1);
