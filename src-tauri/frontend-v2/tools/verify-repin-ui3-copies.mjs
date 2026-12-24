#!/usr/bin/env node
/**
 * verify-repin-ui3-copies.mjs — bramka REPIN UI-3 (R-RUSTPORT-REPIN-WEB-UI-3-Q1): pliki `src/ui/**` przepięte na web
 * `origin/main` `9b019a7d8` (FALA 509–532), manifest `tools/repin-ui3-manifest.json`.
 *
 * Klasy:
 *   files     KOPIA BAJTOWA weba (`git show <pin>:<src>`).
 *   adapters  ADAPTER: plik weba, w którym JEDYNA zmiana to zastąpienie wskazanego importu logiki (`../game/*`, zakaz
 *             `check-no-logic-imports`) blokami `// pin-adapter <rev> <źródło>:<A>-<B>` — każdy blok = linie A..B źródła
 *             z usuniętym słowem `export ` (deklaracja lokalna).
 *
 * Bramka (EXIT 0 <=> wszystkie poniższe):
 *   SHA      sha256 i rozmiar pliku w drzewie = wpis manifestu (kopie i adaptery);
 *   DISJ     ścieżka nie występuje w `pin-manifest.json` ani w żadnej sekcji `repin-ui2-manifest.json`
 *            (`files`, `portDomRefs`, `overlayPorts*`, `overlayPd`), `repin-ui2-overlay-ports/*.json`, `repin-ui2*-ported.json`;
 *   GIT      (git albo `--web-dir`) kopia bajtowo = źródło weba;
 *   ADAPTER  (git albo `--web-dir`) port bez bloków markerów = web bez importu `removedImport`; każdy blok = źródło A..B
 *            (po `export ` → ``); sha256 źródła weba = `webSha256`.
 * `--no-git` bez `--web-dir` pomija GIT/ADAPTER (jawny komunikat NIE_ZMIERZONO).
 *
 * Użycie (z `src-tauri/frontend-v2/`): node tools/verify-repin-ui3-copies.mjs [--no-git] [--web-dir <katalog z gra/src>]
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pinnedBytes } from './i18n-overlay.mjs';
import { badSigns, portMinusWeb, signedLineDelta, signedSum } from './port-web-diff.mjs';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const man = JSON.parse(readFileSync(new URL('./repin-ui3-manifest.json', import.meta.url), 'utf8'));
const noGit = args.includes('--no-git');
const webDir = argOf('--web-dir');
let bad = 0;
const fail = (m) => {
  bad++;
  console.error(m);
};
/** Bajty pliku po odwróceniu nakładki i18n. Zepsute odwrócenie = nazwana czerwień i null, nie niezłapany wyjątek. */
const pinnedOrFail = (abs, label) => {
  try {
    return pinnedBytes(readFileSync(abs));
  } catch (e) {
    fail(`${label}: nakładka i18n nie odwraca się (${e.message})`);
    return null;
  }
};

// Ścieżki zajęte przez inne manifesty (DISJ).
const taken = new Map();
const take = (p, who) => taken.set(p, [...(taken.get(p) ?? []), who]);
for (const f of JSON.parse(readFileSync(new URL('./pin-manifest.json', import.meta.url), 'utf8')).files) take(f.path, 'pin-manifest');
const ui2 = JSON.parse(readFileSync(new URL('./repin-ui2-manifest.json', import.meta.url), 'utf8'));
for (const f of ui2.files ?? []) take(f.path, 'repin-ui2.files');
for (const f of ui2.portDomRefs ?? []) take(f.path, 'repin-ui2.portDomRefs');
for (const f of ui2.overlayPd ?? []) take(f.path, 'repin-ui2.overlayPd');
for (const [k, sec] of Object.entries(ui2)) if (k.startsWith('overlayPorts') && Array.isArray(sec?.files)) for (const f of sec.files) take(f.path, `repin-ui2.${k}`);
const pdir = new URL('./repin-ui2-overlay-ports/', import.meta.url);
if (existsSync(pdir)) for (const n of readdirSync(pdir).filter((x) => x.endsWith('.json'))) for (const f of JSON.parse(readFileSync(new URL(n, pdir), 'utf8')).files) if (f.src.startsWith('gra/src/ui/')) take('src/ui/' + f.src.slice(11), n);
for (const n of readdirSync(new URL('./', import.meta.url)).filter((x) => /^repin-ui2.*-ported\.json$/.test(x))) for (const f of JSON.parse(readFileSync(new URL(n, import.meta.url), 'utf8')).files) if (f.web?.startsWith('gra/src/ui/')) take('src/ui/' + f.web.slice(11), n);

const webSrc = (rel) => {
  if (webDir) return existsSync(join(webDir, rel)) ? readFileSync(join(webDir, rel)) : null;
  if (noGit) return null;
  try {
    return execFileSync('git', ['show', `${man.pin}:${rel}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
  } catch {
    console.error(`GIT NIE_ZMIERZONO ${man.pin}:${rel} (brak obiektu — git fetch origin main albo --web-dir)`);
    return null;
  }
};

let copies = 0;
let gitChecked = 0;
let adChecked = 0;
let blocks = 0;
const seen = new Set();
for (const f of [...man.files, ...man.adapters]) {
  if (seen.has(f.path)) fail(`DUP ${f.path}`);
  seen.add(f.path);
  if (taken.has(f.path)) fail(`DISJ ${f.path} także w: ${taken.get(f.path).join(', ')}`);
  const abs = join(ROOT, f.path);
  if (!existsSync(abs)) {
    fail(`BRAK ${f.path}`);
    continue;
  }
  const buf = pinnedOrFail(abs, `SHA ${f.path}`);
  if (!buf) continue;
  if (sha256(buf) !== f.sha256 || buf.length !== f.bytes) fail(`SHA ${f.path} oczekiwano ${f.sha256}/${f.bytes} jest ${sha256(buf)}/${buf.length}`);
}
for (const f of man.files) {
  copies++;
  const ref = webSrc(f.src);
  if (!ref) continue;
  gitChecked++;
  if (!existsSync(join(ROOT, f.path))) fail(`GIT ${f.path} różni się od ${man.pin}:${f.src}`);
  else {
    const pb = pinnedOrFail(join(ROOT, f.path), `GIT ${f.path}`);
    if (pb && Buffer.compare(ref, pb) !== 0) fail(`GIT ${f.path} różni się od ${man.pin}:${f.src}`);
  }
}
const MARK = /^\/\/ pin-adapter (\S+) (gra\/src\/\S+):(\d+)-(\d+)$/;
for (const a of man.adapters) {
  const web = webSrc(a.src);
  if (!web || !existsSync(join(ROOT, a.path))) continue;
  adChecked++;
  if (sha256(web) !== a.webSha256 || web.length !== a.webBytes) fail(`ADAPTER ${a.path}: źródło weba ${sha256(web)}/${web.length} ≠ manifest ${a.webSha256}/${a.webBytes}`);
  const webTxt = web.toString('utf8');
  if (webTxt.split(a.removedImport).length !== 2) fail(`ADAPTER ${a.path}: import „${a.removedImport}” nie występuje dokładnie raz w webie`);
  const portBuf = pinnedOrFail(join(ROOT, a.path), `ADAPTER ${a.path}`);
  if (!portBuf) continue;
  const port = portBuf.toString('utf8').split('\n');
  // Region adaptera: od pierwszej linii komentarza nagłówka (`a.headerLines`) do końca ostatniego bloku.
  const start = port.findIndex((l) => l.startsWith('// REPIN UI-3'));
  const marks = [];
  port.forEach((l, i) => {
    const m = MARK.exec(l);
    if (m) marks.push({ i, rev: m[1], rel: m[2], a: +m[3], b: +m[4] });
  });
  if (start < 0 || marks.length !== a.markers) {
    fail(`ADAPTER ${a.path}: nagłówek ${start >= 0} markerów ${marks.length} (manifest ${a.markers})`);
    continue;
  }
  let end = start;
  for (const mk of marks) {
    if (!man.pin.startsWith(mk.rev)) fail(`ADAPTER ${a.path}:${mk.i + 1} rewizja ${mk.rev} ≠ ${man.pin}`);
    const src = webSrc(mk.rel);
    if (!src) continue;
    const want = src.toString('utf8').split('\n').slice(mk.a - 1, mk.b).map((l) => l.replace(/^export /, ''));
    const got = port.slice(mk.i + 1, mk.i + 1 + want.length);
    blocks++;
    if (want.join('\n') !== got.join('\n')) fail(`ADAPTER ${a.path}:${mk.i + 1} blok ≠ ${mk.rel}:${mk.a}-${mk.b}`);
    end = mk.i + want.length;
  }
  const rest = [...port.slice(0, start), a.removedImport, ...port.slice(end + 1)].join('\n');
  if (rest !== webTxt) fail(`ADAPTER ${a.path}: poza blokami adaptera plik ≠ web ${man.pin}:${a.src}`);
}
// R-RUSTPORT-REPIN-WEB-UI-3-D-Q1 (addytywnie, sekcja `ui3d`): PORT-D — plik portu = web `<pin>:<src>` po zastosowaniu
// jawnych edycji `edits[]` (każde `web` dokładnie raz w bieżącym tekście, w kolejności) bajt w bajt; bloki
// `// pin-adapter <rev> <źródło>:A-B` w porcie = źródło A..B bez `export ` (liczba = `markers`); SHA/DUP/DISJ jak wyżej;
// `overlayDeps` sekcji = sha256 źródła weba.
let pdChecked = 0;
let pdBlocks = 0;
let pdDeps = 0;
for (const f of man.ui3d?.portDom ?? []) {
  if (seen.has(f.path)) fail(`DUP ${f.path}`);
  seen.add(f.path);
  if (taken.has(f.path)) fail(`DISJ ${f.path} także w: ${taken.get(f.path).join(', ')}`);
  const abs = join(ROOT, f.path);
  if (!existsSync(abs)) {
    fail(`BRAK ${f.path}`);
    continue;
  }
  const buf = pinnedOrFail(abs, `SHA ${f.path}`);
  if (!buf) continue;
  if (sha256(buf) !== f.sha256 || buf.length !== f.bytes) fail(`SHA ${f.path} oczekiwano ${f.sha256}/${f.bytes} jest ${sha256(buf)}/${buf.length}`);
  const portTxt = buf.toString('utf8');
  const lines = portTxt.split('\n');
  let mk = 0;
  lines.forEach((l, i) => {
    const m = MARK.exec(l);
    if (!m) return;
    mk++;
    if (!man.pin.startsWith(m[1])) fail(`PORT-D ${f.path}:${i + 1} rewizja ${m[1]} ≠ ${man.pin}`);
    const src = webSrc(m[2]);
    if (!src) return;
    pdBlocks++;
    const want = src.toString('utf8').split('\n').slice(+m[3] - 1, +m[4]).map((x) => x.replace(/^export /, ''));
    if (want.join('\n') !== lines.slice(i + 1, i + 1 + want.length).join('\n')) fail(`PORT-D ${f.path}:${i + 1} blok ≠ ${m[2]}:${m[3]}-${m[4]}`);
  });
  if (mk !== f.markers) fail(`PORT-D ${f.path}: markerów ${mk} (manifest ${f.markers})`);
  const web = webSrc(f.src);
  if (!web) continue;
  pdChecked++;
  if (sha256(web) !== f.webSha256 || web.length !== f.webBytes) fail(`PORT-D ${f.path}: źródło weba ${sha256(web)}/${web.length} ≠ manifest ${f.webSha256}/${f.webBytes}`);
  let txt = web.toString('utf8');
  for (const [k, e] of f.edits.entries()) {
    const n = txt.split(e.web).length - 1;
    if (n !== 1) {
      fail(`PORT-D ${f.path}: edycja #${k} występuje ${n}× w webie (wymagane 1)`);
      continue;
    }
    txt = txt.replace(e.web, () => e.port);
  }
  if (txt !== portTxt) fail(`PORT-D ${f.path}: web ${man.pin.slice(0, 9)}:${f.src} + ${f.edits.length} edycji ≠ port`);
}
for (const d of man.ui3d?.overlayDeps ?? []) {
  const ref = webSrc(d.src);
  if (ref) {
    pdDeps++;
    if (sha256(ref) !== d.sha256 || ref.length !== d.bytes) fail(`DEPS(ui3d) ${d.src} ${sha256(ref)}/${ref.length} ≠ manifest`);
  }
}
if (man.ui3d) console.log(`verify-repin-ui3-copies: ui3d portów=${man.ui3d.portDom.length} źródło_sprawdzone=${pdChecked} bloków=${pdBlocks} deps=${pdDeps}`);
// DEPS: zależności weba wstawiane tylko do odniesienia nakładki (`overlayDeps`) — sha256 = źródło; NIE w `src/` portu.
let deps = 0;
for (const d of man.overlayDeps ?? []) {
  const ref = webSrc(d.src);
  if (ref) {
    deps++;
    if (sha256(ref) !== d.sha256 || ref.length !== d.bytes) fail(`DEPS ${d.src} ${sha256(ref)}/${ref.length} ≠ manifest`);
  }
}
// ─── R-RUSTPORT-REPIN-WEB-UI-3-E-Q1: `kblocksE.adapter` — czyste deklaracje game/* dla przepiętych bloków K cityPanel ───
// KE-SHA    sha256/rozmiar pliku = manifest; KE-DISJ ścieżka poza innymi manifestami;
// KE-BLOK   (git albo --web-dir) każdy blok `// pin-adapter <pin> <źródło>:A-B` = linie A..B źródła BAJTOWO (z `export`),
//           rewizja markera = pin manifestu, liczba markerów = manifest;
// KE-POZA   poza nagłówkiem (linie przed 1. markerem) i blokami plik ma wyłącznie puste linie (żadnej treści portu).
let keBlocks = 0;
const ke = man.kblocksE?.adapter;
if (ke) {
  if (taken.has(ke.path) || seen.has(ke.path)) fail(`KE-DISJ ${ke.path} także w: ${(taken.get(ke.path) ?? ['repin-ui3.files/adapters']).join(', ')}`);
  const abs = join(ROOT, ke.path);
  if (!existsSync(abs)) fail(`KE BRAK ${ke.path}`);
  else keCheck: {
    const buf = pinnedOrFail(abs, `KE-SHA ${ke.path}`);
    if (!buf) break keCheck;
    if (sha256(buf) !== ke.sha256 || buf.length !== ke.bytes) fail(`KE-SHA ${ke.path} oczekiwano ${ke.sha256}/${ke.bytes} jest ${sha256(buf)}/${buf.length}`);
    const port = buf.toString('utf8').split('\n');
    const marks = [];
    port.forEach((l, i) => {
      const m = MARK.exec(l);
      if (m) marks.push({ i, rev: m[1], rel: m[2], a: +m[3], b: +m[4] });
    });
    if (marks.length !== ke.markers) fail(`KE ${ke.path}: markerów ${marks.length} (manifest ${ke.markers})`);
    const covered = new Set();
    for (let k = 0; k < marks.length; k++) covered.add(marks[k].i);
    for (const mk of marks) {
      if (!man.pin.startsWith(mk.rev)) fail(`KE ${ke.path}:${mk.i + 1} rewizja ${mk.rev} ≠ ${man.pin}`);
      const src = webSrc(mk.rel);
      const len = mk.b - mk.a + 1;
      for (let j = 1; j <= len; j++) covered.add(mk.i + j);
      if (!src) continue;
      const want = src.toString('utf8').split('\n').slice(mk.a - 1, mk.b);
      const got = port.slice(mk.i + 1, mk.i + 1 + len);
      keBlocks++;
      if (want.join('\n') !== got.join('\n')) fail(`KE-BLOK ${ke.path}:${mk.i + 1} blok ≠ ${mk.rel}:${mk.a}-${mk.b}`);
    }
    const first = marks.length ? marks[0].i : port.length;
    port.forEach((l, i) => {
      if (i < first || covered.has(i)) return;
      if (l.trim() !== '') fail(`KE-POZA ${ke.path}:${i + 1} treść poza blokami: ${l.slice(0, 80)}`);
    });
  }
  console.log(`verify-repin-ui3-copies: kblocksE adapter=${ke.path} markerów=${ke.markers} bloków_sprawdzonych=${keBlocks}`);
}
// PORTDOM (R-RUSTPORT-REPIN-WEB-UI-3-C-Q1, addytywnie): sekcje `portDom*` — porty DOM (NIE kopie): SHA/rozmiar pliku portu
// = `sha256`/`bytes`; DUP/DISJ jak wyżej (także między sekcjami); źródło weba (git albo `--web-dir`) = `webSha256`/`webBytes`;
// `overlayDeps` sekcji = źródło weba. Port ≠ web jest dozwolony (treść portu sprawdza harness partii, np. `run-repin-ui3c`).
let pd = 0;
let pdWeb = 0;
for (const [key, sec] of Object.entries(man)) {
  if (!key.startsWith('portDom') || !sec || !Array.isArray(sec.files)) continue;
  for (const f of sec.files) {
    pd++;
    if (seen.has(f.path)) fail(`DUP ${key} ${f.path}`);
    seen.add(f.path);
    if (taken.has(f.path)) fail(`DISJ ${key} ${f.path} także w: ${taken.get(f.path).join(', ')}`);
    const abs = join(ROOT, f.path);
    if (!existsSync(abs)) {
      fail(`BRAK ${key} ${f.path}`);
      continue;
    }
    const buf = pinnedOrFail(abs, `SHA ${key} ${f.path}`);
    if (!buf) continue;
    if (sha256(buf) !== f.sha256 || buf.length !== f.bytes) fail(`SHA ${key} ${f.path} oczekiwano ${f.sha256}/${f.bytes} jest ${sha256(buf)}/${buf.length}`);
    const ref = webSrc(f.src);
    if (!ref) continue;
    pdWeb++;
    if (sha256(ref) !== f.webSha256 || ref.length !== f.webBytes) fail(`PORTDOM ${key} ${f.src}: źródło weba ${sha256(ref)}/${ref.length} ≠ manifest ${f.webSha256}/${f.webBytes}`);
  }
  for (const d of sec.overlayDeps ?? []) {
    const ref = webSrc(d.src);
    if (!ref) continue;
    deps++;
    if (sha256(ref) !== d.sha256 || ref.length !== d.bytes) fail(`DEPS ${key} ${d.src} ${sha256(ref)}/${ref.length} ≠ manifest`);
  }
}
if (pd) console.log(`verify-repin-ui3-copies: portDom plików=${pd} źródło_sprawdzone=${pdWeb}`);
// ── R-RUSTPORT-REPIN-WEB-UI-3-B-Q1 (addytywnie, partia UI-3-B): porty DOM (`portDomUI3B`) ───────────────────────────────
// Plik portu NIE jest kopią weba (DTO zamiast `game/*`). Bramki:
//   SHA   sha256/rozmiar pliku portu = wpis (`sha256`/`bytes`);
//   DISJ  ścieżka poza innymi manifestami (jak kopie) i poza `files`/`adapters` UI-3;
//   WEB   (git albo `--web-dir`) sha256 źródła weba `9b019a7d8` = `webSha256` (to wstawia nakładka `repin-ui2-overlay.mjs`);
//   DELTA (git; `--web-dir` dla weba + git dla bazy) zmiana portu względem jego bazy (`portBase`) = zmiana weba `web86 → pin`
//         jako różnica multizbiorów linii (znak: + dodana, − usunięta), z wyjątkiem jawnie wymienionych linii
//         `onlyWeb` (zmiany weba świadomie nieprzeniesione / przeniesione inaczej) i `onlyPort` (adaptacja portu).
const lineDelta = (a, b) => {
  const d = new Map();
  for (const l of a.split('\n')) d.set(l, (d.get(l) ?? 0) - 1);
  for (const l of b.split('\n')) d.set(l, (d.get(l) ?? 0) + 1);
  for (const [k, v] of d) if (v === 0) d.delete(k);
  return d;
};
/**
 * Składnia linii wymagana przez klasę wpisu (prefiks nazwy klasy). Klasy bez wzorca (TYP, ODCZYT, PORT, WEB) nie są tu
 * sprawdzane treściowo; ich uzasadnienie i liczby pilnują pozostałe bramki. IMP = import, KOMENT = komentarz, STRUKT = pusta
 * linia albo same nawiasy, średniki i przecinki.
 */
const TRESC_KLASY = [
  ['IMP-', /^\s*import\b|^\s*\}\s*from\s+['"][^'"]+['"];?\s*$/, 'importu (import … / } from …); gołe specyfikatory „Nazwa,” sprawdza kontekst bloku importu'],
  ['KOMENT-', /^\s*(\/\/|\/\*|\*)/, 'komentarza (// albo /* albo *)'],
  ['STRUKT-', /^[\s(){}\[\];,]*$/, 'pustej linii albo samych nawiasów, średników i przecinków'],
];
/** Linie wewnątrz bloków `import { … } from …` (N3 r5: specyfikator z przecinkiem liczy się jako import tylko w bloku). */
const importBlockLines = (text) => {
  const out = new Set();
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from/g)) {
    for (const ln of m[1].split('\n')) out.add(ln.trim());
  }
  return out;
};
/** Liczność linii (po trim) wewnątrz bloków `import { … } from …` (z powtórzeniami; obrona r3, zarzut 1 Evaluatora r3). */
const importBlockCounts = (text) => {
  const out = new Map();
  for (const m of text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from/g)) {
    for (const ln of m[1].split('\n')) out.set(ln.trim(), (out.get(ln.trim()) ?? 0) + 1);
  }
  return out;
};
const SPECYFIKATOR = /^\s*(type\s+)?[A-Za-z_$][\w$]*(\s+as\s+[A-Za-z_$][\w$]*)?,\s*$/;
/**
 * Źródło kontekstu importu dla wpisu strony diffu: „+” = linia obecna w porcie, więc sprawdza WYŁĄCZNIE port;
 * „−” = linia obecna w webie, więc sprawdza WYŁĄCZNIE web (D5-33 obrona r2, zarzut 1). Sprawdzenie obu źródeł naraz
 * przepuszczało wpis „+”, gdy ta sama linia stała w bloku importu weba, i odwrotnie dla „−”.
 * Brak źródła (np. brak obiektu git bez --web-dir) = brak kontekstu = czerwień, nie cichy przepust.
 */
const zrodloWpisu = (s, portTxt, webTxt) => () => (s === '+' ? [portTxt] : s === '−' ? [webTxt()] : []);
/** `zrodla()` zwraca teksty źródła strony wpisu do sprawdzenia kontekstu importu (zob. `zrodloWpisu`); wywoływane tylko gdy trzeba. */
const trescBlad = (path, who, s, l, k, zrodla = () => []) => {
  const w = TRESC_KLASY.find(([p]) => k.startsWith(p));
  if (!w) return null;
  // Gołe `Nazwa,` jest specyfikatorem importu tylko wewnątrz bloku import { … } from w źródle (N3 r5), nie każdym `foo,`.
  if (w[0] === 'IMP-' && SPECYFIKATOR.test(l) && !/^\s*import\b|^\s*\}\s*from\s/.test(l)) {
    const key = l.trim();
    if (zrodla().some((t) => typeof t === 'string' && importBlockLines(t).has(key))) return null;
    return `KLASA-TREŚĆ ${path} (${who}): wpis ${s}${JSON.stringify(l).slice(0, 90)} w klasie ${k} nie jest linią ${w[2]} (brak bloku import { … } from z tą linią w źródle)`;
  }
  if (w[1].test(l)) return null;
  return `KLASA-TREŚĆ ${path} (${who}): wpis ${s}${JSON.stringify(l).slice(0, 90)} w klasie ${k} nie jest linią ${w[2]}`;
};
/**
 * Liczność gołych „Nazwa,” w klasie IMP- (obrona r3, zarzut 1 Evaluatora r3; ta sama zasada co r4 `importBlockCounts`):
 * wpisy tej samej linii ze znakiem w klasie IMP- (onlyPort i odziedziczone łącznie) nie mogą przekroczyć nadmiaru
 * wystąpień w blokach import { … } from: dla „+” port minus web, dla „−” web minus port. Sama obecność w bloku (trescBlad)
 * nie wykrywa linii ciała zdublowanej po obu stronach jako import. Wywoływane tylko przy znanym źródle weba.
 */
const importCountBlad = (path, wpisy, portTxt, webTxt) => {
  const grupy = new Map();
  for (const [s, l, k] of wpisy) {
    if (typeof k !== 'string' || !k.startsWith('IMP-')) continue;
    if (/^\s*import\b|^\s*\}\s*from\s/.test(l) || !SPECYFIKATOR.test(l)) continue;
    const key = s + l.trim();
    grupy.set(key, (grupy.get(key) ?? 0) + 1);
  }
  if (grupy.size === 0) return [];
  const bp = importBlockCounts(portTxt);
  const bw = importBlockCounts(webTxt);
  const errs = [];
  for (const [key, n] of grupy) {
    const s = key[0];
    const t = key.slice(1);
    const b = s === '+'
      ? Math.max(0, (bp.get(t) ?? 0) - (bw.get(t) ?? 0))
      : Math.max(0, (bw.get(t) ?? 0) - (bp.get(t) ?? 0));
    if (n > b) errs.push(`KLASA-TREŚĆ ${path} (portDomUI3B): specyfikator „${t}” (${s}) wpisany ${n} raz(y) w klasie IMP-, a nadmiarowych wystąpień w blokach import { … } jest ${b}`);
  }
  return errs;
};
const fmtDelta = (d) => [...d].map(([l, n]) => (n > 0 ? '+' : '−') + Math.abs(n) + ' ' + JSON.stringify(l));
const gitBlob = (rev, rel) => {
  if (noGit) return null;
  try {
    return execFileSync('git', ['show', `${rev}:${rel}`], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
  } catch {
    console.error(`GIT NIE_ZMIERZONO ${rev}:${rel}`);
    return null;
  }
};
let pdB = 0;
let pdWebB = 0;
let pdDelta = 0;
const ui3Paths = new Set([...man.files, ...man.adapters].map((f) => f.path));
for (const f of man.portDomUI3B ?? []) {
  pdB++;
  if (seen.has(f.path)) fail(`DUP ${f.path} (portDomUI3B)`);
  seen.add(f.path);
  if (taken.has(f.path)) fail(`DISJ ${f.path} (portDomUI3B) także w: ${taken.get(f.path).join(', ')}`);
  if (ui3Paths.has(f.path)) fail(`DISJ ${f.path} (portDomUI3B) także w files/adapters UI-3`);
  const abs = join(ROOT, f.path);
  if (!existsSync(abs)) {
    fail(`BRAK ${f.path} (portDomUI3B)`);
    continue;
  }
  const buf = pinnedOrFail(abs, `SHA ${f.path} (portDomUI3B)`);
  if (!buf) continue;
  if (sha256(buf) !== f.sha256 || buf.length !== f.bytes) fail(`SHA ${f.path} (portDomUI3B) oczekiwano ${f.sha256}/${f.bytes} jest ${sha256(buf)}/${buf.length}`);
  // K4 (R-CLAUDE-D5-I18N-MANIFEST-2): liczba wyłączeń zapisana jawnie; każda zmiana liczby = czerwień z nazwą pliku.
  // Sprawdzane PRZED gałęzią git (DELTA), żeby bramka działała także przy --no-git / --web-dir.
  if (f.onlyPortCount !== (f.onlyPort ?? []).length) fail(`WYŁĄCZENIA ${f.path} (portDomUI3B): onlyPortCount=${f.onlyPortCount} ≠ wpisów onlyPort ${(f.onlyPort ?? []).length}`);
  // K3 (R-CLAUDE-D5-I18N-MANIFEST-2 r2): każda linia onlyPort ma klasę (onlyPortKlasa, ta sama kolejność), a każda
  // użyta klasa ma konkretne uzasadnienie (onlyPortUzasadnienia). Etykieta „pozostałość” nie jest powodem; klasa bez
  // wpisu w uzasadnieniach albo uzasadnienie nieużywane to błąd.
  const exc2 = f.onlyPort ?? [];
  if (exc2.length > 0) {
    const kl = f.onlyPortKlasa;
    const ur = f.onlyPortUzasadnienia ?? {};
    if (!Array.isArray(kl) || kl.length !== exc2.length) {
      fail(`UZASADNIENIE ${f.path} (portDomUI3B): onlyPortKlasa ma ${Array.isArray(kl) ? kl.length : 0} wpisów, onlyPort ${exc2.length}`);
    } else {
      const uzyte = new Set(kl);
      for (const k of uzyte) {
        const t = Object.prototype.hasOwnProperty.call(ur, k) ? ur[k] : undefined;
        if (typeof t !== 'string' || t.trim().length < 40) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa ${k} bez uzasadnienia`);
        else if (/POZOSTA/i.test(t)) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa ${k} ma etykietę „pozostałość” zamiast powodu`);
      }
      for (const k of Object.keys(ur)) if (!uzyte.has(k)) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa ${k} w uzasadnieniach nie występuje w onlyPortKlasa`);
    }
  }
  // R-CLAUDE-D5-I18N-MANIFEST-2 obrona r5 (zarzut 2 i 1 Evaluatora r5), przed gałęzią git (działa też przy --no-git):
  //   (a) znak każdego wpisu onlyWeb/onlyPort/odziedziczone to '+' albo '−' (U+2212); inaczej czerwień z nazwą pliku;
  //   (b) treść linii pasuje do klasy (IMP = składnia importu, KOMENT = komentarz, STRUKT = pusta/nawiasy); inaczej czerwień.
  const inhE0 = Array.isArray(f.odziedziczone) ? f.odziedziczone : [];
  const onlyE0 = Array.isArray(f.onlyPort) ? f.onlyPort : [];
  for (const msg of badSigns([...(f.onlyWeb ?? []), ...onlyE0, ...inhE0.map(([s, l]) => [s, l])], f.path)) fail(msg);
  for (const [i, [s, l]] of onlyE0.entries()) {
    const k = Array.isArray(f.onlyPortKlasa) ? f.onlyPortKlasa[i] : undefined;
    const msg = typeof k === 'string' ? trescBlad(f.path, 'portDomUI3B, onlyPort', s, l, k, zrodloWpisu(s, buf.toString('utf8'), () => webSrc(f.src)?.toString('utf8'))) : null;
    if (msg) fail(msg);
  }
  for (const [s, l, k] of inhE0) {
    const msg = typeof k === 'string' ? trescBlad(f.path, 'portDomUI3B, odziedziczone', s, l, k, zrodloWpisu(s, buf.toString('utf8'), () => webSrc(f.src)?.toString('utf8'))) : null;
    if (msg) fail(msg);
  }
  const web = webSrc(f.src);
  if (!web) continue;
  pdWebB++;
  if (sha256(web) !== f.webSha256 || web.length !== f.webBytes) fail(`WEB ${f.src} (portDomUI3B) ${sha256(web)}/${web.length} ≠ manifest ${f.webSha256}/${f.webBytes}`);
  // R-CLAUDE-D5-I18N-MANIFEST-2 r5 (ustalenie 1 Final Control r4, wariant a): port − web = onlyPort + odziedziczone.
  // „odziedziczone” = linie różniące się od weba, które port dostał z bazy (portBase) i których ten temat nie rusza;
  // każda ma znak, linię i klasę. Bramka: (1) liczby jawne, (2) klasy sumują się, każda użyta ma uzasadnienie,
  // (3) per linia: różnica port−web (znakowana) = suma onlyPort + odziedziczone; rozjazd = czerwień z nazwą pliku.
  const inhE = Array.isArray(f.odziedziczone) ? f.odziedziczone : [];
  const inhKl = f.odziedziczoneKlasy ?? {};
  const inhUz = f.odziedziczoneUzasadnienia ?? {};
  const onlyN = (f.onlyPort ?? []).length;
  if (f.odziedziczoneCount !== inhE.length) fail(`WYŁĄCZENIA ${f.path} (portDomUI3B): odziedziczoneCount=${f.odziedziczoneCount} ≠ wpisów odziedziczone ${inhE.length}`);
  if (f.wylaczeniaRazem !== (f.onlyPortCount ?? 0) + inhE.length) fail(`WYŁĄCZENIA ${f.path} (portDomUI3B): wylaczeniaRazem=${f.wylaczeniaRazem} ≠ onlyPortCount ${f.onlyPortCount ?? 0} + odziedziczone ${inhE.length}`);
  const perKl = {};
  for (const [, , k] of inhE) perKl[k] = (perKl[k] ?? 0) + 1;
  const sumKl = Object.values(inhKl).reduce((s, n) => s + n, 0);
  if (sumKl !== f.odziedziczoneCount) fail(`UZASADNIENIE ${f.path} (portDomUI3B): suma klas odziedziczonych ${sumKl} ≠ odziedziczoneCount ${f.odziedziczoneCount}`);
  for (const k of new Set([...Object.keys(perKl), ...Object.keys(inhKl)])) {
    if ((perKl[k] ?? 0) !== (inhKl[k] ?? 0)) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa odziedziczona ${k}: wpisów ${perKl[k] ?? 0}, odziedziczoneKlasy ${inhKl[k] ?? 0}`);
  }
  for (const k of Object.keys(perKl)) {
    const t = Object.prototype.hasOwnProperty.call(inhUz, k) ? inhUz[k] : undefined;
    if (typeof t !== 'string' || t.trim().length < 40) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa odziedziczona ${k} bez uzasadnienia`);
    else if (/POZOSTA/i.test(t)) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa odziedziczona ${k} ma etykietę „pozostałość” zamiast powodu`);
  }
  for (const k of Object.keys(inhUz)) if (!Object.prototype.hasOwnProperty.call(perKl, k)) fail(`UZASADNIENIE ${f.path} (portDomUI3B): klasa odziedziczona ${k} w uzasadnieniach nie występuje we wpisach`);
  // Obrona r3 (zarzut 1 Evaluatora r3): liczność gołych „Nazwa,” w klasie IMP- po obu listach wpisów (onlyPort + odziedziczone).
  const wpisyIMP = [...onlyE0.map(([s, l], i) => [s, l, Array.isArray(f.onlyPortKlasa) ? f.onlyPortKlasa[i] : undefined]), ...inhE];
  for (const msg of importCountBlad(f.path, wpisyIMP, buf.toString('utf8'), web.toString('utf8'))) fail(msg);
  const pmwL = signedLineDelta(buf.toString('utf8'), web.toString('utf8'));
  const expL = signedSum([...(f.onlyPort ?? []), ...inhE.map(([s, l]) => [s, l])]);
  const rozjazd = [];
  for (const l of new Set([...pmwL.keys(), ...expL.keys()])) {
    const a = pmwL.get(l) ?? 0;
    const b = expL.get(l) ?? 0;
    if (a !== b) rozjazd.push(`${a > b ? 'bez wpisu' : 'martwe'} ${a - b > 0 ? '+' : ''}${a - b} ${JSON.stringify(l).slice(0, 90)}`);
  }
  const sumAbs = [...pmwL.values()].reduce((s, v) => s + Math.abs(v), 0);
  if (rozjazd.length) {
    fail(`WYŁĄCZENIA-DIFF ${f.path} (portDomUI3B): port−web ${sumAbs} linii, zapisano ${f.wylaczeniaRazem ?? '?'} (onlyPort ${onlyN} + odziedziczone ${inhE.length}); rozbieżnych linii ${rozjazd.length}\n  ${rozjazd.slice(0, 5).join('\n  ')}`);
  }
  const web86 = gitBlob(f.web86, f.src);
  const base = gitBlob(f.portBase, 'src-tauri/frontend-v2/' + f.path);
  if (!web86 || !base) continue;
  pdDelta++;
  if (sha256(web86) !== f.web86Sha256) fail(`DELTA ${f.path}: web ${f.web86.slice(0, 9)} sha256 ${sha256(web86)} ≠ manifest`);
  if (sha256(base) !== f.portBaseSha256) fail(`DELTA ${f.path}: baza portu ${f.portBase.slice(0, 9)} sha256 ${sha256(base)} ≠ manifest`);
  const dWeb = lineDelta(web86.toString('utf8'), web.toString('utf8'));
  const dPort = lineDelta(base.toString('utf8'), buf.toString('utf8'));
  // Wyjątki: `onlyWeb`/`onlyPort` = lista ["+"|"−", linia]; każda musi rzeczywiście wystąpić (inaczej wpis martwy = błąd).
  const take1 = (d, [sign, line], who) => {
    const n = d.get(line) ?? 0;
    const want = sign === '+' ? 1 : -1;
    if (Math.sign(n) !== want) {
      fail(`DELTA ${f.path}: wyjątek ${who} ${sign}${JSON.stringify(line)} nie występuje w zmianie`);
      return;
    }
    if (n - want === 0) d.delete(line);
    else d.set(line, n - want);
  };
  for (const e of f.onlyWeb ?? []) take1(dWeb, e, 'onlyWeb');
  for (const e of f.onlyPort ?? []) take1(dPort, e, 'onlyPort');
  const a = fmtDelta(dWeb).sort();
  const b = fmtDelta(dPort).sort();
  if (a.join('\n') !== b.join('\n')) {
    const onlyA = a.filter((x) => !b.includes(x));
    const onlyB = b.filter((x) => !a.includes(x));
    fail(`DELTA ${f.path}: zmiana portu ≠ zmiana weba ${f.web86.slice(0, 9)}→${man.pin.slice(0, 9)}\n  tylko web: ${onlyA.join('\n             ')}\n  tylko port: ${onlyB.join('\n             ')}`);
  }
}
if (man.portDomUI3B) console.log(`verify-repin-ui3-copies: portDomUI3B plików=${pdB} web_sprawdzone=${pdWebB} delta_sprawdzone=${pdDelta}`);
// Q1 r2 (zarzut Evaluatora N3): bez `--no-git` każdy plik portDomUI3B MUSI przejść WEB i DELTA — brak obiektu git
// (np. płytki klon) to błąd bramki, nie cichy EXIT 0. `--no-git` = jawny NIE_ZMIERZONO.
// ── R-CLAUDE-D5-I18N-MANIFEST-2-20261223 (drugi manifest): porty DOM z kopii weba z nakładką `// i18n-overlay`,
// które nie są w żadnym innym manifeście. Bramki: SHA (postać po pinnedBytes), DISJ, WEB (sha256 źródła = pin UI-3),
// DIFF (multizbiór port − web = onlyPort co do linii i znaku), WYŁĄCZENIA (onlyPortCount = liczba wpisów),
// UZASADNIENIE (reason.klasy: liczby per klasa sumują się do onlyPortCount).
let povSha = 0;
let povWeb = 0;
let povLines = 0;
for (const f of man.overlayDomPorts?.files ?? []) {
  povSha++;
  if (seen.has(f.path)) fail(`DUP ${f.path} (overlayDomPorts)`);
  seen.add(f.path);
  if (taken.has(f.path)) fail(`DISJ ${f.path} (overlayDomPorts) także w: ${taken.get(f.path).join(', ')}`);
  if (ui3Paths.has(f.path)) fail(`DISJ ${f.path} (overlayDomPorts) także w files/adapters UI-3`);
  const abs = join(ROOT, f.path);
  if (!existsSync(abs)) {
    fail(`BRAK ${f.path} (overlayDomPorts)`);
    continue;
  }
  const buf = pinnedOrFail(abs, `SHA ${f.path} (overlayDomPorts)`);
  if (!buf) continue;
  if (sha256(buf) !== f.sha256 || buf.length !== f.bytes) fail(`SHA ${f.path} (overlayDomPorts) oczekiwano ${f.sha256}/${f.bytes} jest ${sha256(buf)}/${buf.length}`);
  const exc = f.onlyPort ?? [];
  povLines += exc.length;
  if (f.onlyPortCount !== exc.length) fail(`WYŁĄCZENIA ${f.path} (overlayDomPorts): onlyPortCount=${f.onlyPortCount} ≠ wpisów onlyPort ${exc.length}`);
  // UZASADNIENIE (K4 / DECYZJA-2): reason.klasy = liczby linii per klasa; suma klas = onlyPortCount (każda klasa nieujemna).
  const klasy = f.reason?.klasy;
  if (typeof f.reason?.tekst !== 'string' || !klasy || typeof klasy !== 'object') fail(`UZASADNIENIE ${f.path} (overlayDomPorts): brak reason.tekst albo reason.klasy`);
  else {
    const liczby = Object.values(klasy);
    const suma = liczby.reduce((s, n) => s + n, 0);
    if (liczby.some((n) => !Number.isInteger(n) || n < 0)) fail(`UZASADNIENIE ${f.path} (overlayDomPorts): klasy muszą być liczbami całkowitymi ≥ 0`);
    if (suma !== f.onlyPortCount) fail(`UZASADNIENIE ${f.path} (overlayDomPorts): suma klas ${suma} ≠ onlyPortCount ${f.onlyPortCount} (${JSON.stringify(klasy)})`);
  }
  // K3 (R-CLAUDE-D5-I18N-MANIFEST-2 r2, zarzut 2 Evaluatora r2): jak w portDomUI3B, każda klasa overlayDomPorts ma własne
  // uzasadnienie (reason.uzasadnienia) z treścią ≥ 40 znaków; etykieta „pozostałość” nie jest powodem, także w reason.tekst;
  // uzasadnienie klasy nieistniejącej w reason.klasy to błąd.
  if (klasy && typeof klasy === 'object') {
    const ur = f.reason?.uzasadnienia ?? {};
    for (const k of Object.keys(klasy)) {
      const t = Object.prototype.hasOwnProperty.call(ur, k) ? ur[k] : undefined;
      if (typeof t !== 'string' || t.trim().length < 40) fail(`UZASADNIENIE ${f.path} (overlayDomPorts): klasa ${k} bez uzasadnienia`);
      else if (/POZOSTA/i.test(t)) fail(`UZASADNIENIE ${f.path} (overlayDomPorts): klasa ${k} ma etykietę „pozostałość” zamiast powodu`);
    }
    for (const k of Object.keys(ur)) if (!Object.prototype.hasOwnProperty.call(klasy, k)) fail(`UZASADNIENIE ${f.path} (overlayDomPorts): klasa ${k} w uzasadnieniach nie występuje w reason.klasy`);
  }
  if (/POZOSTA/i.test(String(f.reason?.tekst ?? ''))) fail(`UZASADNIENIE ${f.path} (overlayDomPorts): reason.tekst ma etykietę „pozostałość” zamiast powodu`);
  const web = webSrc(f.src);
  if (!web) continue;
  povWeb++;
  if (sha256(web) !== f.webSha256 || web.length !== f.webBytes) fail(`WEB ${f.src} (overlayDomPorts) ${sha256(web)}/${web.length} ≠ manifest ${f.webSha256}/${f.webBytes}`);
  const want = portMinusWeb(buf.toString('utf8'), web.toString('utf8'));
  const key = ([s, l]) => s + JSON.stringify(l);
  const a = want.map(key).sort();
  const b = exc.map(key).sort();
  if (a.join('\n') !== b.join('\n')) {
    const onlyA = a.filter((x) => !b.includes(x));
    const onlyB = b.filter((x) => !a.includes(x));
    fail(`WYŁĄCZENIA-DIFF ${f.path} (overlayDomPorts): port−web ${a.length} linii, zapisano ${b.length}; bez wpisu ${onlyA.length}, martwych wpisów ${onlyB.length}\n  bez wpisu: ${onlyA.slice(0, 5).join(' | ')}\n  martwe: ${onlyB.slice(0, 5).join(' | ')}`);
  }
}
if (man.overlayDomPorts) console.log(`verify-repin-ui3-copies: overlayDomPorts plików=${povSha} web_sprawdzone=${povWeb} wyłączeń=${povLines}`);
if (man.overlayDomPorts && !noGit && povWeb < povSha) fail(`WEB overlayDomPorts sprawdzone ${povWeb}/${povSha} (brak źródła weba — git fetch origin main albo --web-dir)`);
if (man.portDomUI3B && !noGit) {
  if (pdWebB < pdB) fail(`WEB portDomUI3B sprawdzone ${pdWebB}/${pdB} (brak źródła weba — git fetch origin main albo --web-dir)`);
  if (pdDelta < pdB) fail(`DELTA portDomUI3B sprawdzone ${pdDelta}/${pdB} (brak historii git — git fetch / pełny klon)`);
}
if (man.portDomUI3B && noGit && pdDelta < pdB) console.log(`verify-repin-ui3-copies: portDomUI3B DELTA NIE_ZMIERZONO ${pdB - pdDelta}/${pdB} (--no-git)`);
if (!webDir && noGit) console.log('verify-repin-ui3-copies: GIT/ADAPTER NIE_ZMIERZONO (--no-git bez --web-dir)');
console.log(`verify-repin-ui3-copies: pin=${man.pin.slice(0, 9)} kopii=${copies} źródło_sprawdzone=${gitChecked} adapterów=${man.adapters.length} adapter_sprawdzone=${adChecked} bloków=${blocks} deps=${deps} niezgodnych=${bad}`);
process.exitCode = bad === 0 ? 0 : 1;
