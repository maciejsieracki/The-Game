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

  // Kotwice galezi nagrod bez wektora (luki G1-G10 z naglowka village_rewards_web_vectors.rs).
  // Kazda kotwica: tekst jednolinijkowy, UNIKALNY w pliku, w podanej linii pinu. Brak / inna linia -> EXIT 2.
  // Kotwica pilnuje tylko dryfu pinu; NIE sprawdza zachowania galezi (main.ts nie jest uruchamialny w node).
  const villageRewardsTs = readFileSync(join(srcDir, 'game', 'villageRewards.ts'), 'utf8');
  const webAnchors = [
    { id: 'G1', file: 'gra/src/main.ts', line: 31862, text: "grantGold('brak aktywnych badań, w zamian');" },
    { id: 'G2', file: 'gra/src/main.ts', line: 31917, text: "grantGold('brak miejsca/jednostki, w zamian');" },
    { id: 'G3', file: 'gra/src/main.ts', line: 31804, text: 'const isPlayer = ownerId === 0;' },
    { id: 'G4', file: 'gra/src/main.ts', line: 31643, text: 'if (u.ownerId === humanOwnerId) hutCollected = checkVillageRewardsAlongPath(result.movePath);' },
    { id: 'G5', file: 'gra/src/main.ts', line: 42537, text: 'checkVillageRewardsAlongPath(path, u.ownerId);' },
    { id: 'G6', file: 'gra/src/main.ts', line: 43693, text: 'if (checkVillageRewardAt(u.q, u.r)) scoutHutCollected = true;' },
    { id: 'G7', file: 'gra/src/main.ts', line: 43644, text: 'endTurnAnimHutCollected = checkVillageRewardsAlongPath(anim.pathHexes);' },
    { id: 'G8', file: 'gra/src/main.ts', line: 44148, text: 'if (isMe(u.ownerId)) hutCollected = checkVillageRewardAt(destQ, destR);' },
    { id: 'G9', file: 'gra/src/main.ts', line: 44139, text: 'if (isMe(u.ownerId)) hutCollected = checkVillageRewardsAlongPath(pathHexes);' },
    { id: 'G10', file: 'gra/src/game/villageRewards.ts', line: 200, text: 'if (!canUnitOccupyCityHex(input.ownerId, nq, nr, input.cities)) continue;' },
  ];
  const sourceOf = { 'gra/src/main.ts': mainTs, 'gra/src/game/villageRewards.ts': villageRewardsTs };
  for (const a of webAnchors) {
    const src = sourceOf[a.file];
    const first = src.indexOf(a.text);
    if (first < 0 || src.lastIndexOf(a.text) !== first) {
      console.error(`${a.id}: kotwica nieobecna lub nieunikalna w ${a.file} (pin ${PIN}): ${a.text}`);
      process.exit(2);
    }
    const lineNo = src.slice(0, first).split('\n').length;
    if (lineNo !== a.line) {
      console.error(`${a.id}: ${a.file} linia ${lineNo}, oczekiwano ${a.line} (pin ${PIN})`);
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

  // findVillageRewardSpawnHex: scenariusze na siatce. Wejscia sa ZAPISYWANE w JSON (input), zeby test
  // Rust mogl sprawdzic reguly niezaleznie od wyniku web. Nieprzejezdnosc jest lista heksow
  // (impassable), a odkrycie lista kluczy "q,r" (exploredHexes), bo funkcje nie da sie zapisac w JSON.
  const hutQ = 3;
  const hutR = 3;
  const ring1 = [[4, 3], [4, 2], [3, 2], [2, 3], [2, 4], [3, 4]].map(([q, r]) => [q, r]);
  const within2 = [];
  for (let dq = -2; dq <= 2; dq++)
    for (let dr = -2; dr <= 2; dr++) {
      const dist = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
      if (dist >= 1 && dist <= 2) within2.push([hutQ + dq, hutR + dr]);
    }
  const spawnCases = [
    { name: 'ring1-tie-break-q-r', input: { ownerId: 0, units: [], impassable: [] } },
    { name: 'explored-preferred-in-ring', input: { ownerId: 0, units: [], impassable: [], exploredHexes: ['4,3', '2,4'] } },
    { name: 'ring1-impassable-goes-to-ring2', input: { ownerId: 0, units: [], impassable: ring1 } },
    {
      // wrogi nie-garnizonowy na (2,3) blokuje; wlasny garnizon na (2,4) NIE blokuje
      name: 'occupied-skipped-garnizon-ignored',
      input: {
        ownerId: 0, impassable: [],
        units: [
          { ownerId: 1, q: 2, r: 3, inGarnizon: false },
          { ownerId: 0, q: 2, r: 4, inGarnizon: true },
        ],
      },
    },
    {
      // wlasny garnizon na (2,3) nie blokuje zajetoscia, ale stackLimit 1 liczy go i odrzuca heks
      name: 'stack-limit-counts-garnizon',
      input: {
        ownerId: 0, impassable: [], stackLimit: 1,
        units: [{ ownerId: 0, q: 2, r: 3, inGarnizon: true }],
      },
    },
    { name: 'nothing-free-within-radius', input: { ownerId: 0, units: [], impassable: within2 } },
  ];
  const spawn = spawnCases.map(({ name, input }) => {
    const impassableSet = new Set(input.impassable.map(([q, r]) => `${q},${r}`));
    const web_input = {
      hutQ,
      hutR,
      ownerId: input.ownerId,
      units: input.units,
      cities: [],
      isPassable: (q, r) => !impassableSet.has(`${q},${r}`),
      ...(input.exploredHexes ? { exploredHexes: new Set(input.exploredHexes) } : {}),
      ...(input.stackLimit !== undefined ? { stackLimit: input.stackLimit } : {}),
    };
    const res = web.findVillageRewardSpawnHex(web_input);
    return {
      name,
      input: {
        hutQ,
        hutR,
        ownerId: input.ownerId,
        units: input.units,
        impassable: input.impassable,
        exploredHexes: input.exploredHexes ?? [],
        ...(input.stackLimit !== undefined ? { stackLimit: input.stackLimit } : {}),
      },
      result: res ?? null,
    };
  });

  const out = {
    pin: PIN,
    generator: 'tests/village_rewards_web_vectors/gen.mjs',
    anchors: webAnchors,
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
