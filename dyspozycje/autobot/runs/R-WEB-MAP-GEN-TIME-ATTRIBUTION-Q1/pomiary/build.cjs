// usage: node build.cjs <graDir> <outBundle.cjs>
const path = require('path');
const fs = require('fs');
const [gra, out] = process.argv.slice(2);
const esbuild = require(path.join(gra, 'node_modules', 'esbuild'));
const entry = out.replace(/\.cjs$/, '-entry.ts');
fs.writeFileSync(entry, `import { generateMap, ROZMIAR_DIMS, rozmiarFromMenuLabel } from '${gra}/src/map/generator';
export { generateMap, ROZMIAR_DIMS, rozmiarFromMenuLabel };
`, 'utf8');
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs',
  target: 'node18', outfile: out, logLevel: 'error',
  resolveExtensions: ['.ts', '.js', '.json'], loader: { '.ts': 'ts', '.json': 'json' },
});
console.log('BUILT', out);
