// Dynamic half of the paths guard (R-CLAUDE-D5-CI-FRONTEND-SCIEZKI, Final Control objection F1).
//
// Loaded in the "Testy frontend-v2" step with `NODE_OPTIONS=--import=./tools/check-frontend-ci-paths.probe.mjs`
// and `CI_PATHS_PROBE_LOG=<file>`. Every node process of that step (the `node --test` parent, each test file and every
// child process a test starts with node) then appends the absolute path of each file that a synchronous fs call used by
// the tests reads or probes (existsSync, statSync, lstatSync, accessSync, readFileSync, openSync, readdirSync) and the path
// of each ES module that node loads. A path is appended once per node process (a Set in the process), not once per call:
// one line per call made the log ~94 MB on the test step (measured in R-CLAUDE-D5-CI-FRONTEND-SCIEZKI r3). `node
// tools/check-frontend-ci-paths.mjs --dynamic <log>` compares that set with `paths`.
//
// Not seen by this probe: reads made by git itself (for example .mailmap), fs/promises, and fs calls made through
// file descriptors. The static scanner covers the imports and literal paths of the sources; the strace measurement
// recorded in the run notes covers everything, and the two sets are compared there.
import { appendFileSync } from 'node:fs';
import { createRequire, register, syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LOG = process.env.CI_PATHS_PROBE_LOG;
if (LOG) {
  const require = createRequire(import.meta.url);
  const fs = require('node:fs');
  const seen = new Set();
  const record = (target) => {
    let file = null;
    if (typeof target === 'string') file = target;
    else if (target instanceof URL && target.protocol === 'file:') file = fileURLToPath(target);
    if (file === null) return;
    const abs = path.resolve(file);
    if (seen.has(abs)) return;
    seen.add(abs);
    appendFileSync(LOG, `${abs}\n`);
  };
  for (const name of ['existsSync', 'statSync', 'lstatSync', 'accessSync', 'readFileSync', 'openSync', 'readdirSync']) {
    const original = fs[name];
    if (typeof original !== 'function') continue;
    fs[name] = function probed(target, ...rest) {
      record(target);
      return original.call(this, target, ...rest);
    };
  }
  // Named imports of node:fs in the test files are bound when they load: sync the patched functions to them.
  syncBuiltinESMExports();
  // ES modules loaded by a test (relative imports into the repo) are reads too.
  register(new URL('./check-frontend-ci-paths.probe-hooks.mjs', import.meta.url), { data: { log: LOG } });
}
