// Generator of `data/derived/storage-caps.json` (R-CLAUDE-P3-DANE-PIN), web pin 07d2fbd72.
// Replaces the storage part of `gen-round4.mjs` (pin edb8fb56), whose flat bonus key no longer exists.
// Literal copy of web logic: economy-upkeep.ts magazynEraMultiplier, ownerResourceCapacityPerType,
// ownerStorageParamsForEra (bonus per warehouse = base x percent x era multiplier).
// Usage (from anywhere inside the repo): node gen_storage_caps.mjs [--check]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const PIN = '07d2fbd72';
const here = new URL('.', import.meta.url);
const out = new URL('../../data/derived/storage-caps.json', here);
const econ = JSON.parse(execFileSync('git', ['show', `${PIN}:gra/data/econ-params.json`], {
  cwd: here, encoding: 'utf8', maxBuffer: 1 << 26,
}));

function magazynEraMultiplier(era) {
  const e = Number.isFinite(era) && era > 1 ? era : 1;
  return Math.pow(2, e - 1);
}
function globalRow(key, diff) {
  const v = econ.globalne?.[key]?.[diff];
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`missing ${key}.${diff} at ${PIN}`);
  return v;
}

const previous = JSON.parse(fs.readFileSync(out, 'utf8'));
const levels = previous.osie.poziom_trudnosci;
const rows = [1, 2, 3].map((era) => {
  const mult = magazynEraMultiplier(era);
  return {
    epoka_ordynal: era,
    mnoznik_ery: mult,
    wartosci: levels.map((diff) => {
      const base = globalRow('magazyn_baza_surowce', diff);
      const pct = globalRow('magazyn_bonus_surowce_proc_na_budynek', diff);
      return {
        poziom_trudnosci: diff,
        surowce_baza_epoki: base * mult,
        surowce_bonus_na_magazyn_epoki: Math.round(base * pct * mult),
        zywnosc_baza: globalRow('magazyn_baza_zywnosc', diff),
        zywnosc_mnoznik_spichlerz: globalRow('magazyn_mnoznik_spichlerz', diff),
      };
    }),
  };
});
const table = {
  meta: {
    ...previous.meta,
    regula_weba: 'economy-upkeep.ts magazynEraMultiplier, ownerResourceCapacityPerType, ownerStorageParamsForEra, readNum',
    pin_web: PIN,
    wygenerowano: 'R-CLAUDE-P3-DANE-PIN, generator: engine/tests/p3_storage_caps/gen_storage_caps.mjs',
    uwaga: 'cap = surowce_baza_epoki + surowce_bonus_na_magazyn_epoki x warehouse count (the count is an input, not part of the table).',
  },
  osie: previous.osie,
  wiersze: rows,
};
const text = JSON.stringify(table, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(out, 'utf8') !== text) {
    console.error('storage-caps.json differs from the pin');
    process.exit(1);
  }
  console.log('storage-caps.json matches the pin');
} else {
  fs.writeFileSync(out, text);
}
