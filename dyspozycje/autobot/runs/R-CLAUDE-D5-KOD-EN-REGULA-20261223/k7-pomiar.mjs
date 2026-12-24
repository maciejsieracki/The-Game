// K7 (runda 2): pomiar trafien lintu na prawdziwej historii wip.
//
// Populacja: commity nie-merge z rodzicem, osiagalne z TIP, ktore dotykaja
// sciezek zakresu lintu (SCOPE_DIRS) z rozszerzeniem z SCOPE_EXTENSIONS
// ("kod-commit"). Kazdy kod-commit jest lintowany wzgledem swojego rodzica
// (base = rodzic, head = commit). Merge'y (poza populacja) i root bez rodzica
// nie sa mierzone.
//
// Uzycie (klon z pelna historia, np. czesciowy: git clone --filter=blob:none
// --single-branch --branch rust-port-wip/civ3-claude-20261220 <url> <katalog>):
//   REPO=<katalog-klonu> TIP=<sha> LINT=<.../tools/i18n/check-new-code-en.mjs> \
//     node k7-pomiar.mjs <plik-wyjscia.jsonl>
//
// Wynik: jeden wiersz JSON na kod-commit w pliku wyjscia; na stdout podsumowanie:
// liczby populacji, okno 20 ostatnich kod-commitow, systematyczna proba 20 trafien
// z calej historii (pozycje floor((k+0.5)*N/20) w kolejnosci lintu, od najnowszego).
import { spawnSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';

const REPO = process.env.REPO;
const TIP = process.env.TIP;
const LINT = process.env.LINT;
const OUT = process.argv[2];
if (!REPO || !TIP || !LINT || !OUT) {
  console.error('usage: REPO=<dir> TIP=<sha> LINT=<script> node k7-pomiar.mjs <out.jsonl>');
  process.exit(2);
}

const SCOPE_DIRS = ['rust-port/', 'src-tauri/', 'tools/', '.github/'];
const SCOPE_EXT = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];

const git = (args) => spawnSync('git', ['-C', REPO, '-c', 'core.quotePath=false', ...args],
  { encoding: 'utf8', maxBuffer: 1 << 30 });

// 1. Commity nie-merge z nazwami plikow (diff z pierwszym rodzicem, z wykrywaniem renames).
const log = git(['log', '--no-merges', '-M', '--name-only', '--format=__%H %P', TIP]);
if (log.status !== 0) {
  console.error(`git log failed: ${log.stderr}`);
  process.exit(2);
}
const commits = [];
let cur = null;
for (const line of log.stdout.split('\n')) {
  if (line.startsWith('__')) {
    const [sha, ...parents] = line.slice(2).trim().split(' ');
    cur = { sha, parents, files: [] };
    commits.push(cur);
  } else if (line.trim() && cur) {
    cur.files.push(line.trim());
  }
}
const withParent = commits.filter((c) => c.parents.length === 1);
const roots = commits.length - withParent.length;
const isScope = (f) => SCOPE_DIRS.some((d) => f.startsWith(d)) && SCOPE_EXT.some((e) => f.endsWith(e));
const codeCommits = withParent.filter((c) => c.files.some(isScope));
const anyExtCommits = withParent.filter((c) => c.files.some((f) => SCOPE_EXT.some((e) => f.endsWith(e))));

// 2. Lint kazdego kod-commita wzgledem rodzica.
writeFileSync(OUT, '');
const rows = [];
for (const [i, c] of codeCommits.entries()) {
  const r = spawnSync(process.execPath, [LINT, '--repo', REPO, '--base', c.parents[0], '--head', c.sha, '--json'],
    { encoding: 'utf8', maxBuffer: 1 << 30 });
  let row;
  if (r.status !== 0 || !r.stdout) {
    row = { idx: i + 1, sha: c.sha, error: (r.stderr || '').slice(0, 300), status: r.status };
  } else {
    const j = JSON.parse(r.stdout);
    row = {
      idx: i + 1, sha: c.sha, inScope: j.inScopeAddedLines, scanned: j.scannedFiles,
      hits: j.hits, moved: j.movedSkipped, web: j.webSkipped, allowed: j.allowed.length,
    };
  }
  rows.push(row);
  appendFileSync(OUT, `${JSON.stringify(row)}\n`);
}

// 3. Podsumowanie.
const ok = rows.filter((r) => !r.error);
const hits = ok.flatMap((r) => r.hits.map((h) => ({ idx: r.idx, sha: r.sha.slice(0, 9), ...h })));
const window20 = ok.filter((r) => r.idx <= 20);
const N = hits.length;
const sample = [];
for (let k = 0; k < 20 && N > 0; k += 1) {
  sample.push(hits[Math.floor(((k + 0.5) * N) / 20)]);
}
console.log(JSON.stringify({
  tip: TIP.slice(0, 9),
  allCommits: commits.length,
  noMergeWithParent: withParent.length,
  rootsNotMeasured: roots,
  codeCommitsScope: codeCommits.length,
  codeCommitsAnyExtAnyPath: anyExtCommits.length,
  linted: rows.length,
  lintErrors: rows.length - ok.length,
  commitsWithHits: new Set(hits.map((h) => h.sha)).size,
  hits: N,
  inScopeAddedLines: ok.reduce((a, r) => a + r.inScope, 0),
  movedSkipped: ok.reduce((a, r) => a + r.moved, 0),
  window20: { commits: window20.length, hits: window20.reduce((a, r) => a + r.hits.length, 0), inScopeAddedLines: window20.reduce((a, r) => a + r.inScope, 0) },
}, null, 2));
console.log('window20 hits (all, for manual review):');
for (const h of hits.filter((x) => x.idx <= 20)) {
  console.log(`  ${h.sha} ${h.file}:${h.line} ${h.kind} ${JSON.stringify(h.fragment)}`);
}
console.log('systematic sample of 20 hits over the whole history (for manual review):');
sample.forEach((h, k) => console.log(`  ${k + 1}. ${h.sha} ${h.file}:${h.line} ${h.kind} ${JSON.stringify(h.fragment)}`));
