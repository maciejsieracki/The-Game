// Loader hooks for the R-CLAUDE-D6-BADANIA-GRACZA-20261224 vector generator (see generator.mjs).
// Lets node import the web TypeScript modules of the pin as they are: `.ts` is appended to extensionless
// imports, `index.ts` is tried for directory imports, and `.json` files are loaded as modules.
// No stubs: the import graph of playerState.ts is light and is loaded whole from the pinned tree.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (error) {
    for (const suffix of ['.ts', '/index.ts']) {
      try {
        return await next(specifier + suffix, context);
      } catch {
        // try the next suffix
      }
    }
    throw error;
  }
}

export async function load(url, context, next) {
  if (url.endsWith('.json')) {
    const source = readFileSync(fileURLToPath(url), 'utf8');
    return { format: 'module', source: `export default ${source};`, shortCircuit: true };
  }
  return next(url, context);
}
