'use strict';
// R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 -- pomiar przewagi obrony w AUTO (sciezka mocy).
// Uzywa PRAWDZIWYCH funkcji z gra/src (sumRosterFieldM, sumRosterFieldMSplit, resolveAutoBattleByPower)
// przez bundel esbuild. Odtwarza effectiveDefenderM z mapFieldBattle.ts (bez muru: mnoznik terenu = 1,
// strukturalny % = parametr). Bez zmian w gra/.
const path = require('path');
const fs = require('fs');
const GRA = path.resolve(__dirname, '..', '..', '..', '..', '..', 'gra');
const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
const HERE = __dirname;

async function main() {
  const b = await esbuild.build({ entryPoints: [path.join(HERE, 'power-entry.ts')], bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', target: 'es2020' });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', b.outputFiles[0].text)(m, m.exports, require);
  const { sumRosterFieldM, sumRosterFieldMSplit, resolveAutoBattleByPower } = m.exports;
  const units = JSON.parse(fs.readFileSync(path.join(GRA, 'data', 'units.json'), 'utf8'));
  const def = name => { const d = units.find(u => u['Jednostka'] === name); if (!d) throw new Error('brak ' + name); return d; };
  const mk = comp => Object.entries(comp).flatMap(([n, c]) => Array.from({ length: c }, (_, i) => ({ typeId: n, def: def(n), id: n + i })));
  const comps = {
    'A: 6x Wojownik (wrecz)': { 'Wojownik': 6 },
    'B: mieszany 4 Wojownik + 2 Lucznik + 1 Konnica': { 'Wojownik': 4, 'Łucznik': 2, 'Konnica': 1 },
    'C: dystansowy 3 Lucznik + 3 Oszczepnik': { 'Łucznik': 3, 'Oszczepnik': 3 },
  };
  const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
  const mulberry = s => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [];
  for (const [label, comp] of Object.entries(comps)) {
    const roster = mk(comp);
    const mAtk = sumRosterFieldM(roster);
    const split = sumRosterFieldMSplit(roster);
    for (const struct of [0, 10, 20, 40]) {
      // effectiveDefenderM (mapFieldBattle.ts:244): atak + obrona*(1 + struct%); mnoznik terenu bez muru = 1
      const mDef = Math.round((split.attack + split.defense * (1 + struct / 100)) * 10) / 10;
      let atk = 0, defW = 0, tie = 0, none = 0, upsets = 0;
      for (const s of seeds) {
        const r = resolveAutoBattleByPower({ mAtk, mDef, rng: mulberry(s) });
        if (r.winner === 'attacker') atk++; else if (r.winner === 'defender') defW++; else if (r.winner === 'tie') tie++; else none++;
        if (r.upset) upsets++;
      }
      const n = seeds.length;
      out.push({ sklad: label, strukturaPct: struct, split, mAtk, mDef, ratio: +(Math.max(mAtk, mDef) / Math.min(mAtk, mDef)).toFixed(3), atkWinPct: 100 * atk / n, defWinPct: 100 * defW / n, remisPct: 100 * tie / n, upsetPct: 100 * upsets / n });
    }
  }
  console.log(JSON.stringify(out, null, 1));
  fs.writeFileSync(path.join(HERE, 'power-mirror.json'), JSON.stringify(out, null, 1));
}
main().catch(e => { console.error(e); process.exit(1); });
