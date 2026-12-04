'use strict';
/**
 * R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 -- analiza OFFLINE (tylko odczyt, zero zmian gry).
 *
 * Wejscie: tabele z poprzedniego pomiaru (garrison-table-s<ziarno>.json.gz), kopie w runs/<ID>/evidence/input-*.
 * Dla kazdego wiersza (wlasciciel AI, tura, probka miasta) z onHexCount >= 2 liczy szansę zdobycia miasta
 * przez POJEDYNCZA jednostke atakujaca, uzywajac FUNKCJI ROZSTRZYGNIECIA WALKI GRY (resolveCombat z
 * gra/src/game/combat.ts:867, bundle esbuild) przeciwko:
 *   (a) garnizonowi faktycznemu (najslabsza kwalifikujaca sie = typ z probki, sila gs),
 *   (b) hipotetycznemu garnizonowi (najsilniejsza kwalifikujaca sie na heksie = typ o sile najblizszej onHexMax).
 * Sila atakujacego: K x onHexMax, K in {1.0, 1.5, 2.0}; typ atakujacego = typ KWALIFIKUJACY SIE
 * (isGarrisonEligibleUnit, gra/src/game/ai-city-garrison.ts:22) o sile najblizszej K x onHexMax.
 * Typ obrońcy (b) = typ kwalifikujacy sie o sile najblizszej onHexMax (PRZYBLIZENIE: tabela nie zapisuje typu).
 * Sila typu = aiUnitCombatStrength (gra/src/game/ai.ts:3794) przy pelnym HP typu.
 *
 * Warunki obrony (kazdy wariant mnozony przez wszystkie kombinacje):
 *   mur: structureDefBonusPct = 0 / 200 / 300 / 400 (0/200/300/400 = BattleScene.wallDefenseTotalProc,
 *        src/battle/battleScene.ts:2541 i komentarz przy :21385; 400 = maksimum: Cytadela/Baszta).
 *   teren: defenderTerrainDefMultOverride = 1.0 (bez terenu) albo 1.75 (Góry +75%, data/terrain-combat.json,
 *          najwyzszy bonus obrony = GORNA GRANICA; tabela nie zapisuje terenu miasta).
 *   trudnosc: defenderDifficultyCombatMult = 1 + bonus_walka(poziom 3 = Trudny) = 1.05
 *          (data/ai-params.json trudnosc_poziom3_bonus_walka; main.ts:10358 difficultyCombatMultForOwner).
 *          Trudny = najwyzszy poziom trudnosci AI; mnoznik dotyczy tylko strony AI (obrona miasta).
 * Walka deterministyczna: rng = mulberry32 seedowany kluczem (atak|obrona|mur|teren|diff).
 *
 * Uzycie: node tools/ai-garrison-combat-effect.cjs --in-1337 <abs.gz> --in-4242 <abs.gz> --out-dir <abs-katalog> [--trials 400]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const zlib = require('zlib');
const esbuild = require('esbuild');

const GRA = path.resolve(__dirname, '..');
function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const OUT_DIR = path.resolve(arg('out-dir', '.'));
const TRIALS = parseInt(arg('trials', '400'), 10);
const INPUTS = [
  { seed: 1337, file: path.resolve(arg('in-1337', '')) },
  { seed: 4242, file: path.resolve(arg('in-4242', '')) },
];
const WALLS = [0, 200, 300, 400];
const TERRAINS = [1.0, 1.75]; // 1.0 = bez bonusu terenu; 1.75 = Góry (maks. bonus obrony w terrain-combat.json)
const KS = [1.0, 1.5, 2.0];
const DECADES = [[21, 30], [31, 40], [41, 50], [51, 60]];

// 1) Bundle funkcji gry (wejscie tymczasowe poza repo; zrodla tylko czytane).
const entryDir = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-garrison-combat-'));
const entry = path.join(entryDir, 'entry.ts');
fs.writeFileSync(entry,
  "export { aiUnitCombatStrength, loadDifficultyParams } from '" + path.join(GRA, 'src/game/ai') + "';\n" +
  "export { difficultyCombatMultiplier } from '" + path.join(GRA, 'src/game/ai-difficulty-bonus') + "';\n" +
  "export { combatUnitFromDef, resolveCombat } from '" + path.join(GRA, 'src/game/combat') + "';\n" +
  "export { isGarrisonEligibleUnit } from '" + path.join(GRA, 'src/game/ai-city-garrison') + "';\n");
const built = esbuild.buildSync({ entryPoints: [entry], bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', built.outputFiles[0].text)(mod, mod.exports, require);
const { aiUnitCombatStrength, combatUnitFromDef, resolveCombat, loadDifficultyParams, difficultyCombatMultiplier, isGarrisonEligibleUnit } = mod.exports;
fs.rmSync(entryDir, { recursive: true, force: true });

const units = JSON.parse(fs.readFileSync(path.join(GRA, 'data/units.json'), 'utf8'));
const counterRaw = JSON.parse(fs.readFileSync(path.join(GRA, 'data/counters.json'), 'utf8'));
const aiParamsRaw = JSON.parse(fs.readFileSync(path.join(GRA, 'data/ai-params.json'), 'utf8'));
// Klucz "Typ atakujacy" (ASCII) jak w CounterEntry (combat.ts); JSON ma "Typ atakujący" (battleScene.ts:1365 robi to samo).
const counters = counterRaw.map(r => ({
  'Typ atakujacy': r['Typ atakujący'],
  'Cel (typ)': r['Cel (typ)'],
  'Bonus': r['Bonus'],
  'Rodzaj (Atak/Obrona)': r['Rodzaj (Atak/Obrona)'],
  'Status': r['Status'],
}));
const data = { units, aiParams: aiParamsRaw };
const defByName = new Map(units.map(d => [d.Jednostka, d]));

// Mnoznik trudnosci obrońcy AI = poziom Trudny (3), najwyzszy dostepny.
const DIFF_MULT_HARD = difficultyCombatMultiplier(loadDifficultyParams(data, 3).bonusWalka);

const unitCache = new Map();
function cu(typeId) {
  if (!unitCache.has(typeId)) {
    const def = defByName.get(typeId);
    unitCache.set(typeId, combatUnitFromDef(def, { typNazwa: typeId, rola: def['Rola (linia)'] }));
  }
  return unitCache.get(typeId);
}
// Typ kwalifikujacy sie do garnizonu/ataku (ta sama regula co gra: isGarrisonEligibleUnit).
function eligible(typeId) {
  const u = cu(typeId);
  return isGarrisonEligibleUnit(Object.assign({ typeId, isGeneral: false, embarked: false, seaRaider: false }, u));
}

// Sila pelnego HP kazdego KWALIFIKUJACEGO SIE typu (ta sama funkcja co gra).
const typeStrength = units.filter(d => eligible(d.Jednostka))
  .map(d => ({ typeId: d.Jednostka, s: aiUnitCombatStrength({ typeId: d.Jednostka }, data) }))
  .filter(x => Number.isFinite(x.s) && x.s > 0);
function nearestType(target) {
  let best = null;
  for (const x of typeStrength) {
    if (best === null || Math.abs(x.s - target) < Math.abs(best.s - target)) best = x;
  }
  return best;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Szansa zwyciestwa atakujacego (winner === 'attacker'); cache po kluczu wariantu.
const winCache = new Map();
function winP(attType, defType, wallPct, terrMult, diffMult) {
  const key = [attType, defType, wallPct, terrMult, diffMult].join('|');
  if (winCache.has(key)) return winCache.get(key);
  const rng = mulberry32(hashStr(key));
  const atk = cu(attType);
  const def = cu(defType);
  let w = 0;
  for (let t = 0; t < TRIALS; t++) {
    const res = resolveCombat(atk, def, {
      attackerPosition: 'front',
      counters,
      structureDefBonusPct: wallPct,
      defenderTerrainDefMultOverride: terrMult,
      defenderDifficultyCombatMult: diffMult,
      rng,
    });
    if (res.winner === 'attacker') w++;
  }
  const p = w / TRIALS;
  winCache.set(key, p);
  return p;
}

// 2) Przypadki: probki miast z >= 2 jednostkami kwalifikujacymi sie na heksie.
const cases = [];
for (const inp of INPUTS) {
  const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(inp.file)).toString('utf8'));
  for (const row of d.rows) {
    for (const s of row.samples) {
      if (!(s.onHexCount >= 2)) continue;
      if (!defByName.has(s.garrison) || !eligible(s.garrison)) continue;
      const sWeak = s.gs;
      const sStrong = Math.max(s.onHexMax, sWeak);
      const strongType = sStrong - sWeak < 1e-9 ? s.garrison : nearestType(sStrong).typeId;
      const profiles = KS.map(K => ({ K, attType: nearestType(K * sStrong).typeId }));
      const rec = {
        seed: inp.seed, turn: row.turn, owner: row.owner, city: s.city, onHexCount: s.onHexCount,
        weakType: s.garrison, weakS: sWeak, strongType, strongS: sStrong, profiles: {},
      };
      for (const p of profiles) {
        for (const wall of WALLS) {
          for (const terr of TERRAINS) {
            const pa = winP(p.attType, s.garrison, wall, terr, DIFF_MULT_HARD);
            const pb = winP(p.attType, strongType, wall, terr, DIFF_MULT_HARD);
            rec.profiles[p.K + '|' + wall + '|' + terr] = { attType: p.attType, a: pa, b: pb, diff: pa - pb };
          }
        }
      }
      cases.push(rec);
    }
  }
}

// 3) Podsumowanie per ziarno x dekada x profil x mur x teren.
function median(xs) {
  if (!xs.length) return NaN;
  const a = xs.slice().sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);
const f = (x, d = 3) => (Number.isFinite(x) ? x.toFixed(d) : 'NZ');
const lines = [];
lines.push('# R-WEB-AI-GARRISON-WEAKEST-COMBAT-EFFECT-Q1 -- szansa zdobycia miasta (a=garnizon najslabszy, b=najsilniejszy)');
lines.push('# proby na pare: ' + TRIALS + '; K = sila atakujacego / sila najsilniejszej kwalifikujacej sie jednostki na heksie');
lines.push('# mur = structureDefBonusPct (0/200/300/400); teren = mnoznik obrony (1,00 bez terenu / 1,75 Góry = gorna granica); trudnosc obrońcy AI = ' + DIFF_MULT_HARD.toFixed(2) + ' (Trudny)');
lines.push('# diff = a - b (dodatni = obecna regula daje atakujacemu wiecej szans); prog = 0,5; typ b = PRZYBLIZENIE (najblizsza sila)');
lines.push('seed | tury | K | mur | teren | n | sr.a | sr.b | sr.diff | med.diff | a>0,5 (%) | b>0,5 (%) | a>0,5 & b<=0,5 (%)');
const summary = [];
for (const seed of [1337, 4242]) {
  for (const [lo, hi] of DECADES) {
    for (const K of KS) {
      for (const wall of WALLS) {
        for (const terr of TERRAINS) {
          const sel = cases.filter(c => c.seed === seed && c.turn >= lo && c.turn <= hi);
          const pr = sel.map(c => c.profiles[K + '|' + wall + '|' + terr]);
          const n = pr.length;
          const aa = pr.map(p => p.a), bb = pr.map(p => p.b), dd = pr.map(p => p.diff);
          const pct = xs => (n ? (100 * xs / n).toFixed(1) : 'NZ');
          const aGt = pr.filter(p => p.a > 0.5).length;
          const bGt = pr.filter(p => p.b > 0.5).length;
          const flip = pr.filter(p => p.a > 0.5 && p.b <= 0.5).length;
          const row = { seed, decade: lo + '-' + hi, K, wall, terr, n, meanA: mean(aa), meanB: mean(bb), meanDiff: mean(dd), medDiff: median(dd), aGt: aGt / (n || 1), bGt: bGt / (n || 1), flip: flip / (n || 1) };
          summary.push(row);
          lines.push([seed, lo + '-' + hi, K.toFixed(1), wall, terr.toFixed(2), n, f(row.meanA), f(row.meanB), f(row.meanDiff), f(row.medDiff), pct(aGt), pct(bGt), pct(flip)].join(' | '));
        }
      }
    }
  }
}
// Zasieg probek: ile przypadkow na ziarno i dekade (w tym sprawdzenie pokrycia).
lines.push('');
lines.push('# typy kwalifikujace sie (liczba): ' + typeStrength.length + ' z ' + units.length + ' w units.json');
lines.push('# zasieg probek (wiersze z onHexCount>=2 i kwalifikujacym sie garnizonem): ' + [1337, 4242].map(s => s + ': ' + cases.filter(c => c.seed === s).length).join(', '));
const summaryText = lines.join('\n') + '\n';
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'combat-effect-summary.txt'), summaryText);
fs.writeFileSync(path.join(OUT_DIR, 'combat-effect-summary.json'), JSON.stringify({ trials: TRIALS, ks: KS, walls: WALLS, terrains: TERRAINS, diffMultHard: DIFF_MULT_HARD, summary }, null, 1));
const jsonl = cases.map(c => JSON.stringify(c)).join('\n') + '\n';
fs.writeFileSync(path.join(OUT_DIR, 'combat-effect-cases.jsonl.gz'), zlib.gzipSync(Buffer.from(jsonl)));
console.log(summaryText);
console.log('[combat-effect] przypadkow=' + cases.length + ' par_walk=' + winCache.size + ' proby=' + TRIALS + ' diffHard=' + DIFF_MULT_HARD);
