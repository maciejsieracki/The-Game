// K7 (runda 5): pomiar lintu na oknie 20 ostatnich commitow wip, z czterema wynikami
// (2 definicje okna x 2 metody). Wszystko odtwarzalne z jednego wywolania.
//
// Definicje okna (TIP = tip wip, bez merge'ow, zawsze 20 commitow):
//   D (dirs, glowna): git log --no-merges -n 20 TIP -- rust-port src-tauri tools .github
//                     (kazdy commit dotykajacy sciezek zakresu, dowolny typ pliku)
//   E (ext, wariant): pierwsze 20 commitow nie-merge z plikiem o rozszerzeniu z SCOPE_EXT
//                     w sciezkach zakresu (ta sama definicja co k7-okno20-tip.mjs)
// Metody:
//   A (per commit): lint kazdego commita wzgledem jego pierwszego rodzica; trafienia sumowane.
//   B (netto):      jeden lint od pierwszego rodzica najstarszego commita okna do TIP.
// Proba 20 (glowna = D/A): pozycje floor((k+0.5)*N/20) w liscie trafien, od najnowszego commita.
//
// Uzycie (klon pelnohistoryczny, NIE plytki /home/user/The-Game):
//   REPO=<klon> TIP=<sha> LINT=<check-new-code-en.mjs> node k7-okno-r5.mjs [<wiersze-D-A.jsonl>]
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const { REPO, TIP, LINT } = process.env;
const OUT = process.argv[2];
if (!REPO || !TIP || !LINT) {
  console.error('usage: REPO=<klon> TIP=<sha> LINT=<check-new-code-en.mjs> node k7-okno-r5.mjs [out.jsonl]');
  process.exit(2);
}
const SCOPE_DIRS = ['rust-port/', 'src-tauri/', 'tools/', '.github/'];
const SCOPE_EXT = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];

const git = (args) => spawnSync('git', ['-C', REPO, '-c', 'core.quotePath=false', ...args],
  { encoding: 'utf8', maxBuffer: 1 << 30 });
const lint = (base, head) => {
  const r = spawnSync(process.execPath, [LINT, '--repo', REPO, '--base', base, '--head', head, '--json'],
    { encoding: 'utf8', maxBuffer: 1 << 30 });
  if (r.status !== 0 || !r.stdout) throw new Error(`lint ${base}..${head} rc=${r.status}: ${r.stderr}`);
  return JSON.parse(r.stdout);
};

// Okno D: git log --no-merges -n 20 TIP -- <sciezki zakresu>.
const dl = git(['log', '--no-merges', '-n', '20', '--format=%H %P', TIP, '--', 'rust-port', 'src-tauri', 'tools', '.github']);
if (dl.status !== 0) { console.error(dl.stderr); process.exit(2); }
const winD = dl.stdout.trim().split('\n').map((l) => { const [sha, ...p] = l.split(' '); return { sha, parent: p[0] }; });

// Okno E: wszystkie nie-merge commity z nazwami plikow, filtr jak w k7-okno20-tip.mjs, 20 pierwszych.
const el = git(['log', '--no-merges', '-M', '--name-only', '--format=__%H %P', TIP]);
if (el.status !== 0) { console.error(el.stderr); process.exit(2); }
const all = []; let cur = null;
for (const line of el.stdout.split('\n')) {
  if (line.startsWith('__')) { const [sha, ...p] = line.slice(2).trim().split(' '); cur = { sha, parent: p[0], files: [] }; all.push(cur); }
  else if (line.trim() && cur) cur.files.push(line.trim());
}
const isScope = (f) => SCOPE_DIRS.some((d) => f.startsWith(d)) && SCOPE_EXT.some((e) => f.endsWith(e));
const winE = all.filter((c) => c.files.some(isScope)).slice(0, 20);

const measure = (win) => {
  const rows = []; let inScope = 0; let withHits = 0; const files = new Set();
  for (const c of win) {
    if (!c.parent) throw new Error(`commit ${c.sha} has no parent`);
    const j = lint(c.parent, c.sha);
    inScope += j.inScopeAddedLines;
    if (j.hits.length) withHits += 1;
    for (const h of j.hits) {
      files.add(h.file);
      rows.push({ sha: c.sha, file: h.file, line: h.line, kind: h.kind, fragment: h.fragment });
    }
  }
  return { rows, inScope, withHits, files: files.size };
};
const net = (win) => {
  const j = lint(win[win.length - 1].parent, TIP);
  return { hits: j.hits.length, inScope: j.inScopeAddedLines, files: new Set(j.hits.map((h) => h.file)).size };
};

const A_D = measure(winD);
const A_E = measure(winE);
const B_D = net(winD);
const B_E = net(winE);

const N = A_D.rows.length;
const sample = [];
for (let k = 0; k < 20 && N > 0; k += 1) {
  const idx = Math.floor(((k + 0.5) * N) / 20);
  sample.push({ pos: k + 1, idx, ...A_D.rows[idx] });
}
if (OUT) writeFileSync(OUT, A_D.rows.map((x) => JSON.stringify(x)).join('\n') + '\n');

console.log(JSON.stringify({
  tip: TIP.slice(0, 9),
  D_dirs: { commits: winD.length, first: winD[0].sha.slice(0, 9), oldest: winD[winD.length - 1].sha.slice(0, 9), oldestParent: winD[winD.length - 1].parent.slice(0, 9) },
  E_ext: { commits: winE.length, first: winE[0].sha.slice(0, 9), oldest: winE[winE.length - 1].sha.slice(0, 9) },
  A_perCommit_D: { hits: A_D.rows.length, commitsWithHits: A_D.withHits, inScopeAddedLines: A_D.inScope, files: A_D.files },
  B_netto_D: B_D,
  A_perCommit_E: { hits: A_E.rows.length, commitsWithHits: A_E.withHits, inScopeAddedLines: A_E.inScope, files: A_E.files },
  B_netto_E: B_E,
}, null, 1));
console.log('sample of 20 (D/A, systematic positions floor((k+0.5)*N/20)):');
for (const s of sample) {
  console.log(`${s.pos}|idx${s.idx}|${s.sha.slice(0, 9)}|${s.file}:${s.line}|${s.kind}|${JSON.stringify(s.fragment)}`);
}
