// Module hooks of the read probe (check-frontend-ci-paths.probe.mjs). The resolve hook records each file: URL that node
// resolves, once per process. It handles URLs only, so no module source is copied to the hooks thread.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let log = null;
let script = '(eval)';
const seen = new Set();

export function initialize(data) {
  log = data?.log ?? null;
  script = data?.script ?? script;
}

export async function resolve(specifier, context, nextResolve) {
  const result = await nextResolve(specifier, context);
  if (log && result.url.startsWith('file:')) {
    const file = fileURLToPath(result.url);
    if (!seen.has(file)) {
      seen.add(file);
      appendFileSync(log, `${file}\t${script}\n`);
    }
  }
  return result;
}
