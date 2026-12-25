// Step summary of the web compare (R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225).
// Reads metrics.json of every scene under <target>/web_compare/<medium|high>/<scene>/ and writes one
// Markdown summary: one table per quality with every expected scene, its masked MAE, BAD%, SSIM and
// worst ROI (lowest masked SSIM). The text goes to $GITHUB_STEP_SUMMARY (stdout is always written too).
// Expected scenes: the SCENES constant of rust-port/renderer/tests/gpu_web_compare.rs for medium (it runs
// all of them) and the explicit list of the step "Web compare at quality high" for high. Thresholds are
// not repeated here: they are read from the `thresholds` field that compare.mjs writes into metrics.json.
// Reads files only: no GPU, browser or cargo.
// Never fails the job: a missing or broken file is a "no data" row plus a ::warning:: line, and the verdict
// is never GREEN while a scene is missing or an expected list is unknown. A FAIL in a result directory
// outside the expected list counts as red. Exit 0 in every run, except a usage error (exit 2).
//
// Usage: node tools/web-compare-podsumowanie.mjs [--target <dir>] [--source <file>] [--workflow <file>]
// Env: CARGO_TARGET_DIR (default <repo>/rust-port/renderer/target, as in run.sh), GITHUB_STEP_SUMMARY.
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHighList, parseSourceScenes } from './check-web-compare-high.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SOURCE = path.join(ROOT, 'rust-port', 'renderer', 'tests', 'gpu_web_compare.rs');
const DEFAULT_WORKFLOW = path.join(ROOT, '.github', 'workflows', 'rust-renderer.yml');
// GitHub limits a step summary to 1 MiB; keep a margin below it.
const SUMMARY_BYTE_CAP = 1000000;
// The reference name in each table heading is read from metrics.json (`reference.expected`), not written here.
const QUALITIES = [
  { name: 'medium', label: 'medium', expectedFrom: 'source' },
  { name: 'high', label: 'high', expectedFrom: 'workflow' },
];

const NUMBER_OR_NULL = (value) => value === null || (typeof value === 'number' && Number.isFinite(value));
// JSON stores NaN as null (a scene without SSIM window); null ranks as the worst value.
const rankOf = (ssim) => (ssim === null ? -Infinity : ssim);
const fmt = (value, digits) => (value === null ? 'n/a' : value.toFixed(digits));
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');

function normaliseRoi(roi) {
  return {
    label: String(roi?.label ?? '?'),
    ssim: NUMBER_OR_NULL(roi?.masked?.ssim) ? roi.masked.ssim : null,
    pass: roi?.pass === true,
  };
}

function worstRoi(roi) {
  let worst = null;
  for (const entry of roi) {
    if (worst === null || rankOf(entry.ssim) < rankOf(worst.ssim)) worst = entry;
  }
  return worst;
}

function failReasons(json, roi) {
  const reasons = [];
  if (json.framePass === false) reasons.push('frame');
  const failing = roi.filter((entry) => !entry.pass).length;
  if (failing > 0) reasons.push(`ROI x${failing}`);
  if (json.roiMissing === true) reasons.push('no ROI');
  if (json.reference && json.reference.pass === false) reasons.push('reference');
  if (reasons.length === 0) reasons.push('threshold');
  return reasons;
}

/** One scene: `state` is PASS, FAIL or "no data" (missing, not JSON, or without the masked metrics and verdict). */
export function readScene(file) {
  let json;
  try {
    if (!existsSync(file)) return { state: 'no data', reason: 'no metrics.json' };
    json = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return { state: 'no data', reason: 'metrics.json is not readable JSON' };
  }
  const masked = json?.masked;
  if (
    !masked || typeof masked !== 'object'
    || !NUMBER_OR_NULL(masked.mae) || !NUMBER_OR_NULL(masked.badPct) || !NUMBER_OR_NULL(masked.ssim)
    || typeof json.pass !== 'boolean'
  ) {
    return { state: 'no data', reason: 'metrics.json has no masked metrics or pass verdict' };
  }
  const roi = Array.isArray(json.roi) ? json.roi.map(normaliseRoi) : [];
  return {
    state: json.pass ? 'PASS' : 'FAIL',
    reasons: json.pass ? [] : failReasons(json, roi),
    mae: masked.mae,
    badPct: masked.badPct,
    ssim: masked.ssim,
    worst: worstRoi(roi),
    thresholds: json.thresholds && typeof json.thresholds === 'object' ? json.thresholds : null,
    reference: typeof json.reference?.expected === 'string' ? json.reference.expected : null,
  };
}

// Red and missing first, then FAIL with the worst SSIM first, then PASS in the expected order.
const GROUP = { 'no data': 0, FAIL: 1, PASS: 2 };
export function sortRows(rows) {
  return [...rows].sort((a, b) => {
    const group = GROUP[a.state] - GROUP[b.state];
    if (group !== 0) return group;
    if (a.state === 'FAIL') {
      const ra = rankOf(a.ssim);
      const rb = rankOf(b.ssim);
      if (ra !== rb) return ra < rb ? -1 : 1;
    }
    return 0;
  });
}

function rowMarkdown(row) {
  const scene = `\`${cell(row.scene)}\``;
  if (row.state === 'no data') return `| ${scene} | **no data** (${cell(row.reason)}) | - | - | - | - | - |`;
  const status = row.state === 'PASS' ? 'PASS' : `**FAIL** (${cell(row.reasons.join(', '))})`;
  const worst = row.worst ? cell(row.worst.label) : 'no ROI';
  const worstSsim = row.worst ? fmt(row.worst.ssim, 4) : '-';
  return `| ${scene} | ${status} | ${fmt(row.mae, 2)} | ${fmt(row.badPct, 2)} | ${fmt(row.ssim, 4)} | ${worst} | ${worstSsim} |`;
}

function describeThresholds(thresholds) {
  return `MAE <= ${thresholds.maeMax}, BAD% <= ${thresholds.badPctMax}, SSIM >= ${thresholds.ssimMin}`;
}

function readExpected(file, parse, label, warnings) {
  try {
    return [...new Set(parse(readFileSync(file, 'utf8')))];
  } catch (error) {
    warnings.push(`expected scene list of ${label} unavailable (${error.message}): not green`);
    return null;
  }
}

function collectQuality(resultsDir, quality, expected, warnings) {
  const dir = path.join(resultsDir, quality.name);
  const hasDir = existsSync(dir) && statSync(dir).isDirectory();
  if (!hasDir) warnings.push(`no results directory for ${quality.name}: ${dir}`);
  const subdirs = hasDir
    ? readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    : [];
  const names = expected ?? subdirs;
  const rows = names.map((scene) => {
    if (!hasDir) return { scene, state: 'no data', reason: 'no results directory' };
    return { scene, ...readScene(path.join(dir, scene, 'metrics.json')) };
  });
  // Directories outside the expected list are read too: a FAIL there counts as red, the rest is listed only.
  const extras = expected === null
    ? []
    : subdirs.filter((name) => !expected.includes(name)).map((scene) => ({
      scene,
      ...readScene(path.join(dir, scene, 'metrics.json')),
    }));
  const missing = rows.filter((row) => row.state === 'no data');
  if (missing.length > 0) {
    warnings.push(`${quality.name}: ${missing.length} scene(s) without data: ${missing.map((row) => row.scene).join(', ')}`);
  }
  const references = [...new Set(rows.map((row) => row.reference).filter((name) => typeof name === 'string'))].sort();
  const reference = references.length > 0 ? references.join(' / ') : 'not in metrics.json';
  return {
    ...quality,
    title: `${quality.label} (reference: ${reference})`,
    expectedKnown: expected !== null,
    rows,
    extras,
  };
}

/** Builds the Markdown summary and the warnings; no output, no exit. */
export function summarize({ target, source, workflow }) {
  const warnings = [];
  const resultsDir = path.join(target, 'web_compare');
  const expectedBy = {
    source: readExpected(source, parseSourceScenes, 'medium (SCENES)', warnings),
    workflow: readExpected(workflow, parseHighList, 'high (explicit high step)', warnings),
  };
  const sections = QUALITIES.map((quality) => (
    collectQuality(resultsDir, quality, expectedBy[quality.expectedFrom], warnings)
  ));
  // Red = FAIL among the expected scenes and among the result directories outside the list.
  const counted = (section) => [...section.rows, ...section.extras.filter((row) => row.state === 'FAIL')];
  const allRows = sections.flatMap((section) => counted(section).map((row) => ({ ...row, quality: section.name })));
  const red = (section) => counted(section).filter((row) => row.state === 'FAIL').length;
  const noData = (section) => section.rows.filter((row) => row.state === 'no data').length;
  const worstOverall = allRows
    .filter((row) => row.state !== 'no data')
    .reduce((worst, row) => (worst === null || rankOf(row.ssim) < rankOf(worst.ssim) ? row : worst), null);
  const verdict = sections.some((section) => red(section) > 0)
    ? 'RED'
    : (sections.some((section) => noData(section) > 0 || !section.expectedKnown) ? 'INCOMPLETE (not green)' : 'GREEN');
  const thresholds = [...new Set(allRows.filter((row) => row.thresholds).map((row) => describeThresholds(row.thresholds)))];

  const lines = ['## Web vs Rust screenshot compare: summary', ''];
  lines.push(
    `**Summary:** ${sections.map((section) => `${section.name}: ${section.rows.length} scenes, ${red(section)} red, ${noData(section)} no data`).join(' | ')}`
    + ` | worst: ${worstOverall ? `${worstOverall.quality}/${cell(worstOverall.scene)} (SSIM ${fmt(worstOverall.ssim, 4)})` : 'none'}`
    + ` | verdict: **${verdict}**`,
    '',
    thresholds.length === 1
      ? `Thresholds (metrics.json, masked): ${thresholds[0]}`
      : (thresholds.length === 0 ? 'Thresholds: not in metrics.json' : 'Thresholds differ between scenes: see metrics.json'),
    'Values are masked (cloud mask applied). Worst ROI = lowest masked SSIM of the scene ROIs. Order: no data first, then FAIL (worst first), then PASS.',
    'Expected lists: medium = SCENES of rust-port/renderer/tests/gpu_web_compare.rs, high = the explicit list of the high step in the workflow.',
    '',
  );
  for (const section of sections) {
    lines.push(`### ${section.title}`, '');
    if (section.rows.length === 0) {
      lines.push('No expected scenes.', '');
    } else {
      lines.push('| Scene | Status | MAE | BAD% | SSIM | Worst ROI | ROI SSIM |', '|---|---|---|---|---|---|---|');
      lines.push(...sortRows(section.rows).map(rowMarkdown), '');
    }
    if (section.extras.length > 0) {
      const listed = section.extras.map((row) => (row.state === 'FAIL' ? `${cell(row.scene)} (**FAIL**, counted as red)` : cell(row.scene)));
      lines.push(`Results not in the expected list (not counted unless FAIL): ${listed.join(', ')}`, '');
    }
  }
  let markdown = `${lines.join('\n')}\n`;
  if (Buffer.byteLength(markdown) > SUMMARY_BYTE_CAP) {
    warnings.push('summary table too large for the step summary: see the metrics.json files in the artifact');
    markdown = `${lines.slice(0, 4).join('\n')}\n`;
  }
  return { markdown, warnings, verdict };
}

function parseOptions(argv, env) {
  const options = {
    target: env.CARGO_TARGET_DIR || path.join(ROOT, 'rust-port', 'renderer', 'target'),
    source: DEFAULT_SOURCE,
    workflow: DEFAULT_WORKFLOW,
  };
  for (let i = 0; i < argv.length; i += 2) {
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`missing value for ${argv[i]}`);
    if (argv[i] === '--target') options.target = value;
    else if (argv[i] === '--source') options.source = value;
    else if (argv[i] === '--workflow') options.workflow = value;
    else throw new Error(`unknown option ${argv[i]}`);
  }
  return options;
}

export function main(argv, env = process.env) {
  let options;
  try {
    options = parseOptions(argv, env);
  } catch (error) {
    console.error(`web-compare summary: ${error.message}`);
    return 2;
  }
  try {
    const { markdown, warnings } = summarize(options);
    for (const warning of warnings) console.log(`::warning::web-compare summary: ${warning}`);
    console.log(markdown);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, markdown);
  } catch (error) {
    // The comparison result stays the one of the compare steps: never fail here.
    console.log(`::warning::web-compare summary could not be written: ${error.message}`);
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
