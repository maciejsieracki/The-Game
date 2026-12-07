'use strict';
/**
 * world-detail-save-wizard-test.cjs -- R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 (runda 3, obrona r3).
 * Kontrakt ustawienia „Szczegolowosc swiata” (niska / srednia / wysoka):
 *  A. Kreator: pozycja istnieje w data/ui-params.json, opcje Niska/Średnia/Wysoka, domyslny = Średnia.
 *  B. Mapowanie etykiety kreatora na tier (qualityTierFromLabel): Niska->low, Średnia->medium,
 *     Wysoka->high, pusta/nieznana -> medium.
 *  C. Zapis: serializeGame + deserializeGame zachowuje low/high; zapis BEZ pola -> medium (legacy);
 *     wartosc nieznana -> medium.
 *  D. Regeneracja i grafika: ten sam seed + worldDetail daje ten sam swiat; generujSwiat ignoruje
 *     pakiet grafiki (mapQuality/renderQuality/mapDetailQuality) z presetu kreatora
 *     (qualityTierFromLabel -> bundledMapQualityPreset), takze gdy pola trafia do genOpts.
 *  E. Wiazanie: (wykonawczo) genWorker.ts -- wynik workera dla low/medium/high rowny watkowi glownemu
 *     i przekazanie worldDetail przez Worker; (statycznie, uzupelnienie) newGameFlow.ts / main.ts /
 *     mapGenAsync.ts przekazuja worldDetail do genOpts i zapisu, a genOpts nie niesie pol grafiki.
 *
 * Mutacje (kontrola skutecznosci testu): node tools/world-detail-mutation-check.cjs (z katalogu gra/).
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

function buildBundles() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-sw-test-'));
  const p = (rel) => path.join(GRA, rel).replace(/\\/g, '/');
  const entry = path.join(dir, 'entry.ts');
  const bundle = path.join(dir, 'bundle.cjs');
  fs.writeFileSync(entry, [
    `export { generujSwiat } from '${p('src/map/generator')}';`,
    `export { qualityTierFromLabel, worldGenerationPresetFromLabels, bundledMapQualityPreset } from '${p('src/map/newGameMapDefaults')}';`,
    `export { serializeGame, deserializeGame } from '${p('src/game/save')}';`,
    '',
  ].join('\n'), 'utf8');
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent' });
  // Worker: genWorker.ts ustawia self.onmessage przy imporcie -- bundlujemy go osobno.
  const wEntry = path.join(dir, 'worker-entry.ts');
  const workerBundle = path.join(dir, 'worker.cjs');
  fs.writeFileSync(wEntry, `import '${p('src/map/genWorker')}';\n`, 'utf8');
  esbuild.buildSync({ entryPoints: [wEntry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: workerBundle, absWorkingDir: GRA, logLevel: 'silent' });
  return { M: require(bundle), dir, workerBundle };
}

/** Atrapa self dla Workera: onmessage zarejestrowany przy imporcie, postMessage zbiera odpowiedzi. */
function loadWorker(file) {
  const fake = { onmessage: null, out: [], postMessage(m) { fake.out.push(m); } };
  globalThis.self = fake;
  require(file);
  return fake;
}
function runWorker(fake, req) {
  fake.out = [];
  fake.onmessage({ data: req });
  return fake.out.slice();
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

const { M, dir, workerBundle } = buildBundles();
const uiParams = JSON.parse(fs.readFileSync(path.join(GRA, 'data/ui-params.json'), 'utf8'));
const { serializeGame, deserializeGame } = M;
const WORKER = loadWorker(workerBundle);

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
check('grafika przez preset kreatora (Niska/Średnia/Wysoka -> qualityTierFromLabel -> bundledMapQualityPreset) nie zmienia mapy', () => {
  for (const label of ['Niska', 'Średnia', 'Wysoka']) {
    const tier = M.qualityTierFromLabel(label);
    const preset = M.bundledMapQualityPreset(tier);
    assert.strictEqual(preset.renderQuality, tier, 'preset renderQuality != tier dla ' + label);
    assert.strictEqual(preset.mapDetailQuality, tier, 'preset mapDetailQuality != tier dla ' + label);
    // Pakiet presetu podany tak, jakby trafil do genOpts (nawet bledne wpiecie): generator musi go zignorowac.
    const h = mapHash(M.generujSwiat(SEED, 'maly', 'kontynenty', opts(M, {
      worldDetail: 'medium', mapQuality: tier, renderQuality: preset.renderQuality, mapDetailQuality: preset.mapDetailQuality,
    })));
    assert.strictEqual(h, hashes.medium, 'grafika ' + label + ' zmienila mape');
  }
});
check('grafika (surowe mapQuality/renderQuality/mapDetailQuality) nie zmienia mapy', () => {
  for (const g of ['low', 'medium', 'high']) {
    const h = mapHash(M.generujSwiat(SEED, 'maly', 'kontynenty', opts(M, {
      worldDetail: 'medium', mapQuality: g, renderQuality: g, mapDetailQuality: g,
    })));
    assert.strictEqual(h, hashes.medium, 'grafika ' + g + ' zmienila mape');
  }
});

console.log('E. wiazanie (wykonawczo: Worker; statycznie: uzupelnienie)');
check('Worker (genWorker.ts) przekazuje worldDetail: wynik = watek glowny dla low/medium/high i dla braku pola', () => {
  const cases = [['low', 'low'], ['medium', 'medium'], ['high', 'high'], [null, 'medium']];
  for (const [wd, expect] of cases) {
    const extra = wd === null ? {} : { worldDetail: wd };
    const out = runWorker(WORKER, { type: 'generate', seed: SEED, rozmiar: 'maly', typ: 'kontynenty', genOpts: opts(M, extra) });
    const err = out.find((m) => m.type === 'error');
    assert.ok(!err, 'worker error: ' + (err && err.message));
    const done = out.find((m) => m.type === 'done');
    assert.ok(done, 'worker bez wyniku (' + wd + ')');
    assert.strictEqual(mapHash(done.map), hashes[expect], 'worker ' + wd + ' != watek glowny (' + expect + ')');
  }
});
const gen = fs.readFileSync(path.join(GRA, 'src/map/generator.ts'), 'utf8');
const flow = fs.readFileSync(path.join(GRA, 'src/ui/newGameFlow.ts'), 'utf8');
const mainTs = fs.readFileSync(path.join(GRA, 'src/main.ts'), 'utf8');
const mapGenAsyncTs = fs.readFileSync(path.join(GRA, 'src/map/mapGenAsync.ts'), 'utf8');
check('generator.ts nie czyta jakosci grafiki z genOpts', () => {
  assert.ok(!/genOpts\??\.(mapQuality|renderQuality|mapDetailQuality)/.test(gen));
});
check("newGameFlow.ts czyta 'world_detail' i ustawia worldDetail (statycznie)", () => {
  assert.ok(/settingValue\('world_detail'\)/.test(flow));
  assert.ok(/worldDetail:\s*qualityTierFromLabel\(settingValue\('world_detail'\)/.test(flow));
});
check('mapGenAsync przekazuje genOpts do workera bez zmian (statycznie)', () => {
  assert.ok(/\n\s*genOpts,\n/.test(mapGenAsyncTs), 'req workera nie niesie genOpts');
});
check('main.ts: genOpts nowej gry i wczytania niesie worldDetail, nie niesie pol grafiki (statycznie)', () => {
  const blocks = [...mainTs.matchAll(/generujSwiatAsync\(\s*\w+,\s*rozmiar,\s*_menuTypSwiata,\s*\{([\s\S]*?)\}\s*,/g)]
    .map((m) => m[1]);
  assert.ok(blocks.length >= 2, 'brak genOpts blokow (nowa gra + wczytanie): ' + blocks.length);
  for (const b of blocks) {
    assert.ok(/worldDetail:\s*_menuWorldDetail/.test(b), 'genOpts bez worldDetail');
    assert.ok(!/mapQuality|renderQuality|mapDetailQuality/.test(b), 'genOpts niesie pola grafiki');
  }
});
check('main.ts przekazuje worldDetail do zapisu i z zapisu (domyslnie medium)', () => {
  // Zapis: budowniczy SaveGame (obok mapDetailQuality) musi niesc worldDetail.
  assert.ok(/mapDetailQuality:\s*_currentRenderOptions\.mapDetailQuality,\s*worldDetail:\s*_menuWorldDetail/.test(mainTs), 'brak worldDetail w zapisie');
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
