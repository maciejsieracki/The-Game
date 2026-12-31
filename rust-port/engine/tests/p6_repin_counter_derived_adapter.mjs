// P6 REPIN-COUNTERS (R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225): adapter from the output of the
// web counter generator to the derived table `data/derived/counter-multipliers.json`.
//
// Input 1: the JSON written by dyspozycje/autobot/runs/R-RUSTPORT-P3-23-FLATTEN-STAGE3-Q1/gen-counter-web.mjs,
//          run on the web pin 07d2fbd72 (it executes counterMultiplier from gra/src/game/combat.ts).
// Input 2: the current derived table (its explanatory meta keys are carried over unchanged).
// Output:  the derived table in the shape read by src/data/derived.rs (CounterMultipliersFile,
//          deny_unknown_fields). Types and pairs are copied from input 1 without any edit.
//
// The adapter refuses to write when the generator output does not have 8 types and 64 pairs,
// when the types differ from the derived table, or when the pin argument is not 07d2fbd72.
//
// Polish JSON keys (typy, pary, mnoznik, atakujacy, zrodlo_web, wygenerowano) are the schema of
// the derived data file and of the generator output; they are kept as they are and marked below.
//
// Usage (from the repository root):
//   node rust-port/engine/tests/p6_repin_counter_derived_adapter.mjs <generator-output.json> <derived-in.json> <derived-out.json> <pin>

import { readFileSync, writeFileSync } from 'node:fs';

const PIN = '07d2fbd72';
const [genPath, inPath, outPath, pinArg] = process.argv.slice(2);

if (!genPath || !inPath || !outPath || !pinArg) {
  console.error('usage: p6_repin_counter_derived_adapter.mjs <generator-output.json> <derived-in.json> <derived-out.json> <pin>');
  process.exit(2);
}
if (pinArg !== PIN) {
  console.error(`refused: pin ${pinArg} differs from required pin ${PIN}`);
  process.exit(1);
}

const generated = JSON.parse(readFileSync(genPath, 'utf8'));
const current = JSON.parse(readFileSync(inPath, 'utf8'));

const typesOk =
  Array.isArray(generated.typy) && // i18n-allow: generator output schema key
  generated.typy.length === 8 && // i18n-allow: generator output schema key
  JSON.stringify(generated.typy) === JSON.stringify(current.typy); // i18n-allow: generator output schema key
if (!typesOk) {
  console.error('refused: generator types differ from derived table types');
  process.exit(1);
}
if (!Array.isArray(generated.pary) || generated.pary.length !== 64) { // i18n-allow: generator output schema key
  console.error(`refused: generator pairs ${generated.pary?.length} != 64`); // i18n-allow: generator output schema key
  process.exit(1);
}
for (const pair of generated.pary) { // i18n-allow: generator output schema key
  if (typeof pair.mnoznik !== 'number' || !Number.isFinite(pair.mnoznik)) { // i18n-allow: generator output schema key
    console.error(`refused: non-numeric multiplier for ${pair.atakujacy} -> ${pair.cel}`); // i18n-allow: generator output schema key
    process.exit(1);
  }
}

const meta = {
  ...current.meta,
  pin_web: PIN,
  zrodlo_web: 'gra/src/game/combat.ts counterMultiplier on gra/data/counters.json at pin 07d2fbd72 (Attack rows, status confirmed)', // i18n-allow: derived meta schema key
  generator: 'dyspozycje/autobot/runs/R-RUSTPORT-P3-23-FLATTEN-STAGE3-Q1/gen-counter-web.mjs (run on pin 07d2fbd72)',
  adapter: 'rust-port/engine/tests/p6_repin_counter_derived_adapter.mjs',
  wygenerowano: 'R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225 runda 3', // i18n-allow: derived meta schema key
};

const out = {
  meta,
  typy: generated.typy, // i18n-allow: derived schema key (deny_unknown_fields)
  pary: generated.pary.map((pair) => ({ // i18n-allow: derived schema key (deny_unknown_fields)
    atakujacy: pair.atakujacy, // i18n-allow: derived schema key (deny_unknown_fields)
    cel: pair.cel,
    mnoznik: pair.mnoznik, // i18n-allow: derived schema key (deny_unknown_fields)
  })),
};

writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`WRITTEN ${outPath}: pairs=${out.pary.length}, types=${out.typy.length}`);
