'use strict';

/**

 * manpower-test.cjs — testy modelu ludność / Manpower (epoka × ludki).

 * Run: node tools/manpower-test.cjs  (from gra/)

 */



const fs = require('fs');

const path = require('path');

const esbuild = require('esbuild');



const ENTRY = path.join(__dirname, '.manpower-entry.ts');

const BUNDLE = path.join(__dirname, '.manpower-bundle.cjs');



fs.writeFileSync(ENTRY, `

import {

  cityManpowerSnapshot,

  unitManpowerCost,

  unitManpowerCostForType,

  isScoutTypeId,

  SCOUT_TYPE_ID,

  cityLudnoscAbsolutna,

  cityManpowerMax,

  spendManpower,

  formatPopulationAbs,

  tryDeductUnitSpawnCosts,

  canAffordUnitManpower,

  tryDeductUnitSpawnCostsEmpire,

  canAffordUnitManpowerEmpire,

  empireManpowerCurrent,

  tickManpowerRegen,

  manpowerRegenGain,

  loadManpowerRegenParams,

  civManpowerRegenMult,

  civManpowerMaxMult,

  civManpowerMults,
  civManpowerMatrixMults,

  empirePoborTotals,

  deductManpowerFromEmpire,

  refundManpowerToEmpire,

  tickManpowerUnitReplenishment,

  loadManpowerReplenishParams,

  manpowerHealCapForTurn,

  manpowerCostForHeal,

  maxAffordableManpowerHeal,

  isUnitInBesiegedLocation,

  replenishmentUnitSortKey,

} from '../src/game/manpower';

import {

  advanceRecruitmentGated,

} from '../src/game/production';



module.exports = {

  cityManpowerSnapshot,

  unitManpowerCost,

  unitManpowerCostForType,

  isScoutTypeId,

  SCOUT_TYPE_ID,

  cityLudnoscAbsolutna,

  cityManpowerMax,

  spendManpower,

  formatPopulationAbs,

  tryDeductUnitSpawnCosts,

  canAffordUnitManpower,

  tryDeductUnitSpawnCostsEmpire,

  canAffordUnitManpowerEmpire,

  empireManpowerCurrent,

  tickManpowerRegen,

  manpowerRegenGain,

  civManpowerRegenMult,

  civManpowerMaxMult,

  civManpowerMults,
  civManpowerMatrixMults,

  empirePoborTotals,

  deductManpowerFromEmpire,

  refundManpowerToEmpire,

  tickManpowerUnitReplenishment,

  loadManpowerReplenishParams,

  manpowerHealCapForTurn,

  manpowerCostForHeal,

  maxAffordableManpowerHeal,

  isUnitInBesiegedLocation,

  replenishmentUnitSortKey,

  advanceRecruitmentGated,

};

`, 'utf8');



esbuild.buildSync({

  entryPoints: [ENTRY],

  bundle: true,

  platform: 'node',

  format: 'cjs',

  outfile: BUNDLE,

  logLevel: 'silent',

});



const mp = require(BUNDLE);



let pass = 0;

let fail = 0;



function ok(cond, msg) {

  if (cond) { pass++; return; }

  fail++;

  console.error('FAIL:', msg);

}



const city10 = { population: 10, manpower: undefined };



// Epoka 1: 10 ludków

ok(mp.cityLudnoscAbsolutna(10, 1) === 100_000, 'ep1 ludnosc 100k');

ok(mp.cityManpowerMax(10, 1) === 10_000, 'ep1 manpower max 10k');

ok(mp.unitManpowerCost(1) === 1000, 'ep1 koszt jednostki 1000 (R-MANPOWER-EPOKA1-500-VS-1000=A, cofniecie testu z 2026-08-03)');



const s1 = mp.cityManpowerSnapshot(city10, 1);

ok(s1.ludnoscAbsolutna === 100_000 && s1.manpowerMax === 10_000, 'snapshot ep1');

ok(s1.werbMaxPrzyPelnejPuli === 10, '10 jednostek przy pelnej puli ep1 (koszt 1000 = 1 jednostka / ludek)');



// Epoka 10

ok(mp.cityLudnoscAbsolutna(10, 10) === 48_000_000, 'ep10 ludnosc 48M');

ok(mp.unitManpowerCost(10) === 480_000, 'ep10 koszt jednostki 480k');



// Koszt jednostki: wszystkie epoki = pełny slot manpower (R-MANPOWER-EPOKA1-500-VS-1000=A)

ok(mp.unitManpowerCost(3) === 4000, 'ep3 jednostka 4000 (= manpowerNaLudka)');



// spend

const after = mp.spendManpower({ population: 10, manpower: 10_000 }, 1);

ok(after === 9_000, 'spend 1000 z 10k');



const block = mp.tryDeductUnitSpawnCosts({ population: 10, manpower: 50 }, 1);

ok(!block.ok && block.reason === 'brak_manpower', 'blokada przy 50 MP');



const okDed = mp.tryDeductUnitSpawnCosts({ population: 10, manpower: 10_000 }, 1, 1);

ok(okDed.ok && okDed.manpower === 9_000 && okDed.population === 9, 'deduct pop+mp gdy popCost=1');



// H-fix (Maciej 2026-07-21): rekrutacja z popCost=0 (miasto-params.json jednostka_koszt_ludnosci=0)

// NIE zabiera populacji miasta — jedynym kosztem werbu jest pula Manpower.

const okDed0 = mp.tryDeductUnitSpawnCosts({ population: 10, manpower: 10_000 }, 1, 0);

ok(okDed0.ok && okDed0.manpower === 9_000 && okDed0.population === 10, 'popCost=0: populacja bez zmian, manpower -1000');



ok(mp.formatPopulationAbs(1_200_000).includes('mln'), 'format mln');



ok(mp.manpowerRegenGain(10, 1, { regenProcMaxPerTurn: 2, blockWhenBesieged: true }) === 200, 'regen 2% max');

const afterRegen = mp.tickManpowerRegen({ population: 10, manpower: 0, oblegane: false }, 1, { regenProcMaxPerTurn: 2, blockWhenBesieged: true });

ok(afterRegen === 200, 'tick 0→200');

const siegeBlock = mp.tickManpowerRegen({ population: 10, manpower: 200, oblegane: true }, 1, { regenProcMaxPerTurn: 2, blockWhenBesieged: true });

ok(siegeBlock === 200, 'oblezenie blokuje regen');



ok(mp.civManpowerRegenMult([]) === 1, 'legacy helper empty input remains neutral');

// Former Rome/Greek legacy values are poison inputs only. The current owner path
// goes through civManpowerMatrixMults, whose compatibility fallback is ignored.
const legacyRomeFallback = mp.civManpowerMults([
  { typ: 'mnoznik_manpower_max', wartosc: 2.0 },
  { typ: 'bonus_pobor_regen', wartosc: 1.0 },
]);
const romanMatrixMults = mp.civManpowerMatrixMults('rzymianie', undefined, legacyRomeFallback);
ok(romanMatrixMults.regenMult === 1.35 && romanMatrixMults.maxMult === 1 && romanMatrixMults.costMult === 1,
  'Roman canonical matrix regeneration overrides poisoned legacy helper values');
const greekLegacyFallback = mp.civManpowerMults([
  { typ: 'bonus_pobor_regen', wartosc: 1.0 },
  { typ: 'mnoznik_manpower_max', wartosc: 2.0 },
]);
const greekMatrixMults = mp.civManpowerMatrixMults('grecy', undefined, greekLegacyFallback);
ok(greekMatrixMults.regenMult === 0.85 && greekMatrixMults.maxMult === 1 && greekMatrixMults.costMult === 1,
  'Greek canonical matrix values override poisoned legacy helper values');
ok(mp.manpowerRegenGain(10, 1, { regenProcMaxPerTurn: 2, blockWhenBesieged: true },
  romanMatrixMults.regenMult, romanMatrixMults.maxMult) === 270,
  'Roman canonical matrix regeneration reaches the actual bounded manpower calculation');
const romanSnap = mp.cityManpowerSnapshot(city10, 1, romanMatrixMults.regenMult, romanMatrixMults.maxMult);
ok(romanSnap.manpowerMax === 10_000 && romanSnap.kosztJednostki === 1000 && romanSnap.regenPerTurn === 270,
  'Roman canonical matrix snapshot does not inherit obsolete max/cost legacy bonuses');

// Exact civ-matrix manpower fields use fixture overrides, never production data mutation.
const matrixFixture = mp.civManpowerMatrixMults(undefined, {
  mp_regen_proc: 0.25,
  mp_max_proc: 0.5,
  mp_koszt_jednostki_proc: -0.25,
});
ok(matrixFixture.regenMult === 1.25, 'matrix mp_regen_proc exact multiplier');
ok(matrixFixture.maxMult === 1.5, 'matrix mp_max_proc exact multiplier');
ok(matrixFixture.costMult === 0.75, 'matrix mp_koszt_jednostki_proc exact multiplier');
ok(mp.cityManpowerMax(10, 1, matrixFixture.maxMult) === 15_000, 'matrix max reaches live city state');
ok(mp.manpowerRegenGain(10, 1, { regenProcMaxPerTurn: 2, blockWhenBesieged: true }, matrixFixture.regenMult, matrixFixture.maxMult) === 375, 'matrix regen reaches live city tick');
ok(mp.unitManpowerCostForType('Wojownik', 1, matrixFixture.maxMult, matrixFixture.costMult) === 750, 'matrix cost is independent from max');
const matrixDeduct = mp.tryDeductUnitSpawnCosts(
  { population: 10, manpower: 15_000 },
  1,
  0,
  matrixFixture.maxMult,
  'Wojownik',
  matrixFixture.costMult,
);
ok(matrixDeduct.ok && matrixDeduct.manpower === 14_250, 'matrix cost gates live recruitment deduction');
const zeroBoundary = mp.civManpowerMatrixMults(undefined, {
  mp_regen_proc: -1,
  mp_max_proc: -1,
  mp_koszt_jednostki_proc: -1,
});
ok(zeroBoundary.regenMult === 0 && zeroBoundary.maxMult === 0 && zeroBoundary.costMult === 0, 'matrix -100% is a real zero boundary');
ok(mp.cityManpowerMax(10, 1, zeroBoundary.maxMult) === 0, 'zero max boundary has no placeholder floor');

// #47: teoretyczne maksimum werbu zależy od maksimum miasta, nie od aktualnie
// pustej lub częściowo zajętej puli. Mnożniki testowe są jawne.
const fullPoolCases = [
  { label: 'ep4', epoka: 4, population: 10, available: 4200, maxMult: 1.2, costMult: 0.9, expected: 13 },
  { label: 'ep7', epoka: 7, population: 8, available: 1700, maxMult: 0.75, costMult: 1.25, expected: 4 },
  { label: 'ep7 po zmianie właściciela', epoka: 7, population: 10, available: 4200, maxMult: 0.75, costMult: 1.25, expected: 6 },
];
for (const c of fullPoolCases) {
  const empty = mp.cityManpowerSnapshot({ population: c.population, manpower: 0 }, c.epoka, 1, c.maxMult, c.costMult);
  const partial = mp.cityManpowerSnapshot({ population: c.population, manpower: c.available }, c.epoka, 1, c.maxMult, c.costMult);
  const full = mp.cityManpowerSnapshot({ population: c.population, manpower: undefined }, c.epoka, 1, c.maxMult, c.costMult);
  ok(empty.manpowerBiezacy === 0 && empty.werbMaxPrzyPelnejPuli === c.expected, `${c.label}: pusta pula zachowuje maksimum ${c.expected}`);
  ok(partial.manpowerBiezacy === c.available && partial.werbMaxPrzyPelnejPuli === c.expected, `${c.label}: częściowa pula ${c.available} nie zmienia maksimum ${c.expected}`);
  ok(full.manpowerBiezacy === full.manpowerMax && full.werbMaxPrzyPelnejPuli === c.expected, `${c.label}: pełna pula daje maksimum ${c.expected}`);
  ok(!mp.canAffordUnitManpower({ population: c.population, manpower: 0 }, c.epoka, c.maxMult, 'Wojownik', c.costMult), `${c.label}: dostępność nadal odmawia przy braku MP`);
}

// Live queued recruitment must receive the owner matrix max/cost multipliers.
const queuedUnit = { kind: 'jednostka', id: 'Wojownik', nazwa: 'Wojownik', koszt: 1 };
const queuedProd = { kolejka: [], postep: 0, rekrutacja: [queuedUnit] };
const queuedPaid = mp.advanceRecruitmentGated(
  queuedProd,
  { population: 10, manpower: 15_000 },
  1,
  1,
  true,
  matrixFixture.maxMult,
  matrixFixture.costMult,
);
ok(queuedPaid.completed.length === 1 && queuedPaid.manpower === 15_000, 'queued paid completion preserves matrix-scaled manpower cap');
const queuedGated = mp.advanceRecruitmentGated(
  queuedProd,
  { population: 10, manpower: 15_000 },
  1,
  1,
  false,
  matrixFixture.maxMult,
  matrixFixture.costMult,
);
ok(queuedGated.completed.length === 1 && queuedGated.manpower === 14_250, 'queued gated completion uses independent matrix manpower cost');

// Live AI affordability must pass max and cost independently; otherwise the
// helper defaults costMult to maxMult and can reject an affordable purchase.
const aiAffordCities = [{ ownerId: 0, population: 10, manpower: 1000 }];
ok(
  !mp.canAffordUnitManpowerEmpire(
    aiAffordCities, 0, aiAffordCities[0], 1, 1, matrixFixture.maxMult, 'Wojownik',
  ),
  'AI afford gate rejects the overcharged omitted-cost fixture',
);
ok(
  mp.canAffordUnitManpowerEmpire(
    aiAffordCities, 0, aiAffordCities[0], 1, 1, matrixFixture.maxMult, 'Wojownik', matrixFixture.costMult,
  ),
  'AI afford gate accepts independent matrix max/cost fixture',
);

// Owner-wide over-limit blocks positive MP spends but cannot suppress a free Scout.
const overLimitFixtureCities = [{ id: 'over', ownerId: 7, population: 10, manpower: 0 }];
const overLimitFixture = {
  maximum: 1000, available: 0, occupiedLiving: 1200, reservedOrders: 0,
  availableRoom: 0, availableOverLimit: 0, occupiedOverLimit: 200, overLimit: 200,
};
ok(
  mp.canAffordUnitManpowerEmpire(overLimitFixtureCities, 7, overLimitFixtureCities[0], 1, 0, 1, 'Zwiadowca', 1, overLimitFixture),
  'over-limit empire affordability still accepts zero-MP Scout',
);
ok(
  !mp.canAffordUnitManpowerEmpire(overLimitFixtureCities, 7, overLimitFixtureCities[0], 1, 0, 1, 'Wojownik', 1, overLimitFixture),
  'over-limit empire affordability still blocks positive-MP unit',
);
const overLimitScout = mp.tryDeductUnitSpawnCostsEmpire(
  overLimitFixtureCities, 'over', 7, 1, 0, 1, 'Zwiadowca', 1, overLimitFixture,
);
ok(overLimitScout.ok && overLimitScout.kosztManpower === 0 && overLimitFixtureCities[0].manpower === 0,
  'over-limit Scout deduction succeeds without changing manpower');
const overLimitWarrior = mp.tryDeductUnitSpawnCostsEmpire(
  overLimitFixtureCities, 'over', 7, 1, 0, 1, 'Wojownik', 1, overLimitFixture,
);
ok(!overLimitWarrior.ok && overLimitFixtureCities[0].manpower === 0,
  'over-limit paid-cost unit deduction remains blocked without changing manpower');



const cities = [

  { ownerId: 0, population: 10, manpower: 8000 },

  { ownerId: 0, population: 5, manpower: 4000 },

];

const emp = mp.empirePoborTotals(cities, 0, 1);

ok(emp.ludnoscAbsolutna === 150_000, 'empire ludnosc 150k');

ok(emp.rekruci === 12_000, 'empire rekruci 12k');

ok(emp.poborRaw === 162_000, 'pobor raw sum');



const cityRecruit = { population: 10, manpower: 10_000 };

ok(mp.spendManpower(cityRecruit, 1) === 9_000, 'enqueue rekrutacji: spendManpower od razu (ep1 koszt 1000)');

// Zwiadowca (Scout): 0 MP przy rekrutacji
ok(mp.isScoutTypeId('Zwiadowca'), 'scout typeId rozpoznany');
ok(mp.unitManpowerCostForType('Zwiadowca', 1) === 0, 'zwiadowca koszt MP 0 ep1');
ok(mp.unitManpowerCostForType('Zwiadowca', 1, 2) === 0, 'zwiadowca koszt MP 0 ep1 roman');
ok(mp.unitManpowerCostForType('Wojownik', 1) === 1000, 'wojownik koszt MP ep1 = 1000');
const scoutDed = mp.tryDeductUnitSpawnCosts({ population: 10, manpower: 50 }, 1, 0, 1, 'Zwiadowca');
ok(scoutDed.ok && scoutDed.kosztManpower === 0 && scoutDed.manpower === 50, 'zwiadowca: brak MP nawet przy pustej puli');
const scoutDed2 = mp.tryDeductUnitSpawnCosts({ population: 10, manpower: 10_000 }, 1, 0, 1, 'Zwiadowca');
ok(scoutDed2.ok && scoutDed2.manpower === 10_000, 'zwiadowca: pula MP bez zmian po rekrutacji');

// Werb imperium: suma pul miast, pobór z innego miasta gdy lokalna pula za mała
const empCities = [
  { id: 'a', ownerId: 0, population: 5, manpower: 200 },
  { id: 'b', ownerId: 0, population: 5, manpower: 1200 },
];
ok(mp.empireManpowerCurrent(empCities, 0, 1) === 1400, 'empireManpowerCurrent suma');
const athens = empCities[0];
const sparta = empCities[1];
ok(
  mp.canAffordUnitManpowerEmpire(empCities, 0, athens, 1, 1, 1, 'Wojownik'),
  'empire afford: Ateny z MP Sparty',
);
ok(
  !mp.canAffordUnitManpower(athens, 1, 1, 'Wojownik'),
  'per-city afford: Ateny same nie starcza',
);
const empDed = mp.tryDeductUnitSpawnCostsEmpire(empCities, 'a', 0, 1, 0, 1, 'Wojownik');
ok(empDed.ok && empDed.kosztManpower === 1000, 'empire deduct ok (ep1 koszt 1000)');
ok(athens.population === 5 && sparta.population === 5, 'werb: ludnosc miast bez zmian');
ok(athens.manpower === 200 && sparta.manpower === 200, 'empire deduct: z puli cywilizacji (najpierw wieksza pula, 1200-1000)');
ok(mp.empireManpowerCurrent(empCities, 0, 1) === 400, 'empire po werbie: 400 MP');
const beforeRefund = mp.empireManpowerCurrent(empCities, 0, 1);
mp.refundManpowerToEmpire(empCities, 0, 1, 500, 1);
ok(mp.empireManpowerCurrent(empCities, 0, 1) === beforeRefund + 500, 'zwrot MP do puli imperium');

// Faza 3: uzupełnianie HP z puli Manpower
const healParamsEasy = mp.loadManpowerReplenishParams('easy');
const healParamsHard = mp.loadManpowerReplenishParams('hard');
ok(healParamsEasy.healPctMaxPerTurn === 40, 'uzupelnienie easy 40% (R-MANPOWER-LECZENIE-PROC-TRUDNOSC 2026-08-16)');
ok(healParamsHard.healPctMaxPerTurn === 20, 'uzupelnienie hard 20% (R-MANPOWER-LECZENIE-PROC-TRUDNOSC 2026-08-16)');
ok(mp.manpowerHealCapForTurn(100, 10, healParamsEasy) === 40, 'cap leczenia 40% maxHP');
ok(mp.manpowerCostForHeal(25, 100, 1000) === 250, 'koszt MP proporcjonalny do leczenia');

const healCities = [{ id: 'h1', ownerId: 0, population: 10, manpower: 5000, q: 0, r: 0, oblegane: false }];
const healUnit = { id: 'u1', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 3, r: 3 };
const healRes = mp.tickManpowerUnitReplenishment(
  healCities,
  [healUnit],
  'normal',
  () => 1,
  () => [],
  () => 100,
);
ok(healRes.healedCount === 1 && healUnit.hp === 40, 'normal: +30 HP (30% z 100)');
ok(healRes.totalMpSpent === 300, 'normal: koszt 300 MP (30% × 1000)');
ok(healCities[0].manpower === 4700, 'normal: pula -300 MP');

const lowMpCities = [{ id: 'h2', ownerId: 0, population: 10, manpower: 50, q: 0, r: 0, oblegane: false }];
const lowMpUnit = { id: 'u2', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 4, r: 4 };
const lowMpRes = mp.tickManpowerUnitReplenishment(
  lowMpCities,
  [lowMpUnit],
  'normal',
  () => 1,
  () => [],
  () => 100,
);
ok(lowMpRes.healedCount === 1 && lowMpUnit.hp === 15, 'czesciowe leczenie przy malo MP (+5 HP)');
ok(lowMpRes.totalMpSpent === 50, 'czesciowe: wydano cala dostepna pule 50 MP');

const multiTurnUnit = { id: 'u3', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 1, hpMax: 100, q: 6, r: 6 };
const multiCities = [{ id: 'h3', ownerId: 0, population: 10, manpower: 100_000, q: 0, r: 0, oblegane: false }];
for (let t = 0; t < 3; t++) {
  mp.tickManpowerUnitReplenishment(multiCities, [multiTurnUnit], 'easy', () => 1, () => [], () => 100);
}
ok(multiTurnUnit.hp === 100, 'easy: 3 tury z 1 HP do 100 (40/ture: 1+40+40+19 capped na maxHP)');

// B-MP-Q1c: brak leczenia w oblężonym mieście (hex lub garnizon)
const siegeCities = [{ id: 's1', ownerId: 0, population: 10, manpower: 5000, q: 5, r: 5, oblegane: true }];
const siegeGarnUnit = { id: 'sg', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 5, r: 5, inGarnizon: true };
ok(mp.isUnitInBesiegedLocation(siegeGarnUnit, siegeCities), 'garnizon w obleganym miescie = blokada');
const siegeRes = mp.tickManpowerUnitReplenishment(siegeCities, [siegeGarnUnit], 'normal', () => 1, () => [], () => 100);
ok(siegeRes.healedCount === 0 && siegeGarnUnit.hp === 10, 'oblezenie: brak leczenia garnizonu');
ok(siegeCities[0].manpower === 5000, 'oblezenie: pula MP bez zmian');

const siegeHexUnit = { id: 'sh', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 20, hpMax: 100, q: 5, r: 5 };
const siegeHexRes = mp.tickManpowerUnitReplenishment(siegeCities, [siegeHexUnit], 'normal', () => 1, () => [], () => 100);
ok(siegeHexRes.healedCount === 0 && siegeHexUnit.hp === 20, 'oblezenie: brak leczenia na hexie miasta');

// Pole poza oblężeniem leczy się normalnie
const mixCities = [
  { id: 'ok', ownerId: 0, population: 10, manpower: 5000, q: 1, r: 1, oblegane: false },
  { id: 'bad', ownerId: 0, population: 10, manpower: 5000, q: 5, r: 5, oblegane: true },
];
const fieldOk = { id: 'fo', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 10, r: 10 };
const mixRes = mp.tickManpowerUnitReplenishment(mixCities, [fieldOk], 'normal', () => 1, () => [], () => 100);
ok(mixRes.healedCount === 1 && fieldOk.hp === 40, 'pole poza oblezeniem: +30 HP');

// Ograniczona pula MP jest dzielona proporcjonalnie między wszystkie kwalifikujące się jednostki,
// bez historycznego priorytetu garnizonu nad polem.
const orderCities = [{ id: 'oc', ownerId: 0, population: 10, manpower: 100, q: 1, r: 1, oblegane: false }];
const garUnit = { id: 'g1', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 1, r: 1, inGarnizon: true };
const fldUnit = { id: 'f1', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 8, r: 8 };
mp.tickManpowerUnitReplenishment(orderCities, [fldUnit, garUnit], 'normal', () => 1, () => [], () => 100);
ok(garUnit.hp === 15 && fldUnit.hp === 15, 'ograniczona pula dzieli leczenie proporcjonalnie między garnizon i pole');
ok(orderCities[0].manpower === 0, 'garnizon: wydano cala pule 100 MP');

// Gdy turn-economy pracuje na kopii jednostki, callback zapisuje HP do żywego runtime.
const copiedUnit = { id: 'copy1', ownerId: 0, typeId: 'Wojownik', category: 'miecznik', hp: 10, hpMax: 100, q: 8, r: 8 };
const liveUnit = { id: 'copy1', hp: 10, hpMax: 100 };
mp.tickManpowerUnitReplenishment(
  [{ id: 'cp', ownerId: 0, population: 10, manpower: 100, q: 0, r: 0, oblegane: false }],
  [copiedUnit],
  'normal',
  () => 1,
  () => [],
  () => 100,
  undefined,
  (id, hp, hpMax) => {
    if (id === liveUnit.id) {
      liveUnit.hp = hp;
      liveUnit.hpMax = hpMax;
    }
  },
);
ok(liveUnit.hp === 20 && liveUnit.hpMax === 100, 'callback integracji zapisuje HP do żywej jednostki');

// Zwiadowca pomijany (koszt MP = 0)
const scoutCities = [{ id: 'sc', ownerId: 0, population: 10, manpower: 5000, q: 0, r: 0, oblegane: false }];
const scoutUnit = { id: 'zs', ownerId: 0, typeId: 'Zwiadowca', category: 'zwiadowca', hp: 5, hpMax: 20, q: 2, r: 2 };
const scoutRes = mp.tickManpowerUnitReplenishment(scoutCities, [scoutUnit], 'normal', () => 1, () => [], () => 20);
ok(scoutRes.healedCount === 0 && scoutUnit.hp === 5, 'zwiadowca: brak leczenia z puli MP');

console.log(`[manpower-test] ${pass} OK, ${fail} FAIL`);

process.exit(fail > 0 ? 1 : 0);

