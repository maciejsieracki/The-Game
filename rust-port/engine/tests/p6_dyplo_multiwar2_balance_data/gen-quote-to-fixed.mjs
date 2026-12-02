import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';

const repo = process.argv[2] ?? '.';
const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const audit = 'f1fd2b674c054924342cdb314ca08fa44d0c2d08';
const auditPath = 'dyspozycje/autobot/runs/R-RUSTPORT-P6-W7-PEACE-QUOTE-SOURCES-ROZP-Q1/probe-w7-quotes.mjs';

function verifiedSource(commit, path, sha256) {
  const contents = execFileSync('git', ['-C', repo, 'show', `${commit}:${path}`]);
  assert.equal(createHash('sha256').update(contents).digest('hex'), sha256, path);
  return contents.toString('utf8');
}

const quoteProbe = verifiedSource(audit, auditPath,
  '0279076439a7d5243d0817c19842ec229eb9dd4b58c110b542a65be9781dc5f6');
const quoteVectors = execFileSync(process.execPath, ['--input-type=module', '-', repo], {
  input: quoteProbe,
  encoding: 'utf8',
}).trim().split('\n').map((line) => JSON.parse(line));
const edge = quoteVectors.find((row) => row.id === 'war-fractional-tofixed-one-pn');
assert.ok(edge, 'rounding edge is present in the pinned quote probe');
const { base, total, modifier, effective, effectiveDifficulty, required, tolerance, minBalance, points } = edge;
assert.deepEqual(points.map((point) => point.covered), [0, 449, 450]);
const quote = {
  base, total, modifier, effective, effectiveDifficulty, required, tolerance, minBalance,
  points: points.slice(1),
};

const pnSource = verifiedSource(pin, 'gra/src/game/diplomacy-pn-engine.ts',
  'ee1b1aabffd4fdf906ce260084f80ad5da055c64912b6eda86306ba261d89257');
const pnFunctions = pnSource.split('\n').slice(150, 160).join('\n').replace(/^export /gm, '');
const modifierForTotal = new Function(`${stripTypeScriptTypes(pnFunctions)}
return (total) => relationPnModPct(relationSignedFromTotal(total));`)();
const modifiers = [0, 20, 99.96, 100, 100.04, 180, 200, NaN].map((total) => ({
  total, modifier: modifierForTotal(total),
}));
function encodeNumber(_, value) {
  if (Number.isNaN(value)) return 'NaN';
  if (Object.is(value, -0)) return '-0';
  return value;
}

console.log(JSON.stringify({ pin, quote, modifiers }, encodeNumber, 2));
