/**
 * newgame-diff.mjs — strukturalne różnice WEB↔PORT kreatora nowej gry + baza oczekiwanych odstępstw
 * (R-CLAUDE-HARNESS-NEWGAME-B-20261220). Używane przez `run-repin-ui2f.mjs` (`--expected <plik>`).
 *
 * Każda różnica jest rekordem `{scenario, kind, part, id, viewports, sel, web, port}`:
 *   - kind `LOG`  — spłaszczony log (`onStart(...)`, `summaryRows=...`, `ls[...]=...` rozbite na ścieżki `a.b.c=wartość`);
 *   - kind `DOM`  — hunk różnicy tokenów serializacji DOM (`part` = body | styles | layout); `sel` = ścieżka przodków;
 *   - kind `PIX`  — zrzut PNG różny (dopuszczalny tylko w scenariuszu, który ma też różnicę DOM);
 *   - kind `MISSING` / `COVER` / `ERR` / `ASSERT` — uszkodzenie harnessu/scenariusza: NIGDY nie do bazy (zawsze nieoczekiwane).
 * `id` = skrót SHA-256 PEŁNEJ treści różnicy (web+port+sel) → dopasowanie ŚCISŁE (każda zmiana treści = nowa różnica).
 * Baza (`expected-newgame-diffs.json`): `categories` (kategoria → opis, odwołanie, czy to błąd) + `entries`
 * (scenario, kind, part, id, viewports, category, note = czytelny wyciąg). Brak wildcardów na scenariusz.
 */
import { createHash } from 'node:crypto';

const sha = (x) => createHash('sha256').update(x).digest('hex');
const short = (s, n = process.env.NEWGAME_DIFF_FULL ? 1e9 : 200) => (s.length > n ? s.slice(0, n) + `…(+${s.length - n})` : s);

/** Długie wartości (data:, base64) zastępuje skrótem, żeby tokeny były czytelne i szybkie. */
const squeeze = (s) => s.replace(/"([^"\\]|\\.){240,}"/g, (m) => `"<${m.length}B sha:${sha(m).slice(0, 10)}>"`);

const TOKEN_RE = /<!--[\s\S]*?-->|<\/?[A-Za-z0-9-]+(?:\s+[^\s=>]+="(?:[^"\\]|\\.)*")*(?:\s\[open=\w+\])?>|"(?:[^"\\]|\\.)*"/g;

export function tokenizeDom(body) {
  const sq = squeeze(body);
  const toks = sq.match(TOKEN_RE) ?? [];
  if (toks.join('').length !== sq.length) return sq.split(/(?<=>)/); // awaryjnie: po zamknięciu tagu
  return toks;
}
const tokenizeCss = (s) => s.split(/(?<=[};])/).filter((x) => x.length);
const tokenizeLayout = (s) => s.split('|');

/** Hunki różnic dwóch list tokenów (trim prefiksu/sufiksu + LCS na środku; zbyt duży środek = jeden hunk). */
export function diffHunks(a, b) {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let sa = a.length;
  let sb = b.length;
  while (sa > p && sb > p && a[sa - 1] === b[sb - 1]) { sa--; sb--; }
  const A = a.slice(p, sa);
  const B = b.slice(p, sb);
  if (!A.length && !B.length) return [];
  const mk = (ai, aj, bi, bj) => ({ at: p + ai, web: A.slice(ai, aj), port: B.slice(bi, bj) });
  if (A.length * B.length > 4e7) return [mk(0, A.length, 0, B.length)];
  const n = A.length;
  const m = B.length;
  const w = m + 1;
  const L = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * w + j] = A[i] === B[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  const hunks = [];
  let i = 0;
  let j = 0;
  let ai = -1;
  let bi = -1;
  const flush = () => { if (ai >= 0) { hunks.push(mk(ai, i, bi, j)); ai = -1; bi = -1; } };
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { flush(); i++; j++; continue; }
    if (ai < 0) { ai = i; bi = j; }
    if (j >= m || (i < n && L[(i + 1) * w + j] >= L[i * w + j + 1])) i++; else j++;
  }
  flush();
  return hunks;
}

/** Ścieżka przodków (ostatnie 4 elementy z klasą) w pozycji `at` w tokenach (liczona po wspólnym prefiksie). */
function ancestry(tokens, at) {
  const st = [];
  for (let k = 0; k < Math.min(at, tokens.length); k++) {
    const t = tokens[k];
    const m = /^<(\/)?([A-Za-z0-9-]+)/.exec(t);
    if (!m || t.startsWith('<!--')) continue;
    if (m[1]) { st.pop(); continue; }
    if (/^(br|img|input|hr|meta|link)$/i.test(m[2])) continue;
    const cls = /class="([^"]*)"/.exec(t);
    st.push(m[2] + (cls ? '.' + cls[1].trim().split(/\s+/).join('.') : ''));
  }
  return st.slice(-4).join(' > ');
}

function flattenJson(prefix, v, out) {
  if (v && typeof v === 'object') {
    for (const k of Object.keys(v)) flattenJson(`${prefix}.${k}`, v[k], out);
    if (!Object.keys(v).length) out.push(`${prefix}=${JSON.stringify(v)}`);
  } else out.push(`${prefix}=${JSON.stringify(v)}`);
}

/** Wpis logu → spłaszczone linie `etykieta[.ścieżka]=wartość`. */
export function flattenLog(entries) {
  const out = [];
  for (const e of entries) {
    const m = /^([^=({]+?)(?:=|\()(\{[\s\S]*\}|\[[\s\S]*\])\)?$/.exec(e);
    if (m) {
      try { flattenJson(m[1], JSON.parse(m[2]), out); continue; } catch { /* zwykła linia */ }
    }
    const ls = /^(ls\[[^\]]+\])=(\{[\s\S]*\})$/.exec(e);
    if (ls) {
      try { flattenJson(ls[1], JSON.parse(ls[2]), out); continue; } catch { /* zwykła linia */ }
    }
    out.push(e);
  }
  return out;
}

const mkRec = (scenario, kind, part, viewport, hunk, sel) => {
  const web = hunk.web.join('');
  const port = hunk.port.join('');
  const id = sha(`${kind}|${part}|${sel}|${web}|${port}`).slice(0, 16);
  return { scenario, kind, part, id, viewports: viewport == null ? [] : [viewport], sel, web: short(web), port: short(port) };
};

/** Różnice jednego scenariusza: `w`/`p` = wyniki WEB/PORT (log, ls, doms[], shots[]), `viewports` = [[w,h],…]. */
export function scenarioDiffs(name, w, p, viewports) {
  const out = [];
  const lw = flattenLog([...w.log, ...w.ls]);
  const lp = flattenLog([...p.log, ...p.ls]);
  for (const h of diffHunks(lw, lp)) {
    // Hunk logu rozbijany na pojedyncze klucze (`a.b.c`), żeby sąsiednie niezależne różnice nie sklejały się w jeden wpis.
    const keyOfLine = (l) => l.slice(0, Math.max(0, l.indexOf('=')) || l.length);
    const wm = new Map(h.web.map((l) => [keyOfLine(l), l]));
    const pm = new Map(h.port.map((l) => [keyOfLine(l), l]));
    for (const k of new Set([...wm.keys(), ...pm.keys()])) out.push(mkRec(name, 'LOG', 'log', null, { web: wm.has(k) ? [wm.get(k)] : [], port: pm.has(k) ? [pm.get(k)] : [] }, ''));
  }
  for (let i = 0; i < viewports.length; i++) {
    const vp = viewports[i].join('x');
    for (const [part, tok] of [['body', tokenizeDom], ['styles', tokenizeCss], ['layout', tokenizeLayout]]) {
      const a = w.doms[i][part];
      const b = p.doms[i][part];
      if (a === b) continue;
      const ta = tok(a);
      const tb = tok(b);
      for (const h of diffHunks(ta, tb)) out.push(mkRec(name, 'DOM', part, vp, h, part === 'body' ? ancestry(ta, h.at) : ''));
    }
    if (w.shots[i] && Buffer.compare(w.shots[i], p.shots[i]) !== 0) out.push({ scenario: name, kind: 'PIX', part: 'png', id: 'png', viewports: [vp], sel: '', web: '', port: '' });
  }
  if (w.missing.length) out.push({ scenario: name, kind: 'MISSING', part: 'web', id: sha(w.missing.join(',')).slice(0, 16), viewports: [], sel: '', web: w.missing.join(','), port: '' });
  return out;
}

/** Scala rekordy o tym samym (scenario, kind, part, id) — suma viewportów. */
export function mergeRecs(recs) {
  const m = new Map();
  for (const r of recs) {
    const k = `${r.scenario}|${r.kind}|${r.part}|${r.id}`;
    const cur = m.get(k);
    if (cur) cur.viewports = [...new Set([...cur.viewports, ...r.viewports])];
    else m.set(k, { ...r, viewports: [...r.viewports] });
  }
  return [...m.values()];
}

const BASELINEABLE = new Set(['LOG', 'DOM', 'PIX']);
const keyOf = (r) => `${r.scenario}|${r.kind}|${r.part}|${r.id}`;

/**
 * Klasyfikacja względem bazy. Zwraca {expected, knownBug, unexpected, stale, notes}.
 *  - oczekiwane: wpis w bazie (scenario+kind+part+id), viewporty obserwowane ⊆ wpisanych, kategoria nie jest błędem;
 *  - knownBug: wpis, którego kategoria ma `bug:true` (raportowane osobno);
 *  - nieoczekiwane: brak wpisu / viewport spoza wpisu / PIX bez różnicy DOM w scenariuszu / rodzaje niebazowalne;
 *  - nieaktualne (stale): wpis bazy, którego różnica już nie występuje (w zakresie uruchomienia).
 */
export function classify(observed, baseline, { scenarios, pngRun }) {
  const cats = baseline.categories ?? {};
  const byKey = new Map();
  for (const e of baseline.entries ?? []) byKey.set(keyOf(e), e);
  const domScen = new Set(observed.filter((r) => r.kind === 'DOM').map((r) => r.scenario));
  const res = { expected: [], knownBug: [], unexpected: [], stale: [] };
  const seen = new Set();
  for (const r of observed) {
    const e = BASELINEABLE.has(r.kind) ? byKey.get(keyOf(r)) : undefined;
    if (!e) { res.unexpected.push({ ...r, why: BASELINEABLE.has(r.kind) ? 'brak wpisu w bazie' : `rodzaj ${r.kind} nie podlega bazie` }); continue; }
    const extra = r.viewports.filter((v) => !(e.viewports ?? []).includes(v));
    if (extra.length) { res.unexpected.push({ ...r, why: `viewport spoza wpisu: ${extra.join(',')}` }); continue; }
    if (r.kind === 'PIX' && !domScen.has(r.scenario)) { res.unexpected.push({ ...r, why: 'PIX różny bez różnicy DOM w scenariuszu' }); continue; }
    const cat = cats[e.category];
    if (!cat) { res.unexpected.push({ ...r, why: `nieznana kategoria ${e.category}` }); continue; }
    seen.add(keyOf(e));
    (cat.bug ? res.knownBug : res.expected).push({ ...r, category: e.category });
  }
  for (const e of baseline.entries ?? []) {
    if (!scenarios.has(e.scenario)) continue;
    if (e.kind === 'PIX' && !pngRun) continue;
    if (!seen.has(keyOf(e))) res.stale.push(e);
  }
  return res;
}

export const describe = (r) =>
  `${r.scenario} [${r.kind}${r.part && r.part !== 'log' ? ':' + r.part : ''}${r.viewports.length ? ' ' + r.viewports.join(',') : ''}]` +
  (r.kind === 'PIX' || r.kind === 'MISSING' ? '' : ` #${r.id}${r.sel ? ' @ ' + short(r.sel, 80) : ''}\n      web=${short(r.web, 140)}\n      port=${short(r.port, 140)}`);
