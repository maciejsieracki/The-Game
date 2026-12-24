// Git probe of the node steps of frontend-v2.yml (R-CLAUDE-D5-CI-PINY-LISTA). Loaded with NODE_OPTIONS=--import=<this file>
// and CI_WEB_PINS_PROBE_LOG=<log>. Each node process appends one {"kind":"start"} line when it loads this file, and one
// {"kind":"git","args":[...]} line for every git call made through node:child_process (execFile, execFileSync, spawn,
// spawnSync, exec, execSync), also when a shell runs it (sh -c, bash -c, exec, execSync). A comment is not a call.
// Not seen: git run by bash steps, by Chromium or by other programs. Checked by tools/check-web-pins-ci.mjs.
import { appendFileSync } from 'node:fs';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import path from 'node:path';

const LOG = process.env.CI_WEB_PINS_PROBE_LOG;
if (LOG) {
  const require = createRequire(import.meta.url);
  const childProcess = require('node:child_process');
  const script = process.argv[1] ? path.relative(process.cwd(), path.resolve(process.argv[1])) : '(eval)';
  const write = (record) => appendFileSync(LOG, `${JSON.stringify({ ...record, script })}\n`);
  const baseName = (program) => String(program).split(/[\\/]/).pop();
  const isGit = (program) => typeof program === 'string' && /^git(\.exe)?$/.test(baseName(program));
  const isShell = (program) => typeof program === 'string' && /^(sh|bash|dash|zsh)(\.exe)?$/.test(baseName(program));
  const argsOf = (value) => (Array.isArray(value) ? value.map(String) : []);
  // Git calls in a shell command line (sh -c, exec, execSync): each simple command that starts with git. Pipes, && and ;
  // split the line. A git call inside $( ) or a variable is not seen.
  const gitCallsIn = (line) => String(line)
    .split(/\|\||&&|[|;&\n]/)
    .map((segment) => segment.trim().split(/\s+/).map((word) => word.replace(/^["']|["']$/g, '')))
    .filter((words) => words.length > 0 && isGit(words[0]))
    .map((words) => words.slice(1));

  write({ kind: 'start' });
  for (const name of ['execFile', 'execFileSync', 'spawn', 'spawnSync']) {
    const original = childProcess[name];
    childProcess[name] = function probed(file, ...rest) {
      if (isGit(file)) write({ kind: 'git', args: argsOf(rest[0]) });
      if (isShell(file) && Array.isArray(rest[0]) && rest[0].includes('-c')) {
        for (const args of gitCallsIn(rest[0][rest[0].indexOf('-c') + 1])) write({ kind: 'git', args });
      }
      return original.call(this, file, ...rest);
    };
  }
  for (const name of ['exec', 'execSync']) {
    const original = childProcess[name];
    childProcess[name] = function probed(command, ...rest) {
      for (const args of gitCallsIn(command)) write({ kind: 'git', args });
      return original.call(this, command, ...rest);
    };
  }
  // Named imports of node:child_process bind when a module loads: sync them to the patched functions.
  syncBuiltinESMExports();
}
