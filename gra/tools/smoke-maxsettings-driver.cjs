'use strict';
/**
 * smoke-maxsettings-driver.cjs -- R-WEB-FULL-GAME-SMOKE-60T-MAX (runda 3): nowa gra na MAKSIMUM ustawien + zbieranie dowodow.
 *
 * POMIAR, nie zmiana gry (zero zmian gra/src, gra/data). Plik jest NOWYM narzedziem (allowlista smoke-*.cjs).
 *
 * Co robi:
 *  1. `startMaxGame(page, seed, outDir)` -- zamiast `__nnsMeasureDebug.startGame` (ktory zaszywa koszty budynkow=niski,
 *     ruch=krotki, barbarzyncy=normalny, ziemia=30%, gestosc=Normalnie) wola `__settingsLive.startNewGame(params)`
 *     (hak ?civTest=1 = REALNY `doStartGame`, ta sama funkcja co przycisk „Start” kreatora) z PELNYM NewGameParams
 *     ustawionym na maksima (tabela MAX nizej). Po starcie robi ODCZYT z REALNEGO stanu gry (zapis `__detHarness.snapshotJson()`
 *     = to, co gra faktycznie zastosowala: player.*Pace, tempoGry, meta.newGameParams, udzial ladu z mapSnapshot)
 *     i zapisuje `seed<S>.settings-readback.json`.
 *  2. `attachConsoleAgg(page, outDir, seed)` -- agreguje WSZYSTKIE komunikaty konsoli (error, warning, + logi `[NewGame]`)
 *     do `seed<S>.console.json` (unikalny komunikat -> licznik, tura pierwszego wystapienia).
 *  3. `perTurnProbe(page, seed, outDir, turn)` -- dopisuje do `seed<S>.probe.jsonl`: NOWE wpisy dziennika zmian wlasciciela
 *     miast (`__cityOwnerChangeLogDebug.log()`: tura, miasto, stary->nowy wlasciciel, SCIEZKA KODU i stos wolajacego).
 *  4. `runPatchedRunner()` -- uruchamia `ai-economy-measure-run.cjs` (+ `live-harness-endturn.cjs`, oba z galezi dispatchow,
 *     skopiowane obok) z trzema lataniami zrodla w pamieci (kazde latanie MUSI sie zastosowac, inaczej blad): start gry na
 *     maksimach, agregacja konsoli, sonda per tura. Opcja env SMOKE_NO_SUPPRESS=1 pomija `suppressVictoryForTest`
 *     (wtedy gra stosuje regule porazki: dowod do zadania 3e).
 *
 * Uzycie (z katalogu, w ktorym obok sa oba narzedzia runnera):
 *   node smoke-maxsettings-driver.cjs --dist <abs-dist> --profile <abs> --out <abs> --seed 4242 --turns 60 --stop-at 60 \
 *        --endturn-helper 1 --hash 1 --every 10 --pw <katalog z node_modules/playwright>
 * Selftest ustawien (bez przegladarki): node smoke-maxsettings-driver.cjs --print-params 4242
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');

/**
 * TABELA MAKSIMOW (zrodla: gra/src/ui/newGameFlow.ts advancedSettingRows/mainGridExtraRows, gra/data/ui-params.json,
 * gra/src/game/*-tempo.ts, gra/src/map/newGameMapDefaults.ts). „max” = najwyzszy poziom trudnosci/kosztu/gestosci w UI.
 */
const MAX = {
  difficulty: 'Trudny',            // enum Latwy/Normalny/Trudny (ui-params.json: game difficulty)
  speed: 'Długa',                  // Standardowa/Szybka/Długa: Długa = 4x koszt badan (tempoGry 'dluga')
  barbariansLevel: 'trudny',       // latwy/normalny/trudny/brak
  buildingCostPace: 'wysoki',      // x4 (building-cost-tempo.ts)
  kosztJednostekPace: 'wysoki',    // x4 (unit-cost-tempo.ts)
  wzrostLudnosciPace: 'wysoki',    // x1,5 (population-growth-tempo.ts) -- NAJSZYBSZY wzrost (dispatch r3: „wysoki x1,5”)
  ruchSwiataPace: 'dlugi',         // x6 (ruch-swiata-tempo.ts)
  landFractionPercent: 80,         // LAND_FRACTION_PERCENT_OPTS = [80,70,...,20]; max = 80
  cityStateDifficultyOverride: 'hard', // easy/normal/hard/off
  diplomacyWarLevel: 'trudna',     // latwa/normalna/trudna (kary x3)
  kulturaReligiaLevel: 'trudny',   // „Duzy wplyw (trudny)”
  kulturaReligiaLevelAI: 'trudny',
  cityLimitBase: 10,               // opcje 10/15/20: BAZA 10 = najostrzejszy limit miast (wyzsze = latwiej) -- uznane za „max trudnosc”
  density: 'high',                 // DensityTier 'high' = etykieta „Dużo”
  hitMode: 'losowe',               // pewne/losowe (losowe = dawne zachowanie z rzutem; uznane za wyzsza trudnosc/zmiennosc)
  wzrostSurowcowZEpoka: false,     // domyslne (Wylaczone) -- „Wlaczone” to premia dla gracza, nie trudnosc
};

function buildMaxParams(seed, opts) {
  opts = opts || {};
  const advanced = {
    barbariansLevel: MAX.barbariansLevel, battleAlwaysManual: false, hitMode: MAX.hitMode,
    wzrostSurowcowZEpoka: MAX.wzrostSurowcowZEpoka, diplomacyWarLevel: MAX.diplomacyWarLevel,
    kulturaReligiaLevel: MAX.kulturaReligiaLevel, kulturaReligiaLevelAI: MAX.kulturaReligiaLevelAI,
    victoryMode: 'moc_i_dominacja', buildingCostPace: MAX.buildingCostPace, kosztJednostekPace: MAX.kosztJednostekPace,
    wzrostLudnosciPace: MAX.wzrostLudnosciPace, ruchSwiataPace: MAX.ruchSwiataPace,
    landFractionPercent: MAX.landFractionPercent, landFractionCustom: true,
    cityStateDifficultyOverride: MAX.cityStateDifficultyOverride, cityLimitBase: MAX.cityLimitBase,
  };
  const cityStates = opts.cityStates != null ? opts.cityStates : 2;
  const civTypes = opts.civTypes != null ? opts.civTypes : 15;
  return {
    civId: 'rzymianie', civName: 'Rzymianie',
    epoch: 'Epoka Brązu', epochId: 'braz', difficulty: MAX.difficulty,
    mapSize: 'Standardowy', rivals: String(cityStates), speed: MAX.speed,
    worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
    mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
    renderQuality: 'high', mapDetailQuality: 'high',
    civTypesCount: civTypes, cityStatesCount: cityStates,
    // SMOKE_DENSITY_TIER=low|medium|high: tylko do sondy porownawczej (czy 'high' realnie zmienia mape); domyslnie MAX.density.
    worldDensity: (() => { const t = process.env.SMOKE_DENSITY_TIER || MAX.density; return { resources: t, rivers: t, desert: t, forest: t, relief: t }; })(),
    worldDensityLabels: { resources: 'Dużo', rivers: 'Dużo', desert: 'Dużo', forest: 'Dużo', relief: 'Dużo' },
    landFractionPercent: MAX.landFractionPercent,
    advanced,
    villageRewardsEnabled: true, dealsEndTurnGate: true, playerEpochWarEnabled: true,
    administratorsEnabled: false, fogRevealKeyFEnabled: false,
  };
}

/** Odczyt z REALNEGO stanu gry (zapis snapshot) -- co gra faktycznie zastosowala. Wykonywane w PRZEGLADARCE. */
function readbackInPage() {
  const out = { ok: false };
  try {
    const snap = JSON.parse(window.__detHarness.snapshotJson());
    const meta = snap.meta || {};
    const g0 = Array.isArray(snap.gracze) ? snap.gracze.find(x => Array.isArray(x) && x[0] === 0) : null;
    const ps = g0 ? g0[1] : {};
    out.snapKeys = Object.keys(snap).slice(0, 60);
    out.player = {};
    for (const k of ['buildingCostPace', 'kosztJednostekPace', 'wzrostLudnosciPace', 'ruchSwiataPace', 'tempoGry', 'era']) {
      if (ps[k] !== undefined) out.player[k] = ps[k];
    }
    out.player.wzrostLudnosciPaceV85 = snap.wzrostLudnosciPaceV85;
    out.meta = { loadLandFraction: meta.loadLandFraction, loadMapSize: meta.loadMapSize, loadTypSwiata: meta.loadTypSwiata };
    const np = meta.newGameParams || snap.newGameParams || null;
    out.newGameParams = np;
    try { out.settingsLive = window.__settingsLive.getSettings(); } catch (e) { out.settingsLive = 'ERR ' + String(e); }
    try { const w = window.__workPoolTestDebug.state(); out.workPool = { cities: w.cities.map(c => ({ id: c.id, procentBudynki: c.procentBudynki })), pool: w.pool }; } catch (e) { out.workPool = 'ERR ' + String(e).slice(0, 80); }
    try { out.barbarians = window.__cityOwnerChangeLogDebug.settings(); } catch (e) { out.barbarians = 'ERR ' + String(e); }
    const ms = snap.mapSnapshot || null;
    if (ms && Array.isArray(ms.terenIdx) && Array.isArray(ms.dict)) {
      const waterIdx = new Set(); ms.dict.forEach((nm, i) => { if (/^(morze|plytkie_morze)$/.test(String(nm))) waterIdx.add(i); });
      let land = 0; const byTerr = {};
      for (const ti of ms.terenIdx) { const nm = ms.dict[ti]; byTerr[nm] = (byTerr[nm] || 0) + 1; if (!waterIdx.has(ti)) land++; }
      const n = ms.terenIdx.length;
      const cnt = (arr, f) => { let c = 0; if (Array.isArray(arr)) for (const v of arr) if (f(v)) c++; return c; };
      const overlay = {}; if (Array.isArray(ms.nakladkaIdx)) for (const ni of ms.nakladkaIdx) { const nm = ms.dict[ni]; overlay[nm] = (overlay[nm] || 0) + 1; }
      out.density = {
        hexRiverPresent: cnt(ms.rzekaObecna, v => !!v),
        riverPaths: Array.isArray(ms.riverPaths) ? ms.riverPaths.length : null,
        deposits: cnt(ms.zloze, v => v !== null && v !== undefined && v !== '' && v !== 0 && v !== 'brak'),
        overlayByName: overlay,
      };
      out.map = { szerokoscQ: ms.szerokoscQ, wysokoscR: ms.wysokoscR, hexes: n, land, water: n - land, landFractionActual: n ? +(land / n).toFixed(4) : null, byTerrain: byTerr };
    }
    out.ok = true;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  return out;
}

async function startMaxGame(page, seed, outDir) {
  const params = buildMaxParams(seed);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, `seed${seed}.params-sent.json`), JSON.stringify(params, null, 2));
  await page.waitForFunction(() => !!window.__settingsLive && typeof window.__settingsLive.startNewGame === 'function', null, { timeout: 120000 });
  await page.evaluate((p) => window.__settingsLive.startNewGame(p), params);
}

/** Wolane PO zalozeniu miasta (gra ustabilizowana): zapis odczytu ustawien. */
async function writeReadback(page, seed, outDir) {
  const rb = await page.evaluate(readbackInPage);
  fs.writeFileSync(path.join(outDir, `seed${seed}.settings-readback.json`), JSON.stringify(rb, null, 2));
  return rb;
}

function attachConsoleAgg(page, outDir, seed) {
  const file = path.join(outDir, `seed${seed}.console.json`);
  const agg = new Map(); // klucz typ|tekst -> { type, text, count, firstTurn }
  let turn = 0; let dirty = false;
  // wznowienie biegu (nowa sesja przegladarki, ten sam --out): scal licznik z poprzedniego pliku zamiast go nadpisac
  try {
    const prev = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const it of prev.items || []) agg.set(it.type + '|' + String(it.text).replace(/\d+(\.\d+)?/g, '#').slice(0, 300), { type: it.type, text: it.text, count: it.count, firstTurn: it.firstTurn });
  } catch (_) { /* brak poprzedniego pliku */ }
  const flush = () => {
    if (!dirty) return; dirty = false;
    try { fs.writeFileSync(file, JSON.stringify({ unique: agg.size, total: [...agg.values()].reduce((a, x) => a + x.count, 0), items: [...agg.values()].sort((a, b) => b.count - a.count) }, null, 1)); } catch (_) {}
  };
  page.on('console', (m) => {
    const type = m.type();
    const text = String(m.text());
    const keep = type === 'error' || type === 'warning' || (type === 'log' && /^\[NewGame\]|^\[Victory\]/.test(text));
    if (!keep) return;
    const norm = text.replace(/\d+(\.\d+)?/g, '#').slice(0, 300); // liczby -> # (grupowanie)
    const key = type + '|' + norm;
    const cur = agg.get(key);
    if (cur) cur.count++; else agg.set(key, { type, text: text.slice(0, 500), count: 1, firstTurn: turn });
    dirty = true;
  });
  page.on('pageerror', (e) => {
    const text = String(e && e.message).slice(0, 500);
    const key = 'pageerror|' + text;
    const cur = agg.get(key);
    if (cur) cur.count++; else agg.set(key, { type: 'pageerror', text, count: 1, firstTurn: turn });
    dirty = true;
  });
  const iv = setInterval(flush, 2000);
  iv.unref();
  page.__smokeConsole = { setTurn: (t) => { turn = t; }, flush };
}

const _logIdx = new Map();
async function perTurnProbe(page, seed, outDir, turn) {
  try { if (page.__smokeConsole) { page.__smokeConsole.setTurn(turn); page.__smokeConsole.flush(); } } catch (_) {}
  // SMOKE_FULLDUMP=a-b: w turach a..b zrzut pelnego stanu jednostek i miast (__detHarness.full) do seed<S>.full-t<T>.json.gz (diagnoza 3c)
  const fd = /^(\d+)-(\d+)$/.exec(process.env.SMOKE_FULLDUMP || '');
  if (fd && turn >= +fd[1] && turn <= +fd[2]) {
    try {
      const js = await page.evaluate(() => window.__detHarness.full());
      fs.writeFileSync(path.join(outDir, `seed${seed}.full-t${turn}.json.gz`), require('zlib').gzipSync(js));
    } catch (e) { fs.appendFileSync(path.join(outDir, `seed${seed}.probe.err`), 'fulldump t' + turn + ' ' + String(e) + '\n'); }
  }
  const from = _logIdx.get(seed) || 0;
  const res = await page.evaluate((f) => {
    try {
      const all = window.__cityOwnerChangeLogDebug.log();
      // Stan kampanii generalow AI (zbiorka/marsz) z zapisu gry (meta.aiGeneralWarCampaignByOwner) -- na KONIEC tury (po fazie AI).
      let camp = null;
      try {
        const raw = JSON.parse(window.__detHarness.snapshotJson()).meta.aiGeneralWarCampaignByOwner;
        const ent = Array.isArray(raw) ? raw.map((e, i) => (Array.isArray(e) ? e : [i, e])) : Object.entries(raw || {});
        camp = ent.map(([k, v]) => ({ owner: Number(k), stage: v && v.stage, target: v && v.targetOwnerId, gather: v && v.gatherTurnsCompleted }));
      } catch (e) { camp = 'ERR ' + String(e).slice(0, 80); }
      return { total: all.length, camp, items: all.slice(f), awaiting: (() => { try { return window.__nnsMeasureDebug.awaitingFirstCity(); } catch (_) { return null; } })() };
    } catch (e) { return { err: String(e) }; }
  }, from);
  if (res && res.items) {
    _logIdx.set(seed, res.total);
    fs.appendFileSync(path.join(outDir, `seed${seed}.probe.jsonl`), JSON.stringify({ turn, newOwnerChanges: res.items, awaitingFirstCity: res.awaiting, campaigns: res.camp }) + '\n');
  }
}

/** Latanie zrodla runnera w pamieci; kazde latanie musi sie zastosowac. */
function patchRunnerSource(src) {
  const patches = [];
  // SMOKE_DEFAULT_SETTINGS=1: start jak w r1 (hak __nnsMeasureDebug.startGame: koszty budynkow=niski, ruch=krotki, ...) -- tylko do
  // odtworzenia r1 (zadanie 3c); domyslnie start na MAKSIMACH.
  if (process.env.SMOKE_DEFAULT_SETTINGS !== '1') {
    patches.push([
      /await page\.evaluate\(\(\[seed, difficulty\]\) => window\.__nnsMeasureDebug\.startGame\(\{ seed, difficulty \}\), \[SEED, DIFFICULTY\]\);/,
      "await require('./smoke-maxsettings-driver.cjs').startMaxGame(page, SEED, OUT);",
    ]);
  }
  patches.push(
    [
      /(  if \(fresh\) \{\n    const ok = await page\.evaluate\(\(\) => window\.__aiTradeWiringTestDebug\.foundFirstCity\(\)\);\n    if \(!ok\) throw new Error\('nie udalo sie zalozyc miasta gracza \(foundFirstCity=false\)'\);\n)/,
      "$1    try { await require('./smoke-maxsettings-driver.cjs').writeReadback(page, SEED, OUT); } catch (e) { console.error('[smoke] readback blad: ' + e); }\n",
    ],
    [
      /(function attachDiagnostics\(page\) \{\n)/,
      "$1  require('./smoke-maxsettings-driver.cjs').attachConsoleAgg(page, OUT, SEED);\n",
    ],
    [
      /(    fs\.appendFileSync\(jsonlPath, JSON\.stringify\(r\.rec\) \+ '\\n'\);\n)/,
      "$1    await require('./smoke-maxsettings-driver.cjs').perTurnProbe(page, SEED, OUT, r.rec.turn);\n",
    ],
    // czas oczekiwania na koniec generowania swiata (domyslnie 600000 ms w runnerze; przy duzym obciazeniu maszyny/ziarno 2026 na maksimach za krotki)
    [/\}, null, \{ timeout: 600000, polling: 500 \}\);\n  \}\n  if \(fresh\)/, "}, null, { timeout: +(process.env.SMOKE_GEN_TIMEOUT_MS || 600000), polling: 500 });\n  }\n  if (fresh)"],
    [/if \(require\.main === module\) \{/, 'if (true) {'],
  );
  if (process.env.SMOKE_NO_SUPPRESS === '1') {
    patches.push([
      /await page\.evaluate\(\(\) => \{ const t = window\.__truceTestDebug; if \(t && t\.suppressVictoryForTest\) t\.suppressVictoryForTest\(\); \}\);/,
      '/* SMOKE_NO_SUPPRESS=1: reguly zwyciestwa/porazki NIE wyciszone */',
    ]);
  }
  let out = src;
  for (const [re, rep] of patches) {
    if (!re.test(out)) throw new Error('smoke driver: latanie nie pasuje do zrodla runnera: ' + String(re).slice(0, 90));
    out = out.replace(re, rep);
  }
  return out;
}

function runPatchedRunner() {
  const toolsDir = __dirname;
  const orig = path.join(toolsDir, 'ai-economy-measure-run.cjs');
  if (!fs.existsSync(orig)) throw new Error('brak ' + orig + ' (skopiuj z origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:gra/tools/)');
  if (!fs.existsSync(path.join(toolsDir, 'live-harness-endturn.cjs'))) throw new Error('brak live-harness-endturn.cjs obok runnera');
  const src = patchRunnerSource(fs.readFileSync(orig, 'utf8'));
  const m = new Module(orig, module);
  m.filename = orig;
  m.paths = Module._nodeModulePaths(toolsDir);
  m._compile(src, orig);
}

module.exports = { MAX, buildMaxParams, readbackInPage, startMaxGame, writeReadback, attachConsoleAgg, perTurnProbe, patchRunnerSource };

if (require.main === module) {
  if (process.argv[2] === '--print-params') {
    console.log(JSON.stringify(buildMaxParams(parseInt(process.argv[3] || '4242', 10)), null, 2));
  } else {
    runPatchedRunner();
  }
}
