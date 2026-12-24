// Read probe of the node steps of frontend-v2.yml (R-CLAUDE-D5-CI-FRONTEND-SCIEZKI): NODE_OPTIONS=--import=<this file>,
// CI_PATHS_PROBE_LOG=<log>. Each node process appends "<absolute path>\t<main script>" once per pair. Seen: the sync fs calls
// below. Checked on Node 22.24: CommonJS and ES module sources (.mjs, .json) loaded from outside frontend-v2 appear in the log.
// Not seen: async fs (fs/promises is not patched), fs functions outside the list at line 24 (copyFileSync, realpathSync,
// opendirSync, readlinkSync and others), non-node processes (esbuild, tsc, git, Chromium).
// No module hooks: they were tried and made unrelated tests flaky under load (26-operator-r5.md).
import { appendFileSync } from 'node:fs';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LOG = process.env.CI_PATHS_PROBE_LOG;
if (LOG) {
  const fs = createRequire(import.meta.url)('node:fs');
  const script = process.argv[1] ? path.relative(process.cwd(), path.resolve(process.argv[1])) : '(eval)';
  const seen = new Set();
  const record = (target) => {
    const file = typeof target === 'string' ? target : target instanceof URL && target.protocol === 'file:' ? fileURLToPath(target) : null;
    if (file === null) return;
    const abs = path.resolve(file);
    if (seen.has(abs)) return;
    seen.add(abs);
    appendFileSync(LOG, `${abs}\t${script}\n`);
  };
  for (const name of ['existsSync', 'statSync', 'lstatSync', 'accessSync', 'readFileSync', 'openSync', 'readdirSync']) {
    const original = fs[name];
    fs[name] = function probed(target, ...rest) {
      record(target);
      return original.call(this, target, ...rest);
    };
  }
  // Named imports of node:fs bind when a module loads: sync them to the patched functions.
  syncBuiltinESMExports();
  // CommonJS loads (require of .js, .cjs, .json) read through node's internal loader: wrap its extension handlers.
  const Module = createRequire(import.meta.url)('node:module');
  for (const ext of Object.keys(Module._extensions)) {
    const original = Module._extensions[ext];
    Module._extensions[ext] = function loaded(module, filename) {
      record(filename);
      return original.call(this, module, filename);
    };
  }
}
