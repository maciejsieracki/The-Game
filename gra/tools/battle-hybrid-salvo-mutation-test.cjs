'use strict';
/**
 * R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 (B3, obrona r2 zarzut 3): MUTACJE salwy hybryd.
 * Kazda mutacja jest stosowana na KOPII zrodla battleScene.ts w pamieci (plugin vite); plik zrodlowy NIE jest zmieniany.
 * Kazda MUSI zaczerwienic test (violations > 0 albo niezmiennik z battle-hybrid-salvo-test.cjs):
 *   M1 salwa wylaczona (hybryda zwiera sie wrecz z pelnym zapasem),
 *   M2 salwa zuzywa tylko 1 oszczep (spend=1 zamiast calej amunicji),
 *   M3 canShoot bez straznika hybrydy (strzal pojedynczy z zasiegu 1),
 *   M4 brak ciosu wrecz po salwie (done zamiast _doMeleeAttack),
 *   M5 zasieg 2 dla hybryd (galaz dystansowa zamiast zasiegu wrecz 1).
 * Uruchom z gra/: node tools/battle-hybrid-salvo-mutation-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');
// ta sama bitwa co pierwszy przypadek battle-hybrid-salvo-test.cjs (7 hybryd, zasieg 1 w danych)
const CASES_Q = ['mode=battle&seed=5&atk=Hastati:4,Wojownik germański:3&def=Wojownik tyrreński:6&max=240000'];

const MUTATIONS = [
  ['M1 salwa wylaczona', [['if (isHybridSalvo(attacker.bu) && attacker.ammoLeft > 0 && this._liveEngagers(attacker).length === 0) {', 'if (false) {']]],
  ['M2 salwa zuzywa 1 oszczep', [['}, attacker.ammoLeft);', '}, 1);']]],
  // M3/M5 w wersji POJEDYNCZEGO strażnika są równoważne (rangedBase = attackRange >= 2 już wyłącza hybrydę; zob. INFO niżej).
  // Wykrywalne są wersje ŁĄCZONE: strażnik canShoot usunięty ORAZ hybryda z rangedBase (M3) / zasięgiem 2 (M5).
  ['M3 strzal pojedynczy hybrydy (strażnik canShoot + rangedBase hybrydy)', [
    ['return ru.rangedBase && ru.ammoLeft > 0 && !isHybridSalvo(ru.bu);', 'return ru.rangedBase && ru.ammoLeft > 0;'],
    ['rangedBase: this._attackRangeFor(bu) >= 2,', 'rangedBase: this._attackRangeFor(bu) >= 2 || isHybridSalvo(bu),'],
  ]],
  ['M4 brak ciosu po salwie', [['      this._doMeleeAttack(attacker, defender, done);\n    }, attacker.ammoLeft);', '      done();\n    }, attacker.ammoLeft);']]],
  ['M5 zasieg 2 dla hybryd (strażnik canShoot usunięty)', [
    ['if (isHybridSalvo(bu)) return 1;', 'if (false) return 1;'],
    ['return ru.rangedBase && ru.ammoLeft > 0 && !isHybridSalvo(ru.bu);', 'return ru.rangedBase && ru.ammoLeft > 0;'],
  ]],
];
// INFO: pojedyncze strażniki (równoważne w obecnym kodzie; nie są wymogiem wykrycia, dokumentują redundancję).
const INFO = [
  ['M3s tylko strażnik canShoot', [['return ru.rangedBase && ru.ammoLeft > 0 && !isHybridSalvo(ru.bu);', 'return ru.rangedBase && ru.ammoLeft > 0;']]],
  ['M5s tylko zasięg 2', [['if (isHybridSalvo(bu)) return 1;', 'if (false) return 1;']]],
];

(async () => {
  const fails = [];
  const rows = [];
  const all = [...MUTATIONS.map(m => [m[0], m[1], false]), ...INFO.map(m => [m[0], m[1], true])];
  for (const [name, pairs, isInfo] of all) {
    let detected = false; let info = '';
    try {
      const res = await runProbes([CASES_Q[0]], { mut: pairs, maxMs: 260000 });
      const r = res[CASES_Q[0]] && res[CASES_Q[0]].result;
      if (!r) info = 'brak wyniku';
      else {
        const s = r.stat || {};
        const bad = ['hybEngagedNoSalvo', 'hybNonAdj', 'hybShotNoSpend', 'salvoUnfollowed', 'hybMeleeBeforeSalvoRound'].filter(k => s[k] > 0);
        const lowBound = !(s.salvos >= 1) || s.salvos !== s.hybSalvoUnits || s.hybMeleeUnits > s.hybSalvoUnits;
        const salvoBad = (s.salvoLog || []).some(e => e.dist !== 1 || e.spend !== e.ammo);
        detected = (r.violations > 0) || bad.length > 0 || lowBound || salvoBad;
        info = `violations=${r.violations} salwy=${s.salvos} hybMelee=${s.hybMeleeUnits} niezmienniki=${bad.join('|') || '-'} dolnaGranica=${lowBound} salwaZle=${salvoBad}`;
      }
    } catch (e) { info = 'blad: ' + (e && e.message ? e.message.slice(0, 200) : e); }
    if (isInfo) { rows.push(`INFO (nie wymagane) ${detected ? 'wykryta' : 'nie wykryta: rownowazna w obecnym kodzie'}  ${name}  ${info}`); continue; }
    rows.push(`${detected ? 'WYKRYTA' : 'NIE WYKRYTA'}  ${name}  ${info}`);
    if (!detected) fails.push(name);
  }
  console.log(rows.join('\n'));
  if (fails.length) { console.log('FAIL mutacje niewykryte: ' + fails.join(', ')); process.exitCode = 1; return; }
  console.log(`OK battle-hybrid-salvo-mutation-test: ${MUTATIONS.length}/${MUTATIONS.length} mutacje wykryte`);
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
