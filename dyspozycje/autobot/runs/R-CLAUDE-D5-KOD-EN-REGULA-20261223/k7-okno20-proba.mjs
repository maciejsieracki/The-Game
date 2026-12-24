// K7 (runda 3): okno 20 ostatnich kod-commitow od zadanego TIP, WSZYSTKIE trafienia
// i systematyczna proba 20 trafien do ręcznego przegladu (pozycje floor((k+0.5)*N/20), od najnowszego).
// Ta sama definicja kod-commitu co k7-okno20-tip.mjs. Wynik: JSON na stdout, wiersze trafien do pliku OUT.
//   REPO=<klon> TIP=<sha> LINT=<.../check-new-code-en.mjs> node k7-okno20-proba.mjs <plik-wyjscia.jsonl>
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const REPO = process.env.REPO, TIP = process.env.TIP, LINT = process.env.LINT, OUT = process.argv[2];
const SCOPE_DIRS = ['rust-port/', 'src-tauri/', 'tools/', '.github/'];
const SCOPE_EXT = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];
const git = (a) => spawnSync('git', ['-C', REPO, '-c', 'core.quotePath=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 30 });
const log = git(['log', '--no-merges', '-M', '--name-only', '--format=__%H %P', TIP]);
const commits = []; let cur = null;
for (const line of log.stdout.split('\n')) {
  if (line.startsWith('__')) { const [sha, ...p] = line.slice(2).trim().split(' '); cur = { sha, parents: p, files: [] }; commits.push(cur); }
  else if (line.trim() && cur) cur.files.push(line.trim());
}
const isScope = (f) => SCOPE_DIRS.some((d) => f.startsWith(d)) && SCOPE_EXT.some((e) => f.endsWith(e));
const code = commits.filter((c) => c.parents.length === 1 && c.files.some(isScope)).slice(0, 20);
const rows = [];
let inScope = 0;
for (const c of code) {
  const r = spawnSync(process.execPath, [LINT, '--repo', REPO, '--base', c.parents[0], '--head', c.sha, '--json'], { encoding: 'utf8', maxBuffer: 1 << 30 });
  const j = JSON.parse(r.stdout);
  inScope += j.inScopeAddedLines;
  for (const h of j.hits) rows.push({ sha: c.sha, file: h.file, line: h.line, kind: h.kind, fragment: h.fragment });
}
if (OUT) writeFileSync(OUT, rows.map((x) => JSON.stringify(x)).join('\n') + '\n');
const N = rows.length;
const sample = [];
for (let k = 0; k < 20 && N > 0; k++) sample.push({ pos: k + 1, idx: Math.floor(((k + 0.5) * N) / 20), ...rows[Math.floor(((k + 0.5) * N) / 20)] });
console.log(JSON.stringify({ tip: TIP.slice(0, 9), window20Commits: code.length, hits: N, withHits: new Set(rows.map((x) => x.sha)).size, inScope }));
for (const s of sample) console.log(`${s.pos}|idx${s.idx}|${s.sha.slice(0, 9)}|${s.file}:${s.line}|${s.kind}|${JSON.stringify(s.fragment)}`);
