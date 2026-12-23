// K8 (runda 5): suma trafien lintu, metoda per commit, po calej historii zakresu.
// Zbior commitow jak w k8-slownik-pomiar.mjs: git log --no-merges TIP -- rust-port src-tauri tools .github (1 522 dla pina b8c8bdfc7).
// Kazdy commit lintowany wzgledem pierwszego rodzica (ta sama metoda co k7-okno-r5.mjs, metoda A). Wynik: liczba trafien
// i liczba commitow z trafieniem. Commity bez rodzica (rooty) nie wystepuja w tym zbiorze w pinie b8c8bdfc7 (sprawdzane).
// Uzycie (klon pelnohistoryczny, np. scratchpad/k7-full):
//   REPO=<klon> TIP=b8c8bdfc7 LINT=<check-new-code-en.mjs> node k8-lint-suma-r5.mjs
import { spawnSync } from 'node:child_process';

const { REPO, TIP, LINT } = process.env;
if (!REPO || !TIP || !LINT) {
  console.error('usage: REPO=<klon> TIP=<sha> LINT=<check-new-code-en.mjs> node k8-lint-suma-r5.mjs');
  process.exit(2);
}
const git = (args) => spawnSync('git', ['-C', REPO, '-c', 'core.quotePath=false', ...args],
  { encoding: 'utf8', maxBuffer: 1 << 30 });
const list = git(['log', '--no-merges', '--format=%H %P', TIP, '--', 'rust-port', 'src-tauri', 'tools', '.github']);
if (list.status !== 0) { console.error(list.stderr); process.exit(2); }
const commits = list.stdout.trim().split('\n').map((l) => { const [sha, ...p] = l.split(' '); return { sha, parent: p[0] }; });
let hits = 0; let withHits = 0; let roots = 0; let errors = 0; let allowed = 0;
for (const c of commits) {
  if (!c.parent) { roots += 1; continue; }
  const r = spawnSync(process.execPath, [LINT, '--repo', REPO, '--base', c.parent, '--head', c.sha, '--json'],
    { encoding: 'utf8', maxBuffer: 1 << 30 });
  if (r.status !== 0 || !r.stdout) { errors += 1; console.error(`lint error ${c.sha}: ${r.stderr}`); continue; }
  const j = JSON.parse(r.stdout);
  hits += j.hits.length;
  allowed += j.allowed.length;
  if (j.hits.length) withHits += 1;
}
console.log(JSON.stringify({ tip: TIP.slice(0, 9), lint: LINT.split('/').pop(), commits: commits.length, rootsNotLinted: roots, lintErrors: errors, hits, commitsWithHits: withHits, allowedByMarker: allowed }, null, 1));
