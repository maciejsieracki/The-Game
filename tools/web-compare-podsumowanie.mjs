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
// Trend (R-CLAUDE-D5-WEB-COMPARE-TREND-20261225): with --baseline <dir>, the metrics of every scene and ROI are
// compared with the last green run on the wip branch, read from the small artifact of that run (the layout of
// <dir>: info.json, then <medium|high>/<scene>/metrics.json, written by rust-renderer.yml). A scene or ROI that got
// worse by TREND_MAE_WORSE (MAE rise) or TREND_SSIM_WORSE (SSIM drop) gets a row in the table "Worse than the last
// green run" and one ::warning::. A value that is no longer a number (null in metrics.json) while the baseline has one
// is listed as "n/a". Improvements and small changes are not listed. Scenes and ROI without a counterpart in the
// baseline are named apart and not compared. The trend never changes the verdict or the job result. Without a usable
// baseline the summary says "No baseline" with the reason, never "no regressions".
//
// Usage: node tools/web-compare-podsumowanie.mjs [--target <dir>] [--source <file>] [--workflow <file>] [--baseline <dir>]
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
// Trend thresholds: adopted, not measured. Log data of the wip runs (R-CLAUDE-D5-WEB-COMPARE-TREND-20261225, run
// directory, file 12-obrona-r1-wc-szum.txt): the logs print MAE to 0.01 and SSIM to 0.0001. Two runs with the same
// renderer, engine and view-model trees agree on all 114 masked and 1566 ROI values. Six runs of wip agree on all
// 112 common masked values; their 1496 common ROI values differ by at most 0.01 (MAE) and 0.0001 (SSIM). The
// thresholds sit above that resolution, so a warning means a change in the output. They are not a measured noise
// bound: the six runs use one driver (Mesa 26.2.4, llvmpipe) and runner image changes are not covered by the logs.
const TREND_MAE_WORSE = 0.05;
const TREND_SSIM_WORSE = 0.001;
const EPS = 1e-9;

const NUMBER_OR_NULL = (value) => value === null || (typeof value === 'number' && Number.isFinite(value));
// JSON stores NaN as null (a scene without SSIM window); null ranks as the worst value.
const rankOf = (ssim) => (ssim === null ? -Infinity : ssim);
const fmt = (value, digits) => (value === null ? 'n/a' : value.toFixed(digits));
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');

function normaliseRoi(roi) {
  return {
    label: String(roi?.label ?? '?'),
    mae: NUMBER_OR_NULL(roi?.masked?.mae) ? roi.masked.mae : null,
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
    rois: roi,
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

// Trend against the last green run (R-CLAUDE-D5-WEB-COMPARE-TREND-20261225). `dir` is the baseline artifact
// (info.json with runId and headSha, <quality>/<scene>/metrics.json) or, when the download failed, only reason.txt.
function loadBaseline(dir) {
  if (!dir) return { ok: false, reason: 'no baseline directory given' };
  const info = path.join(dir, 'info.json');
  if (!existsSync(info)) {
    const reasonFile = path.join(dir, 'reason.txt');
    const reason = existsSync(reasonFile) ? readFileSync(reasonFile, 'utf8').trim() : '';
    return { ok: false, reason: reason || 'baseline artifact not found' };
  }
  let json;
  try {
    json = JSON.parse(readFileSync(info, 'utf8'));
  } catch {
    return { ok: false, reason: 'baseline info.json is not readable JSON' };
  }
  return { ok: true, dir, runId: String(json?.runId ?? 'unknown'), headSha: String(json?.headSha ?? 'unknown') };
}

// `was` and `now` are { mae, ssim } with null for a missing value. A worse value is listed; a value that is missing
// now while the baseline has a number is the worst case and listed as n/a (null ranks worst, as in rankOf). A better
// value, or a value the baseline did not have, is not listed.
function worseMetrics(was, now) {
  const out = [];
  if (typeof was.mae === 'number' && (now.mae === null || now.mae - was.mae >= TREND_MAE_WORSE - EPS)) {
    out.push({ metric: 'MAE', was: was.mae, now: now.mae, digits: 2 });
  }
  if (typeof was.ssim === 'number' && (now.ssim === null || was.ssim - now.ssim >= TREND_SSIM_WORSE - EPS)) {
    out.push({ metric: 'SSIM', was: was.ssim, now: now.ssim, digits: 4 });
  }
  return out;
}

function compareWithBaseline(sections, baseline) {
  const trend = { rows: [], compared: 0, newScenes: [], newRois: [], unreadable: [] };
  for (const section of sections) {
    for (const row of section.rows) {
      if (row.state === 'no data') continue;
      const name = `${section.name}/${row.scene}`;
      const file = path.join(baseline.dir, section.name, row.scene, 'metrics.json');
      if (!existsSync(file)) {
        trend.newScenes.push(name);
        continue;
      }
      const base = readScene(file);
      if (base.state === 'no data') {
        trend.unreadable.push(`${name} (${base.reason})`);
        continue;
      }
      trend.compared += 1;
      for (const change of worseMetrics(base, row)) {
        trend.rows.push({ quality: section.name, scene: row.scene, item: 'scene', ...change });
      }
      const baseRois = new Map();
      for (const roi of base.rois) if (!baseRois.has(roi.label)) baseRois.set(roi.label, roi);
      for (const roi of row.rois) {
        const before = baseRois.get(roi.label);
        if (!before) {
          // ROI labels carry their position (city@12,13): a moved or new ROI has no counterpart and is named, not skipped.
          trend.newRois.push(`${name} ${roi.label}`);
          continue;
        }
        for (const change of worseMetrics(before, roi)) {
          trend.rows.push({ quality: section.name, scene: row.scene, item: `ROI ${roi.label}`, ...change });
        }
      }
    }
  }
  return trend;
}

const signed = (value, digits) => `${value >= 0 ? '+' : ''}${value.toFixed(digits)}`;

function trendMarkdown(trend, baseline) {
  const lines = ['### Worse than the last green run', ''];
  if (!baseline.ok) {
    lines.push(`No baseline: ${cell(baseline.reason)}. Nothing is compared with the last green run.`, '');
    return lines;
  }
  lines.push(
    `Baseline: run ${cell(baseline.runId)}, commit ${cell(baseline.headSha.slice(0, 12))} (last green run of the wip branch). `
    + `Listed: MAE rise >= ${TREND_MAE_WORSE} or SSIM drop >= ${TREND_SSIM_WORSE}, and a value that is n/a now. `
    + 'Smaller changes and improvements are not listed.',
    '',
  );
  if (trend.compared === 0) {
    lines.push('Nothing was compared: no scene of this run has a counterpart in the baseline.', '');
  } else if (trend.rows.length === 0) {
    lines.push(`None of the ${trend.compared} compared scenes is worse beyond the thresholds.`, '');
  } else {
    lines.push('| Scene | Item | Metric | Was | Now | Diff |', '|---|---|---|---|---|---|');
    for (const row of trend.rows) {
      const diff = row.now === null ? 'n/a' : signed(row.now - row.was, row.digits);
      lines.push(
        `| \`${cell(`${row.quality}/${row.scene}`)}\` | ${cell(row.item)} | ${row.metric} | ${fmt(row.was, row.digits)} `
        + `| ${fmt(row.now, row.digits)} | ${diff} |`,
      );
    }
    lines.push('');
  }
  if (trend.newScenes.length > 0) {
    lines.push(`New scenes without a baseline (not compared): ${trend.newScenes.map(cell).join(', ')}`, '');
  }
  if (trend.newRois.length > 0) {
    lines.push(`New ROI without a baseline (not compared): ${trend.newRois.map(cell).join(', ')}`, '');
  }
  if (trend.unreadable.length > 0) {
    lines.push(`Baseline unreadable (not compared): ${trend.unreadable.map(cell).join(', ')}`, '');
  }
  return lines;
}

/** Builds the Markdown summary and the warnings; no output, no exit. */
export function summarize({ target, source, workflow, baseline: baselineDir = null }) {
  const warnings = [];
  const resultsDir = path.join(target, 'web_compare');
  const expectedBy = {
    source: readExpected(source, parseSourceScenes, 'medium (SCENES)', warnings),
    workflow: readExpected(workflow, parseHighList, 'high (explicit high step)', warnings),
  };
  const sections = QUALITIES.map((quality) => (
    collectQuality(resultsDir, quality, expectedBy[quality.expectedFrom], warnings)
  ));
  const baseline = loadBaseline(baselineDir);
  const trend = baseline.ok
    ? compareWithBaseline(sections, baseline)
    : { rows: [], compared: 0, newScenes: [], newRois: [], unreadable: [] };
  if (trend.rows.length > 0) {
    const scenes = new Set(trend.rows.map((row) => `${row.quality}/${row.scene}`)).size;
    warnings.push(
      `trend: ${trend.rows.length} value(s) in ${scenes} scene(s) worse than the last green run `
      + `(run ${baseline.runId}, commit ${baseline.headSha.slice(0, 12)}); see "Worse than the last green run"`,
    );
  }
  if (trend.unreadable.length > 0) {
    warnings.push(`trend: baseline unreadable for ${trend.unreadable.length} scene(s): not compared`);
  }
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
  lines.push(...trendMarkdown(trend, baseline));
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
    baseline: null,
  };
  for (let i = 0; i < argv.length; i += 2) {
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`missing value for ${argv[i]}`);
    if (argv[i] === '--target') options.target = value;
    else if (argv[i] === '--source') options.source = value;
    else if (argv[i] === '--workflow') options.workflow = value;
    else if (argv[i] === '--baseline') options.baseline = value;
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
