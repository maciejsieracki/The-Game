'use strict';
/**
 * war-limit-feedback-measure.cjs -- R-WEB-WAR-LIMIT-PLAYER-FEEDBACK-MEASURE-Q1 (Operator, runda 2 / obrona).
 *
 * Pytanie (zero zmian w grze): co GRACZ widzi, gdy próbuje wypowiedzieć wojnę przy wyczerpanym
 * limicie wojen naturalnych (maxWojenNaturalnych = 1 na cywilizację, limitWojenAktywny = true)?
 * Ustawienia gry: wartości z gra/data (flaga true, limit 1 naturalna / 1 epoki). Hooki testowe
 * NIE ustawiają trudności, kosztów ani kultury (nie ma haka w ?playtest=mapa) — trudność NIE ZMIENIANA.
 *
 * Sandbox: ?playtest=mapa, gracz = owner 0, realny AI = owner 1. Owner 3 dostaje kontakt
 * (`__dyploMapaOdkrycieTestDebug.prepareContact` = ta sama funkcja co odkrycie cywilizacji),
 * bez tego okno audiencji pokazuje „Brak danych audiencji.".
 *
 * Scenariusze (WARLIMIT_MEASURE_SCEN = S1|S2|S3|S4|S5|S6|all; domyślnie all):
 *  S1 gracz, limit wyczerpany (wojna 0↔1 = 1 naturalna), klik „Wypowiedz wojnę” wobec 3 w oknie
 *     audiencji (realny klik, modal, przycisk potwierdzenia) -> stan przycisku, tekst modala, nowe
 *     teksty na ekranie, console [war-limit], czy para 0↔3 = 'wojna'.
 *  S2 kontrola poniżej limitu: 0 wojen (pokój 0↔1), ten sam klik wobec 3.
 *  S3 limit wyczerpany z rozejmem: pokój 0↔1, rozejm 0↔2 (rozejm liczy się jako wojna), klik wobec 3.
 *  S4 limit sojuszy (2 na cywilizację AI): AI 3 ma już 2 sojusze (1↔3 z danych testu + 0↔3 z
 *     formAllianceWithOwner); gracz proponuje „sojusz_pelny” AI 3 realną ścieżką
 *     (treatyPayProposeAsPlayerForTest -> evaluateProposal -> applyProposalOutcome). Zapisujemy
 *     accepted/reason i nowe teksty (banner). Kontrola: ta sama propozycja wobec AI 4 (0 sojuszy).
 *  S5 AI → gracz, limit gracza wyczerpany (wojna 0↔1): realna ścieżka ownerDeclareWarOn(3, 0)
 *     (`__aggressorTestDebug.declareWar`) — wojna nie powstaje, log [war-limit] w konsoli, brak UI.
 *  S6 kontrola AI → gracz poniżej limitu (pokój 0↔1): ta sama ścieżka, wojna powstaje.
 *
 * Wynik: JSON do WARLIMIT_MEASURE_OUT oraz stdout. Bundle budowany POZA repo w WARLIMIT_MEASURE_BUILD_DIR.
 * Uruchomienie (z katalogu gra/): node tools/war-limit-feedback-measure.cjs
 */

const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const { closeCivWelcome } = require('./_live-ready.cjs');

const GRA_DIR = path.resolve(__dirname, '..');
const OUT_DIR = process.env.WARLIMIT_MEASURE_BUILD_DIR || '/tmp/claude-0-warlimit-build';
const OUT_HTML = 'file://' + path.join(OUT_DIR, 'index.html') + '?playtest=mapa&civTest=1';
const RESULT_PATH = process.env.WARLIMIT_MEASURE_OUT || path.join(GRA_DIR, 'war-limit-feedback-result.json');
const SHOT_DIR = process.env.WARLIMIT_MEASURE_SHOTS || path.dirname(RESULT_PATH);
const FALLBACK_CHROME = '/opt/pw-browsers/chromium';
const SCEN_SEL = (process.env.WARLIMIT_MEASURE_SCEN || 'all').toUpperCase();

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function buildBundle() {
  execSync(
    `node ./node_modules/vite/bin/vite.js build --outDir ${JSON.stringify(OUT_DIR)} --emptyOutDir`,
    { cwd: GRA_DIR, stdio: 'pipe' },
  );
  if (!fs.existsSync(path.join(OUT_DIR, 'index.html'))) throw new Error('Build bez index.html: ' + OUT_DIR);
}

async function launchBrowser(chromium) {
  try {
    return await chromium.launch({ headless: true });
  } catch (e) {
    return await chromium.launch({
      headless: true,
      executablePath: FALLBACK_CHROME,
      args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
    });
  }
}

async function gotoSandbox(page) {
  await page.goto(OUT_HTML, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('.civ-hud, .civ-ux-frame, .civ-cs', { timeout: 120000 });
  for (let i = 0; i < 90; i++) {
    if ((await page.locator('text=Tworzenie świata').count()) === 0) break;
    await wait(1000);
  }
  await page.waitForFunction(
    () => !!window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0
      && window.__eraTestDebug.getWorldState().turn === 1,
    undefined,
    { timeout: 120000 },
  );
  await closeCivWelcome(page).catch(() => {});
  await wait(300);
}

/** Stan pary gracz↔y + typ wojny z meta (brak = naturalna) + rozejm. */
async function pairState(page, y) {
  return page.evaluate((y) => {
    const t = window.__truceTestDebug;
    const dump = window.__truceSaveLoadTestDebug.dumpDiploState();
    const lo = Math.min(0, y), hi = Math.max(0, y);
    const meta = new Map(dump.pairMeta.map(([k, m]) => [k, m])).get(`${lo}_${hi}`) || null;
    const ps = t.pairState(0, y);
    return { with: y, status: ps.status, truceUntilTurn: ps.truceUntilTurn, peaceUntilTurn: ps.peaceUntilTurn,
      typWojny: meta && meta.typWojny === 'epoki' ? 'epoki' : 'naturalna', turn: ps.turn };
  }, y);
}

/** Liczba wojen naturalnych gracza wg tych samych stanów, co bramka (wojna lub rozejm). */
async function playerWarSummary(page, others) {
  const rows = [];
  for (const y of others) rows.push(await pairState(page, y));
  const naturalneWojny = rows.filter((r) => (r.status === 'wojna' || r.truceUntilTurn != null) && r.typWojny === 'naturalna').length;
  return { rows, naturalneWojnyLubRozejm: naturalneWojny };
}

/** Widoczny tekst strony (liście DOM) — do diffu komunikatów po akcji. */
async function visibleText(page) {
  return page.evaluate(() => {
    const out = [];
    document.querySelectorAll('body *').forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (el.children.length > 0) return;
      const t = (el.textContent || '').trim();
      if (t) out.push(t);
    });
    return out;
  });
}

const consoleLog = [];

/** Okno audiencji wobec ownerId: otwiera realnie i zwraca stan przycisku „Wypowiedz wojnę”. */
async function openAudienceFor(page, ownerId) {
  await page.evaluate((o) => {
    window.__dyploMapaOdkrycieTestDebug.prepareContact(o);
    window.__audienceRelTestDebug.openAudience(o);
  }, ownerId);
  await wait(500);
  return page.evaluate(() => {
    const root = document.querySelector('.civ-diplo-aud-box');
    const brakDanych = !!root && /Brak danych audiencji/.test(root.textContent || '');
    const cands = Array.from(document.querySelectorAll('button, [role="button"], .warbtn, [data-aid="11"]'));
    const b = cands.find((el) => /Wypowiedz wojn/.test(el.textContent || '') || el.classList.contains('warbtn') || el.getAttribute('data-aid') === '11');
    const audienceVisible = !brakDanych && (!!b || !!document.querySelector('.civ-diplo-modal, .civ-diplo-audience, [class*="civ-diplo"]'));
    if (!b) return { audienceVisible, brakDanychAudiencji: brakDanych, warBtnFound: false, przyciskiOkna: cands.length };
    const cs = getComputedStyle(b);
    return { audienceVisible, brakDanychAudiencji: brakDanych, warBtnFound: true, tag: b.tagName, cls: String(b.className),
      text: (b.textContent || '').trim().slice(0, 60),
      disabled: b.hasAttribute('disabled') || b.getAttribute('aria-disabled') === 'true',
      title: b.getAttribute('title'), opacity: cs.opacity, pointerEvents: cs.pointerEvents };
  });
}

/** Scenariusz S1/S2/S3: realny klik w okno dyplomacji wobec ownerTarget. */
async function runAudienceClick(page, label, setup, ownerTarget) {
  const out = { label, ownerTarget, setup: await setup() };
  out.before = await playerWarSummary(page, [1, 2, 3]);
  const textBefore = await visibleText(page);
  const consoleStart = consoleLog.length;
  out.audiencja = await openAudienceFor(page, ownerTarget);
  if (!out.audiencja.warBtnFound) {
    await page.screenshot({ path: path.join(SHOT_DIR, label + '-audiencja-brak-przycisku.png') }).catch(() => {});
    out.note = out.audiencja.brakDanychAudiencji
      ? 'okno audiencji: „Brak danych audiencji.” (brak kontaktu)'
      : 'brak przycisku „Wypowiedz wojnę” w oknie audiencji';
    out.after = await playerWarSummary(page, [1, 2, 3]);
    out.warPowstala = out.after.rows.find((r) => r.with === ownerTarget).status === 'wojna';
    out.consoleWarLimit = consoleLog.slice(consoleStart).filter((m) => /war-limit/.test(m));
    return out;
  }
  out.klikPrzycisku = await page.evaluate(() => {
    const cands = Array.from(document.querySelectorAll('button, [role="button"], .warbtn'));
    const b = cands.find((el) => /Wypowiedz wojn/.test(el.textContent || '') || el.classList.contains('warbtn'));
    if (!b) return false;
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return true;
  });
  await wait(400);
  out.modalPokazany = await page.evaluate(() => !!document.querySelector('.cd-war-consent-modal'));
  out.modalTekst = await page.evaluate(() => {
    const m = document.querySelector('.cd-war-consent-modal');
    return m ? (m.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400) : null;
  });
  if (out.modalPokazany) {
    await page.evaluate(() => {
      const b = document.querySelector('.cd-war-declare-only');
      if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    await wait(500);
  }
  const textAfter = await visibleText(page);
  out.noweTeksty = textAfter.filter((t) => !textBefore.includes(t)).slice(0, 30);
  out.consoleWarLimit = consoleLog.slice(consoleStart).filter((m) => /war-limit/.test(m));
  out.after = await playerWarSummary(page, [1, 2, 3]);
  out.warPowstala = out.after.rows.find((r) => r.with === ownerTarget).status === 'wojna';
  await page.screenshot({ path: path.join(SHOT_DIR, label + '-po-kliku.png') }).catch(() => {});
  return out;
}

/** S4: propozycja sojuszu gracza wobec AI realną ścieżką (evaluateProposal -> applyProposalOutcome). */
async function runAllianceProposal(page, label, setup, aiId, actionId = 'sojusz_pelny', payload = { allianceKind: 'pelny' }) {
  const out = { label, aiId, setup: await setup() };
  const textBefore = await visibleText(page);
  const consoleStart = consoleLog.length;
  out.wynik = await page.evaluate(([ai, act, pl]) => window.__cityCessionTestDebug.treatyPayProposeAsPlayerForTest(
    ai, act, pl,
  ), [aiId, actionId, payload]);
  await wait(400);
  const textAfter = await visibleText(page);
  out.noweTeksty = textAfter.filter((t) => !textBefore.includes(t)).slice(0, 30);
  out.consoleWarLimit = consoleLog.slice(consoleStart).filter((m) => /war-limit/.test(m));
  return out;
}

/** S5/S6: ścieżka AI → gracz (ownerDeclareWarOn z AI jako napastnikiem, bez force). */
async function runAiDeclaresOnPlayer(page, label, setup, aiId) {
  const out = { label, aiId, setup: await setup() };
  out.before = await playerWarSummary(page, [1, 2, 3]);
  await page.evaluate((ai) => window.__dyploMapaOdkrycieTestDebug.prepareContact(ai), aiId);
  const textBefore = await visibleText(page);
  const consoleStart = consoleLog.length;
  await page.evaluate((ai) => window.__aggressorTestDebug.declareWar(ai, 0), aiId);
  await wait(300);
  out.noweTeksty = (await visibleText(page)).filter((t) => !textBefore.includes(t)).slice(0, 30);
  out.consoleWarLimit = consoleLog.slice(consoleStart).filter((m) => /war-limit/.test(m));
  out.after = await playerWarSummary(page, [1, 2, 3]);
  const pa = await pairState(page, aiId);
  out.warPowstala = pa.status === 'wojna';
  out.paraAI_gracz = pa;
  return out;
}

async function main() {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch (e) {
    console.error('playwright niedostepny w gra/node_modules');
    process.exit(1);
  }
  buildBundle();
  const browser = await launchBrowser(chromium);
  const results = [];
  const wantS = (s) => SCEN_SEL === 'ALL' || SCEN_SEL === s;
  const fresh = async (page) => {
    await page.reload({ waitUntil: 'load' }).catch(() => {});
    await gotoSandbox(page);
    await page.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
    page.on('console', (msg) => { consoleLog.push(msg.text()); });
    page.on('pageerror', (err) => consoleLog.push('[pageerror] ' + err.message));
    // Każdy scenariusz startuje z czystej strony (reload), aby wojny nie przenosiły się między nimi.
    if (wantS('S1')) {
      await gotoSandbox(page);
      await page.evaluate(() => window.__audienceRelTestDebug.setupThirdParties());
      results.push(await runAudienceClick(page, 'S1-limit-wyczerpany-klik', async () => ({
        startowaWojnaZ1: await pairState(page, 1),
      }), 3));
    }
    if (wantS('S2')) {
      await fresh(page);
      results.push(await runAudienceClick(page, 'S2-kontrola-ponizej-limitu', async () => {
        await page.evaluate(() => window.__peaceRulesTestDebug.endWarByPeaceForTest(0, 1));
        return { pokojZ1: await pairState(page, 1) };
      }, 3));
    }
    if (wantS('S3')) {
      await fresh(page);
      results.push(await runAudienceClick(page, 'S3-limit-z-rozejmem', async () => {
        await page.evaluate(() => window.__peaceRulesTestDebug.endWarByPeaceForTest(0, 1));
        const acc = await page.evaluate(() => window.__truceTestDebug.acceptTruceForTest(2, 10));
        return { rozejm: acc, stanZ2: await pairState(page, 2) };
      }, 3));
    }
    if (wantS('S4')) {
      // AI 1 ma już sojusz z AI 3 (dane testu 1↔3). Drugi sojusz gracza z AI 1 (0↔1) daje AI 1 licznik 2 = limit.
      // Propozycja „sojusz_defensywny” (inny rodzaj niż ten, który gracz już ma) — sprawdzenie samego limitu.
      await fresh(page);
      results.push(await runAllianceProposal(page, 'S4-limit-sojuszy-AI1-licznik-2', async () => {
        await page.evaluate(() => window.__peaceRulesTestDebug.endWarByPeaceForTest(0, 1));
        await page.evaluate(() => window.__dyploMapaOdkrycieTestDebug.prepareContact(1));
        const f = await page.evaluate(() => window.__sojuszWidocznoscTestDebug.formAllianceWithOwner(1));
        return { drugiSojuszGraczaZ1: f, sojuszeAI1: 'dane testu 1↔3 + 0↔1 (licznik 2)' };
      }, 1, 'sojusz_defensywny', { allianceKind: 'defensywny' }));
      await fresh(page);
      results.push(await runAllianceProposal(page, 'S4-kontrola-AI1-licznik-1', async () => {
        await page.evaluate(() => window.__peaceRulesTestDebug.endWarByPeaceForTest(0, 1));
        await page.evaluate(() => window.__dyploMapaOdkrycieTestDebug.prepareContact(1));
        return { sojuszeAI1: 'tylko dane testu 1↔3 (licznik 1)' };
      }, 1, 'sojusz_defensywny', { allianceKind: 'defensywny' }));
    }
    if (wantS('S5')) {
      await fresh(page);
      results.push(await runAiDeclaresOnPlayer(page, 'S5-AI-wypowiada-graczowi-limit-wyczerpany', async () => {
        return { startowaWojnaZ1: await pairState(page, 1) };
      }, 3));
    }
    if (wantS('S6')) {
      await fresh(page);
      results.push(await runAiDeclaresOnPlayer(page, 'S6-kontrola-AI-wypowiada-ponizej-limitu', async () => {
        await page.evaluate(() => window.__peaceRulesTestDebug.endWarByPeaceForTest(0, 1));
        return { pokojZ1: await pairState(page, 1) };
      }, 3));
    }
  } finally {
    await browser.close();
  }
  const result = {
    scenariusz: 'limit wojen gracza i sojuszy: co widzi gracz (sandbox ?playtest=mapa, civTest=1)',
    ustawienia: {
      limitWojenAktywny: true, maxWojenNaturalnych: 1, maxWojenEpoki: 1,
      trudnosc: 'NIE ZMIERZONO na maksimum: brak haka testowego ustawiającego trudność/koszty/kulturę w ?playtest=mapa; domyślne z gry',
    },
    wyniki: results,
    consoleWarLimit: consoleLog.filter((m) => /war-limit/.test(m)),
    consoleErrors: consoleLog.filter((m) => /pageerror|error/i.test(m)).slice(0, 20),
  };
  fs.writeFileSync(RESULT_PATH, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2).slice(0, 8000));
  console.log('RESULT_PATH=' + RESULT_PATH);
}

main().catch((e) => { console.error('FAIL', e && e.stack || e); process.exit(1); });
