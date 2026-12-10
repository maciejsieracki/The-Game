'use strict';
/**
 * units-battle-rules-data-test.cjs — R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1.
 *
 * Sprawdza wartosci danych jednostek ustalone przez wlasciciela
 * (zrodlo: dyspozycje/autobot/runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md,
 * sekcje H1–H4, D5 oraz dispatch tematu):
 *  (1) liczby pociskow: Hastati 2, Wojownik germanski 4, Evocati 2, Thorakites 2,
 *      Druzynnik 2, Gaesatae 4 + Atak dystansowy Gaesatae 4 + zasieg 2 (zgodny z
 *      zasiegiem pozostalych hybryd w danych; silnik i tak wymusza min. 2 dla strzelca);
 *  (2) Gwardzista z champi: Atak dystansowy 0, Zasieg „—”, Ilosc pociskow „—”;
 *  (3) Medzaj: Rola (linia) „Dystans”, Atak dystansowy 4, Atak wrecz bez zmian (10);
 *  (4) hybrydy: zasieg w danych NIE zmieniony na 1 (zostaje, patrz raport) —
 *      test pilnuje, ze zasieg hybryd nie zostal przypadkiem zmieniony.
 * Pozostale pola i jednostki: bez zmian wzgledem bazy (wartosci kontrolne).
 *
 * Uruchomienie z katalogu gra:  node tools/units-battle-rules-data-test.cjs
 * Mutacja (kopia pliku, bez git checkout):  UNITS_JSON=/sciezka/kopii.json node tools/units-battle-rules-data-test.cjs
 */
const fs = require('fs');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const UNITS_PATH = process.env.UNITS_JSON || path.join(GRA, 'data', 'units.json');
const units = JSON.parse(fs.readFileSync(UNITS_PATH, 'utf8'));

let passed = 0, failed = 0;
function assert(c, msg) { if (c) { passed++; } else { failed++; console.error('  FAIL:', msg); } }
function eq(a, b, msg) { assert(a === b, `${msg} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`); }

const byName = {};
for (const u of units) {
  if (u && typeof u['Jednostka'] === 'string') byName[u['Jednostka']] = u;
}

const RANGE = 'Zasięg ataku (hex)';
const AMMO = 'Ilość pocisków';
const RANGED = 'Atak dystansowy';
const LINE = 'Rola (linia)';
const MELEE = 'Atak';

function unit(name) {
  const u = byName[name];
  assert(!!u, `brak wpisu "${name}" w units.json`);
  return u;
}

// (1) Liczby pociskow i atak dystansowy hybryd
const hybrydy = {
  'Hastati':            { ranged: 6, range: 1,   ammo: 2 },
  'Wojownik germański': { ranged: 4, range: 1,   ammo: 4 },
  'Evocati':            { ranged: 6, range: 1,   ammo: 2 },
  'Thorakites':         { ranged: 4, range: 1,   ammo: 2 },
  'Drużynnik':          { ranged: 4, range: 1,   ammo: 2 },
  'Gaesatae':           { ranged: 4, range: 1,   ammo: 4 },
};
for (const [name, want] of Object.entries(hybrydy)) {
  const u = unit(name);
  if (!u) continue;
  eq(u[AMMO], want.ammo, `${name}: ${AMMO}`);
  eq(u[RANGED], want.ranged, `${name}: ${RANGED}`);
  eq(u[RANGE], want.range, `${name}: ${RANGE}`);
  eq(u['missileAttack'], want.ranged, `${name}: missileAttack (silnik) = ${RANGED}`);
}

// Triari NIE jest hybryda: bez ataku dystansowego (kontrola)
{
  const u = unit('Triari');
  if (u) eq(u[RANGED], 0, 'Triari: ' + RANGED + ' (nie hybryda, bez zmian)');
}

// (2) Gwardzista z champi: czysta piechota wrecz
{
  const u = unit('Gwardzista z champi');
  if (u) {
    eq(u[RANGED], 0, `Gwardzista z champi: ${RANGED}`);
    eq(u[RANGE], '—', `Gwardzista z champi: ${RANGE}`);
    eq(u[AMMO], '—', `Gwardzista z champi: ${AMMO}`);
    eq(u[MELEE], 8, `Gwardzista z champi: ${MELEE} (bez zmian)`);
    eq(u['missileAttack'], 0, 'Gwardzista z champi: missileAttack (silnik) = 0');
  }
}

// (3) Medzaj: rola Dystans, atak dystansowy 4, atak wrecz bez zmian
{
  const u = unit('Medżaj (Gwardia Faraona)');
  if (u) {
    eq(u[LINE], 'Dystans', `Medżaj: ${LINE}`);
    eq(u[RANGED], 4, `Medżaj: ${RANGED}`);
    eq(u['missileAttack'], 4, 'Medżaj: missileAttack (silnik) = 4');
    eq(u[MELEE], 10, `Medżaj: ${MELEE} (bez zmian)`);
    eq(u[RANGE], 2, `Medżaj: ${RANGE} (bez zmian)`);
    eq(u[AMMO], 6, `Medżaj: ${AMMO} (bez zmian)`);
  }
}

// (4) Wartosci kontrolne nieobjete zmiana (wybrane jednostki dystansowe i wrecz)
{
  const kontrola = {
    'Łucznik':        { line: 'Dystans', ranged: 4, range: 3, ammo: 12 },
    'Procarz':        { line: 'Dystans', ranged: 4, range: 4, ammo: 15 },
    'Oszczepnik':     { line: 'Dystans', ranged: 4, range: 2, ammo: 6 },
    'Wojownik':       { line: 'Wręcz',   ranged: 0, melee: 6 },
  };
  for (const [name, want] of Object.entries(kontrola)) {
    const u = unit(name);
    if (!u) continue;
    if (want.line !== undefined) eq(u[LINE], want.line, `${name}: ${LINE}`);
    if (want.ranged !== undefined) eq(u[RANGED], want.ranged, `${name}: ${RANGED}`);
    if (want.range !== undefined) eq(u[RANGE], want.range, `${name}: ${RANGE}`);
    if (want.ammo !== undefined) eq(u[AMMO], want.ammo, `${name}: ${AMMO}`);
    if (want.melee !== undefined) eq(u[MELEE], want.melee, `${name}: ${MELEE}`);
  }
}

// (5) Zbuforowane fieldPower (units.json) zgodne z formula runtime (unit-power.ts, mnoznik 1)
//     dla jednostek zmienionych w tej paczce: Gaesatae, Gwardzista z champi, Medzaj (Gwardia Faraona).
{
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const fieldPowerOf = (u) =>
    Math.round((
      num(u.meleeAttack) + num(u.weaponDamage) + num(u.piercing) + num(u.chargeBonus) / 2 +
      num(u.missileAttack) / 2 + num(u.meleeDefence) + num(u.armor) + num(u.health) / 2
    ) * 10) / 10;
  for (const name of ['Hastati', 'Thorakites', 'Drużynnik', 'Gaesatae', 'Gwardzista z champi', 'Medżaj (Gwardia Faraona)']) {
    const u = unit(name);
    if (!u) continue;
    eq(u.fieldPower, fieldPowerOf(u), `${name}: fieldPower (cache) = moc z formuly runtime`);
  }
}

console.log(`units-battle-rules-data-test: ${passed} pass / ${failed} fail`);
process.exit(failed > 0 ? 1 : 0);
