#!/usr/bin/env node
// Per-test timing for the CI job tauri-gpu3d.yml (R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225).
//
// Usage:
//   node tools/gpu3d-czasy.mjs zmierz --czasy <plik>
//       Copies stdin to stdout line by line, unchanged, and appends one stamped
//       record per line to <plik> ("<epoch ms><TAB><line>"). It never fails
//       because of measurement: on an error it stops stamping, writes a note to
//       stderr and keeps copying. Its exit code is 0 unless the reader closes its
//       stdout early (EPIPE: node prints a stack trace and exits 1). Then pipefail
//       fails the step; otherwise the exit code of cargo (pipefail in the workflow)
//       is the one that counts.
//   node tools/gpu3d-czasy.mjs podsumuj --czasy <plik> [--start-s <epoch s>]
//       [--limit-min 30] [--prog-s 30] [--md <plik>]
//       Reads the stamped file, prints ::warning:: lines and a Markdown report
//       to stdout, and appends the report to --md (for example $GITHUB_STEP_SUMMARY).
//       Missing or partial data is reported in words; the exit code is 0.
// Tests: node --test tools/gpu3d-czasy.test.mjs   (no network, no cargo)
//
// Timing model (serial libtest, --test-threads=1):
//   libtest prints a test's line when the test has ended: "test NAME ... ok".
//   Tests run one after another, so the duration of test k is
//   t(end k) - t(end k-1), where t(end 0) is the line "running N tests".
//   The time stamped on a line is the END of the test it names, not its start.
//   A test that prints while it runs (for example the e2e adapter line) appears
//   as "test NAME ... <text>" and ends with a bare "ok" or "FAILED" line; its
//   duration is still measured between ends.
//   Checked on the CI log of run 51666097318: the 157 s interval ends at the line
//   of gpu3d::runtime::tests::window_frames_reach_the_screen_without_leaving_the_gpu;
//   window_frames_do_not_accumulate_gpu_resources ends 157 s earlier, after 6.8 s.
//
// Sum check: the sum of test durations of a run is compared with the libtest
// "finished in N s" line of the same run; the difference is printed.
//
// Interrupted runs: a run with no "test result:" line is reported as interrupted,
// with the test name if a started test (name line without a result) was seen.
// The stamped file is appended line by line, so it survives a job timeout.

import fs from 'node:fs';
import { StringDecoder } from 'node:string_decoder';
import { pathToFileURL } from 'node:url';

export const DEFAULT_PROG_S = 30;
export const DEFAULT_LIMIT_MIN = 30;
export const SLACK_WARN_S = 600;
const TOP_N = 10;

const ANSI = /\x1b\[[0-9;]*m/g;
const RE_RUNNING = /^running (\d+) tests?$/;
const RE_TEST = /^test (\S+) \.\.\. ?(.*)$/;
const RE_FINISHED = /Finished `[^`]*` profile.* in (?:(\d+)m )?(\d+(?:\.\d+)?)s/;
const RE_FINISHED_IN = /finished in (\d+(?:\.\d+)?)s/;

// Parses the stamped file text ("<epoch ms>\t<line>" per line) into records.
export function czytajCzasy(text) {
  const recs = [];
  for (const raw of text.split('\n')) {
    const tab = raw.indexOf('\t');
    if (tab < 0) continue;
    const ms = Number(raw.slice(0, tab));
    if (!Number.isFinite(ms)) continue;
    recs.push({ ms, text: raw.slice(tab + 1).replace(/\r$/, '').replace(ANSI, '') });
  }
  return recs;
}

// Parses a GitHub job log (lines start with an ISO time in UTC, 7 fraction digits)
// into the same records. Used by the tests with saved CI logs.
export function czytajLogGitHub(text) {
  const recs = [];
  for (const raw of text.split('\n')) {
    const m = /^\uFEFF?(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3})\d*Z ?(.*)$/.exec(raw);
    if (!m) continue;
    recs.push({ ms: Date.parse(`${m[1]}Z`), text: m[2].replace(/\r$/, '').replace(ANSI, '') });
  }
  return recs;
}

function endTest(sec, name, status, ms) {
  let durMs = ms - sec.prevEndMs;
  if (durMs < 0) {
    sec.clockBackwards += 1;
    durMs = 0;
  }
  sec.tests.push({ name, status: status.startsWith('ignored') ? 'ignored' : status, durMs, endMs: ms });
  sec.prevEndMs = ms;
}

// Core analysis. recs: [{ ms, text }] in log order. Pure function.
export function analizuj(recs) {
  const sections = [];
  let cur = null;
  let compileS = null;
  let lastMs = null;
  for (const { ms, text } of recs) {
    lastMs = ms;
    if (cur === null && compileS === null) {
      const f = RE_FINISHED.exec(text);
      if (f) compileS = Number(f[1] ?? 0) * 60 + Number(f[2]);
    }
    const running = RE_RUNNING.exec(text);
    if (running) {
      cur = {
        declared: Number(running[1]),
        startMs: ms,
        prevEndMs: ms,
        tests: [],
        clockBackwards: 0,
        finishedS: null,
        result: null,
        pending: null,
      };
      sections.push(cur);
      continue;
    }
    if (cur === null) continue;
    if (text.startsWith('test result:')) {
      cur.result = text;
      const f = RE_FINISHED_IN.exec(text);
      cur.finishedS = f ? Number(f[1]) : null;
      cur.pending = null;
      cur = null;
      continue;
    }
    const t = RE_TEST.exec(text);
    if (t) {
      const [, name, rest] = t;
      if (rest === 'ok' || rest === 'FAILED' || rest.startsWith('ignored')) {
        endTest(cur, name, rest, ms);
        cur.pending = null;
      } else {
        // A started test whose result line has not come yet (its output is in the same line).
        cur.pending = { name };
      }
      continue;
    }
    if (cur.pending !== null && (text === 'ok' || text === 'FAILED')) {
      endTest(cur, cur.pending.name, text, ms);
      cur.pending = null;
    }
  }
  // Sections without a "test result:" line were interrupted (timeout, cancel, crash).
  for (const sec of sections) {
    if (sec.result !== null) continue;
    sec.interrupted = true;
    sec.interruptedAfterMs = lastMs === null ? 0 : Math.max(0, lastMs - sec.prevEndMs);
  }
  return {
    sections,
    compileS,
    lastMs,
    recordCount: recs.length,
    hasTests: sections.length > 0,
    clockBackwards: sections.reduce((n, s) => n + s.clockBackwards, 0),
  };
}

const fmtS = (x) => x.toFixed(1);

// Builds the Markdown report and the ::warning:: lines.
export function raport(an, opts = {}) {
  const progS = opts.progS ?? DEFAULT_PROG_S;
  const limitMin = opts.limitMin ?? DEFAULT_LIMIT_MIN;
  const md = [];
  const warnings = [];
  md.push('### gpu3d tests: timing (serial, lavapipe)');
  md.push('');
  if (an.recordCount === 0) {
    md.push('No timing data: the stamped file is missing or empty (the test step did not run).');
    return { md: md.join('\n') + '\n', warnings };
  }
  if (!an.hasTests) {
    md.push('No test output: the log has no "running N tests" line (build failed or stopped before the tests).');
    if (an.compileS !== null) md.push(`Build (cargo "Finished"): ${Math.round(an.compileS)} s.`);
    return { md: md.join('\n') + '\n', warnings };
  }

  const all = [];
  for (const sec of an.sections) {
    for (const t of sec.tests) all.push({ ...t, durS: t.durMs / 1000 });
    if (sec.interrupted) {
      const pendingName = sec.pending ? sec.pending.name : null;
      all.push({
        name: pendingName ?? '(unnamed: no result after the last finished test)',
        status: 'interrupted',
        durS: sec.interruptedAfterMs / 1000,
        lowerBound: true,
      });
    }
  }
  const timed = all.filter((t) => t.status !== 'ignored');
  const totalS = timed.reduce((s, t) => s + t.durS, 0);
  const ignored = all.length - timed.length;

  const top = [...timed].sort((a, b) => b.durS - a.durS).slice(0, TOP_N);
  const extra = timed.filter((t) => (t.status === 'FAILED' || t.status === 'interrupted') && !top.includes(t));
  const shown = [...top, ...extra];

  md.push('| # | test | s | share | status |');
  md.push('|--:|---|--:|--:|---|');
  for (const t of shown) {
    const share = totalS > 0 ? `${((100 * t.durS) / totalS).toFixed(1)} %` : 'n/a';
    const s = `${t.lowerBound ? '>= ' : ''}${fmtS(t.durS)}`;
    const rank = top.includes(t) ? String(top.indexOf(t) + 1) : '-';
    md.push(`| ${rank} | \`${t.name}\` | ${s} | ${share} | ${t.status} |`);
  }
  md.push('');

  const finishedAll = an.sections.filter((s) => s.finishedS !== null);
  const sumFinished = finishedAll.reduce((s, sec) => s + sec.finishedS, 0);
  const sectionSum = (sec) => sec.tests.filter((t) => t.status !== 'ignored').reduce((s, t) => s + t.durMs / 1000, 0);
  const sumSections = finishedAll.reduce((s, sec) => s + sectionSum(sec), 0);
  md.push(`- Sum of test times: ${fmtS(totalS)} s (${timed.length} timed, ${ignored} ignored or not timed).`);
  if (finishedAll.length > 0) {
    const diffS = sumSections - sumFinished;
    md.push(
      `- libtest "finished in" of the same log: ${fmtS(sumFinished)} s; difference ${fmtS(Math.abs(diffS) < 0.05 ? 0 : diffS)} s (sum of finished sections minus libtest).`,
    );
  } else {
    md.push('- libtest "finished in": no "test result:" line in the log, so no reconciliation.');
  }
  if (an.compileS !== null) {
    md.push(`- Build (cargo "Finished"): ${Math.round(an.compileS)} s.`);
  }
  const interruptedSecs = an.sections.filter((s) => s.interrupted);
  if (interruptedSecs.length > 0) {
    md.push(`- Interrupted: ${interruptedSecs.length} run(s) without "test result:"; their tests are marked "interrupted" above.`);
  }
  if (an.clockBackwards > 0) {
    md.push(`- Clock went backwards ${an.clockBackwards} time(s); those durations were set to 0.`);
  }

  md.push(`- Threshold per test: ${progS} s. Tests over it: ${all.filter((t) => t.durS > progS).length}.`);
  for (const t of all) {
    if (t.durS > progS) {
      warnings.push(
        `::warning title=gpu3d test over threshold::${t.name} took ${t.lowerBound ? '>= ' : ''}${fmtS(t.durS)} s (threshold ${progS} s, status ${t.status})`,
      );
    }
  }

  // A missing start is "" (Number("") is 0) or NaN in the workflow: both mean unknown.
  if (Number.isFinite(opts.startS) && opts.startS > 0) {
    const nowS = opts.nowS ?? Date.now() / 1000;
    const elapsedS = nowS - opts.startS;
    const leftS = limitMin * 60 - elapsedS;
    md.push(
      `- Job time: ${Math.round(elapsedS)} s elapsed; ${Math.round(leftS)} s (${fmtS(leftS / 60)} min) left before the ${limitMin}-min limit.`,
    );
    if (leftS < SLACK_WARN_S) {
      warnings.push(
        `::warning title=gpu3d job time budget::${fmtS(leftS / 60)} min left before the ${limitMin}-min limit (warning below ${SLACK_WARN_S / 60} min)`,
      );
    }
  } else {
    md.push('- Job time: job start unknown (GPU3D_JOB_START not set), no time budget check.');
  }
  return { md: md.join('\n') + '\n', warnings };
}

function parseArgs(argv) {
  const opts = { unknown: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--czasy') opts.czasy = next();
    else if (a === '--md') opts.md = next();
    else if (a === '--start-s') opts.startS = Number(next());
    else if (a === '--limit-min') opts.limitMin = Number(next());
    else if (a === '--prog-s') opts.progS = Number(next());
    else if (a === '--now-s') opts.nowS = Number(next());
    else opts.unknown.push(a);
  }
  return opts;
}

// Stream mode: copy stdin to stdout unchanged and stamp each line.
export function zmierz({ czasy, input = process.stdin, output = process.stdout, errors = process.stderr } = {}) {
  let fd = null;
  let stamping = false;
  const note = (msg) => errors.write(`gpu3d-czasy: ${msg}\n`);
  if (czasy) {
    try {
      fd = fs.openSync(czasy, 'a');
      stamping = true;
    } catch (err) {
      note(`timing disabled, cannot open the stamped file: ${err.message}`);
    }
  }
  const decoder = new StringDecoder('utf8');
  let pending = '';
  const onLine = (line) => {
    output.write(`${line}\n`);
    if (!stamping) return;
    try {
      fs.writeSync(fd, `${Date.now()}\t${line}\n`);
    } catch (err) {
      stamping = false;
      note(`timing stopped, write failed: ${err.message}`);
    }
  };
  return new Promise((resolve) => {
    input.on('data', (chunk) => {
      pending += decoder.write(chunk);
      let nl = pending.indexOf('\n');
      while (nl >= 0) {
        const line = pending.slice(0, nl);
        pending = pending.slice(nl + 1);
        onLine(line);
        nl = pending.indexOf('\n');
      }
    });
    input.on('end', () => {
      pending += decoder.end();
      if (pending.length > 0) onLine(pending);
      if (fd !== null) {
        try {
          fs.closeSync(fd);
        } catch {
          // Nothing else to do: the stamped lines are already written.
        }
      }
      resolve(0);
    });
    input.on('error', (err) => {
      note(`input error: ${err.message}`);
      resolve(0);
    });
  });
}

function podsumujCli(opts) {
  let text = '';
  if (opts.czasy) {
    try {
      text = fs.readFileSync(opts.czasy, 'utf8');
    } catch {
      text = '';
    }
  }
  const an = analizuj(czytajCzasy(text));
  const { md, warnings } = raport(an, {
    progS: opts.progS,
    limitMin: opts.limitMin,
    startS: opts.startS,
    nowS: opts.nowS,
  });
  for (const w of warnings) process.stdout.write(`${w}\n`);
  process.stdout.write(md);
  if (opts.md) {
    try {
      fs.appendFileSync(opts.md, md);
    } catch (err) {
      process.stderr.write(`gpu3d-czasy: cannot write the summary: ${err.message}\n`);
    }
  }
  return 0;
}

async function main(argv) {
  const [mode, ...rest] = argv;
  const opts = parseArgs(rest);
  if (mode === 'zmierz') {
    if (opts.unknown.length > 0) process.stderr.write(`gpu3d-czasy: ignored arguments: ${opts.unknown.join(' ')}\n`);
    return zmierz({ czasy: opts.czasy });
  }
  if (mode === 'podsumuj') {
    if (opts.unknown.length > 0) {
      process.stderr.write(`gpu3d-czasy: unknown arguments: ${opts.unknown.join(' ')}\n`);
      return 2;
    }
    return podsumujCli(opts);
  }
  process.stderr.write('usage: gpu3d-czasy.mjs zmierz --czasy <plik> | podsumuj --czasy <plik> [--start-s N] [--limit-min N] [--prog-s N] [--md <plik>]\n');
  return 2;
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
