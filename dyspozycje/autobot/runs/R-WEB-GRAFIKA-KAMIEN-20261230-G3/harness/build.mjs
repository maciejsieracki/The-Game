import * as esbuild from '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules/esbuild/lib/main.js';
const [,, gameSrc, out] = process.argv;
await esbuild.build({
  entryPoints: ['entry.ts'], bundle: true, format: 'iife', outfile: out, logLevel: 'warning',
  nodePaths: ['/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules'],
  plugins: [{ name: 'alias', setup(b) {
    b.onResolve({ filter: /^GAME\// }, (a) => ({ path: gameSrc + '/' + a.path.slice(5) + '.ts' }));
    b.onResolve({ filter: /^UNITSJSON$/ }, () => ({ path: gameSrc + '/../data/units.json' }));
    b.onResolve({ filter: /^three($|\/)/ }, (a) => a.path === 'three'
      ? { path: '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules/three/build/three.module.js' }
      : { path: '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules/' + a.path.replace('three/addons/', 'three/examples/jsm/') });
  } }],
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'text', '.mp3': 'empty', '.ogg': 'empty', '.webp': 'dataurl' },
});
