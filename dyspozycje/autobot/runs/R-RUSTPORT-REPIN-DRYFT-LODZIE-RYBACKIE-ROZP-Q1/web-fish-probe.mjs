import { execFileSync } from 'node:child_process';
import { unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repo = resolve('the-game');
const outDir = resolve('fishing-operator');
const pins = [
  '07d2fbd72f758705f8e1d59cc4968027ffbafe75',
  'a063997827f7bed2082529a408fa369f571c8442',
];
function show(rev, path) {
  return execFileSync('git', ['-C', repo, 'show', `${rev}:${path}`], { encoding: 'utf8' });
}
function extractFunction(source, name) {
  const start = source.indexOf(`export function ${name}(`);
  if (start < 0) throw new Error(`Missing export function ${name}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed ${name}`);
}
for (const pin of pins) {
  const json = show(pin, 'gra/data/terrain-improvements.json');
  const source = show(pin, 'gra/src/game/terrain-improvements.ts');
  const funcs = ['improvementYieldForEra', 'applyImprovementBonus', 'applyImprovementBonuses']
    .map(name => extractFunction(source, name)).join('\n\n');
  let flagSetup = '';
  let flagFuncs = '';
  if (source.includes('isEraRebalanceImprovementFlat')) {
    const flagSource = show(pin, 'gra/src/game/econ-era-rebalance.ts');
    const flagJson = show(pin, 'gra/data/econ-era-rebalance-params.json');
    flagSetup = `const ERA_REBALANCE_PARAMS = JSON.parse(${JSON.stringify(flagJson)});\n` +
      `const ERA_REBALANCE_ENABLED_DEFAULT = false; let flagOverride = null; let wzrostSurowcowZEpokaActive = false;\n`;
    flagFuncs = ['isEraRebalanceEnabled', 'isEraRebalanceImprovementFlat']
      .map(name => extractFunction(flagSource, name)).join('\n\n');
  }
  const probe = `const IMPROVEMENTS = JSON.parse(${JSON.stringify(json)});\n` +
    `const ERA_SCALED_YIELD_STATS: ReadonlySet<string> = new Set(['zywnosc', 'praca', 'handel', 'pieniadz']);\n` +
    flagSetup + flagFuncs + `\n\n` + funcs + `\n\n` +
    `const run = (era) => { const y = { zywnosc:0, praca:0, handel:0, pieniadz:0, drewno:0, kamien:0, glina:0 }; applyImprovementBonuses(y, ['lodzie_rybackie'], era); return y; };\n` +
    `const stone = run(1); const bronze = run(2); const iron = run(3);\n` +
    `const originalFood = IMPROVEMENTS.lodzie_rybackie.bonus.zywnosc; IMPROVEMENTS.lodzie_rybackie.bonus.zywnosc = originalFood + 1; const mutated = run(1); IMPROVEMENTS.lodzie_rybackie.bonus.zywnosc = originalFood;\n` +
    `if (stone.zywnosc !== originalFood || stone.praca !== 6 || stone.handel !== 6 || mutated.zywnosc !== stone.zywnosc + 1) throw new Error('sensitivity assertion failed');\n` +
    `let flagOff = null; if (typeof flagOverride !== 'undefined') { flagOverride = false; flagOff = { bronze: run(2), iron: run(3) }; flagOverride = null; }\n` +
    `console.log(JSON.stringify({pin:${JSON.stringify(pin)}, source:'exact exported Web functions and JSON, Node type stripping; current feature flag from Web params', stone, bronze, iron, flagOff, sensitivity:{mutatedFishFood:mutated.zywnosc, delta:mutated.zywnosc-stone.zywnosc}}));\n`;
  const path = resolve(outDir, `web-fish-${pin.slice(0, 4)}.ts`);
  writeFileSync(path, probe);
  execFileSync(process.execPath, ['--experimental-strip-types', path], { stdio: 'inherit' });
  unlinkSync(path);
}
