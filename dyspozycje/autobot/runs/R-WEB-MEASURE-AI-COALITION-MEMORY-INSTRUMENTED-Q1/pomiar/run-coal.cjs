'use strict';
/**
 * ai-economy-measure-run.cjs -- R-WEB-AI-ECONOMY-MEASURE-HARNESS-Q1: runner wznawialny pomiaru ekonomii AI.
 *
 * POMIAR, nie zmiana gry: zywy bundle vite, headless Chromium, `?playtest=mapa&civTest=1&civSeed=<ziarno>`,
 * realny `endTurn` gracza. Hak metryk: `window.__aiEconomyMeasure.metrics()` (tylko odczyt, gra/src/main.ts,
 * za ?civTest=1). Obejscie bramki NNS GRACZA (nie AI) przez DODATNIE dosypki `grantPlayerGold/grantPlayerFood`
 * z haka `__aiTradeWiringTestDebug` -- kazde takie dosypienie jest liczone i zapisane w wyniku.
 *
 * Blokady modalne konca tury (R-WEB-HARNESS-CLOSE-DIPLO-AUDIENCE-Q1): runner zamyka TRZY blokady, ktore gra
 * wlicza do `isOtherEndTurnModalOpen` (main.ts), przyciskiem jak gracz, PRZED kazdym „Zakoncz ture” i w petli
 * leczenia kolejki bitew oraz w czasie oczekiwania na koniec tury:
 *   - audiencja dyplomatyczna (`.civ-diplo-aud`, przycisk `.civ-diplo-aud-back`)   -> licznik `diploAudienceClosed`
 *   - panel laczenia armii (`#civ-amp-title`, przycisk `.civ-amp-btn-sep`)           -> licznik `armyMergeClosed`
 *   - karta odkrycia technologii (`#civ-tech-discovery-notice-host`, `[data-act=close]`) -> licznik `techNoticeClosed`
 * Liczniki sa jawne (w kazdym rekordzie tury jako `modalClosedThisTurn`, w summary.json i state.json); NIE sa ukryte.
 * Gdy blokada zostaje otwarta mimo zamkniecia, przebieg zatrzymuje sie z powodem i zrzutem DOM (`why.modal`).
 *
 * Wynik (w --out):
 *   seed<S>.jsonl       -- jedna linia na ture: tura po zakonczeniu, metryki per owner, bramka NNS przed endTurn,
 *                          dosypki, zamkniete blokady modalne, opcjonalny skrot stanu (--hash 1).
 *   seed<S>.state.json  -- stan wznowienia: ostatnia tura, slot zapisu, liczniki (aktualizowane po KAZDEJ turze),
 *                          liczniki zapisane w slocie (`slotCounters`), powod zatrzymania.
 *   seed<S>.summary.json-- podsumowanie przebiegu (liczniki, tura koncowa, czas).
 * Zapis stanu: quickSave (realna sciezka gry: persistSaveToSlot) co --every tur do trwalego profilu (--profile).
 * Wznowienie: ponowne wywolanie z tym samym --out i --profile laduje slot (loadSlot) i kontynuuje od tury slotu;
 * liczniki startuja od wartosci z chwili zapisu slotu (`slotCounters`), wiec zlicza sie raz.
 *
 * Uzycie (z gra/, bundle budowany POZA repo):
 *   node tools/ai-economy-measure-run.cjs --dist <abs-dist> --profile <abs-profil> --out <abs-katalog> --seed 4242 --turns 100
 *   opcje: --every 10 --gold 200 --food 200 --bypass 1 --hash 0 --stop-at <tura> (przerwanie do testu wznowienia)
 *   --build 1 buduje bundle do --dist (vite, poza repo).
 *   --resume-test 1: przebieg ciagly 1..K (zapis w turze --save-at), potem NOWA sesja przeglada slot i liczy tury
 *   save-at+1..K; porownuje skroty stanu (hash) i raportuje zgodnosc. --mutant 1 dodaje po wznowieniu dosypke
 *   1 zlota (zmiana stanu) -- oczekiwane: czerwone porownanie.
 *
 * Limity: pojedyncze polecenie Bash < 590 s; przebieg dzielimy na kilka wywolan --stop-at (zapis slotu co --every tur).
 */
const path = require('path');
const GRA_DIR_PRE = process.env.GRA_DIR_OVERRIDE || '/home/user/The-Game/.claude/worktrees/wf_d7cd36c1-286-1/gra';
const TOOLS = path.join(GRA_DIR_PRE, 'tools');
const { TMPDIR_RUN_ID } = require(path.join(TOOLS, '_tmp-unique.cjs'));
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { execSync } = require('child_process');
const { TECH_SIDE_CLOSE_SEL, TECH_MAIN_CLOSE_SEL } = require(path.join(TOOLS, 'measure-close-modals.cjs')); // R-WEB-MEASURE-STALL-T72-T80-Q1: jedno źródło selektorów karty technologii
const TECH_SEL = { side: TECH_SIDE_CLOSE_SEL, main: TECH_MAIN_CLOSE_SEL };
// R-WEB-MEASURE-RUNNERS-REJECT-AI-OFFERS-Q1: wspolne odrzucanie wiszacych ofert AI->gracz (przed sprawdzeniem canEnd).
const { rejectAwaitingAiOffers } = require(path.join(TOOLS, 'measure-reject-offers.cjs'));
// R-WEB-MEASURE-STALL-FORCED-PEACE-Q1: pasywny gracz akceptuje wiszacy pokoj wymuszony (przed sprawdzeniem canEnd).
const { acceptForcedPeace } = require(path.join(TOOLS, 'measure-forced-peace.cjs'));

const GRA_DIR = GRA_DIR_PRE; // ALLIANCEMEAS: kopia runnera; narzedzia z gra/tools

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}

const SEED = parseInt(arg('seed', '4242'), 10);
const TURNS = parseInt(arg('turns', '100'), 10);
const EVERY = Math.max(1, parseInt(arg('every', '10'), 10));
const STOP_AT = parseInt(arg('stop-at', String(TURNS)), 10);
const GOLD = parseInt(arg('gold', '200'), 10);
const FOOD = parseInt(arg('food', '200'), 10);
const BYPASS = arg('bypass', '1') !== '0';
const RESUME_TEST = arg('resume-test', '0') === '1';
const HASH = arg('hash', '0') === '1' || RESUME_TEST;
const FAST = arg('fast', '1') !== '0';
const LEDGER_OFF = arg('ledger-off', '0') === '1';
const DIST = path.resolve(arg('dist', path.join(os.tmpdir(), `ai-economy-dist-${TMPDIR_RUN_ID}`)));
const PROFILE = path.resolve(arg('profile', path.join(os.tmpdir(), `ai-economy-profile-${TMPDIR_RUN_ID}`)));
console.log('[tmpdir] TMPDIR_RUN_ID=' + TMPDIR_RUN_ID + ' DIST=' + DIST + ' PROFILE=' + PROFILE + ' (konsument recznie: TMPDIR_RUN_ID=<id> albo --dist/--profile)');
const OUT = path.resolve(arg('out', path.join(GRA_DIR, 'ai-economy-out')));
const PW_DIR = path.resolve(arg('pw', '/home/user/vb-meas-src2/gra'));
/** COALMEAS: scenariusz lidera -- od tury BOOST_TURN gracz dostaje BOOST_N klonow najsilniejszej jednostki bojowej (hak spawnAiUnits(0,n)); powtarzany co BOOST_EVERY tur do BOOST_MAXN razy. */
const BOOST_TURN = parseInt(arg('boost-turn', '0'), 10);
const BOOST_N = parseInt(arg('boost-n', '10'), 10);
const BOOST_EVERY = parseInt(arg('boost-every', '0'), 10);
const BOOST_MAXN = parseInt(arg('boost-max-times', '1'), 10);
let boostTimes = 0, lastBoostTurn = -999;
const warLogSeen = new Set();
/** --supply 1: po starcie boostu co tura skarbiec i spichlerz gracza = 1e6 (scenariusz: lider utrzymuje armie; bez tego deficyt rozwiazuje jednostki). */
const SUPPLY = arg('supply', '1') === '1';
/** --trust-zero-from T --trust-zero-n K: od tury T co tura Zaufanie K pierwszych AI -> gracz = 0 (hak __coalMeasure.setTrust; K=0 = nie ruszaj). */
const TRUST_FROM = parseInt(arg('trust-zero-from', '0'), 10);
const TRUST_N = parseInt(arg('trust-zero-n', '0'), 10);
/** --ratio-target R: od BOOST_TURN co tura doklada klony tak, by sila gracza >= R * najsilniejsza AI (R=0 wylaczone). Nigdy nie zmniejsza armii. */
/** --roundtrip-at 38,41,52: w tych turach (przed koncem tury) zapis do slotu i wczytanie, porownanie stanu koalicji i pamieci wspolnej wojny (przed vs po wczytaniu). */
const RT_AT = arg('roundtrip-at', '').split(',').filter(Boolean).map(Number);
const rtDone = new Set();
const RATIO_TARGET = parseFloat(arg('ratio-target', '0'));
const RATIO_MIN = parseFloat(arg('ratio-min', '1.25'));
const RATIO_CAP_PER_TURN = parseInt(arg('ratio-cap', '400'), 10);
let unitPts = 67.5;
const SAVE_AT = parseInt(arg('save-at', '40'), 10);
const MUTANT = arg('mutant', '0') === '1';
/** R-WEB-ECONOMY-MEASURE-PLAYER-AUTOPILOT-Q1: --player-ai 1 = gracz (0) sterowany autopilotem AI (hak, domyślnie 0). */
const PLAYER_AI = arg('player-ai', '0') === '1';
/** --reject-offers 1|0: 1 = odrzucanie wiszacych ofert AI->gracz przed canEnd (JEDNA wspolna implementacja z
 * measure-reject-offers.cjs); domyslnie 1 (bez tego biegi staja w t18/t36 na wiszacej ofercie); 0 = wylaczone (wsteczna zgodnosc). */
const REJECT_OFFERS = arg('reject-offers', '1') !== '0';
/** R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1: --endturn-helper 1 = koniec tury przez wspolny pomocnik advanceTurn
 * (live-harness-endturn.cjs: oferty, pokoj wymuszony, bramka NNS, okna modalne, bitwy; z logiem blokad). Domyslnie 0 = dotychczasowa sciezka bez zmian. */
const ENDTURN_HELPER = arg('endturn-helper', '0') === '1';
const { advanceTurn } = require('./live-harness-endturn.cjs');
/** R-WEB-ECONOMY-ERA-REBALANCE-FLAG-Q1: --rebalance 0|1 = ustawia flagę rebalansu epok przez hak civTest
 * (`__econRebalanceMeasure.setEnabled`). Brak opcji = hak nie jest ruszany (zachowanie sprzed zmiany).
 * Stan flagi (odczyt po ustawieniu) zapisywany w każdym rekordzie tury (`ecoRebalance`) i w summary (`rebalance`). */
const REBALANCE_ARG = process.argv.indexOf('--rebalance') >= 0 ? arg('rebalance', '0') === '1' : null;
/** R-WEB-VERIFY-LIVE-A-UNIT-COSTS-AI-MEASURE-Q1: --pace niski|normalny|wysoki = tempo „Koszty jednostek" gracza
 * (player.kosztJednostekPace, ustawiane hakiem ?civTest=1 PRZED pierwsza tura). Domyslnie normalny = domyslne ustawienie nowej gry. */
const PACE = arg('pace', 'normalny');
/** R-WEB-VERIFY-LIVE-A2-UNIT-COST-DISBAND-COUNTER-SEED7-Q1: --unit-flow 1 = w kazdym wierszu tury pole `unitFlow`
 * (hak __aiEconomyMeasure.unitFlowTurn: przyrost id jednostek + przyczyny zejscia per wlasciciel). Domyslnie 0 (zachowanie bez zmian). */
const UNIT_FLOW = arg('unit-flow', '0') === '1';
if (!['niski', 'normalny', 'wysoki'].includes(PACE)) throw new Error('--pace: dozwolone niski|normalny|wysoki (podano ' + PACE + ')');
/** R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1 (obrona r1, zarzut 4): --difficulty latwy|normalny|trudny = poziom gry przekazany do
 * __nnsMeasureDebug.startGame (difficulty). Domyslnie trudny = MAKSIMUM (zasada testowania 2026-11-26). */
const DIFFICULTY = arg('difficulty', 'trudny');
/** ALLIANCEMEAS: liczba cywilizacji w kreatorze (Standardowy, epoka Brazu: max = 8 wg e-start-params.json skala_mapy). */
const CIV_TYPES = parseInt(arg('civ-types', '8'), 10);
/** OBRONA r2 (zarzut 1): --diplo latwa|normalna|trudna = poziom „Dyplomacja i wojna” ustawiany w haku startGame (overlay testowy civTest, identyczny w bazie i kandydacie). Domyslnie trudna = MAKSIMUM. */
const DIPLO = arg('diplo', 'trudna');
if (!['latwa', 'normalna', 'trudna'].includes(DIPLO)) throw new Error('--diplo: dozwolone latwa|normalna|trudna (podano ' + DIPLO + ')');
/** ALLIANCEMEAS: read-back ustawien po starcie (trudnosc, tempo kosztow jednostek, liczba wlascicieli). */
let READBACK = null;
if (!['latwy', 'normalny', 'trudny'].includes(DIFFICULTY)) throw new Error('--difficulty: dozwolone latwy|normalny|trudny (podano ' + DIFFICULTY + ')');
/** Hasz mapy startowej (mapSnapshot z zapisu, ten sam format co zapis gry); ustawiany przy pierwszym stateHash. */
let MAP_HASH = null;
let REBALANCE_FLAG_STATE = null;
const SLOT = 'ai-econ-s' + SEED;
const HASH_IGNORED = ['units[].stackGroupId(null)', 'cities[].budowaLista(gdy [])', 'cities[].magazynZywnosci(gdy 0)', 'cities[].postepBudynkowUsuniete(gdy {})', 'resourceLedgerHistory(#432)'];
const CHROME = process.env.CHROME_PATH || (require(path.join(TOOLS, '_chrome-path.cjs')).resolveChromePath() || '/usr/bin/chromium');
const TURN_TIMEOUT_MS = 300000;
/** Prefiks zrzutow migawek (diagnostyka, tylko przy SNAP_DUMP); w wznowieniu 'res'. */
let SNAP_PREFIX = process.env.SNAP_DUMP || '';
/** Tura startowa biezacego segmentu (po wczytaniu slotu); pierwsza tura po niej = rozgrzewka (odrzucana w analizie). */
let RUN_START_TURN = 0;

/** Liczniki przebiegu (zapisywane w state.json po KAZDEJ turze i w summary.json). */
const COUNTER_KEYS = ['gateActiveTurns', 'bypassApplied', 'stuckQueueHeals', 'battlesAuto',
  'diploAudienceClosed', 'armyMergeClosed', 'techNoticeClosed',
  // R-WEB-MEASURE-RUNNERS-REJECT-AI-OFFERS-Q1: aiOffersRejected = POTWIERDZONE odrzucenia (wpis zniknal),
  // aiOffersRejectAttempts = PROBY (wywolania reject). Nie mieszac: proba bez skutku nie jest odrzuceniem.
  'aiOffersRejected', 'aiOffersRejectAttempts',
  // R-WEB-MEASURE-STALL-FORCED-PEACE-Q1: potwierdzone akceptacje pokoju wymuszonego z graczem (klik znikl z kolejki).
  'forcedPeaceAccepted'];
/** Klucze blokad modalnych (= liczniki zamkniec). */
const MODAL_KEYS = ['diploAudienceClosed', 'armyMergeClosed', 'techNoticeClosed'];

function newCtx(src) {
  const c = {};
  for (const k of COUNTER_KEYS) c[k] = (src && typeof src[k] === 'number') ? src[k] : 0;
  return c;
}
function countersOf(c) {
  const o = {};
  for (const k of COUNTER_KEYS) o[k] = c[k];
  return o;
}

const wait = ms => new Promise(r => setTimeout(r, ms));
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

/**
 * Zamyka otwarte blokady modalne konca tury (uruchamiane w PRZEGLADARCE). Zwraca liste kluczy zamknietych w tym
 * wywolaniu. Klik na przycisk zamkniecia = to, co zrobilby gracz. Blokada bez przycisku nie jest zamykana (zostaje
 * w zrzucie DOM przy zatrzymaniu).
 */
function closeModalsInPage(techSel) {
  // techSel = {side, main} -- selektory z measure-close-modals.cjs (TECH_SIDE_CLOSE_SEL / TECH_MAIN_CLOSE_SEL), podawane argumentem.
  const closed = [];
  const aud = document.querySelector('.civ-diplo-aud');
  if (aud && aud.style.display !== 'none') {
    const b = aud.querySelector('.civ-diplo-aud-back');
    if (b) { b.click(); closed.push('diploAudienceClosed'); }
  }
  if (document.getElementById('civ-amp-title')) {
    const b = document.querySelector('.civ-amp-btn-sep');
    if (b) { b.click(); closed.push('armyMergeClosed'); }
  }
  const tn = document.getElementById('civ-tech-discovery-notice-host');
  if (tn) {
    // R-WEB-MEASURE-STALL-T72-T80-Q1: aktualna karta ma ✕ `.tdn-entity-close` (bez data-act); karta boczna zamykana pierwsza.
    const b = tn.querySelector(techSel.side) || tn.querySelector(techSel.main);
    if (b) { b.click(); closed.push('techNoticeClosed'); }
  }
  return closed;
}

/** Stan blokad (w przegladarce): czy otwarte + fragment DOM otwartej blokady (diagnostyka zatrzymania). */
function blockerDumpInPage() {
  const aud = document.querySelector('.civ-diplo-aud');
  const amp = document.getElementById('civ-amp-title');
  const tn = document.getElementById('civ-tech-discovery-notice-host');
  const out = { diploAudience: !!aud && aud.style.display !== 'none', armyMerge: !!amp, techNotice: !!tn, dom: null };
  const el = out.diploAudience ? aud : (out.armyMerge ? amp : (out.techNotice ? tn : null));
  if (el) out.dom = String(el.outerHTML).slice(0, 400);
  return out;
}

/** Blokady modalne nadal otwarte (ten sam predykat co closeModalsInPage; uruchamiane w PRZEGLADARCE). */
function openModalKeysInPage() {
  const open = [];
  const aud = document.querySelector('.civ-diplo-aud');
  if (aud && aud.style.display !== 'none') open.push('diploAudienceClosed');
  if (document.getElementById('civ-amp-title')) open.push('armyMergeClosed');
  if (document.getElementById('civ-tech-discovery-notice-host')) open.push('techNoticeClosed');
  return open;
}

/**
 * Zamyka blokady modalne az do skutku (max 20 kursow). Zamkniecie jest liczone w ctx DOPIERO po sprawdzeniu, ze blokada
 * zniknela po kliknieciu (300 ms); klik bez skutku NIE podbija licznika. Zwraca liste kluczy, ktorych klik nie zamknal
 * (pusta = wszystko zamkniete). Gdy klik 3x z rzedu nie daje skutku, petla konczy sie i zapisuje zrzut DOM na stderr.
 */
async function closeEndTurnModals(page, ctx) {
  // Zwraca klucze, ktore klik zostawil otwarte W OSTATNIEJ ISTOTNEJ ITERACJI (nie sumuje historii: karta boczna
  // zamknieta w iteracji k i glowna w k+1 nie daje falszywego „niezamknietego”).
  let stuck = [];
  let noEffect = 0;
  for (let k = 0; k < 20; k++) {
    const clicked = await page.evaluate(closeModalsInPage, TECH_SEL);
    if (clicked.length === 0) return stuck;
    await wait(300);
    const still = await page.evaluate(openModalKeysInPage);
    stuck = clicked.filter(key => still.includes(key));
    let effect = false;
    for (const key of clicked) {
      if (!still.includes(key)) { ctx[key]++; effect = true; }
    }
    if (effect) noEffect = 0;
    else if (++noEffect >= 3) {
      console.error('[econ] blokada nie znika po kliknieciu (3 proby): ' + JSON.stringify(await page.evaluate(blockerDumpInPage)));
      break;
    }
  }
  return stuck;
}

/**
 * R-WEB-AI-UPKEEP-ONOFF-MEASURE-100T-Q1 (r3, przeniesione na main w R-WEB-AI-UPKEEP-ONOFF-TOOLS-PORT-Q1):
 * wojny aktywne per tura -- TYLKO ODCZYT, z haka `window.__truceTestDebug.pairState(a, b).status` (status === 'wojna').
 * Pary: wszyscy wlasciciele z wierszy metryk. Brak haka -> `null` (NIE ZMIERZONO, nie zero).
 * Uruchamiane w PRZEGLADARCE.
 */
function warsInPage(ownerIds) {
  const t = window.__truceTestDebug;
  if (!t || typeof t.pairState !== 'function') return null;
  const pairs = [];
  for (let i = 0; i < ownerIds.length; i++) {
    for (let j = i + 1; j < ownerIds.length; j++) {
      let st = null;
      try { st = t.pairState(ownerIds[i], ownerIds[j]).status; } catch (_) { st = null; }
      if (st === 'wojna') pairs.push([ownerIds[i], ownerIds[j]]);
    }
  }
  return { active: pairs.length, withPlayer: pairs.filter(p => p[0] === 0 || p[1] === 0).length,
    aiAi: pairs.filter(p => p[0] !== 0 && p[1] !== 0).length, pairs };
}

/** ALLIANCEMEAS: odczyt TYLKO ODCZYTOWY w przegladarce: pary wlascicieli z __diploHarderMeasure.metrics()
 * (status: wojna/pokoj/neutralni; pokoj: 'sojusz' = formalny traktat sojuszu, 'nap', 'pokoj' albo null
 * (null też w wojnie, bo resolvePokojTrustTier zwraca undefined przy wojnie); typWojny) oraz
 * wojny epoki z __eraWarMeasure.state().wojneEpoki. Zadnego hooka nie dodano do gra/. */
function diploInPage() {
  const h = window.__diploHarderMeasure;
  if (!h || typeof h.metrics !== 'function') return { ok: false, why: 'brak __diploHarderMeasure' };
  const m = h.metrics();
  const pairs = m.pairs.map(p => [p.a, p.b, p.status, p.pokoj == null ? null : p.pokoj, p.typWojny == null ? null : p.typWojny, p.aiAi ? 1 : 0]);
  let wojneEpoki = null;
  try { const st = window.__eraWarMeasure.state(); wojneEpoki = st && st.wojneEpoki != null ? st.wojneEpoki : null; } catch (e) { wojneEpoki = 'ERR:' + String(e).slice(0, 120); }
  return { ok: true, turn: m.turn, gracz: m.gracz, owners: m.owners, pairs, wojneEpoki };
}

/** Wojny z listy wlascicieli wiersza metryk (uruchamia warsInPage w przegladarce). */
async function collectWars(page, owners) {
  try { return await page.evaluate(warsInPage, owners.map(o => o.owner)); } catch (e) { return null; }
}

/**
 * Licznik bramki utrzymania armii AI: `window.__aiUpkeepGateStats`. Hak NIE istnieje w main (licznik byl tylko
 * w kopii kandydata r3, evidence/r3/upkeep-gate-counter.patch) -> `null` = NIE ZMIERZONO. Nie dodawany do src.
 */
async function readGateStats(page) {
  try { return await page.evaluate(() => (window.__aiUpkeepGateStats ? JSON.parse(JSON.stringify(window.__aiUpkeepGateStats)) : null)); } catch (_) { return null; }
}
/** Delta licznikow bramki (po - przed) w obrebie jednej tury; reset licznika (nowa sesja) -> delta = po. */
function gateDelta(before, after) {
  if (!after) return null;
  const d = {};
  for (const k of ['calls', 'flagOff', 'noTickData', 'allowed', 'blocked']) {
    const a = Number(after[k] || 0), b = before ? Number(before[k] || 0) : 0;
    d[k] = a >= b ? a - b : a;
  }
  d.cum = { calls: after.calls || 0, blocked: after.blocked || 0 };
  return d;
}

function ensureBuild() {
  if (arg('build', '0') !== '1' && fs.existsSync(path.join(DIST, 'index.html'))) return;
  console.log('[econ] build vite -> ' + DIST);
  execSync(`node ./node_modules/vite/bin/vite.js build --outDir ${JSON.stringify(DIST)} --emptyOutDir`,
    { cwd: GRA_DIR, stdio: 'pipe', timeout: 500000 });
}

async function launch(chromium, profileDir) {
  const args = ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'];
  // R-WEB-MEASURE-STALL-T72-T80-Q1: opcjonalne dodatkowe flagi Chromium (np. "--mute-audio") z env MEASURE_CHROME_ARGS; domyslnie puste.
  for (const a of (process.env.MEASURE_CHROME_ARGS || '').split(/\s+/).filter(Boolean)) args.push(a);
  const o = { headless: true, args, viewport: { width: 1280, height: 800 }, executablePath: CHROME };
  return chromium.launchPersistentContext(profileDir, o);
}

/** Start: `newgame` (domyslnie) = prawdziwa nowa gra (__nnsMeasureDebug.startGame -> doStartGame), bez scenariusza playtest;
 *  `playtest` = scenariusz ?playtest=mapa (ustawia podzialPracy miasta, ktorego zapis gry nie zachowuje). */
const START = arg('start', 'newgame');
function gameUrl() {
  const base = 'file://' + path.join(DIST, 'index.html');
  return START === 'playtest' ? base + '?playtest=mapa&civTest=1&civSeed=' + SEED : base + '?civTest=1&civSeed=' + SEED;
}

/** Zdarzenia strony (bledy, awarie, nawigacja) -> <out>/seed<S>.events.log; bez tego awaria wyglada jak timeout tury. */
function attachDiagnostics(page) {
  const log = (kind, msg) => { try { fs.appendFileSync(path.join(OUT, `seed${SEED}.events.log`), `${new Date().toISOString()} ${kind} ${String(msg).slice(0, 400)}\n`); } catch (_) {} };
  page.on('pageerror', e => log('pageerror', e && e.message));
  page.on('crash', () => log('crash', 'strona przegladarki padla'));
  page.on('close', () => log('close', 'strona zamknieta'));
  page.on('console', m => { if (m.type() === 'error') log('console-error', m.text()); const tx = m.text(); if (tx.startsWith('[COALDBG]')) { try { fs.appendFileSync(path.join(OUT, 'coaldbg.jsonl'), tx.slice(9).trim() + '\n'); } catch (_) {} } else if (tx.startsWith('[COALDBG-DECL]')) { try { fs.appendFileSync(path.join(OUT, 'decl.jsonl'), tx.slice(14).trim() + '\n'); } catch (_) {} } else if (/Koalicj|koalicyjn|towarzysz|wspóln[ae] wojn/i.test(tx)) log('console-coal', tx); });
  require(path.join(TOOLS, 'measure-close-modals.cjs')).attachEndTurnBlockLog(page, log); // R-WEB-MEASURE-STALL-T72-T80-Q1: powody blokady „Zakoncz ture”
  page.on('framenavigated', f => { if (f === page.mainFrame()) log('navigate', f.url().slice(0, 120)); });
}

/** Wycisza zwyciestwo/porazke dla pomiaru (jak trade-runner): bez tego koniec gry przerywa 100-turowy przebieg. */
async function suppressVictory(page) {
  await page.evaluate(() => { const t = window.__truceTestDebug; if (t && t.suppressVictoryForTest) t.suppressVictoryForTest(); });
}

async function openGame(ctx, { fresh }) {
  const page = ctx.pages()[0] || await ctx.newPage();
  attachDiagnostics(page);
  await page.goto(gameUrl(), { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__aiTradeWiringTestDebug && !!window.__aiEconomyMeasure && !!window.__detHarness, null, { timeout: 180000 });
  if (REBALANCE_ARG !== null) {
    await page.waitForFunction(() => !!window.__econRebalanceMeasure, null, { timeout: 60000 });
    REBALANCE_FLAG_STATE = await page.evaluate((on) => window.__econRebalanceMeasure.setEnabled(on), REBALANCE_ARG);
  }
  if (START === 'newgame') {
    await page.evaluate(([seed, difficulty, civTypes, diplo]) => window.__nnsMeasureDebug.startGame({ seed, difficulty, civTypes, diplomacyWarLevel: diplo }), [SEED, DIFFICULTY, CIV_TYPES, DIPLO]);
    await page.waitForFunction(() => { try { return window.__aiTradeWiringTestDebug.state().turn >= 1; } catch (_) { return false; } }, null, { timeout: 180000 });
    // r3: doStartGame jest asynchroniczny -- klastry AI/miasta-panstwa powstaja DOPIERO po zniknieciu nakladki
    // „Tworzenie swiata”. Zalozenie miasta gracza przed tym (r1/r2) dawalo AI = 0 miast. Czekamy jak ai-army-live-measure.cjs.
    await page.waitForFunction(() => {
      const ov = Array.from(document.querySelectorAll('*')).some(el => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      return !ov && window.__nnsMeasureDebug.awaitingFirstCity() === true;
    }, null, { timeout: 600000, polling: 500 });
  }
  if (fresh) {
    const ok = await page.evaluate(() => window.__aiTradeWiringTestDebug.foundFirstCity());
    if (!ok) throw new Error('nie udalo sie zalozyc miasta gracza (foundFirstCity=false)');
  }
  await suppressVictory(page);
  READBACK = await page.evaluate(() => ({ settings: window.__settingsLive ? window.__settingsLive.getSettings() : null, owners: window.__diploHarderMeasure ? window.__diploHarderMeasure.metrics().owners : null, civTypesRequested: null })).catch(e => ({ err: String(e).slice(0, 200) }));
  if (PLAYER_AI) {
    await page.evaluate(() => window.__aiEconomyMeasure.setPlayerAiAutopilotForTest(true));
    const on = await page.evaluate(() => window.__aiEconomyMeasure.playerAiAutopilotForTestState());
    console.log('[econ] player-ai autopilot=' + on);
  }
  if (FAST) await page.evaluate(() => window.__aiTradeWiringTestDebug.setFastMode(true));
  // R-WEB-LEDGER-PERF-DEFAULT-CONFIG-MEASURE-Q1: wariant OFF = zapis do ksiegi zrodel wylaczony przez
  // __ledgerTestDebug.setRecording(false) (stan gry nietkniety, tylko zapis do ksiegi). Wariant ON = domyslnie.
  if (LEDGER_OFF) {
    const rec = await page.evaluate(() => { try { return window.__ledgerTestDebug.setRecording(false); } catch (e) { return 'ERR:' + String(e); } });
    try { fs.appendFileSync(path.join(OUT, `seed${SEED}.events.log`), `${new Date().toISOString()} ledger-mode off recording=${rec}\n`); } catch (_) {}
    if (rec !== false) throw new Error('ledger-off: setRecording(false) nie ustawil trybu (wynik=' + rec + ')');
  }
  return page;
}

async function turnOf(page) {
  return page.evaluate(() => window.__aiTradeWiringTestDebug.state().turn);
}

/**
 * Okna bitwy blokuja koniec tury (preBattleOpen / odlozona auto-bitwa). Rozstrzygniecie jak gracz (przycisk „Auto”
 * albo flush odlozonej bitwy, zamkniecie podsumowania), powtarzane az canEnd(). Liczone jawnie (battlesAuto).
 * Przed kazda iteracja zamykane sa blokady modalne (closeEndTurnModals).
 */
async function clearBattles(page, ctxState) {
  let n = 0;
  // r3: przy ~41 wlascicielach w turze bywa wiele odlozonych bitew (kazda = flush + „Auto” + podsumowanie), a 12 iteracji
  // konczylo przebieg w t51 (seed 4242, pendingAuto=true). Petla trwa do 400 iteracji (~2 min); stop dopiero gdy czysto 2x z rzedu.
  let clean = 0;
  for (let k = 0; k < 400; k++) {
    await closeEndTurnModals(page, ctxState);
    const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
    if (!bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen && !bs.resolving) { if (++clean >= 2) break; await wait(150); continue; }
    clean = 0;
    const act = await page.evaluate(() => {
      const h = window.__aiTradeWiringTestDebug;
      const b = document.querySelector('.pb-overlay [data-act="auto"]');
      if (b) { b.click(); return 'auto'; }
      if (h.closeBattleSummary()) return 'summary';
      if (h.flushBattles()) return 'flush';
      return 'wait';
    });
    if (act === 'auto') n++;
    await wait(act === 'wait' ? 300 : 150);
  }
  return n;
}

/** Diagnostyka zatrzymania: stan bitew/kolejki + blokady modalne z DOM. */
async function stopDump(page, extra) {
  try {
    const modal = await page.evaluate(blockerDumpInPage);
    return Object.assign({ modal }, extra);
  } catch (e) {
    return Object.assign({ modal: 'niedostepne: ' + String(e && e.message).slice(0, 120) }, extra);
  }
}

/**
 * R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1: tura przez advanceTurn (tryb --endturn-helper 1). Zapis rekordu jak w playOneTurn
 * (te same pola metryk), plus `endTurnHelper` (liczba obsluzen per typ blokady) i `helperAttempts`.
 */
async function playOneTurnHelper(page, ctxState, { t0, before, gateBefore, modalDelta }) {
  const logLine = e => { try { fs.appendFileSync(path.join(OUT, `seed${SEED}.events.log`), `${new Date().toISOString()} ${e.kind} ${JSON.stringify(e).slice(0, 400)}\n`); } catch (_) {} };
  const adv = await advanceTurn(page, { log: logLine, bypassNns: BYPASS, goldBoost: GOLD, foodBoost: FOOD, turnTimeoutMs: TURN_TIMEOUT_MS, pollMs: 250 });
  if (!adv.advanced) return { stop: 'endturn-helper:' + adv.reason, tura: before, why: await stopDump(page, { helper: adv }) };
  const cnt = {};
  for (const h of adv.handled) cnt[h.type] = (cnt[h.type] || 0) + 1;
  // Liczniki przebiegu (summary) z obsluzen helpera -- te same klucze co w sciezce bez helpera (zarzut 7 r1).
  const num = (d, re) => { const m = re.exec(d || ''); return m ? Number(m[1]) : 0; };
  for (const h of adv.handled) {
    if (h.type === 'nns') { ctxState.bypassApplied++; ctxState.gateActiveTurns++; }
    else if (h.type === 'diploAudience') ctxState.diploAudienceClosed++;
    else if (h.type === 'armyMerge') ctxState.armyMergeClosed++;
    else if (h.type === 'techNotice') ctxState.techNoticeClosed++;
    else if (h.type === 'battle' && h.detail === 'auto') ctxState.battlesAuto++;
    else if (h.type === 'offer') {
      ctxState.aiOffersRejected += num(h.detail, /odrzucono=(\d+)/);
      ctxState.aiOffersRejectAttempts += num(h.detail, /proby=(\d+)/);
    } else if (h.type === 'forcedPeace') ctxState.forcedPeaceAccepted += num(h.detail, /zaakceptowano=(\d+)/);
  }
  const after = adv.turnAfter;
  const m = await page.evaluate(() => window.__aiEconomyMeasure.metrics());
  const rec = { seed: SEED, turn: after, endTurnHelper: cnt, helperAttempts: adv.attempts, modalClosedThisTurn: modalDelta(),
    owners: m.owners, terytorium: m.terytorium, diag: m.diag, niezmierzone: m.niezmierzone, sec: Math.round((Date.now() - t0) / 100) / 10,
    ledgerRecording: LEDGER_OFF ? 'off' : 'on', ecoRebalance: REBALANCE_FLAG_STATE, unitCostPace: PACE,
    forcedPeaceAccepted: ctxState.forcedPeaceAccepted || 0 };
  rec.wars = await collectWars(page, m.owners);
  rec.dipl = await page.evaluate(diploInPage).catch(e => ({ ok: false, why: String(e).slice(0, 200) }));
  // ALLYDIAG: migawka licznikow (skumulowane) + rozklad Zaufania/Relacji AI<->AI w tej turze (tylko odczyt).
  rec.allyDiag = await page.evaluate(() => (window.__allyDiag ? window.__allyDiag.snapshot() : null)).catch(e => ({ err: String(e).slice(0, 200) }));
  rec.upkeepGate = gateDelta(gateBefore, await readGateStats(page));
  if (HASH) rec.stateHash = await stateHash(page, SNAP_PREFIX ? path.join(OUT, `${SNAP_PREFIX}-t${after}.json`) : null);
  return { rec };
}

/** Jedna tura: bramka NNS gracza (opcjonalnie dosypka), koniec tury, pomiar. Zwraca rekord albo {stop: powod}. */
async function playOneTurn(page, ctxState) {
  const t0 = Date.now();
  const before = await turnOf(page);
  const gateBefore = await readGateStats(page);
  const modalBefore = {};
  for (const k of MODAL_KEYS) modalBefore[k] = ctxState[k];
  const modalDelta = () => { const d = {}; for (const k of MODAL_KEYS) d[k] = ctxState[k] - modalBefore[k]; return d; };
  if (ENDTURN_HELPER) return playOneTurnHelper(page, ctxState, { t0, before, gateBefore, modalDelta });
  const blocked = await page.evaluate(() => window.__aiTradeWiringTestDebug.nnsGateBlocked());
  const bypass = { gold: 0, food: 0, applied: false };
  if (blocked) {
    ctxState.gateActiveTurns++;
    if (BYPASS) {
      await page.evaluate(([g]) => window.__aiTradeWiringTestDebug.grantPlayerGold(g), [GOLD]);
      await page.evaluate(([f]) => window.__aiTradeWiringTestDebug.grantPlayerFood(f), [FOOD]);
      bypass.gold = GOLD; bypass.food = FOOD; bypass.applied = true;
      ctxState.bypassApplied++;
      const still = await page.evaluate(() => window.__aiTradeWiringTestDebug.nnsGateBlocked());
      if (still) return { stop: 'gate-blocked-after-bypass', tura: before };
    } else {
      return { stop: 'gate-blocked (bypass wylaczony)', tura: before };
    }
  }
  // Blokady modalne (audiencja, panel armii, karta technologii) zamykane jak gracz PRZED bitwami i przed endTurn.
  await closeEndTurnModals(page, ctxState);
  const battlesAuto = await clearBattles(page, ctxState);
  ctxState.battlesAuto = (ctxState.battlesAuto || 0) + battlesAuto;
  // R-WEB-MEASURE-RUNNERS-REJECT-AI-OFFERS-Q1: wiszaca oferta AI->gracz blokuje koniec tury; pasywny gracz ja odrzuca
  // PRZED sprawdzeniem canEnd (bez ofert: zero zmian stanu gry, tylko odczyt stolu). Liczniki w ctxState i w wierszu tury.
  const offersRec = { confirmed: 0, attempts: 0 };
  const countOffers = o => {
    offersRec.confirmed += o.confirmed; offersRec.attempts += o.attempts;
    ctxState.aiOffersRejected = (ctxState.aiOffersRejected || 0) + o.confirmed;
    ctxState.aiOffersRejectAttempts = (ctxState.aiOffersRejectAttempts || 0) + o.attempts;
  };
  const seenOffers = new Set(); // proby liczone raz na id oferty w tej turze
  if (REJECT_OFFERS) { countOffers(await rejectAwaitingAiOffers(page, seenOffers)); await clearBattles(page, ctxState); }
  // R-WEB-MEASURE-STALL-FORCED-PEACE-Q1: wiszacy pokoj wymuszony blokuje „Zakoncz ture” -- gracz-pomiarowy go akceptuje (no-op bez kolejki).
  await acceptForcedPeace(page, ctxState, wait);
  let canEnd = await page.evaluate(() => window.__aiTradeWiringTestDebug.canEnd());
  if (!canEnd && REJECT_OFFERS) {
    // Druga proba: odrzucenie moze odslonic kolejna oferte w kolejce stolu (jak w diplomacy-harder-measure-run.cjs).
    countOffers(await rejectAwaitingAiOffers(page, seenOffers));
    canEnd = await page.evaluate(() => window.__aiTradeWiringTestDebug.canEnd());
  }
  // r3: odlozona auto-bitwa potrafi zalegac w kolejce (pendingAuto=true, nic nie otwarte; seed 4242 t51). Gra leczy to
  // dopiero przy PROBIE zakonczenia tury (healStuckDeferredPreBattleQueueOnEndTurnAttempt, prog 8 s) -- tak jak gracz,
  // ktory klika „Zakoncz ture”. Harness robi to samo (do 3 prob, liczone w stuckQueueHeals) i NIE ukrywa faktu w wyniku.
  for (let k = 0; !canEnd && k < 3; k++) {
    const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
    if (!bs.pendingAuto || bs.preBattleOpen || bs.sceneOpen || bs.summaryOpen) break;
    await wait(9000);
    await closeEndTurnModals(page, ctxState);
    await page.evaluate(() => window.__aiTradeWiringTestDebug.endTurn());
    await wait(1500);
    await closeEndTurnModals(page, ctxState);
    ctxState.stuckQueueHeals = (ctxState.stuckQueueHeals || 0) + 1;
    ctxState.battlesAuto += await clearBattles(page, ctxState);
    canEnd = await page.evaluate(() => window.__aiTradeWiringTestDebug.canEnd());
    if ((await turnOf(page)) > before) canEnd = false;
  }
  if ((await turnOf(page)) > before) {
    // proba zakonczenia tury (leczenie kolejki) od razu zakonczyla ture -- zapisz rekord jak zwykla tura
    const afterH = await turnOf(page);
    const mH = await page.evaluate(() => window.__aiEconomyMeasure.metrics());
    const recH = { seed: SEED, turn: afterH, gateBlockedBeforeEnd: blocked, bypass, battlesAuto, stuckQueueHealEndedTurn: true,
      modalClosedThisTurn: modalDelta(),
      owners: mH.owners, diag: mH.diag, niezmierzone: mH.niezmierzone, sec: Math.round((Date.now() - t0) / 100) / 10,
      aiOffersRejected: offersRec.confirmed, aiOffersRejectAttempts: offersRec.attempts };
    if (UNIT_FLOW) recH.unitFlow = await page.evaluate(() => window.__aiEconomyMeasure.unitFlowTurn());
    recH.wars = await collectWars(page, mH.owners);
    recH.allyDiag = await page.evaluate(() => (window.__allyDiag ? window.__allyDiag.snapshot() : null)).catch(e => ({ err: String(e).slice(0, 200) }));
    recH.upkeepGate = gateDelta(gateBefore, await readGateStats(page));
    if (HASH) recH.stateHash = await stateHash(page, null);
    return { rec: recH };
  }
  if (!canEnd) {
    const why = await page.evaluate(() => ({ battle: window.__aiTradeWiringTestDebug.battleState(), pending: window.__aiTradeWiringTestDebug.state().pending.length }));
    return { stop: 'cannot-end', tura: before, why: await stopDump(page, { gra: why }) };
  }
  await closeEndTurnModals(page, ctxState);
  await page.evaluate(() => window.__aiTradeWiringTestDebug.endTurn());
  // Czekanie na koniec tury z zamykaniem blokad, ktore gra otworzy w trakcie tury (audiencja, panel armii, karta techn.).
  const deadline = Date.now() + TURN_TIMEOUT_MS;
  let advanced = false;
  let turnErr = null;
  while (!advanced && Date.now() < deadline) {
    try {
      advanced = await page.evaluate(t => window.__aiTradeWiringTestDebug.state().turn > t && !window.__aiTradeWiringTestDebug.isEndTurnInProgress(), before);
      if (!advanced) await closeEndTurnModals(page, ctxState);
    } catch (e) { turnErr = e; break; }
    if (!advanced) await wait(250);
  }
  if (!advanced) {
    let why = null;
    try { why = await page.evaluate(() => ({ turn: window.__aiTradeWiringTestDebug.state().turn, inProgress: window.__aiTradeWiringTestDebug.isEndTurnInProgress(), battle: window.__aiTradeWiringTestDebug.battleState(), canEnd: window.__aiTradeWiringTestDebug.canEnd() })); } catch (e) { why = 'strona niedostepna: ' + String(e && e.message).slice(0, 160); }
    if (turnErr) why = Object.assign({ blad: String(turnErr && turnErr.message).slice(0, 160) }, typeof why === 'object' ? why : { opis: why });
    return { stop: 'endturn-timeout', tura: before, why: await stopDump(page, { gra: why }) };
  }
  const after = await turnOf(page);
  const m = await page.evaluate(() => window.__aiEconomyMeasure.metrics());
  const rec = {
    seed: SEED, turn: after, gateBlockedBeforeEnd: blocked, bypass, battlesAuto, modalClosedThisTurn: modalDelta(),
    offersRejectedTotal: ctxState.aiOffersRejected || 0, owners: m.owners, terytorium: m.terytorium, diag: m.diag, niezmierzone: m.niezmierzone, sec: Math.round((Date.now() - t0) / 100) / 10,
    load1: Math.round(os.loadavg()[0] * 100) / 100,
    ledgerRecording: LEDGER_OFF ? 'off' : 'on',
    ecoRebalance: REBALANCE_FLAG_STATE,
    unitCostPace: PACE,
    aiOffersRejected: offersRec.confirmed, aiOffersRejectAttempts: offersRec.attempts,
    forcedPeaceAccepted: ctxState.forcedPeaceAccepted || 0,
  };
  if (UNIT_FLOW) rec.unitFlow = await page.evaluate(() => window.__aiEconomyMeasure.unitFlowTurn());
  rec.wars = await collectWars(page, m.owners);
  rec.upkeepGate = gateDelta(gateBefore, await readGateStats(page));
  // R-WEB-LEDGER-PERF-DEFAULT-CONFIG-MEASURE-Q1: rozmiar dziennika w pamieci (co 10 tur, tura koncowa i pierwsza tura po starcie segmentu; poza pomiarem tury).
  if (after % 10 === 0 || after === TURNS || after === RUN_START_TURN + 1) {
    try { rec.ledgerStats = await page.evaluate(() => window.__aiEconomyMeasure.ledgerStats()); } catch (e) { rec.ledgerStats = 'ERR:' + String(e); }
  }
  if (HASH) rec.stateHash = await stateHash(page, SNAP_PREFIX ? path.join(OUT, `${SNAP_PREFIX}-t${after}.json`) : null);
  return { rec };
}

/** Skrot stanu gry: zapis realnej migawki (buildSaveGameSnapshot) BEZ pola meta (znaczniki czasu/sesji). */
async function stateHash(page, dumpTo) {
  const out = await page.evaluate(() => {
    const o = JSON.parse(window.__detHarness.snapshotJson());
    delete o.meta;
    // NORMALIZACJA HASZU (R-WEB-SAVE-LOAD-ROUNDTRIP-STATE-DRIFT-Q1 r3) -- ZNANE roznice bez wplywu na przyszle tury:
    //  * units[].stackGroupId: artefakt Date.now() (zgoda orkiestratora r2);
    //  * cities[].budowaLista/magazynZywnosci/postepBudynkowUsuniete: wczytanie dopisuje wartosc domyslna ([]/0/{}),
    //    przebieg ciagly trzyma pole nieobecne -- usuwane z hasza TYLKO gdy rowne domyslnej;
    //  * resourceLedgerHistory: osobny defekt #432 (dziennik 5 -> 0 po wczytaniu), nie wplywa na tick.
    // Lista jest raportowana w summary (hashIgnored) -- nic nie jest ukrywane po cichu.
    if (Array.isArray(o.units)) for (const u of o.units) { if (u && 'stackGroupId' in u) u.stackGroupId = null; }
    if (Array.isArray(o.cities)) for (const c of o.cities) {
      if (!c) continue;
      if (Array.isArray(c.budowaLista) && c.budowaLista.length === 0) delete c.budowaLista;
      if (c.magazynZywnosci === 0) delete c.magazynZywnosci;
      if (c.postepBudynkowUsuniete && typeof c.postepBudynkowUsuniete === 'object' && Object.keys(c.postepBudynkowUsuniete).length === 0) delete c.postepBudynkowUsuniete;
    }
    delete o.resourceLedgerHistory;
    // Mapa osobno (zarzut 5 r1): mapSnapshot = ten sam format co zapis gry (serializeMapForSave); bez normalizacji.
    return { json: JSON.stringify(o), map: JSON.stringify(o.mapSnapshot === undefined ? null : o.mapSnapshot) };
  });
  if (MAP_HASH === null && out.map !== 'null') MAP_HASH = sha(out.map);
  if (dumpTo) fs.writeFileSync(dumpTo, out.json);
  return sha(out.json);
}

function readState() {
  try { return JSON.parse(fs.readFileSync(path.join(OUT, `seed${SEED}.state.json`), 'utf8')); } catch (_) { return null; }
}
function writeState(s) { fs.writeFileSync(path.join(OUT, `seed${SEED}.state.json`), JSON.stringify(s, null, 2)); }

/** Przebieg od biezacej tury (lub od zapisu) do `stopAt`. Zapis slotu co EVERY tur; stan (w tym liczniki) po KAZDEJ turze. */
async function runSeries(ctx, { resumeFromSlot, stopAt }) {
  const page = await openGame(ctx, { fresh: !resumeFromSlot });
  // Liczniki startuja od wartosci ZAPISANYCH w slocie (nie z ostatniej tury), zeby wznowienie nie liczylo podwojnie.
  const st = resumeFromSlot ? (readState() || {}) : {};
  const ctxState = newCtx(st.slotCounters || null);
  if (resumeFromSlot) { await page.evaluate(slot => window.__aiTradeWiringTestDebug.loadSlot(slot), SLOT); await suppressVictory(page); }
  // R-WEB-VERIFY-LIVE-A: tempo kosztow jednostek. Nowa gra -> ustawiamy PACE; wznowienie -> stan z zapisu musi byc rowny PACE.
  if (!resumeFromSlot) {
    const got = await page.evaluate(p => window.__aiEconomyMeasure.setUnitCostPace(p), PACE);
    if (got !== PACE) throw new Error('setUnitCostPace: oczekiwano ' + PACE + ', jest ' + got);
    // OBRONA r2 (zarzut 2): READBACK w openGame() jest pobierany PRZED ustawieniem tempa; tu uzupelniamy po ustawieniu.
    if (READBACK && READBACK.settings) READBACK.settings.kosztJednostekPace = await page.evaluate(() => window.__settingsLive.getSettings().kosztJednostekPace);
  } else {
    const got = await page.evaluate(() => window.__aiEconomyMeasure.unitCostPaceState());
    if (got !== PACE) throw new Error('wznowienie: tempo w zapisie=' + got + ' != --pace ' + PACE);
  }
  const startTurn = await turnOf(page);
  RUN_START_TURN = startTurn;
  // Linia bazowa licznika przyrostu jednostek (po starcie lub wczytaniu slotu): delta pierwszej tury liczona od tego punktu.
  if (UNIT_FLOW) await page.evaluate(() => window.__aiEconomyMeasure.unitFlowTurn());
  let slotOk = !!resumeFromSlot;
  let slotTurn = startTurn;
  let slotCounters = countersOf(ctxState);
  // Obcina JSONL do tury startowej (wznowienie nie dubluje wierszy).
  const jsonlPath = path.join(OUT, `seed${SEED}.jsonl`);
  if (!resumeFromSlot) { try { fs.unlinkSync(jsonlPath); } catch (_) {} }
  if (resumeFromSlot && fs.existsSync(jsonlPath)) {
    const keep = fs.readFileSync(jsonlPath, 'utf8').split('\n').filter(l => l.trim() && JSON.parse(l).turn <= startTurn);
    fs.writeFileSync(jsonlPath, keep.map(l => l + '\n').join(''));
  }
  const stateOf = (extra) => Object.assign({ seed: SEED, slot: SLOT, saved: slotOk, slotTurn, slotCounters }, countersOf(ctxState), extra);
  const t0 = Date.now();
  let stop = null;
  let turn = startTurn;
  const rows = [];
  while (turn < stopAt) {
    if (BOOST_TURN > 0 && turn + 1 >= BOOST_TURN && boostTimes < BOOST_MAXN && (boostTimes === 0 || (BOOST_EVERY > 0 && turn - lastBoostTurn >= BOOST_EVERY))) {
      const b = await page.evaluate(([n]) => window.__nnsMeasureDebug.spawnAiUnits(0, n), [BOOST_N]);
      boostTimes++; lastBoostTurn = turn;
      fs.appendFileSync(path.join(OUT, 'boost.log'), JSON.stringify({ turnBefore: turn, boostNo: boostTimes, n: BOOST_N, res: b }) + '\n');
    }
    if (RT_AT.includes(turn) && !rtDone.has(turn)) {
      rtDone.add(turn);
      const rd = () => page.evaluate(() => ({ turn: window.__aiTradeWiringTestDebug.state().turn, coal: window.__coalMeasure.getState(), mem: window.__coalMeasure.getMemory() }));
      const pre = await rd();
      const slotName = 'coal-rt-t' + turn;
      const saved = await page.evaluate(slot => window.__aiTradeWiringTestDebug.quickSave(slot), slotName);
      let post = null, err = null;
      if (saved) {
        // zmiana stanu miedzy zapisem a wczytaniem (dowod, ze wczytanie naprawde nadpisuje): zerujemy koalicje i pamiec
        await page.evaluate(() => { window.__coalMeasure.setState(null); window.__coalMeasure.setMemory({}); });
        const wiped = await rd();
        try { await page.evaluate(slot => window.__aiTradeWiringTestDebug.loadSlot(slot), slotName); await suppressVictory(page); if (FAST) await page.evaluate(() => window.__aiTradeWiringTestDebug.setFastMode(true)); post = await rd(); } catch (e) { err = String(e).slice(0, 300); }
        fs.appendFileSync(path.join(OUT, 'roundtrip.jsonl'), JSON.stringify({ turn, saved, wipedBeforeLoad: { coal: wiped.coal, memKeys: Object.keys(wiped.mem || {}).length }, pre, post, err, coalEqual: JSON.stringify(pre.coal) === JSON.stringify(post && post.coal), memEqual: JSON.stringify(pre.mem) === JSON.stringify(post && post.mem) }) + '\n');
      } else fs.appendFileSync(path.join(OUT, 'roundtrip.jsonl'), JSON.stringify({ turn, saved, pre, note: 'quickSave odrzucony' }) + '\n');
    }
    if (RATIO_TARGET > 0 && BOOST_TURN > 0 && turn + 1 >= BOOST_TURN) {
      const s0 = await page.evaluate(() => window.__coalMeasure.strengths());
      const maxAi = Math.max(0, ...s0.ais.map(a => a.sila));
      let added = 0;
      if (maxAi > 0 && s0.player < RATIO_MIN * maxAi) {
        const need = Math.min(RATIO_CAP_PER_TURN, Math.ceil((RATIO_TARGET * maxAi - s0.player) / unitPts));
        if (need > 0) { await page.evaluate(([n]) => window.__nnsMeasureDebug.spawnAiUnits(0, n), [need]); added = need; boostTimes = Math.max(boostTimes, 1); }
      }
      const s1 = added ? await page.evaluate(() => window.__coalMeasure.strengths()) : s0;
      if (added > 0 && s1.player > s0.player) unitPts = (s1.player - s0.player) / added;
      fs.appendFileSync(path.join(OUT, 'topup.log'), JSON.stringify({ turnBefore: turn, maxAi, playerBefore: s0.player, added, playerAfter: s1.player, ratioAfter: maxAi > 0 ? Number((s1.player / maxAi).toFixed(3)) : null, unitPts }) + '\n');
    }
    if (SUPPLY && boostTimes > 0) await page.evaluate(() => { window.__nnsMeasureDebug.setPlayerTreasury(1e6); window.__nnsMeasureDebug.setPlayerGranary(1e6); });
    if (TRUST_N > 0 && TRUST_FROM > 0 && turn + 1 >= TRUST_FROM) {
      const tr = await page.evaluate(([k]) => { const ids = window.__coalMeasure.aiIds().slice(0, k); return window.__coalMeasure.setTrust(ids, 0); }, [TRUST_N]);
      if (turn % 5 === 0) fs.appendFileSync(path.join(OUT, 'trust.log'), JSON.stringify({ turn, tr }) + '\n');
    }
    const r = await playOneTurn(page, ctxState);
    if (r.stop) { stop = { reason: r.stop, tura: r.tura, why: r.why || null }; break; }
    turn = r.rec.turn;
    fs.appendFileSync(jsonlPath, JSON.stringify(r.rec) + '\n');
    try {
      const cs = await page.evaluate(() => ({ coal: window.__coalMeasure ? window.__coalMeasure.getState() : null, mem: window.__coalMeasure ? window.__coalMeasure.getMemory() : null,
        log: (window.__truceTestDebug && window.__truceTestDebug.warLogForTest ? window.__truceTestDebug.warLogForTest() : []).filter(e => /coalition|Koalicj/i.test((e.id || '') + (e.title || ''))) }));
      fs.appendFileSync(path.join(OUT, 'coalstate.jsonl'), JSON.stringify({ turn, coal: cs.coal, mem: cs.mem }) + '\n');
      for (const e of cs.log) if (!warLogSeen.has(e.id)) { warLogSeen.add(e.id); fs.appendFileSync(path.join(OUT, 'dziennik-koalicji.jsonl'), JSON.stringify({ turn, id: e.id, title: e.title, subtitle: e.subtitle }) + '\n'); }
    } catch (e) { fs.appendFileSync(path.join(OUT, 'coalstate.err'), String(e).slice(0, 200) + '\n'); }
    rows.push({ turn, gate: r.rec.gateBlockedBeforeEnd, sec: r.rec.sec, modal: r.rec.modalClosedThisTurn });
    if (turn % EVERY === 0) {
      const ok = await page.evaluate(slot => window.__aiTradeWiringTestDebug.quickSave(slot), SLOT);
      if (ok) { slotOk = true; slotTurn = turn; slotCounters = countersOf(ctxState); }
    }
    // Stan po KAZDEJ turze (liczniki i ostatnia tura), nie tylko przy zapisie slotu.
    writeState(stateOf({ lastTurn: turn, stop: null }));
    if (rows.length % 5 === 0) console.log(`[econ] seed=${SEED} tura=${turn} gateAktywna=${ctxState.gateActiveTurns} dosypki=${ctxState.bypassApplied} zamkniete(aud/armia/techn)=${ctxState.diploAudienceClosed}/${ctxState.armyMergeClosed}/${ctxState.techNoticeClosed} czas=${Math.round((Date.now() - t0) / 1000)}s`);
  }
  const endTurnNo = turn;
  writeState(stateOf({ lastTurn: endTurnNo, stop }));
  return { startTurn, endTurn: endTurnNo, stop, counters: countersOf(ctxState), wallSec: Math.round((Date.now() - t0) / 1000), page };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(PROFILE, { recursive: true });
  ensureBuild();
  const { chromium } = require(path.join(PW_DIR, 'node_modules', 'playwright'));
  const summaryPath = path.join(OUT, `seed${SEED}.summary.json`);

  if (RESUME_TEST) {
    // A: przebieg ciagly 1..TURNS ze skrotami stanu (referencja), profil 'ref'.
    // B: profil 'cut': gra 1..SAVE_AT (zapis slotu w turze SAVE_AT), zamkniecie, NOWA sesja laduje slot i gra
    //    SAVE_AT+1..TURNS ze skrotami. Porownanie skrotow tur SAVE_AT+1..TURNS (A vs B).
    const jsonlRef = path.join(OUT, `seed${SEED}.ref.jsonl`);
    for (const f of [jsonlRef, path.join(OUT, `seed${SEED}.jsonl`)]) { try { fs.unlinkSync(f); } catch (_) {} }
    try { fs.unlinkSync(path.join(OUT, `seed${SEED}.state.json`)); } catch (_) {}
    const ctxRef = await launch(chromium, path.join(PROFILE, 'ref'));
    const ref = await runSeries(ctxRef, { resumeFromSlot: false, stopAt: TURNS });
    await ctxRef.close();
    fs.renameSync(path.join(OUT, `seed${SEED}.jsonl`), jsonlRef);
    try { fs.unlinkSync(path.join(OUT, `seed${SEED}.state.json`)); } catch (_) {}
    const ctxCut = await launch(chromium, path.join(PROFILE, 'cut'));
    const cut = await runSeries(ctxCut, { resumeFromSlot: false, stopAt: SAVE_AT });
    await ctxCut.close();
    const ctxRes = await launch(chromium, path.join(PROFILE, 'cut'));
    const resumed = await resumeCheck(ctxRes, SAVE_AT, TURNS);
    await ctxRes.close();
    const cmp = compareHashes(jsonlRef, SAVE_AT, TURNS, resumed);
    const summary = { seed: SEED, mode: 'resume-test', hashIgnored: HASH_IGNORED, ref: { endTurn: ref.endTurn, stop: ref.stop, counters: ref.counters, wallSec: ref.wallSec }, cut: { endTurn: cut.endTurn, stop: cut.stop }, resumeTest: cmp };
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log('[econ] WZNOWIENIE ' + JSON.stringify({ saveAt: cmp.saveAt, turns: cmp.turns, compared: cmp.compared, allEqual: cmp.allEqual, mutant: MUTANT }));
    return;
  }

  const ctx = await launch(chromium, PROFILE);
  const st = readState();
  // Wznowienie tylko gdy zapis slotu istnieje (saved === true); inaczej przebieg startuje od nowej gry.
  const resume = !!(st && st.lastTurn > 0 && st.saved === true && st.slot);
  const res = await runSeries(ctx, { resumeFromSlot: resume, stopAt: STOP_AT });
  await ctx.close();
  const summary = { seed: SEED, startTurn: res.startTurn, endTurn: res.endTurn, stop: res.stop, counters: res.counters, wallSec: res.wallSec, resumed: resume, rebalance: REBALANCE_FLAG_STATE, unitCostPace: PACE,
    difficulty: DIFFICULTY, endTurnHelper: ENDTURN_HELPER, mapHash: MAP_HASH, readback: READBACK, civTypesArg: CIV_TYPES, mapSizeArg: 'Standardowy', difficultyArg: DIFFICULTY };
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  console.log('[econ] PODSUMOWANIE ' + JSON.stringify(summary));
}

/** Wznowienie: nowa sesja przegladarki, zaladowanie slotu z tury SAVE_AT, granie do TURNS, skroty stanu. */
async function resumeCheck(ctx, saveAt, turns) {
  const page = await openGame(ctx, { fresh: false });
  await page.evaluate(slot => window.__aiTradeWiringTestDebug.loadSlot(slot), SLOT);
  await suppressVictory(page);
  let turn = await turnOf(page);
  const out = [];
  if (process.env.SNAP_LOAD_DUMP) await stateHash(page, path.join(OUT, `${process.env.SNAP_LOAD_DUMP}-load-t${turn}.json`));
  if (MUTANT) await page.evaluate(([g]) => window.__aiTradeWiringTestDebug.grantPlayerGold(g), [1]);
  if (SNAP_PREFIX) SNAP_PREFIX = 'res';
  const ctxState = newCtx(null);
  while (turn < turns) {
    const r = await playOneTurn(page, ctxState);
    if (r.stop) { out.push({ stop: r.stop, tura: r.tura }); break; }
    turn = r.rec.turn;
    out.push({ turn, hash: await stateHash(page) });
  }
  return { loadedTurn: saveAt, rows: out };
}

/** Porownanie: skroty z przebiegu ciaglego (turn saveAt+1..turns) vs wznowionego. */
function compareHashes(jsonlPath, saveAt, turns, resumed) {
  const cont = fs.readFileSync(jsonlPath, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))
    .filter(r => r.turn > saveAt && r.turn <= turns);
  const pairs = [];
  let ok = true;
  for (const c of cont) {
    const r = resumed.rows.find(x => x.turn === c.turn);
    const same = !!r && r.hash === c.stateHash;
    pairs.push({ turn: c.turn, cont: c.stateHash, resumed: r ? r.hash : null, same });
    if (!same) ok = false;
  }
  return { saveAt, turns, compared: pairs.length, allEqual: ok && pairs.length === turns - saveAt, mutant: MUTANT, pairs };
}

module.exports = { warsInPage, gateDelta, closeModalsInPage, blockerDumpInPage, closeEndTurnModals, newCtx, countersOf, COUNTER_KEYS, MODAL_KEYS };

if (require.main === module) {
  main().catch(e => { console.error('[econ] BLAD: ' + (e && e.stack || e)); process.exit(1); });
}
