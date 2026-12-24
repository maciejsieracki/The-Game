// K8 (runda 3): pomiar slownika polskich rdzeni bez ogonkow na pelnej historii (pin b8c8bdfc7).
// Zakres i wyjatki: outOfScopeReason + wzorzec web: z lintu; ruchy: multiset usunietych linii z tego samego commita (jak lint).
// Walidacja: liczba linii z polskimi diakrytykami powinna byc bliska 23 440 (trafienia lintu).
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createWriteStream } from 'node:fs';
import { pathToFileURL } from 'node:url';

const REPO = process.env.REPO, TIP = process.env.TIP, LINT = process.env.LINT, OUT = process.argv[2];
const { outOfScopeReason } = await import(pathToFileURL(LINT).href);
const SCOPE_EXT = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];
const PL = /[\u0104\u0105\u0106\u0107\u0118\u0119\u0141\u0142\u0143\u0144\u00D3\u00F3\u015A\u015B\u0179\u017A\u017B\u017C]/;
const WEB = /(?:\/\/|#|\/\*|--)\s*web:/;
const ROOTS = ['wartosc', 'wylacznie', 'uzycie', 'dokladnie', 'wejscie', 'kolejnosc', 'zalozen', 'lucznik',
  'galaz', 'kamien', 'sciezk', 'regul', 'modul', 'szczegol', 'domyslni', 'panstw', 'surowc', 'zasieg', 'cial', 'braz', 'wlasciciel'];

const matchRoots = (text) => {
  const found = new Set();
  for (const w of text.match(/[A-Za-z]+/g) ?? []) {
    const lw = w.toLowerCase();
    if (ROOTS.some((r) => lw.startsWith(r))) found.add(ROOTS.find((r) => lw.startsWith(r)));
    for (const seg of w.split(/(?=[A-Z])/)) {
      const ls = seg.toLowerCase();
      const r = ROOTS.find((x) => ls.startsWith(x));
      if (r) found.add(r);
    }
  }
  return [...found];
};

const child = spawn('git', ['-C', REPO, '-c', 'core.quotePath=false', 'log', '-p', '-M', '--no-merges',
  '--no-color', '--no-ext-diff', '--unified=0', '--format=__%H', TIP, '--', 'rust-port', 'src-tauri', 'tools', '.github'],
{ stdio: ['ignore', 'pipe', 'pipe'] });
child.stderr.on('data', (d) => process.stderr.write(d));
const out = createWriteStream(OUT);
const stats = { commits: 0, addedInScope: 0, moved: 0, webSkipped: 0, plLines: 0, plCommits: 0, lines: 0, byRoot: {}, anyRoot: 0, anyRootNoPl: 0, plNoRoot: 0 };
const plCommitSet = new Set(); // commity z co najmniej jedna linia z polskimi diakrytykami
for (const r of ROOTS) stats.byRoot[r] = { lines: 0, noPl: 0, commits: new Set() };
let commit = null; let added = []; let removedCounts = new Map(); let inHunk = false; let newPath = null; let oldPath = null;
const flush = () => {
  if (!commit) return;
  for (const a of added) {
    const key = a.text.trim();
    if (removedCounts.get(key) > 0) { removedCounts.set(key, removedCounts.get(key) - 1); stats.moved++; continue; }
    if (WEB.test(a.text)) { stats.webSkipped++; continue; }
    stats.addedInScope++;
    const pl = PL.test(a.text);
    if (pl) { stats.plLines++; plCommitSet.add(commit); }
    const roots = matchRoots(a.text);
    if (roots.length) {
      stats.anyRoot++; if (!pl) stats.anyRootNoPl++;
      for (const r of roots) { stats.byRoot[r].lines++; stats.byRoot[r].commits.add(commit); if (!pl) stats.byRoot[r].noPl++; }
      out.write(JSON.stringify({ sha: commit, file: a.file, text: a.text.slice(0, 180), roots, pl }) + '\n');
    }
  }
  added = []; removedCounts = new Map();
};
const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (line.startsWith('__')) { flush(); commit = line.slice(2, 42); stats.commits++; inHunk = false; return; }
  if (line.startsWith('diff --git ')) { inHunk = false; newPath = null; oldPath = null; return; }
  if (line.startsWith('@@')) { inHunk = true; return; }
  if (!inHunk) {
    if (line.startsWith('--- a/')) oldPath = line.slice(6);
    else if (line.startsWith('+++ b/')) newPath = line.slice(6);
    return;
  }
  if (line.startsWith('+')) {
    if (!newPath || outOfScopeReason(newPath) || !SCOPE_EXT.some((e) => newPath.endsWith(e))) return;
    stats.lines++;
    added.push({ file: newPath, text: line.slice(1) });
  } else if (line.startsWith('-')) {
    const p = oldPath;
    if (!p || outOfScopeReason(p) || !SCOPE_EXT.some((e) => p.endsWith(e))) return;
    const k = line.slice(1).trim();
    if (k) removedCounts.set(k, (removedCounts.get(k) ?? 0) + 1);
  }
});
rl.on('close', () => {
  flush(); out.end();
  stats.plCommits = plCommitSet.size;
  const summary = { ...stats, byRoot: Object.fromEntries(Object.entries(stats.byRoot).map(([k, v]) => [k, { lines: v.lines, noPl: v.noPl, commits: v.commits.size }])) };
  console.log(JSON.stringify(summary, null, 1));
});
