'use strict';
/**
 * R-WEB-BATTLE-SIEGE-MACHINES-AND-WALLS-RULES-Q1 (K6): plik mutacyjny do battle-siege-machines-walls-test.cjs.
 * Kazda mutacja zmienia JEDEN marker w KOPII battleScene.ts (w pamieci, plik nietkniety) i musi byc wykryta
 * przez odpowiadajacy scenariusz sc=siege-*. Mutacja niewykryta = FAIL.
 * Uruchom z gra/: node tools/battle-siege-machines-walls-mutation-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const MUTANTS = [
  {
    name: 'M1-machina-bije-jednostke',
    from: "if (attacker.side === 'atk' && isSiegeUnit(attacker.bu)) { done(); return; } // /*SIEGE_NO_UNIT_STRIKE*/",
    to: '// mutant: machina bije jednostke',
    queries: ['sc=siege-cata-no-unit-strike', 'sc=siege-ram-no-unit-strike'],
    detect: r => r['sc=siege-cata-no-unit-strike'].result.dmgToUnit !== 0 || r['sc=siege-ram-no-unit-strike'].result.dmgToUnit !== 0,
  },
  {
    name: 'M1-machina-wiazana',
    from: 'if (isSiegeUnit(x.bu) || isSiegeUnit(y.bu)) return; // /*SIEGE_MACHINE_EXEMPT_LINK*/',
    to: '// mutant: machina wiazana',
    queries: ['sc=siege-machine-first-blow&kind=FxCatapult'],
    detect: r => r['sc=siege-machine-first-blow&kind=FxCatapult'].result.aEng !== 0,
  },
  {
    name: 'M1-katapulta-przezywa-cios',
    from: 'if (!ranged && this._isCatapult(defender.bu)) defender.bu.hp = 0; // /*CATA_MELEE_ONE_BLOW*/',
    to: 'if (false) defender.bu.hp = 0; // mutant: katapulta przezywa cios',
    queries: ['sc=siege-machine-first-blow&kind=FxCatapult'],
    detect: r => r['sc=siege-machine-first-blow&kind=FxCatapult'].result.dead === false,
  },
  {
    name: 'M1-taran-ginie-od-ciosu',
    from: 'if (defender.bu.hp <= 0) defender.bu.hp = 1; // /*RAM_TOWER_SURVIVE_FIRST_BLOW*/',
    to: '// mutant: taran ginie od ciosu',
    queries: ['sc=siege-machine-first-blow&kind=FxRam&hp=1'],
    detect: r => r['sc=siege-machine-first-blow&kind=FxRam&hp=1'].result.dead === true,
  },
  {
    name: 'M1-machina-kontratakuje',
    from: "if (defender.side === 'atk' && isSiegeUnit(defender.bu)) return false; // /*SIEGE_NO_COUNTER*/",
    to: '// mutant: machina kontratakuje',
    queries: ['sc=siege-ram-no-unit-strike'],
    detect: r => r['sc=siege-ram-no-unit-strike'].result.dmgToUnit !== 0,
  },
  {
    name: 'M2-lucznik-wiazany-bez-wroga-na-murze',
    from: 'if (this._wallArcherLinkBlocked(x, y)) return; // /*WALL_ARCHER_EXEMPT_LINK*/',
    to: '// mutant: lucznik wiazany',
    queries: ['sc=siege-wall-archer-not-locked'],
    detect: r => r['sc=siege-wall-archer-not-locked'].result.wEng !== 0,
  },
  {
    name: 'M2-brama-nie-odblokowuje',
    from: 'if (this.gateOpen === true || (this.towerAtWallRows?.size ?? 0) > 0) return false; // /*GATE_TOWER_UNLOCK*/',
    to: '// mutant: brama i wieza nie odblokowuja',
    queries: ['sc=siege-land-wall-hold-then-gate'],
    detect: r => r['sc=siege-land-wall-hold-then-gate'].result.attemptsAfterGate === 0,
  },
  {
    name: 'P1-obronca-zuzywa-pociski',
    from: "const wallDefenderAmmo = attacker.side === 'def' && this.siegeWallCol >= 0; // /*P1_WALL_DEFENDER_UNLIMITED_AMMO*/",
    to: 'const wallDefenderAmmo = false; // mutant',
    queries: ['sc=siege-def-ammo-walls'],
    detect: r => r['sc=siege-def-ammo-walls'].result.ammoAfterTwoShots !== 3,
  },
  {
    name: 'P1-atakujacy-nieskonczone-pociski',
    from: "const wallDefenderAmmo = attacker.side === 'def' && this.siegeWallCol >= 0; // /*P1_WALL_DEFENDER_UNLIMITED_AMMO*/",
    to: 'const wallDefenderAmmo = this.siegeWallCol >= 0; // mutant: atakujacy bez limitu',
    queries: ['sc=siege-atk-ammo-wall'],
    detect: r => r['sc=siege-atk-ammo-wall'].result.ammoAfterTwoShots !== 1,
  },
];

(async () => {
  const fails = [];
  const survivors = [];
  for (const m of MUTANTS) {
    const results = await runProbes(m.queries, { mut: [[m.from, m.to]], maxMs: 120000 });
    const bad = m.queries.filter(q => !results[q] || !results[q].result);
    if (bad.length) { fails.push(`${m.name}: brak wyniku sondy (${bad.join(', ')})`); continue; }
    const detected = m.detect(results);
    console.log(`MUTACJA ${m.name}: ${detected ? 'WYKRYTA' : 'NIEWYKRYTA'}`);
    if (!detected) survivors.push(m.name);
  }
  if (survivors.length) fails.push('mutacje niewykryte: ' + survivors.join(', '));
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exitCode = 1; return; }
  console.log(`OK battle-siege-machines-walls-mutation-test (${MUTANTS.length}/${MUTANTS.length} wykrytych)`);
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
