// R-CLAUDE-D5-WIOSKI-NAGRODY-20261231 (poz. 154): generator wektorow nagrod z wiosek neutralnych
// (goodie huts) z URUCHOMIONEGO kodu pinu `07d2fbd72`.
//
// Wykonuje web-owe `gra/src/game/villageRewards.ts` (pickVillageReward, villageGoldAmount,
// villageTechProgress, villageUnitForEra, shouldExcludeUnitReward, findVillageRewardSpawnHex) po
// zbundlowaniu przez esbuild. Jedyna logika wyciagnieta z `gra/src/main.ts` (nieuruchamialnego w node)
// to predykat `isVillageRewardUnitMilitary` (main.ts:31764-31770) i `lookupUnitDef` (main.ts:33003):
// ich tresc jest sprawdzana po kotwicach tekstowych, zmiana pinu -> EXIT 2.
//
// Zrodlo: `git archive 07d2fbd72 gra/src gra/data` (tylko odczyt repo) rozpakowane do katalogu
// tymczasowego POZA repo, usuwanego po wygenerowaniu. Nic w `gra/` nie jest zmieniane.
//
// Uzycie (z dowolnego katalogu w repo):
//   ESBUILD=<TOOL>/node_modules/esbuild node rust-port/engine/tests/village_rewards_web_vectors/gen.mjs <out.json>
//   (<TOOL> = katalog z `npm i --prefix <TOOL> esbuild`; przykladowo esbuild@0.25.10)
//
// Konsument: ../village_rewards_web_vectors.rs (vectors.json przez include_str!).

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const outPath = process.argv[2];
if (!outPath || !process.env.ESBUILD) {
  console.error('uzycie: ESBUILD=<katalog esbuild> node gen.mjs <out.json>');
  process.exit(2);
}

// ---- pobranie pinu do katalogu tymczasowego ------------------------------------------------------
const repo = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const tmp = mkdtempSync(join(tmpdir(), 'd5-wioski-'));
try {
  execFileSync('bash', ['-c', `git -C "${repo}" archive ${PIN} gra/src gra/data | tar -x -C "${tmp}"`]);
  const srcDir = join(tmp, 'gra', 'src');
  const units = JSON.parse(readFileSync(join(tmp, 'gra', 'data', 'units.json'), 'utf8'));
  const mainTs = readFileSync(join(srcDir, 'main.ts'), 'utf8');

  // Kotwice: tresc funkcji wyciagnietych z main.ts. Brak = pin sie zmienil -> EXIT 2.
  const anchors = [
    "function isVillageRewardUnitMilitary(era: number): boolean {\n      const typeId = villageUnitForEra(era);\n      if (!typeId) return true;\n      const def = lookupUnitDef(typeId);\n      return String(def?.['Typ'] ?? '') !== 'Civilian';\n    }",
    "function lookupUnitDef(typeId: string): any {\n      const direct = (data.units as any[]).find((u: any) => u['Jednostka'] === typeId);\n      if (direct) return direct;",
  ];
  for (const a of anchors) {
    if (!mainTs.includes(a)) {
      console.error(`kotwica main.ts nieobecna w pinie ${PIN}: ${a.slice(0, 60)}...`);
      process.exit(2);
    }
  }

  // ---- bundle villageRewards.ts (esbuild) -----------------------------------------------------
  const esbuild = await import(pathToFileURL(join(process.env.ESBUILD, 'lib', 'main.js')).href);
  const entry = join(tmp, 'entry.ts');
  writeFileSync(entry, `export * from './gra/src/game/villageRewards';\n`);
  const bundle = join(tmp, 'web.mjs');
  await esbuild.build({
    entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: bundle,
    logLevel: 'error', define: { 'import.meta.env': '{}' }, absWorkingDir: tmp,
  });
  const web = await import(pathToFileURL(bundle).href);

  // ---- predykaty z main.ts (ta sama tresc) ----------------------------------------------------
  const lookupUnitDef = (typeId) => units.find((u) => u['Jednostka'] === typeId) ?? null;
  const isVillageRewardUnitMilitary = (era) => {
    const typeId = web.villageUnitForEra(era);
    if (!typeId) return true;
    const def = lookupUnitDef(typeId);
    return String(def?.['Typ'] ?? '') !== 'Civilian';
  };

  // ---- wektory --------------------------------------------------------------------------------
  const rolls = [-0.5, 0, 0.1, 0.4999999, 0.5, 0.55, 0.79999, 0.8, 0.9, 0.999999999, 1, 2];
  const pick = [];
  for (const roll of rolls) {
    pick.push({ roll, excludeUnit: false, kind: web.pickVillageReward(roll, { excludeUnit: false }) });
    pick.push({ roll, excludeUnit: true, kind: web.pickVillageReward(roll, { excludeUnit: true }) });
  }

  const gold = [];
  for (const era of [0, 1, 2, 3, 4]) {
    for (const rand of [0, 0.5, 0.999999]) {
      gold.push({ era, rand, amount: web.villageGoldAmount(era, () => rand) });
    }
  }

  const tech = [0, 1, 2, 3, 4].map((era) => ({ era, progress: web.villageTechProgress(era) }));

  const unitForEra = [0, 1, 2, 3, 4, 2.7].map((era) => ({ era, typeId: web.villageUnitForEra(era) }));

  // Jednostka-nagroda dla ery: typ wojskowy i dane z units.json (Epoka, Kultura, Typ) do porownania w Rust.
  const military = [1, 2].map((era) => {
    const typeId = web.villageUnitForEra(era);
    const def = lookupUnitDef(typeId);
    return {
      era,
      typeId,
      unitEpoka: def['Epoka'],
      unitKultura: def['Kultura'] ?? null,
      unitTyp: def['Typ'],
      militaryFlag: isVillageRewardUnitMilitary(era),
    };
  });

  // Pelna tabela prawdy shouldExcludeUnitReward: 2 (hasSpawnHex) x 3 (owner spawnu: null, 0, 1)
  // x 2 (playerOwnerId 0/1) x 2 (rewardUnitIsMilitary) = 24 wiersze.
  const excludeTable = [];
  for (const hasSpawnHex of [false, true])
    for (const spawnHexOwnerId of [null, 0, 1])
      for (const playerOwnerId of [0, 1])
        for (const rewardUnitIsMilitary of [false, true]) {
          const args = { hasSpawnHex, spawnHexOwnerId, playerOwnerId, rewardUnitIsMilitary };
          excludeTable.push({ ...args, exclude: web.shouldExcludeUnitReward(args) });
        }

  // findVillageRewardSpawnHex: scenariusze na siatce (wynik z kodu pinu, bez ręcznej tabeli).
  const passAll = () => true;
  const hut = { hutQ: 3, hutR: 3 };
  const spawnCases = [
    { name: 'ring1-tie-break-q-r', input: { ...hut, ownerId: 0, units: [], cities: [], isPassable: passAll } },
    {
      name: 'explored-preferred-in-ring',
      input: { ...hut, ownerId: 0, units: [], cities: [], isPassable: passAll, exploredHexes: new Set(['4,3', '2,4']) },
    },
    {
      name: 'ring1-impassable-goes-to-ring2',
      input: { ...hut, ownerId: 0, units: [], cities: [], isPassable: (q, r) => !(Math.abs(q - 3) <= 1 && Math.abs(r - 3) <= 1 && !(q === 3 && r === 3)) },
    },
    {
      name: 'occupied-skipped-garnizon-ignored',
      input: {
        ...hut, ownerId: 0, cities: [], isPassable: passAll,
        units: [
          { ownerId: 1, q: 2, r: 3, inGarnizon: false },
          { ownerId: 0, q: 3, r: 2, inGarnizon: true },
        ],
      },
    },
    {
      name: 'stack-limit-own-units-block-hex',
      input: {
        ...hut, ownerId: 0, cities: [], isPassable: passAll, stackLimit: 1,
        units: [{ ownerId: 0, q: 2, r: 3, inGarnizon: false }],
      },
    },
    {
      name: 'nothing-free-within-radius',
      input: { ...hut, ownerId: 0, units: [], cities: [], isPassable: () => false },
    },
  ];
  const spawn = spawnCases.map(({ name, input }) => {
    const res = web.findVillageRewardSpawnHex(input);
    return { name, result: res ?? null };
  });

  const out = {
    pin: PIN,
    generator: 'tests/village_rewards_web_vectors/gen.mjs',
    sources: {
      villageRewards: 'gra/src/game/villageRewards.ts',
      isVillageRewardUnitMilitary: 'gra/src/main.ts:31764-31770',
      lookupUnitDef: 'gra/src/main.ts:33003',
      checkVillageRewardAt: 'gra/src/main.ts:31794-31993',
    },
    constants: {
      weightGold: web.VILLAGE_REWARD_WEIGHT_GOLD,
      weightTech: web.VILLAGE_REWARD_WEIGHT_TECH,
      weightUnit: web.VILLAGE_REWARD_WEIGHT_UNIT,
      goldBaseMin: web.VILLAGE_GOLD_BASE_MIN,
      goldBaseMax: web.VILLAGE_GOLD_BASE_MAX,
      goldEraMult: web.VILLAGE_GOLD_ERA_MULT,
      techScienceBase: web.VILLAGE_TECH_SCIENCE_BASE,
      techEraMult: web.VILLAGE_TECH_ERA_MULT,
      spawnMaxRadius: web.VILLAGE_REWARD_SPAWN_MAX_RADIUS,
      unitByEra: web.VILLAGE_UNIT_BY_ERA,
    },
    pick,
    gold,
    tech,
    unitForEra,
    military,
    excludeTable,
    spawn,
  };
  writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
  console.error(`zapisano ${outPath}: pick=${pick.length} gold=${gold.length} exclude=${excludeTable.length} spawn=${spawn.length}`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
