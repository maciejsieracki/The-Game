const S = '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q-inland';
const esbuild = require(S + '/tools/node_modules/esbuild');
for (const v of ['rec', 'nodel']) {
  esbuild.buildSync({
    entryPoints: [S + '/var/' + v + '/tools/entry.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: S + '/bundles/' + v + '.cjs',
    logLevel: 'warning',
    loader: { '.ts': 'ts', '.json': 'json' },
  });
}
console.log('built');
