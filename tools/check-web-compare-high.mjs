// Coverage guard of the quality high step of the web compare (R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225).
// Every scene of the SCENES constant of rust-port/renderer/tests/gpu_web_compare.rs (the list that
// run.sh --list-scenes reads) must be either in the explicit WEB_COMPARE_SCENES lists of the steps
// "Web compare at quality high" (one per shard, R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101) in
// .github/workflows/rust-renderer.yml, or in
// rust-port/renderer/tools/web_compare/high-exceptions.txt with a reason. The explicit list stays on
// purpose: every scene in it was measured within the thresholds at quality high. Reads files only:
// no GPU, browser or cargo.
//
// Usage: node tools/check-web-compare-high.mjs [--workflow <file>] [--source <file>] [--exceptions <file>]
// Exit 0: every scene is covered. Exit 1: a scene is neither listed nor excepted, a listed or excepted
// scene is unknown, a scene is listed twice, a scene is listed and excepted, or an exception has no reason.
// Exit 2: harness error (missing or unreadable file, no high step, no SCENES constant, a SCENES token
// outside the class [a-z_-] of run.sh, empty list).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_WORKFLOW = path.join(ROOT, '.github', 'workflows', 'rust-renderer.yml');
const DEFAULT_SOURCE = path.join(ROOT, 'rust-port', 'renderer', 'tests', 'gpu_web_compare.rs');
const DEFAULT_EXCEPTIONS = path.join(ROOT, 'rust-port', 'renderer', 'tools', 'web_compare', 'high-exceptions.txt');
const HIGH_STEP = /^\s*- name: Web compare at quality high\b/;
const NEXT_STEP = /^\s*- name:/;
const SCENES_LINE = /^const SCENES: &\[&str\] = &\[(.*)\];\s*$/;
// Same character class as run.sh list_scenes (`"[a-z_-]+"` / `"[a-z_-]*"`): a name outside it is not
// listed by run.sh, so it must fail here, never be skipped.
const SCENE_NAME = /^[a-z_-]*$/;
const SCENE_ELEMENT = /^"([^"]*)"$/;
const LIST_LINE = /^\s*WEB_COMPARE_SCENES:\s*(.*?)\s*$/;

/** Scene names of the one-line SCENES constant; the empty name is the terrain scene, as in run.sh. */
export function parseSourceScenes(text) {
  const lines = text.split(/\r?\n/).filter((line) => SCENES_LINE.test(line));
  if (lines.length !== 1) throw new Error(`expected one one-line SCENES constant, found ${lines.length}`);
  const elements = lines[0].match(SCENES_LINE)[1].split(',').map((element) => element.trim());
  if (elements[elements.length - 1] === '') elements.pop(); // trailing comma, legal in Rust
  const scenes = elements.map((element) => {
    const match = SCENE_ELEMENT.exec(element);
    if (!match || !SCENE_NAME.test(match[1])) {
      throw new Error(`SCENES token ${element || '(empty)'} is not a scene name of the class [a-z_-] (as run.sh reads it)`);
    }
    return match[1] === '' ? 'terrain' : match[1];
  });
  if (scenes.length === 0) throw new Error('the SCENES constant lists no scene');
  return scenes;
}

/**
 * Scene names of the WEB_COMPARE_SCENES lines of the high steps ("Web compare at quality high", one step per
 * shard; R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101). Each step has exactly one such line; the steps are
 * read in file order and their lists joined. A scene listed by two shards stays twice here and fails in
 * checkCoverage, so the shards must be disjoint and together name every scene.
 */
export function parseHighList(text) {
  const lines = text.split(/\r?\n/);
  const starts = lines.flatMap((line, index) => (HIGH_STEP.test(line) ? [index] : []));
  if (starts.length === 0) throw new Error('no step named "Web compare at quality high"');
  const scenes = [];
  for (const start of starts) {
    const values = [];
    for (let i = start + 1; i < lines.length && !NEXT_STEP.test(lines[i]); i += 1) {
      const match = LIST_LINE.exec(lines[i]);
      if (match) values.push(match[1]);
    }
    if (values.length !== 1) throw new Error(`expected one WEB_COMPARE_SCENES line in each high step, found ${values.length} in one of them`);
    const names = values[0].split(/\s+/).filter((scene) => scene !== '');
    if (names.length === 0) throw new Error('a high step lists no scene');
    scenes.push(...names);
  }
  return scenes;
}

/** Entries of high-exceptions.txt: `<scene> <reason>` per line; blank lines and `#` comments are skipped. */
export function parseExceptions(text) {
  const entries = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const match = /^(\S+)(?:\s+(.*))?$/.exec(line);
    entries.push({ scene: match[1], reason: (match[2] ?? '').trim(), line: index + 1 });
  });
  return entries;
}

function duplicates(names) {
  const seen = new Set();
  const repeated = new Set();
  for (const name of names) {
    if (seen.has(name)) repeated.add(name);
    seen.add(name);
  }
  return [...repeated];
}

/** Violations as messages; an empty array means every scene of SCENES is covered. */
export function checkCoverage({ source, high, exceptions }) {
  const violations = [];
  const known = new Set(source);
  const listed = new Set(high);
  const excepted = new Set(exceptions.map((entry) => entry.scene));
  for (const scene of duplicates(source)) violations.push(`scene ${scene} is listed twice in SCENES`);
  for (const scene of duplicates(high)) violations.push(`scene ${scene} is listed twice in the high steps (shards must be disjoint)`);
  for (const scene of duplicates(exceptions.map((entry) => entry.scene))) {
    violations.push(`scene ${scene} is excepted twice in high-exceptions.txt`);
  }
  for (const scene of high) {
    if (!known.has(scene)) violations.push(`the high steps list scene ${scene}, which is not in SCENES`);
  }
  for (const entry of exceptions) {
    if (!known.has(entry.scene)) {
      violations.push(`high-exceptions.txt line ${entry.line} names scene ${entry.scene}, which is not in SCENES`);
    }
    if (entry.reason === '') violations.push(`high-exceptions.txt line ${entry.line}: scene ${entry.scene} has no reason`);
    if (listed.has(entry.scene)) {
      violations.push(`scene ${entry.scene} is in the high step and in high-exceptions.txt; keep one of them`);
    }
  }
  for (const scene of known) {
    if (!listed.has(scene) && !excepted.has(scene)) {
      violations.push(
        `scene ${scene} has no high entry and no exception: add it to the high step or to high-exceptions.txt with a reason`,
      );
    }
  }
  return violations;
}

function parseOptions(argv) {
  const options = { workflow: DEFAULT_WORKFLOW, source: DEFAULT_SOURCE, exceptions: DEFAULT_EXCEPTIONS };
  for (let i = 0; i < argv.length; i += 2) {
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`missing value for ${argv[i]}`);
    if (argv[i] === '--workflow') options.workflow = value;
    else if (argv[i] === '--source') options.source = value;
    else if (argv[i] === '--exceptions') options.exceptions = value;
    else throw new Error(`unknown option ${argv[i]}`);
  }
  return options;
}

export function main(argv) {
  let options;
  let source;
  let high;
  let exceptions;
  try {
    options = parseOptions(argv);
    source = parseSourceScenes(readFileSync(options.source, 'utf8'));
    high = parseHighList(readFileSync(options.workflow, 'utf8'));
    exceptions = parseExceptions(readFileSync(options.exceptions, 'utf8'));
  } catch (error) {
    console.error(`::error::web-compare high guard: ${error.message}`);
    return 2;
  }
  const violations = checkCoverage({ source, high, exceptions });
  console.log(
    `web-compare high guard: ${new Set(source).size} scenes in SCENES, ${new Set(high).size} in the high step, `
    + `${new Set(exceptions.map((entry) => entry.scene)).size} excepted`,
  );
  for (const violation of violations) console.error(`::error::web-compare high guard: ${violation}`);
  if (violations.length > 0) return 1;
  console.log('web-compare high guard: every scene of SCENES is in the high step or excepted with a reason');
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
