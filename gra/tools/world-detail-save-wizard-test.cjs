'use strict';
/**
 * world-detail-save-wizard-test.cjs -- R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 (runda 3).
 * Kontrakt ustawienia „Szczegolowosc swiata” (niska / srednia / wysoka):
 *  A. Kreator: pozycja istnieje w data/ui-params.json, opcje Niska/Średnia/Wysoka, domyslny = Średnia.
 *  B. Mapowanie etykiety kreatora na tier (qualityTierFromLabel): Niska->low, Średnia->medium,
 *     Wysoka->high, pusta/nieznana -> medium.
 *  C. Zapis: serializeGame + deserializeGame zachowuje low/high; zapis BEZ pola -> medium (legacy);
 *     wartosc nieznana -> medium.
 *  D. Regeneracja: ten sam seed + worldDetail daje ten sam swiat; generujSwiat ignoruje
 *     parametry grafiki (mapQuality/renderQuality/mapDetailQuality) podane w opcjach --
 *     ta sama mapa dla low/medium/high grafiki (hash).
 *  E. Statyczne powiazanie: generator.ts nie czyta jakosci grafiki; newGameFlow.ts przekazuje
 *     worldDetail do genOpts; main.ts przekazuje worldDetail do zapisu i z zapisu.
 *
 * Uzycie: node tools/world-detail-save-wizard-test.cjs   (z katalogu gra/)
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const assert = require('assert');

const GRA = path.resolve(__dirname, '..');
const SEED = 42;
let pass = 0;
let fail = 0;
function check(name, fn) {
  try { fn(); pass++; console.log('  OK   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + ' :: ' + (e && e.message)); }
}

function buildBundle() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-sw-test-'));
  const entry = path.join(dir, 'entry.ts');
  const bundle = path.join(dir, 'bundle.cjs');
  const p = (rel) => path.join(GRA, rel).replace(/\\/g, '/');
  fs.writeFileSync(entry, [
    `export { generujSwiat } from '${p('src/map/generator')}';`,
    `export { qualityTierFromLabel, worldGenerationPresetFromLabels } from '${p('src/map/newGameMapDefaults')}';`,
    `export { serializeGame, deserializeGame } from '${p('src/game/save')}';`,
    '',
  ].join('\n'), 'utf8');
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent' });
  return { M: require(bundle), dir };
}

function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) o[k] = stable(v[k]);
    return o;
  }
  return v;
}
function mapHash(gm) {
  const { mapGenTimings, ...mapa } = gm;
  return crypto.createHash('md5').update(JSON.stringify(stable(mapa))).digest('hex');
}
function opts(M, extra) {
  const worldDensity = M.worldGenerationPresetFromLabels({
    resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie',
  });
  return Object.assign({ worldDensity, landFraction: 0.30, difficulty: 'hard', civTypesCount: 14, cityStatesCount: 2,
    villageRewardsEnabled: true, mapSizeMenuLabel: 'Maly' }, extra);
}
function shallowSave(meta) {
  return { wersja: 3, tura: 18, seed: 9, units: [], cities: [], exploredByHuman: [], gracze: [], humanOwnerIds: [0],
    activeHumanOwnerId: 0, meta: meta || {} };
}
function findRow(node, key) {
  if (node && typeof node === 'object') {
    if (node.key === key) return node;
    for (const v of Object.values(node)) { const r = findRow(v, key); if (r) return r; }
  }
  return null;
}

const { M, dir } = buildBundle();
const uiParams = JSON.parse(fs.readFileSync(path.join(GRA, 'data/ui-params.json'), 'utf8'));
const { serializeGame, deserializeGame } = M;

console.log('A. kreator (ui-params)');
check('pozycja world_detail: opcje Niska/Średnia/Wysoka, domyslny = Średnia', () => {
  const row = findRow(uiParams, 'world_detail');
  assert.ok(row, 'brak obiektu world_detail w ui-params.json');
  assert.deepStrictEqual(row.opts, ['Niska', 'Średnia', 'Wysoka']);
  assert.strictEqual(row.opts[row.domyslny], 'Średnia', 'domyslny nie wskazuje Średniej');
});

console.log('B. etykieta -> tier');
check('qualityTierFromLabel: Niska/Średnia/Wysoka/pusta/nieznana', () => {
  assert.strictEqual(M.qualityTierFromLabel('Niska'), 'low');
  assert.strictEqual(M.qualityTierFromLabel('Średnia'), 'medium');
  assert.strictEqual(M.qualityTierFromLabel('Wysoka'), 'high');
  assert.strictEqual(M.qualityTierFromLabel(''), 'medium');
  assert.strictEqual(M.qualityTierFromLabel('Xyz'), 'medium');
});

console.log('C. zapis / wczytanie');
check('round-trip low / medium / high zachowany', () => {
  for (const wd of ['low', 'medium', 'high']) {
    const back = deserializeGame(serializeGame(Object.assign(shallowSave(), { worldDetail: wd })));
    assert.strictEqual(back.worldDetail, wd, 'round-trip ' + wd);
  }
});
check('zapis bez pola worldDetail (legacy) wczytuje sie jako medium', () => {
  const json = serializeGame(shallowSave());
  assert.ok(!/"worldDetail"/.test(json), 'serializacja bez pola nie powinna dopisac worldDetail');
  assert.strictEqual(deserializeGame(json).worldDetail, 'medium');
});
check('wartosc nieznana w zapisie -> medium', () => {
  const obj = JSON.parse(serializeGame(shallowSave()));
  obj.worldDetail = 'ultra';
  assert.strictEqual(deserializeGame(JSON.stringify(obj)).worldDetail, 'medium');
});

console.log('D. regeneracja i grafika');
const hashes = {};
for (const wd of ['low', 'medium', 'high']) {
  hashes[wd] = mapHash(M.generujSwiat(SEED, 'maly', 'kontynenty', opts(M, { worldDetail: wd })));
}
check('ten sam seed + worldDetail -> ten sam swiat (powtorzenie)', () => {
  const again = mapHash(M.generujSwiat(SEED, 'maly', 'kontynenty', opts(M, { worldDetail: 'low' })));
  assert.strictEqual(again, hashes.low);
});
check('brak worldDetail == medium (swiat jak dotad)', () => {
  assert.strictEqual(mapHash(M.generujSwiat(SEED, 'maly', 'kontynenty', opts(M, {}))), hashes.medium);
});
check('worldDetail zmienia mape (low, medium, high parami rozne)', () => {
  assert.notStrictEqual(hashes.low, hashes.medium);
  assert.notStrictEqual(hashes.medium, hashes.high);
  assert.notStrictEqual(hashes.low, hashes.high);
});
check('grafika (mapQuality/renderQuality/mapDetailQuality) nie zmienia mapy', () => {
  for (const g of ['low', 'medium', 'high']) {
    const h = mapHash(M.generujSwiat(SEED, 'maly', 'kontynenty', opts(M, {
      worldDetail: 'medium', mapQuality: g, renderQuality: g, mapDetailQuality: g,
    })));
    assert.strictEqual(h, hashes.medium, 'grafika ' + g + ' zmienila mape');
  }
});

console.log('E. wiazanie statyczne');
const gen = fs.readFileSync(path.join(GRA, 'src/map/generator.ts'), 'utf8');
const flow = fs.readFileSync(path.join(GRA, 'src/ui/newGameFlow.ts'), 'utf8');
const mainTs = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
check('generator.ts nie czyta jakosci grafiki z genOpts', () => {
  assert.ok(!/genOpts\??\.(mapQuality|renderQuality|mapDetailQuality)/.test(gen));
});
check("newGameFlow.ts czyta 'world_detail' i ustawia worldDetail", () => {
  assert.ok(/settingValue\('world_detail'\)/.test(flow));
  assert.ok(/worldDetail:\s*qualityTierFromLabel\(settingValue\('world_detail'\)/.test(flow));
});
check('main.ts przekazuje worldDetail do zapisu i z zapisu (domyslnie medium)', () => {
  assert.ok(/worldDetail:\s*_menuWorldDetail/.test(mainTs));
  assert.ok(/_menuWorldDetail\s*=\s*saved\.worldDetail\s*\?\?\s*'medium'/.test(mainTs));
  assert.ok(/_menuWorldDetail\s*=\s*params\.worldDetail\s*\?\?\s*'medium'/.test(mainTs));
});

check('wikiBundle.json: opis „Szczegółowość świata” bez wzmianki o jeziorach', () => {
  const bundle = fs.readFileSync(path.join(GRA, 'src/data/wikiBundle.json'), 'utf8');
  assert.ok(bundle.includes('Szczegółowość świata — skrót'), 'brak opisu w bundle');
  const start = bundle.indexOf('Szczegółowość świata — skrót');
  const seg = bundle.slice(start, start + 400);
  assert.ok(!/jezior/i.test(seg), 'opis wspomina jeziora');
});

console.log('WYNIK: ' + pass + ' OK / ' + fail + ' FAIL');
try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) { /* sprzatanie katalogu tymczasowego */ }
process.exit(fail ? 1 : 0);
