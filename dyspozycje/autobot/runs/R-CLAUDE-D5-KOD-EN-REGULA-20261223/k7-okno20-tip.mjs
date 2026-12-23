// Okno 20 ostatnich kod-commitow od zadanego TIP (ta sama definicja co k7-pomiar.mjs).
import { spawnSync } from 'node:child_process';
const REPO = process.env.REPO, TIP = process.env.TIP, LINT = process.env.LINT;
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
let hits = 0, inScope = 0, withHits = 0; const sample = [];
for (const c of code) {
  const r = spawnSync(process.execPath, [LINT, '--repo', REPO, '--base', c.parents[0], '--head', c.sha, '--json'], { encoding: 'utf8', maxBuffer: 1 << 30 });
  const j = JSON.parse(r.stdout);
  hits += j.hits.length; inScope += j.inScopeAddedLines; if (j.hits.length) withHits++;
  for (const h of j.hits) sample.push(`${c.sha.slice(0, 9)} ${h.file}:${h.line} ${JSON.stringify(h.fragment).slice(0, 110)}`);
}
console.log(JSON.stringify({ tip: TIP.slice(0, 9), window20Commits: code.length, hits, withHits, inScope }));
console.log(sample.slice(0, 5).join('\n'));
