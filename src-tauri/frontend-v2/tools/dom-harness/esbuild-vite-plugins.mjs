// Wtyczki esbuild, które odwzorowują dwie konstrukcje Vite, jakich esbuild nie zna (R-CLAUDE-D5-HARNESS-CZERWONE-K-B):
//   - `import x from './a.svg?raw'` → tekst pliku (loader text);
//   - `import.meta.glob('./brand/**/*.svg', { query: '?raw', import: 'default', eager: true })` → obiekt
//     { './brand/…/x.svg': '<treść>' } z katalogu src/ui/icons (ten sam kształt co w buildzie Vite).
// Używane przez harnessy, które bundlują moduły portu z ikonami (run-k06a-units, run-k06a-wiring, run-k06b-units).
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICONS_DIR = resolve(fileURLToPath(new URL('../../src/ui/icons', import.meta.url)));
const BRAND_GLOB_CALL = /import\.meta\.glob\(\s*'\.\/brand\/\*\*\/\*\.svg'[\s\S]*?\}\)/;

/** Wszystkie pliki *.svg pod ICONS_DIR/brand, ścieżki względne do ICONS_DIR z prefiksem './' (jak w Vite). */
function listBrandSvgs() {
  const out = [];
  const walk = (dir) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.name.endsWith('.svg')) out.push(p);
    }
  };
  walk(join(ICONS_DIR, 'brand'));
  return out.sort();
}

export const rawPlugin = {
  name: 'raw-text',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, (a) => ({ path: resolve(a.resolveDir, a.path.replace(/\?raw$/, '')), namespace: 'raw-text' }));
    build.onLoad({ filter: /.*/, namespace: 'raw-text' }, (a) => ({ contents: readFileSync(a.path, 'utf8'), loader: 'text' }));
  },
};

/** brandAssets.ts: `import.meta.glob` zamieniony na literał obiektu z treścią plików SVG (eager, ?raw). */
export const brandGlobPlugin = {
  name: 'brand-glob',
  setup(build) {
    build.onLoad({ filter: /icons[\\/]brandAssets\.ts$/ }, (a) => {
      const src = readFileSync(a.path, 'utf8');
      if (!BRAND_GLOB_CALL.test(src)) return undefined;
      const map = {};
      for (const f of listBrandSvgs()) {
        const key = './' + relative(ICONS_DIR, f).split(sep).join('/');
        map[key] = readFileSync(f, 'utf8');
      }
      return { contents: src.replace(BRAND_GLOB_CALL, `(${JSON.stringify(map)})`), loader: 'ts', resolveDir: resolve(a.path, '..') };
    });
  },
};
