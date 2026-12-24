// Module hooks of the dynamic paths probe (see check-frontend-ci-paths.probe.mjs): every ES module that node loads from a
// file is appended to the probe log, once per node process (see check-frontend-ci-paths.probe.mjs). Runs on node's hooks
// thread, so it writes with the real fs.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let log = null;
const seen = new Set();

export function initialize(data) {
  log = data?.log ?? null;
}

export async function load(url, context, nextLoad) {
  if (log && url.startsWith('file:')) {
    const file = fileURLToPath(url);
    if (!seen.has(file)) {
      seen.add(file);
      appendFileSync(log, `${file}\n`);
    }
  }
  return nextLoad(url, context);
}
