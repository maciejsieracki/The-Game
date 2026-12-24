#!/usr/bin/env node
/**
 * verify-repin-r4-exclusions.mjs — bramka wyłączeń DECYZJA-4 (R-CLAUDE-D5-I18N-MANIFEST-2-20261223, runda 4).
 *
 * Ledger `tools/repin-r4-exclusions.json` obejmuje 12 pinowanych plików DOM z różnicą do źródła weba, które wcześniej
 * nie miały liczby wyłączeń w bramce (K4): buildModeHud, diploListHud, diploUiSkin, diplomacyAudience,
 * diplomacyNegotiationModal, diplomacyPanel, empireDetailPanel, buildingAdapter, hexContextTooltip, hud, minimapHud,
 * unitReplacePicker. Pliki NIE są przypinane ponownie (ścieżka jest już w manifeście, a DISJ zabrania drugiego pinu):
 * ledger wskazuje sekcję, w której plik jest przypięty, i sprawdza ją.
 *
 * Ta sama definicja co bramka `overlayDomPorts` (verify-repin-ui3-copies.mjs): wyłączenia = wielozbiór linii
 * (port po odwróceniu nakładki `pinnedBytes`) − (źródło weba `git show <pin>:<src>`), porównywany co do linii i znaku.
 * Dodatkowo każda linia wyłączenia ma klasę (trzeci element wpisu), a liczność klas, uzasadnienia i brak etykiety
 * „pozostałość” są sprawdzane osobno.
 *
 * Bramki (EXIT 0 <=> wszystkie poniższe):
 *   ZAKRES    dokładnie 12 ścieżek z listy DECYZJA-4, każda raz;
 *   PIN       wpis istnieje w sekcji manifestu wskazanej w ledgerze, ta sama ścieżka, źródło i pin; sha/rozmiar wpisu
 *             zgodne z ledgerem (sekcje repin-ui2: sha = źródło weba; pozostałe: sha = port);
 *   SHA       sha256/rozmiar portu po pinnedBytes = `portSha256`/`portBytes` (zmiana portu poza wyłączeniami = czerwień);
 *   WEB       (git) sha256/rozmiar `git show <pin>:<src>` = `webSha256`/`webBytes`;
 *   WYŁĄCZENIA onlyPortCount = liczba wpisów onlyPort;
 *   DIFF      wpisy onlyPort (znak + linia) = wielozbiór port − web; każdy brakujący lub martwy wpis = czerwień z nazwą pliku;
 *   KLASY     każda klasa z wpisów ma uzasadnienie (≥ 40 znaków, bez etykiety „pozostałość”); klasy w uzasadnieniach
 *             i reason.klasy są tym samym zbiorem; liczność per klasa z wpisów = reason.klasy; suma klas = onlyPortCount.
 *
 * D5-33 (runda 1): ZAKRES = 12 z DECYZJA-4 + 21 plików bez wpisu w manifeście (sekcja „brak-wpisu-manifestu”,
 *   ledger jest ich jedynym rejestrem pinu; ich kompletność pilnuje verify-port-completeness.mjs).
 *
 * Użycie (z `src-tauri/frontend-v2/`): node tools/verify-repin-r4-exclusions.mjs [--no-git]
 * `--no-git` pomija WEB i DIFF (jawny komunikat NIE_ZMIERZONO); bez tej flagi brak obiektu git to błąd.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pinnedBytes } from './i18n-overlay.mjs';
import { portMinusWeb } from './port-web-diff.mjs';

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const LEDGER_PATH = new URL('./repin-r4-exclusions.json', import.meta.url);
export const MIN_UZASADNIENIE = 40;
/** Sekcja ledgera dla plików bez wpisu w żadnym manifeście (D5-33): ledger jest ich jedynym rejestrem pinu. */
export const BRAK_WPISU = 'brak-wpisu-manifestu';
export const ZAKRES_DECYZJA4 = [
  'src/ui/buildModeHud.ts',
  'src/ui/diploListHud.ts',
  'src/ui/diploUiSkin.ts',
  'src/ui/diplomacyAudience.ts',
  'src/ui/diplomacyNegotiationModal.ts',
  'src/ui/diplomacyPanel.ts',
  'src/ui/empireDetailPanel.ts',
  'src/ui/entityCards/buildingAdapter.ts',
  'src/ui/hexContextTooltip.ts',
  'src/ui/hud.ts',
  'src/ui/minimapHud.ts',
  'src/ui/unitReplacePicker.ts',
];
/** D5-33 (runda 1): 21 plików adaptacji bez wpisu w manifeście; strażnik verify-port-completeness.mjs. */
export const ZAKRES_PIN_RESZTA = [
  'src/ui/diplomacyAcceptanceBalance.ts',
  'src/ui/diplomacyTradeBasket.ts',
  'src/ui/entityCards/improvementAdapter.ts',
  'src/ui/entityCards/technologyAdapter.ts',
  'src/ui/entityCards/unitAdapter.ts',
  'src/ui/preBattle.ts',
  'src/ui/scienceHubHud.ts',
  'src/ui/sciencePicker.ts',
  'src/ui/techDiscoveryNotice.ts',
  'src/ui/techTreeView.ts',
  'src/ui/cityUxFrame.ts',
  'src/ui/civBrandDisplay.ts',
  'src/ui/entityCards/registry.ts',
  'src/ui/icons/brandAssets.ts',
  'src/ui/leaderPortraits.ts',
  'src/ui/perfReport.ts',
  'src/ui/power-labels.ts',
  'src/ui/sceneTimingReport.ts',
  'src/ui/techUnlockParse.ts',
  'src/ui/uiParams.ts',
  'src/ui/unitMiniPreview.ts',
];
export const ZAKRES = [...ZAKRES_DECYZJA4, ...ZAKRES_PIN_RESZTA];
const SIGNS = new Set(['+', '−']);
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
/** Linie wewnątrz bloków `import { … } from …` w tekście (specyfikatory z przecinkiem liczą się tylko w bloku). */
const importBlockLines = (tekst) => {
  const out = new Set();
  for (const m of tekst.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from/g)) {
    for (const ln of m[1].split('\n')) out.add(ln.trim());
  }
  return out;
};
/** Liczność linii (po trim) wewnątrz bloków `import { … } from …` (z powtórzeniami; r2, zarzut 4). */
const importBlockCounts = (tekst) => {
  const out = new Map();
  for (const m of tekst.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from/g)) {
    for (const ln of m[1].split('\n')) out.set(ln.trim(), (out.get(ln.trim()) ?? 0) + 1);
  }
  return out;
};
const SPECYFIKATOR = /^(type\s+)?[A-Za-z_$][\w$]*(\s+as\s+[A-Za-z_$][\w$]*)?,$/;
/** Treść wymagana dla klas, których linię da się sprawdzić tekstowo (ta sama definicja co TRESC_KLASY w ui3). */
export const KLASA_TRESC = {
  komentarze: {
    opis: 'komentarza (// albo /* albo *)',
    test: (l) => /^\s*(\/\/|\/\*|\*)/.test(l),
  },
  importy: {
    opis: 'importu (import … / } from … / export … from … / specyfikator w bloku import { … } from w tym samym tekście)',
    test: (l, tekst) =>
      /^\s*import\b|^\s*\}\s*from\s+['"][^'"]+['"];?\s*$|^\s*export\b.*\bfrom\s+['"]/.test(l)
      || (/^\s*(type\s+)?[A-Za-z_$][\w$]*(\s+as\s+[A-Za-z_$][\w$]*)?,\s*$/.test(l) && importBlockLines(tekst).has(l.trim())),
  },
  struktura_nawiasy: {
    opis: 'pustej linii albo samych nawiasów, średników i przecinków',
    test: (l) => /^[\s(){}\[\];,]*$/.test(l),
  },
};

/** Wczytuje sekcję manifestu wskazaną jako `plik:sekcja[.sekcja2]` (sekcja może mieć pole `files`). */
export function locateSection(sekcja, rootDir = ROOT) {
  if (!sekcja.includes(':')) return null; // BRAK_WPISU: brak sekcji w manifeście
  const [file, path] = sekcja.split(':');
  const man = JSON.parse(readFileSync(join(rootDir, 'tools', file), 'utf8'));
  let node = man;
  for (const key of path.split('.')) node = node?.[key];
  if (Array.isArray(node)) return node;
  if (node && Array.isArray(node.files)) return node.files;
  return null;
}

/** Źródło weba z git; null gdy brak obiektu. */
export function webSource(pin, src, rootDir = ROOT) {
  try {
    return execFileSync('git', ['show', `${pin}:${src}`], { cwd: rootDir, maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return null;
  }
}

/**
 * Sprawdza jeden wpis ledgera. `port` i `web` to bajty (port surowy, web z git); `web` = null oznacza --no-git.
 * `section` = wpis z manifestu (sekcja wskazana w ledgerze) albo null, gdy nie znaleziono.
 * Zwraca listę błędów (pusta = zielono).
 */
export function checkEntry(entry, { port, web, section, localesDir }) {
  const errs = [];
  const p = entry.path;
  // PIN
  if (entry.sekcja === BRAK_WPISU) {
    // Plik bez wpisu w manifeście: ledger jest jedynym rejestrem pinu; kompletność pilnuje verify-port-completeness.mjs.
  } else if (!section) {
    errs.push(`PIN ${p}: brak sekcji „${entry.sekcja}” w manifeście`);
  } else {
    if (entry.sekcja.startsWith('repin-ui2-')) {
      if (section.pin !== `${entry.pin}:${entry.src}`) errs.push(`PIN ${p} (${entry.sekcja}): pin „${section.pin}” ≠ „${entry.pin}:${entry.src}”`);
      if (section.sha256 !== entry.webSha256 || section.bytes !== entry.webBytes) errs.push(`PIN ${p} (${entry.sekcja}): sha/rozmiar źródła weba ≠ ledger`);
    } else if (entry.sekcja.startsWith('pin-manifest')) {
      if (section.pin !== `${entry.pin}:${entry.src}`) errs.push(`PIN ${p} (${entry.sekcja}): pin „${section.pin}” ≠ „${entry.pin}:${entry.src}”`);
      if (section.sha256 !== entry.portSha256 || section.bytes !== entry.portBytes) errs.push(`PIN ${p} (${entry.sekcja}): sha/rozmiar portu ≠ ledger`);
    } else {
      if (section.src !== entry.src) errs.push(`PIN ${p} (${entry.sekcja}): src „${section.src}” ≠ „${entry.src}”`);
      if (section.sha256 !== entry.portSha256 || section.bytes !== entry.portBytes) errs.push(`PIN ${p} (${entry.sekcja}): sha/rozmiar portu ≠ ledger`);
      if (section.webSha256 !== entry.webSha256 || section.webBytes !== entry.webBytes) errs.push(`PIN ${p} (${entry.sekcja}): webSha256 sekcji ≠ ledger`);
    }
  }
  // SHA portu (pinnedBytes, jak w overlayDomPorts)
  let pb = null;
  try {
    pb = pinnedBytes(port, localesDir);
  } catch (e) {
    errs.push(`SHA ${p}: nakładka i18n nie odwraca się (${e.message})`);
  }
  if (pb && (sha256(pb) !== entry.portSha256 || pb.length !== entry.portBytes)) {
    errs.push(`SHA ${p}: port po odwróceniu nakładki ${sha256(pb).slice(0, 12)}/${pb.length} ≠ ledger ${entry.portSha256.slice(0, 12)}/${entry.portBytes}`);
  }
  // WYŁĄCZENIA: liczność
  const exc = entry.onlyPort ?? [];
  if (entry.onlyPortCount !== exc.length) errs.push(`WYŁĄCZENIA ${p}: onlyPortCount=${entry.onlyPortCount} ≠ wpisów onlyPort ${exc.length}`);
  // KLASY: poprawność wpisów i zgodność z uzasadnieniami
  const klasy = entry.reason?.klasy;
  const uzas = entry.reason?.uzasadnienia ?? {};
  if (typeof entry.reason?.tekst !== 'string' || /pozosta/i.test(entry.reason.tekst)) errs.push(`UZASADNIENIE ${p}: brak reason.tekst albo etykieta „pozostałość”`);
  if (!klasy || typeof klasy !== 'object') {
    errs.push(`UZASADNIENIE ${p}: brak reason.klasy`);
  } else {
    const liczby = Object.values(klasy);
    if (liczby.some((n) => !Number.isInteger(n) || n < 0)) errs.push(`UZASADNIENIE ${p}: klasy muszą być liczbami całkowitymi ≥ 0`);
    const suma = liczby.reduce((s, n) => s + n, 0);
    if (suma !== entry.onlyPortCount) errs.push(`UZASADNIENIE ${p}: suma klas ${suma} ≠ onlyPortCount ${entry.onlyPortCount}`);
    const zWpisow = {};
    for (const e of exc) {
      if (!Array.isArray(e) || e.length !== 3 || !SIGNS.has(e[0]) || typeof e[1] !== 'string' || typeof e[2] !== 'string') {
        errs.push(`WYŁĄCZENIA ${p}: wpis ${JSON.stringify(e)} nie ma postaci [znak, linia, klasa]`);
        continue;
      }
      zWpisow[e[2]] = (zWpisow[e[2]] ?? 0) + 1;
    }
    for (const k of new Set([...Object.keys(klasy), ...Object.keys(zWpisow)])) {
      if ((klasy[k] ?? 0) !== (zWpisow[k] ?? 0)) errs.push(`KLASY ${p}: klasa ${k} ma ${zWpisow[k] ?? 0} linii we wpisach, reason.klasy zapisano ${klasy[k] ?? 0}`);
    }
    for (const k of Object.keys(klasy)) {
      const t = Object.prototype.hasOwnProperty.call(uzas, k) ? uzas[k] : undefined;
      if (typeof t !== 'string' || t.trim().length < MIN_UZASADNIENIE) errs.push(`UZASADNIENIE ${p}: klasa ${k} bez uzasadnienia (min ${MIN_UZASADNIENIE} znaków)`);
      else if (/pozosta/i.test(t)) errs.push(`UZASADNIENIE ${p}: klasa ${k} ma etykietę „pozostałość” zamiast powodu`);
    }
    for (const k of Object.keys(uzas)) if (!Object.prototype.hasOwnProperty.call(klasy, k)) errs.push(`UZASADNIENIE ${p}: klasa ${k} w uzasadnieniach nie występuje w reason.klasy`);
  }
  // WEB + DIFF
  if (web && pb) {
    if (sha256(web) !== entry.webSha256 || web.length !== entry.webBytes) errs.push(`WEB ${p}: źródło ${sha256(web).slice(0, 12)}/${web.length} ≠ ledger ${entry.webSha256.slice(0, 12)}/${entry.webBytes}`);
    const want = portMinusWeb(pb.toString('utf8'), web.toString('utf8'));
    const key = ([s, l]) => s + JSON.stringify(l);
    const a = want.map(key).sort();
    const b = exc.filter((e) => Array.isArray(e)).map(([s, l]) => s + JSON.stringify(l)).sort();
    if (a.join('\n') !== b.join('\n')) {
      const bez = a.filter((x) => !b.includes(x));
      const martwe = b.filter((x) => !a.includes(x));
      errs.push(
        `WYŁĄCZENIA-DIFF ${p}: port−web ${a.length} linii, zapisano ${b.length}; bez wpisu ${bez.length}, martwych wpisów ${martwe.length}` +
          (bez.length ? `\n  bez wpisu: ${bez.slice(0, 5).join(' | ')}` : '') +
          (martwe.length ? `\n  martwe: ${martwe.slice(0, 5).join(' | ')}` : ''),
      );
    }
  }
  // KLASA-TREŚĆ (D5-33 r2): linia wpisu z klasą `komentarze`, `importy` albo `struktura_nawiasy` musi mieć treść tej klasy
  // (ta sama definicja co TRESC_KLASY w verify-repin-ui3-copies.mjs). Linie „+” sprawdzane są w porcie po odwróceniu
  // nakładki, linie „−” w źródle weba; bez źródła weba (--no-git) sprawdzane są tylko linie portu.
  if (pb) {
    const portTxt = pb.toString('utf8');
    const webTxt = web ? web.toString('utf8') : null;
    for (const e of exc) {
      if (!Array.isArray(e) || e.length !== 3) continue;
      const regula = KLASA_TRESC[e[2]];
      if (!regula) continue;
      const tekst = e[0] === '+' ? portTxt : webTxt;
      if (tekst === null) continue;
      if (!regula.test(e[1], tekst)) {
        errs.push(`KLASA-TREŚĆ ${p}: wpis ${e[0]}${JSON.stringify(e[1]).slice(0, 90)} w klasie ${e[2]} nie jest linią ${regula.opis}`);
      }
    }
  }
  // KLASA-TREŚĆ importy, liczność (D5-33 r2, zarzut 4): samo „linia jest w jakimś bloku importu” nie wykrywa zdublowania.
  // Wpisy specyfikatorów `Nazwa,` po stronie „+” (port) mogą być tylko nadmiarem wystąpień w blokach importu portu
  // ponad web (i odwrotnie dla „−”); każdy nadliczbowy wpis poza blokiem importu jest czerwienią.
  if (pb && web) {
    const bp = importBlockCounts(pb.toString('utf8'));
    const bw = importBlockCounts(web.toString('utf8'));
    const grupy = new Map();
    for (const e of exc) {
      if (!Array.isArray(e) || e.length !== 3 || e[2] !== 'importy') continue;
      const t = e[1].trim();
      if (!SPECYFIKATOR.test(t)) continue;
      const k = e[0] + t;
      grupy.set(k, (grupy.get(k) ?? 0) + 1);
    }
    for (const [k, n] of grupy) {
      const strona = k[0];
      const t = k.slice(1);
      const b = strona === '+'
        ? Math.max(0, (bp.get(t) ?? 0) - (bw.get(t) ?? 0))
        : Math.max(0, (bw.get(t) ?? 0) - (bp.get(t) ?? 0));
      if (n > b) errs.push(`KLASA-TREŚĆ ${p}: specyfikator „${t}” (${strona}) wpisany ${n} raz(y) w klasie importy, a nadmiarowych wystąpień w blokach import { … } jest ${b}`);
    }
  }
  return errs;
}

/** Sprawdza cały ledger. `io` dostarcza bajty portu, źródła weba i sekcje (w testach można podmienić). */
export function checkLedger(ledger, io, { noGit = false } = {}) {
  const errs = [];
  const files = ledger.files ?? [];
  const sciezki = files.map((f) => f.path);
  const oczek = new Set(ZAKRES);
  if (sciezki.length !== ZAKRES.length || new Set(sciezki).size !== sciezki.length || sciezki.some((s) => !oczek.has(s)) || ZAKRES.some((s) => !sciezki.includes(s))) {
    errs.push(`ZAKRES: ledger ma ${files.length} wpisów, oczekiwano dokładnie ${ZAKRES.length} ścieżek (DECYZJA-4 + D5-33, każda raz)`);
  }
  let wyl = 0;
  let webOk = 0;
  for (const f of files) {
    wyl += f.onlyPortCount ?? 0;
    const web = noGit ? null : io.web(f);
    if (!noGit && !web) errs.push(`WEB ${f.path}: brak obiektu git ${f.pin.slice(0, 9)}:${f.src} (git fetch / pełny klon)`);
    if (web) webOk++;
    errs.push(...checkEntry(f, { port: io.port(f), web, section: io.section(f), localesDir: io.localesDir }));
  }
  return { errs, wyl, webOk, n: files.length };
}

function main() {
  const noGit = process.argv.includes('--no-git');
  const ledger = JSON.parse(readFileSync(LEDGER_PATH, 'utf8'));
  const cache = new Map();
  const io = {
    port: (f) => readFileSync(join(ROOT, f.path)),
    web: (f) => {
      const k = `${f.pin}:${f.src}`;
      if (!cache.has(k)) cache.set(k, webSource(f.pin, f.src));
      return cache.get(k);
    },
    section: (f) => {
      const list = locateSection(f.sekcja);
      return list?.find((e) => e.path === f.path) ?? null;
    },
  };
  const { errs, wyl, webOk, n } = checkLedger(ledger, io, { noGit });
  if (noGit) console.log('verify-repin-r4-exclusions: WEB/DIFF NIE_ZMIERZONO (--no-git)');
  for (const e of errs) console.error(e);
  console.log(`verify-repin-r4-exclusions: plików=${n} wyłączeń=${wyl} web_sprawdzone=${webOk} niezgodnych=${errs.length}`);
  process.exitCode = errs.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
