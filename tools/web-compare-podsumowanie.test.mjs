// Tests of the web compare step summary (R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225). Run: node --test tools/web-compare-podsumowanie.test.mjs
// Samples are small metrics.json objects in the shape compare.mjs writes (masked, roi, reference, thresholds).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseHighList, parseSourceScenes } from './check-web-compare-high.mjs';
import { main, sortRows, summarize } from './web-compare-podsumowanie.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SCRIPT = path.join(HERE, 'web-compare-podsumowanie.mjs');
const REAL = {
  source: path.join(ROOT, 'rust-port', 'renderer', 'tests', 'gpu_web_compare.rs'),
  workflow: path.join(ROOT, '.github', 'workflows', 'rust-renderer.yml'),
};
const SOURCE_TEXT = 'const SCENES: &[&str] = &["", "rivers", "fog"];\n';
const WORKFLOW_TEXT = [
  '      - name: Web compare (run.sh, thresholds of compare.mjs)',
  '        env:',
  '          WEB_COMPARE_SCENES: all',
  '      - name: Web compare at quality high (MSAA, llvmpipe reference, 3 scenes)',
  '        if: success() || failure()',
  '        env:',
  '          WEB_COMPARE_SCENES: terrain rivers fog',
  '          WEB_COMPARE_QUALITY: high',
  '        run: |',
  '          tools/web_compare/run.sh',
  '      - name: Web compare summary',
  '        run: node tools/web-compare-podsumowanie.mjs',
  '',
].join('\n');
const THRESHOLDS = { maeMax: 8, badPctMax: 12, ssimMin: 0.9 };

/** A metrics.json like compare.mjs writes it; `overrides` replaces top-level fields. */
function metrics(overrides = {}) {
  return {
    full: { pixels: 256000, mae: 1.1, rmse: 7, badPct: 0.9, ssim: 0.95, windows: 4000 },
    masked: { pixels: 255000, mae: 0.9, rmse: 6.5, badPct: 0.7, ssim: 0.96, windows: 3679, partialWindows: 10 },
    maskedPct: 0.27,
    thresholds: THRESHOLDS,
    framePass: true,
    roi: [
      { label: 'city@12,13', x: 8, y: 8, w: 32, h: 32, masked: { mae: 1, badPct: 1, ssim: 0.9812, windows: 16, partialWindows: 0 }, pass: true },
      { label: 'unit@15,7', x: 40, y: 8, w: 16, h: 16, masked: { mae: 2, badPct: 2, ssim: 0.9674, windows: 4, partialWindows: 1 }, pass: true },
    ],
    roiMissing: false,
    roiPass: true,
    reference: { expected: 'SwiftShader', renderer: 'SwiftShader', samples: 0, problems: [], pass: true },
    pass: true,
    ...overrides,
  };
}

/** Writes <target>/web_compare/<quality>/<scene>/metrics.json for each entry; a string value is raw file text. */
function writeResults(target, results) {
  for (const [quality, scenes] of Object.entries(results)) {
    for (const [scene, value] of Object.entries(scenes)) {
      const dir = path.join(target, 'web_compare', quality, scene);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, 'metrics.json'), typeof value === 'string' ? value : JSON.stringify(value));
    }
  }
}

/** Runs body with a temp target dir and the sample source/workflow files (scene lists rivers, fog, terrain). */
function withTree(body) {
  const dir = mkdtempSync(path.join(tmpdir(), 'wc-podsumowanie-'));
  try {
    const target = path.join(dir, 'target');
    mkdirSync(target, { recursive: true });
    const source = path.join(dir, 'gpu_web_compare.rs');
    const workflow = path.join(dir, 'rust-renderer.yml');
    writeFileSync(source, SOURCE_TEXT);
    writeFileSync(workflow, WORKFLOW_TEXT);
    return body({ dir, target, source, workflow });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Table rows of one quality section: from its heading to the next heading (or the end).
const rowsOf = (markdown, heading) => {
  const start = markdown.indexOf(`### ${heading}`);
  const rest = markdown.slice(start + 1);
  const next = rest.indexOf('\n### ');
  const section = (next === -1 ? markdown.slice(start) : markdown.slice(start, start + 1 + next)).split('\n');
  return section.filter((line) => line.startsWith('| `'));
};

test('expected lists: medium runs every scene of SCENES, high only the explicit high step', () => {
  assert.deepEqual(parseSourceScenes(SOURCE_TEXT), ['terrain', 'rivers', 'fog']);
  assert.deepEqual(parseHighList(WORKFLOW_TEXT), ['terrain', 'rivers', 'fog']);
});

test('complete green set: every expected scene PASS, verdict GREEN, no warning', () => {
  withTree(({ target, source, workflow }) => {
    const scenes = { terrain: metrics(), rivers: metrics(), fog: metrics() };
    writeResults(target, { medium: scenes, high: scenes });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'GREEN');
    assert.deepEqual(warnings, []);
    assert.match(markdown, /medium: 3 scenes, 0 red, 0 no data \| high: 3 scenes, 0 red, 0 no data/);
    assert.match(markdown, /verdict: \*\*GREEN\*\*/);
    assert.equal(rowsOf(markdown, 'medium (reference: SwiftShader)').length, 3);
    assert.ok(rowsOf(markdown, 'medium (reference: SwiftShader)').every((row) => row.includes('| PASS |')));
  });
});

test('red scene: FAIL row with its reason, worst ROI and SSIM; red rows come before passing ones; verdict RED', () => {
  withTree(({ target, source, workflow }) => {
    const red = metrics({
      pass: false,
      roiPass: false,
      roi: [
        { label: 'city@12,13', masked: { ssim: 0.9812 }, pass: true },
        { label: 'unit@15,7|x', masked: { ssim: 0.8123 }, pass: false },
      ],
    });
    writeResults(target, {
      medium: { terrain: metrics(), rivers: red, fog: metrics() },
      high: { terrain: metrics(), rivers: metrics(), fog: metrics() },
    });
    const { markdown, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'RED');
    const rows = rowsOf(markdown, 'medium (reference: SwiftShader)');
    assert.match(rows[0], /^\| `rivers` \| \*\*FAIL\*\* \(ROI x1\) \| 0\.90 \| 0\.70 \| 0\.9600 \| unit@15,7\\\|x \| 0\.8123 \|$/);
    assert.match(rows[1], /^\| `terrain` \| PASS /);
    assert.match(markdown, /medium: 3 scenes, 1 red, 0 no data/);
  });
});

test('missing scene: a no data row first, marked and named; verdict never GREEN; warning names it', () => {
  withTree(({ target, source, workflow }) => {
    writeResults(target, {
      medium: { terrain: metrics(), rivers: metrics() },
      high: { terrain: metrics(), rivers: metrics(), fog: metrics() },
    });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'INCOMPLETE (not green)');
    const rows = rowsOf(markdown, 'medium (reference: SwiftShader)');
    assert.match(rows[0], /^\| `fog` \| \*\*no data\*\* \(no metrics\.json\) \|/);
    assert.ok(warnings.some((w) => /medium: 1 scene\(s\) without data: fog/.test(w)), warnings.join('\n'));
    assert.doesNotMatch(markdown, /verdict: \*\*GREEN\*\*/);
  });
});

test('whole directory missing: every expected scene no data, one warning for the quality, no throw', () => {
  withTree(({ target, source, workflow }) => {
    writeResults(target, { high: { terrain: metrics(), rivers: metrics(), fog: metrics() } });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'INCOMPLETE (not green)');
    assert.equal(rowsOf(markdown, 'medium (reference: not in metrics.json)').length, 3);
    assert.ok(rowsOf(markdown, 'medium (reference: not in metrics.json)').every((row) => row.includes('no data')));
    assert.ok(warnings.some((w) => /no results directory for medium/.test(w)), warnings.join('\n'));
  });
});

test('broken JSON and metrics without masked metrics or verdict: no data with a reason, other rows still shown', () => {
  withTree(({ target, source, workflow }) => {
    writeResults(target, {
      medium: { terrain: '{"masked": ', rivers: { masked: { mae: 1 } }, fog: metrics() },
      high: { terrain: metrics(), rivers: metrics(), fog: metrics() },
    });
    const { markdown, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'INCOMPLETE (not green)');
    const rows = rowsOf(markdown, 'medium (reference: SwiftShader)');
    assert.equal(rows.length, 3);
    assert.ok(rows.some((row) => row.includes('`terrain` | **no data** (metrics.json is not readable JSON)')));
    assert.ok(rows.some((row) => row.includes('`rivers` | **no data** (metrics.json has no masked metrics or pass verdict)')));
    assert.ok(rows.some((row) => row.includes('`fog` | PASS')));
  });
});

test('scene without ROI: "no ROI" in the worst-ROI columns, reason no ROI when --require-roi failed', () => {
  withTree(({ target, source, workflow }) => {
    const noRoi = metrics({ roi: undefined, roiMissing: true, roiPass: false, pass: false });
    writeResults(target, {
      medium: { terrain: metrics(), rivers: noRoi, fog: metrics() },
      high: { terrain: metrics(), rivers: metrics(), fog: metrics() },
    });
    const { markdown, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'RED');
    const rows = rowsOf(markdown, 'medium (reference: SwiftShader)');
    assert.match(rows[0], /^\| `rivers` \| \*\*FAIL\*\* \(no ROI\) \| 0\.90 \| 0\.70 \| 0\.9600 \| no ROI \| - \|$/);
  });
});

test('reference and frame failures are named in the status', () => {
  withTree(({ target, source, workflow }) => {
    const bad = metrics({ pass: false, framePass: false, reference: { pass: false, problems: ['renderer'] } });
    writeResults(target, {
      medium: { terrain: metrics(), rivers: bad, fog: metrics() },
      high: { terrain: metrics(), rivers: metrics(), fog: metrics() },
    });
    const { markdown } = summarize({ target, source, workflow });
    assert.match(markdown, /`rivers` \| \*\*FAIL\*\* \(frame, reference\)/);
  });
});

test('expected list unavailable: not green, warning; tables show the result directories found', () => {
  withTree(({ target, source, workflow }) => {
    const scenes = { terrain: metrics(), rivers: metrics(), fog: metrics() };
    writeResults(target, { medium: scenes, high: scenes });
    const { markdown, warnings, verdict } = summarize({ target, source: path.join(target, 'missing.rs'), workflow });
    assert.equal(verdict, 'INCOMPLETE (not green)');
    assert.ok(warnings.some((w) => /expected scene list of medium \(SCENES\) unavailable/.test(w)), warnings.join('\n'));
    assert.equal(rowsOf(markdown, 'medium (reference: SwiftShader)').length, 3);
  });
});

test('a PASS result directory outside the expected list is listed, not counted; verdict stays GREEN', () => {
  withTree(({ target, source, workflow }) => {
    const scenes = { terrain: metrics(), rivers: metrics(), fog: metrics(), ghost: metrics() };
    writeResults(target, { medium: scenes, high: { terrain: metrics(), rivers: metrics(), fog: metrics() } });
    const { markdown, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'GREEN');
    assert.match(markdown, /Results not in the expected list \(not counted unless FAIL\): ghost/);
    assert.match(markdown, /medium: 3 scenes, 0 red, 0 no data/);
  });
});

test('a FAIL result directory outside the expected list counts as red: verdict RED, named, worst', () => {
  withTree(({ target, source, workflow }) => {
    const ghost = metrics({
      pass: false,
      roiPass: false,
      masked: { mae: 0.9, badPct: 0.7, ssim: 0.5 },
      roi: [{ label: 'g@1,1', masked: { ssim: 0.5 }, pass: false }],
    });
    writeResults(target, {
      medium: { terrain: metrics(), rivers: metrics(), fog: metrics(), ghost },
      high: { terrain: metrics(), rivers: metrics(), fog: metrics() },
    });
    const { markdown, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'RED');
    assert.doesNotMatch(markdown, /verdict: \*\*GREEN\*\*/);
    assert.match(markdown, /medium: 3 scenes, 1 red, 0 no data/);
    assert.match(markdown, /worst: medium\/ghost \(SSIM 0\.5000\)/);
    assert.match(markdown, /Results not in the expected list \(not counted unless FAIL\): ghost \(\*\*FAIL\*\*, counted as red\)/);
  });
});

test('table headings take the reference name from metrics.json, not from the script', () => {
  withTree(({ target, source, workflow }) => {
    const llvmpipe = metrics({ reference: { expected: 'llvmpipe', samples: 4, pass: true } });
    writeResults(target, {
      medium: { terrain: metrics(), rivers: metrics(), fog: metrics() },
      high: { terrain: llvmpipe, rivers: llvmpipe, fog: llvmpipe },
    });
    const { markdown } = summarize({ target, source, workflow });
    assert.equal(rowsOf(markdown, 'medium (reference: SwiftShader)').length, 3);
    assert.equal(rowsOf(markdown, 'high (reference: llvmpipe)').length, 3);
    assert.match(markdown, /^Expected lists: medium = SCENES/m);
  });
});

test('sortRows: no data, then FAIL worst first (null SSIM worst), then PASS in order', () => {
  const sorted = sortRows([
    { scene: 'a', state: 'PASS', ssim: 0.99 },
    { scene: 'b', state: 'FAIL', ssim: 0.95 },
    { scene: 'c', state: 'no data' },
    { scene: 'd', state: 'FAIL', ssim: null },
    { scene: 'e', state: 'PASS', ssim: 0.5 },
  ]);
  assert.deepEqual(sorted.map((row) => row.scene), ['c', 'd', 'b', 'a', 'e']);
});

test('100 scenes per quality, all red with ROI rows, stay under the 1 MiB step summary limit', () => {
  withTree(({ dir, target }) => {
    const source = path.join(dir, 'big.rs');
    const workflow = path.join(dir, 'big.yml');
    const names = Array.from({ length: 100 }, (_, i) => `scene_${String(i).padStart(3, '0')}`);
    writeFileSync(source, `const SCENES: &[&str] = &[${names.map((n) => `"${n}"`).join(', ')}];\n`);
    writeFileSync(workflow, [
      '      - name: Web compare at quality high (MSAA, llvmpipe reference, 100 scenes)',
      `        env:\n          WEB_COMPARE_SCENES: ${names.join(' ')}`,
      '      - name: Next',
      '',
    ].join('\n'));
    const red = metrics({
      pass: false,
      roiPass: false,
      roi: Array.from({ length: 19 }, (_, k) => ({ label: `wonder_long_label@${k},${k}`, masked: { ssim: 0.9 - k / 1000 }, pass: false })),
    });
    const results = { medium: {}, high: {} };
    for (const name of names) {
      results.medium[name] = red;
      results.high[name] = red;
    }
    writeResults(target, results);
    const { markdown, verdict } = summarize({ target, source, workflow });
    assert.equal(verdict, 'RED');
    assert.ok(Buffer.byteLength(markdown) < 1048576, `summary ${Buffer.byteLength(markdown)} bytes`);
    assert.ok(Buffer.byteLength(markdown) < 1000000);
    assert.equal(rowsOf(markdown, 'medium (reference: SwiftShader)').length, 100);
    assert.equal(rowsOf(markdown, 'high (reference: SwiftShader)').length, 100);
    assert.doesNotMatch(markdown, /summary table too large/);
  });
});

test('real repository: expected lists come from SCENES and the high step; an empty results tree is INCOMPLETE, not GREEN', () => {
  withTree(({ target }) => {
    const { markdown, verdict } = summarize({ target, source: REAL.source, workflow: REAL.workflow });
    const scenes = parseSourceScenes(readFileSync(REAL.source, 'utf8'));
    const high = parseHighList(readFileSync(REAL.workflow, 'utf8'));
    assert.equal(verdict, 'INCOMPLETE (not green)');
    assert.equal(rowsOf(markdown, 'medium (reference: not in metrics.json)').length, new Set(scenes).size);
    assert.equal(rowsOf(markdown, 'high (reference: not in metrics.json)').length, new Set(high).size);
  });
});

test('CLI: missing results exit 0 with a warning and write to GITHUB_STEP_SUMMARY; an unknown option exits 2', () => {
  withTree(({ dir, target, source, workflow }) => {
    const summaryFile = path.join(dir, 'step-summary.md');
    writeFileSync(summaryFile, '');
    const run = spawnSync(process.execPath, [SCRIPT, '--target', target, '--source', source, '--workflow', workflow], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_STEP_SUMMARY: summaryFile },
    });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /::warning::web-compare summary: /);
    assert.match(readFileSync(summaryFile, 'utf8'), /## Web vs Rust screenshot compare: summary/);
    const usage = spawnSync(process.execPath, [SCRIPT, '--nope', 'x'], { encoding: 'utf8' });
    assert.equal(usage.status, 2);
  });
});

test('main never throws: an unwritable step summary is a warning and exit 0', () => {
  withTree(({ dir, target, source, workflow }) => {
    const env = { GITHUB_STEP_SUMMARY: path.join(dir, 'no-such-dir', 'summary.md') };
    const code = main(['--target', target, '--source', source, '--workflow', workflow], env);
    assert.equal(code, 0);
  });
});

test('markdown: a pipe in a ROI label is escaped so the table keeps its columns', () => {
  withTree(({ target, source, workflow }) => {
    const piped = metrics({ roi: [{ label: 'a|b', masked: { ssim: 0.97 }, pass: true }] });
    writeResults(target, { medium: { terrain: piped, rivers: metrics(), fog: metrics() }, high: { terrain: metrics(), rivers: metrics(), fog: metrics() } });
    const { markdown } = summarize({ target, source, workflow });
    assert.match(markdown, /\| a\\\|b \| 0\.9700 \|/);
  });
});

// Trend against the last green run (R-CLAUDE-D5-WEB-COMPARE-TREND-20261225). The baseline is the small artifact of
// that run: info.json plus <quality>/<scene>/metrics.json.
const BASE_INFO = { runId: '51670077299', headSha: 'b0c0a948b74bd970bf192908c0310c2db1d75456' };
const GREEN = () => ({ terrain: metrics(), rivers: metrics(), fog: metrics() });
const trendWarnings = (warnings) => warnings.filter((w) => w.startsWith('trend'));

/** Baseline layout: info.json, then <quality>/<scene>/metrics.json; a string value is raw file text. */
function writeBaseline(dir, results, info = BASE_INFO) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info));
  for (const [quality, scenes] of Object.entries(results)) {
    for (const [scene, value] of Object.entries(scenes)) {
      const sceneDir = path.join(dir, quality, scene);
      mkdirSync(sceneDir, { recursive: true });
      writeFileSync(path.join(sceneDir, 'metrics.json'), typeof value === 'string' ? value : JSON.stringify(value));
    }
  }
}

test('trend: no change against the last green run: nothing listed, no trend warning, verdict GREEN', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: GREEN(), high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.equal(verdict, 'GREEN');
    assert.match(markdown, /^Baseline: run 51670077299, commit b0c0a948b74b \(last green run of the wip branch\)\./m);
    assert.match(markdown, /None of the 6 compared scenes is worse beyond the thresholds\./);
    assert.deepEqual(trendWarnings(warnings), []);
  });
});

test('trend: a scene whose SSIM dropped by 0.02 is listed with was, now and difference; one trend warning; verdict unchanged', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: { ...GREEN(), terrain: metrics({ masked: { mae: 0.9, badPct: 0.7, ssim: 0.94 } }) }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.equal(verdict, 'GREEN');
    assert.match(markdown, /^\| `medium\/terrain` \| scene \| SSIM \| 0\.9600 \| 0\.9400 \| -0\.0200 \|$/m);
    const trend = trendWarnings(warnings);
    assert.equal(trend.length, 1, warnings.join('\n'));
    assert.match(trend[0], /^trend: 1 value\(s\) in 1 scene\(s\) worse than the last green run \(run 51670077299, commit b0c0a948b74b\)/);
  });
});

test('trend: one ROI worse while its scene is unchanged: the ROI is listed, the scene is not', () => {
  withTree(({ dir, target, source, workflow }) => {
    const rivers = metrics({
      roi: [
        { label: 'city@12,13', masked: { mae: 1, badPct: 1, ssim: 0.9812 }, pass: true },
        { label: 'unit@15,7', masked: { mae: 2, badPct: 2, ssim: 0.95 }, pass: true },
      ],
    });
    writeResults(target, { medium: { ...GREEN(), rivers }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.equal(verdict, 'GREEN');
    assert.match(markdown, /^\| `medium\/rivers` \| ROI unit@15,7 \| SSIM \| 0\.9674 \| 0\.9500 \| -0\.0174 \|$/m);
    assert.doesNotMatch(markdown, /^\| `medium\/rivers` \| scene \|/m);
    assert.equal(trendWarnings(warnings).length, 1);
  });
});

test('trend: a MAE rise of 0.10 is listed in the MAE column; SSIM unchanged', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: { ...GREEN(), fog: metrics({ masked: { mae: 1.0, badPct: 0.7, ssim: 0.96 } }) }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.match(markdown, /^\| `medium\/fog` \| scene \| MAE \| 0\.90 \| 1\.00 \| \+0\.10 \|$/m);
    assert.doesNotMatch(markdown, /^\| `medium\/fog` \| scene \| SSIM/m);
  });
});

test('trend: improvements and changes below the thresholds are not listed; no trend warning', () => {
  withTree(({ dir, target, source, workflow }) => {
    const small = { terrain: metrics({ masked: { mae: 0.91, badPct: 0.7, ssim: 0.9595 } }), rivers: metrics({ masked: { mae: 0.5, badPct: 0.4, ssim: 0.99 } }), fog: metrics() };
    writeResults(target, { medium: small, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown, warnings } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.match(markdown, /None of the 6 compared scenes is worse beyond the thresholds\./);
    assert.doesNotMatch(markdown, /^\| `medium\/(terrain|rivers)` \| (scene|ROI)/m);
    assert.deepEqual(trendWarnings(warnings), []);
  });
});

test('trend: a scene without a baseline is named apart and not compared', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: GREEN(), high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), {
      medium: { terrain: metrics(), rivers: metrics() },
      high: { terrain: metrics(), rivers: metrics() },
    });
    const { markdown, warnings } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.match(markdown, /New scenes without a baseline \(not compared\): medium\/fog, high\/fog/);
    assert.match(markdown, /None of the 4 compared scenes is worse beyond the thresholds\./);
    assert.deepEqual(trendWarnings(warnings), []);
  });
});

test('trend: no baseline is one sentence with the reason, never "none worse" and never a trend warning', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: GREEN(), high: GREEN() });
    const broken = path.join(dir, 'broken');
    mkdirSync(broken, { recursive: true });
    writeFileSync(path.join(broken, 'info.json'), '{"runId": ');
    const expired = path.join(dir, 'expired');
    mkdirSync(expired, { recursive: true });
    writeFileSync(path.join(expired, 'reason.txt'), 'download failed: HTTP 404\n');
    const cases = [
      [undefined, 'no baseline directory given'],
      [path.join(dir, 'absent'), 'baseline artifact not found'],
      [expired, 'download failed: HTTP 404'],
      [broken, 'baseline info.json is not readable JSON'],
    ];
    for (const [baseline, reason] of cases) {
      const { markdown, warnings } = summarize({ target, source, workflow, baseline });
      assert.ok(markdown.includes(`No baseline: ${reason}. Nothing is compared with the last green run.`), `${reason}\n${markdown}`);
      assert.doesNotMatch(markdown, /None of the|no regressions/);
      assert.deepEqual(trendWarnings(warnings), []);
    }
  });
});

test('trend: an unreadable baseline scene is named and not compared; its current row is still shown', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: { ...GREEN(), terrain: metrics({ masked: { mae: 0.9, badPct: 0.7, ssim: 0.94 } }) }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: { terrain: '{"masked": ', rivers: metrics(), fog: metrics() }, high: GREEN() });
    const { markdown, warnings } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.match(markdown, /Baseline unreadable \(not compared\): medium\/terrain \(metrics\.json is not readable JSON\)/);
    assert.match(markdown, /None of the 5 compared scenes is worse beyond the thresholds\./);
    assert.doesNotMatch(markdown, /^\| `medium\/terrain` \| (scene|ROI)/m);
    assert.ok(warnings.includes('trend: baseline unreadable for 1 scene(s): not compared'), warnings.join('\n'));
  });
});

test('CLI: --baseline with a worse scene exits 0 (the job result is unchanged) and prints one trend warning', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: { ...GREEN(), terrain: metrics({ masked: { mae: 0.9, badPct: 0.7, ssim: 0.94 } }) }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const summaryFile = path.join(dir, 'step-summary.md');
    writeFileSync(summaryFile, '');
    const run = spawnSync(process.execPath, [SCRIPT, '--target', target, '--source', source, '--workflow', workflow, '--baseline', path.join(dir, 'baseline')], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_STEP_SUMMARY: summaryFile },
    });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout.split('\n').filter((line) => line.startsWith('::warning::web-compare summary: trend: ')).length, 1);
    assert.match(readFileSync(summaryFile, 'utf8'), /### Worse than the last green run/);
    const usage = spawnSync(process.execPath, [SCRIPT, '--baseline'], { encoding: 'utf8' });
    assert.equal(usage.status, 2);
  });
});

test('trend: a baseline without any scene of this run says nothing was compared, never "none worse"', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: GREEN(), high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: { other: metrics() } });
    const { markdown, warnings } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.match(markdown, /Nothing was compared: no scene of this run has a counterpart in the baseline\./);
    assert.doesNotMatch(markdown, /None of the/);
    assert.deepEqual(trendWarnings(warnings), []);
  });
});

test('trend: a value that is null now while the baseline has a number is listed as n/a, never "none worse"', () => {
  withTree(({ dir, target, source, workflow }) => {
    const terrain = metrics({ masked: { mae: 0.9, badPct: 0.7, ssim: null } });
    const fog = metrics({ masked: { mae: null, badPct: 0.7, ssim: 0.96 } });
    const rivers = metrics({
      roi: [
        { label: 'city@12,13', masked: { mae: 1, badPct: 1, ssim: null }, pass: true },
        { label: 'unit@15,7', masked: { mae: 2, badPct: 2, ssim: 0.9674 }, pass: true },
      ],
    });
    writeResults(target, { medium: { ...GREEN(), terrain, fog, rivers }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.equal(verdict, 'GREEN');
    assert.match(markdown, /^\| `medium\/terrain` \| scene \| SSIM \| 0\.9600 \| n\/a \| n\/a \|$/m);
    assert.match(markdown, /^\| `medium\/fog` \| scene \| MAE \| 0\.90 \| n\/a \| n\/a \|$/m);
    assert.match(markdown, /^\| `medium\/rivers` \| ROI city@12,13 \| SSIM \| 0\.9812 \| n\/a \| n\/a \|$/m);
    assert.doesNotMatch(markdown, /None of the/);
    assert.equal(trendWarnings(warnings).length, 1, warnings.join('\n'));
  });
});

test('trend: a value the baseline did not have (null there) is not listed, even when it is a number now', () => {
  withTree(({ dir, target, source, workflow }) => {
    writeResults(target, { medium: GREEN(), high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), {
      medium: { terrain: metrics({ masked: { mae: null, badPct: 0.7, ssim: null } }), rivers: GREEN().rivers, fog: GREEN().fog },
      high: GREEN(),
    });
    const { markdown, warnings } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.match(markdown, /None of the 6 compared scenes is worse beyond the thresholds\./);
    assert.doesNotMatch(markdown, /^\| `medium\/terrain` \| (scene|ROI)/m);
    assert.deepEqual(trendWarnings(warnings), []);
  });
});

test('trend: a ROI without a counterpart in the baseline (its label moved) is named apart and not compared', () => {
  withTree(({ dir, target, source, workflow }) => {
    const rivers = metrics({
      roi: [
        { label: 'city@13,13', masked: { mae: 1, badPct: 1, ssim: 0.9812 }, pass: true },
        { label: 'unit@15,7', masked: { mae: 2, badPct: 2, ssim: 0.9674 }, pass: true },
      ],
    });
    writeResults(target, { medium: { ...GREEN(), rivers }, high: GREEN() });
    writeBaseline(path.join(dir, 'baseline'), { medium: GREEN(), high: GREEN() });
    const { markdown, warnings, verdict } = summarize({ target, source, workflow, baseline: path.join(dir, 'baseline') });
    assert.equal(verdict, 'GREEN');
    assert.match(markdown, /^New ROI without a baseline \(not compared\): medium\/rivers city@13,13$/m);
    assert.match(markdown, /None of the 6 compared scenes is worse beyond the thresholds\./);
    assert.doesNotMatch(markdown, /^\| `medium\/rivers` \| ROI city@13,13/m);
    assert.deepEqual(trendWarnings(warnings), []);
  });
});
