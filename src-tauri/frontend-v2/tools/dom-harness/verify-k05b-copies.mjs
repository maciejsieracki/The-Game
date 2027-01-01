#!/usr/bin/env node
/**
 * verify-k05b-copies.mjs — bramka kopii jednostek K05B (P5-8, R-RUSTPORT-P5-8-CITYPANEL-K05B-Q1).
 *
 * Dla każdego bloku `// pin 07d2fbd72 gra/src/ui/cityPanel.ts:A-B` w `src/ui/cityPanel/k05b-*.ts` sprawdza:
 *   TEXT   — linie bloku są bajtowo równe liniom A..B pinu (z komentarzami), z jedynym dopuszczonym wyjątkiem:
 *            `export ` przed deklaracją najwyższego poziomu (`function`/`const`) — dokładnie jedna taka linia;
 *   COVER  — każda jednostka z listy partii (`BATCHES`, z zakresami pinu) ma dokładnie jeden blok, bez duplikatów;
 *   CONST  — stałe K05B-Z2 w `k05b-host.ts` mają tę samą wartość co linie pinu `game/cities.ts` (578, 581);
 *   NEG    — testy negatywne: zmiana znaku w treści, usunięty komentarz w bloku i brak markera wykrywane jako FAIL.
 *
 * Użycie (z katalogu `src-tauri/frontend-v2/`):
 *   node tools/dom-harness/verify-k05b-copies.mjs --pin-dir <PIN_DIR> [--batch <n>]   (domyślnie: wszystkie partie)
 *   <PIN_DIR> = katalog poza repo z `git archive 07d2fbd72 gra/src gra/data`.
 * EXIT 0 <=> OK; 1 <=> >=1 FAIL; 2 <=> błąd użycia.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { pinnedBytes } from '../i18n-overlay.mjs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lcsDiff } from './k05b-diff-lib.mjs';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const PIN_DIR = argOf('--pin-dir');
if (!PIN_DIR) {
  console.error('Użycie: node tools/dom-harness/verify-k05b-copies.mjs --pin-dir <katalog z gra/src i gra/data z 07d2fbd72>');
  process.exit(2);
}
const ONLY_BATCH = argOf('--batch');
const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const CITY = join(V2_ROOT, 'src/ui/cityPanel');
const PIN_CP = join(resolve(PIN_DIR), 'gra/src/ui/cityPanel.ts');
const PIN_CITIES = join(resolve(PIN_DIR), 'gra/src/game/cities.ts');

/** Partie K05B: 19 jednostek DOM (pomiar r2 + selektor `--k05b`), zakresy linii pinu. Partia = runda porcie. */
export const BATCHES = {
  1: [
    ['renderEkonomiaStrip', 4820, 4835],
    ['appendPodzialHandlu', 4836, 4916],
    ['appendCitySkarbiecBalance', 4917, 4950],
    ['renderPodzialHandlu', 4951, 4956],
    ['buildTopBarZlotoDetailCard', 6013, 6092],
    ['renderSplitPane', 9785, 9800],
    ['appendGarrisonUnitChip', 9887, 9919],
    ['improvementRangeRow', 10141, 10153],
  ],
  2: [
    ['appendBuildingRequirementsBlock', 7207, 7217],
    ['buildBuildingInfocard', 7225, 7347],
    ['appendTechDetailBlock', 7610, 7676],
    ['ensureEntityCardBuildingStyles', 7679, 7740],
    ['buildBuildingDetailCardViaEntityCard', 7742, 7770],
    ['buildBuildingDetailCard', 7772, 7783],
    ['_legacyBuildBuildingDetailCard', 7785, 7911],
    ['buildBuildingBuildTabDetailCard', 7913, 8020],
  ],
  3: [
    ['_legacyBuildUnitDetailCard', 8112, 8191],
    ['buildRecruitTabDetailCard', 9364, 9394],
    ['buildUpgradeBonusDetailCard', 9499, 9550],
  ],
};

/** Bloki wsparcia (poza 19 jednostkami DOM): wymagania budynku (ZADANIE 2) i sprawdzenie stacji stock; TEXT dla każdego. */
export const SUPPORT = [
  ['buildingLocationRequirementMet', 7025, 7032],
  ['buildingRequirementChips', 7034, 7142],
  ['missingTechSteps', 9020, 9023],
  ['buildingStockCostChipsHtml', 6798, 6822],
];

// R-RUSTPORT-REPIN-UI-2-G-Q1 r2: marker pin 07d2fbd72 albo web 86d510c66 (repin-ui2g-rev.mjs); --pin-dir = katalog tej rewizji.
const MARK = /^\/\/ pin 07d2fbd72 gra\/src\/ui\/cityPanel\.ts:(\d+)-(\d+)$/;

/** Parsuje pliki k05b-*.ts na bloki: { a, b, lines, file, markerLine }. */
export function parseBlocks(text, file) {
  const L = text.split('\n');
  const blocks = [];
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(MARK);
    if (!m) continue;
    let j = i + 1;
    while (j < L.length && !MARK.test(L[j])) j++;
    let body = L.slice(i + 1, j);
    while (body.length && body[body.length - 1].trim() === '') body = body.slice(0, -1);
    blocks.push({ a: Number(m[1]), b: Number(m[2]), lines: body, file, markerLine: i + 1 });
  }
  return blocks;
}

/** B-2 exception (BL-1, dispatch r3): the exact recorded pin-vs-port line diff; any other difference is a FAIL. */
const B2 = JSON.parse(readFileSync(new URL('./k05b-b2-expected-diff.json', import.meta.url), 'utf8'));

function compareBlockB2(block, pinLines) {
  const errs = [];
  const want = pinLines.slice(block.a - 1, block.b);
  while (want.length && want[want.length - 1].trim() === '') want.pop();
  const exported = block.lines.filter((l) => /^export (function|const) /.test(l)).length;
  if (exported > 1) errs.push(`więcej niż jedno dopuszczone 'export ' (${exported})`);
  const body = block.lines.map((l) => (/^export (function|const) /.test(l) ? l.slice(7) : l));
  const d = lcsDiff(want, body);
  if (JSON.stringify(d.pinOnly) !== JSON.stringify(B2.pinOnly) || JSON.stringify(d.portOnly) !== JSON.stringify(B2.portOnly)) {
    errs.push('difference differs from the recorded B-2 exception (tools/dom-harness/k05b-b2-expected-diff.json)');
  }
  return errs;
}

/** Porównanie bloku z zakresem pinu; zwraca listę błędów (pusta = OK). */
export function compareBlock(block, pinLines) {
  if (block.a === B2.pinRange[0] && block.b === B2.pinRange[1] && block.lines.some((l) => /^(export )?function appendTechDetailBlock\(/.test(l))) {
    return compareBlockB2(block, pinLines);
  }
  const errs = [];
  const want = pinLines.slice(block.a - 1, block.b);
  while (want.length && want[want.length - 1].trim() === '') want.pop();
  if (want.length !== block.lines.length) {
    errs.push(`długość: pin ${want.length} linii, port ${block.lines.length}`);
  }
  let exportCount = 0;
  const n = Math.min(want.length, block.lines.length);
  for (let i = 0; i < n; i++) {
    const p = want[i];
    const q = block.lines[i];
    if (p === q) continue;
    if (/^(function|const) /.test(p) && q === 'export ' + p) {
      exportCount++;
      continue;
    }
    errs.push(`linia ${i + 1}: pin ${JSON.stringify(p)} != port ${JSON.stringify(q)}`);
    if (errs.length > 5) break;
  }
  if (exportCount > 1) errs.push(`więcej niż jedno dopuszczone 'export ' (${exportCount})`);
  return errs;
}

function declName(line) {
  const m = line.match(/^(?:function|const) ([A-Za-z_$][\w$]*)/) ?? line.match(/^export (?:function|const) ([A-Za-z_$][\w$]*)/);
  return m ? m[1] : null;
}

let fails = 0;
const report = (ok, msg) => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${msg}`);
  if (!ok) fails++;
};

const pinLines = readFileSync(PIN_CP, 'utf8').split('\n');
const files = readdirSync(CITY).filter((f) => /^k05b-.*\.ts$/.test(f)).sort();
const allBlocks = files.flatMap((f) => parseBlocks(pinnedBytes(readFileSync(join(CITY, f))).toString('utf8'), f));

const batches = ONLY_BATCH ? { [ONLY_BATCH]: BATCHES[ONLY_BATCH] } : BATCHES;
for (const [bn, units] of Object.entries(batches)) {
  if (!units) {
    report(false, `brak partii ${ONLY_BATCH}`);
    continue;
  }
  for (const [name, a, b] of units) {
    const hits = allBlocks.filter((x) => x.a === a && x.b === b);
    if (hits.length !== 1) {
      report(false, `COVER partia ${bn} ${name} ${a}-${b}: bloków ${hits.length} (oczekiwano 1)`);
      continue;
    }
    const blk = hits[0];
    const dn = blk.lines.map(declName).find((x) => x) ?? null;
    if (dn !== name) {
      report(false, `COVER partia ${bn} ${name}: deklaracja w bloku to ${dn}`);
      continue;
    }
    const errs = compareBlock(blk, pinLines);
    report(errs.length === 0, `TEXT partia ${bn} ${name} ${a}-${b} (${blk.file}): ${errs.length ? errs.join('; ') : 'bajtowo = pin'}`);
  }
}

// SUPPORT + ORPHAN: bloki wsparcia (ZADANIE 2) muszą być kopiami; każdy blok markera to jednostka partii lub wsparcie.
if (!ONLY_BATCH) {
  for (const [name, a, b] of SUPPORT) {
    const hits = allBlocks.filter((x) => x.a === a && x.b === b);
    if (hits.length !== 1) {
      report(false, `COVER wsparcie ${name} ${a}-${b}: bloków ${hits.length} (oczekiwano 1)`);
      continue;
    }
    const dn = hits[0].lines.map(declName).find((x) => x) ?? null;
    if (dn !== name) {
      report(false, `COVER wsparcie ${name}: deklaracja w bloku to ${dn}`);
      continue;
    }
    const errs = compareBlock(hits[0], pinLines);
    report(errs.length === 0, `TEXT wsparcie ${name} ${a}-${b} (${hits[0].file}): ${errs.length ? errs.join('; ') : 'bajtowo = pin'}`);
  }
  const known = new Set([...Object.values(BATCHES).flat(), ...SUPPORT].map(([, a, b]) => `${a}-${b}`));
  const orphans = allBlocks.filter((x) => !known.has(`${x.a}-${x.b}`));
  report(orphans.length === 0, `ORPHAN: bloki markera bez wpisu partii/wsparcia: ${orphans.length}`);
  report(allBlocks.length === 19 + SUPPORT.length, `LICZBA bloków markera: ${allBlocks.length} (oczekiwano ${19 + SUPPORT.length})`);
  // Zakotwiczenie Z6: pin game/danina-nazwa.ts:17 = deklaracja daninaLabelGenitive, zwraca 'podatku' (port: k05b-host.ts).
  const daninaPin = readFileSync(join(resolve(PIN_DIR), 'gra/src/game/danina-nazwa.ts'), 'utf8').split('\n');
  const daninaOk = /^export function daninaLabelGenitive\(/.test(daninaPin[16] ?? '') && daninaPin[17]?.trim() === "return 'podatku';";
  const hostSrc = pinnedBytes(readFileSync(join(CITY, 'k05b-host.ts'))).toString('utf8');
  report(daninaOk && /export function daninaLabelGenitive\(_label\?: string\): 'podatku' \{\n  return 'podatku';\n\}/.test(hostSrc),'DANINA-Z6 daninaLabelGenitive: pin danina-nazwa.ts:17-19 = port k05b-host.ts (zwraca \'podatku\')');
}

// CONST: K05B-Z2 — wartości stałych w k05b-host.ts = wartości pinu game/cities.ts.
const hostText = pinnedBytes(readFileSync(join(CITY, 'k05b-host.ts'))).toString('utf8');
const citiesLines = readFileSync(PIN_CITIES, 'utf8').split('\n');
// pin 07d2fbd72 — game/cities.ts 554 (HANDEL_PCT_STEP) (zmierzone grep).
for (const [name, line] of [['HANDEL_PCT_STEP', 554]]) {
  const pinM = citiesLines[line - 1].match(new RegExp(`^export const ${name} = (\\d+);`));
  const portM = hostText.match(new RegExp(`^export const ${name} = (\\d+);`, 'm'));
  report(!!pinM && !!portM && pinM[1] === portM[1], `CONST ${name}: pin game/cities.ts:${line}=${pinM?.[1]} port=${portM?.[1]}`);
}

// NEG: testy negatywne bramki TEXT (na pierwszej jednostce partii 1).
{
  // appendPodzialHandlu (4836-4916): zawiera `>` w treści i komentarze `//` między liniami.
  const blk = allBlocks.find((x) => x.a === 4836 && x.b === 4916);
  if (!blk) {
    report(false, 'NEG: brak bloku appendPodzialHandlu');
  } else {
    const hasGt = blk.lines.some((l) => l.includes('>'));
    const hasCmt = blk.lines.some((l) => /^\s*\/\//.test(l));
    const mutSign = { ...blk, lines: blk.lines.map((l) => l.replace(/>/, '<')) };
    const mutComment = { ...blk, lines: blk.lines.filter((l) => !/^\s*\/\//.test(l)) };
    const declIdx = blk.lines.findIndex((l) => l.startsWith('export function '));
    const mutDup = { ...blk, lines: blk.lines.map((l, i) => (i === declIdx ? 'export ' + l : l)) };
    report(hasGt && compareBlock(mutSign, pinLines).length > 0, 'NEG zmiana znaku w treści -> FAIL');
    report(hasCmt && compareBlock(mutComment, pinLines).length > 0, 'NEG usunięty komentarz -> FAIL');
    report(compareBlock(blk, pinLines).length === 0 && compareBlock(mutDup, pinLines).length > 0, 'NEG podwójny `export` na deklaracji -> FAIL, pojedynczy -> OK');
  }
}

// NEG B-2: any new difference in the appendTechDetailBlock block is a FAIL (beyond the recorded exception).
{
  const blk = allBlocks.find((x) => x.a === B2.pinRange[0] && x.b === B2.pinRange[1]);
  if (!blk) {
    report(false, 'NEG B-2: brak bloku appendTechDetailBlock');
  } else {
    const mutLine = { ...blk, lines: blk.lines.map((l, i) => (i === blk.lines.length - 2 ? l + ' ' : l)) };
    report(compareBlock(blk, pinLines).length === 0 && compareBlock(mutLine, pinLines).length > 0, 'NEG B-2 new difference in body -> FAIL, recorded exception -> OK');
  }
}

console.log(fails === 0 ? 'VERIFY K05B: OK' : `VERIFY K05B: FAIL (${fails})`);
process.exit(fails === 0 ? 0 : 1);
