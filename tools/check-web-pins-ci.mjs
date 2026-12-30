// Guard of the web pins of a CI job (R-CLAUDE-D5-CI-PINY-LISTA). It reads the git calls that the node steps of the job logged
// with tools/check-web-pins-ci.probe.mjs and the pin list .github/scripts/web-pins.tsv, which CI fetches with
// .github/scripts/web-pins.sh. A git call that names a pin (a hex prefix of at least 7 digits as the object of show,
// cat-file, archive, ls-tree or rev-parse) must name a pin that the list gives to the job. Comments are not calls.
//
// Usage: node tools/check-web-pins-ci.mjs --job <name> --log <probe log> [--list <file>]
// Exit 0: every named pin is listed for the job. Exit 1: a call names a pin that the job does not have.
// Exit 2: harness error (no list, no log, no probe start record, no pin listed for the job, malformed list or log).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_LIST = path.join(ROOT, '.github', 'scripts', 'web-pins.tsv');
export const PIN_SUBCOMMANDS = new Set(['show', 'cat-file', 'archive', 'ls-tree', 'rev-parse']);
const GLOBAL_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);
const PIN_TOKEN = /^([0-9a-f]{7,40})(?=$|[:^~@])/;

/** Parses the list: tab-separated name, full SHA, jobs, purpose, control path (optional). Comments and blank lines are skipped. */
export function parseList(text) {
  const entries = [];
  const names = new Set();
  text.split(/\r?\n/).forEach((line, index) => {
    if (line.trim() === '' || line.startsWith('#')) return;
    const columns = line.split('\t');
    if (columns.length < 4) throw new Error(`list line ${index + 1}: fewer than four tab-separated columns`);
    const [name, sha, jobs, purpose, control = ''] = columns;
    if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`list line ${index + 1}: '${name}' has no full lowercase SHA`);
    if (names.has(name)) throw new Error(`list line ${index + 1}: duplicate name '${name}'`);
    names.add(name);
    entries.push({
      name,
      sha,
      jobs: jobs.split(',').map((job) => job.trim()).filter((job) => job !== ''),
      purpose,
      control,
    });
  });
  return entries;
}

/** The subcommand of a git argument list (global options skipped) and the arguments after it. */
export function gitSubcommand(args) {
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (GLOBAL_OPTIONS_WITH_VALUE.has(token)) {
      i += 1;
      continue;
    }
    if (token.startsWith('-')) continue;
    return { name: token, rest: args.slice(i + 1) };
  }
  return null;
}

/** The pin prefixes that a git call names as the object of a pin subcommand. */
export function pinsNamed(args) {
  const subcommand = gitSubcommand(args);
  if (subcommand === null || !PIN_SUBCOMMANDS.has(subcommand.name)) return [];
  const pins = [];
  for (const token of subcommand.rest) {
    const match = PIN_TOKEN.exec(token);
    if (match) pins.push(match[1]);
  }
  return pins;
}

/** Git calls of the probe log whose named pins the job does not have. */
export function findViolations(records, entries, job) {
  const violations = [];
  for (const record of records) {
    if (record.kind !== 'git') continue;
    for (const prefix of pinsNamed(record.args)) {
      const listed = entries.some((entry) => entry.jobs.includes(job) && entry.sha.startsWith(prefix));
      if (!listed) violations.push({ script: record.script, args: record.args, pin: prefix });
    }
  }
  return violations;
}

function parseOptions(argv) {
  const options = { job: '', log: '', list: DEFAULT_LIST };
  for (let i = 0; i < argv.length; i += 2) {
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`missing value for ${argv[i]}`);
    if (argv[i] === '--job') options.job = value;
    else if (argv[i] === '--log') options.log = value;
    else if (argv[i] === '--list') options.list = value;
    else throw new Error(`unknown option ${argv[i]}`);
  }
  if (options.job === '' || options.log === '') throw new Error('usage: --job <name> --log <probe log> [--list <file>]');
  return options;
}

function readRecords(file) {
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch {
        throw new Error(`probe log line ${index + 1} is not JSON`);
      }
    });
}

export function main(argv) {
  let options;
  let entries;
  let records;
  try {
    options = parseOptions(argv);
    entries = parseList(readFileSync(options.list, 'utf8'));
    records = readRecords(options.log);
  } catch (error) {
    console.error(`::error::web-pins guard: ${error.message}`);
    return 2;
  }
  if (!entries.some((entry) => entry.jobs.includes(options.job))) {
    console.error(`::error::web-pins guard: no pin is listed for job '${options.job}' in ${path.relative(ROOT, options.list)}`);
    return 2;
  }
  const starts = records.filter((record) => record.kind === 'start').length;
  if (starts === 0) {
    console.error('::error::web-pins guard: the probe logged no node process (NODE_OPTIONS does not load it); the check is not run');
    return 2;
  }
  const calls = records.filter((record) => record.kind === 'git');
  const named = calls.filter((record) => pinsNamed(record.args).length > 0).length;
  console.log(`web-pins guard: job ${options.job}: ${starts} node process(es), ${calls.length} git call(s), ${named} naming a pin`);
  const violations = findViolations(records, entries, options.job);
  for (const violation of violations) {
    console.error(
      `::error::web-pins: ${violation.script} runs git ${violation.args.join(' ')} with pin ${violation.pin}, `
      + `which is not listed for job ${options.job} in ${path.relative(ROOT, options.list)}`,
    );
  }
  if (violations.length > 0) return 1;
  console.log(`web-pins guard: every pin named by a git call is listed for job ${options.job}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
