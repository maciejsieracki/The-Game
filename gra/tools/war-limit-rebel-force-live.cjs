'use strict';
/**
 * war-limit-rebel-force-live.cjs — R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1 (Operator, runda 1).
 *
 * Pytanie: czy wojna WYMUSZONA z ochrony rebeliantów (triggerRebelProtectionWarConsequence
 * → ownerDeclareWarOn(force=true), main.ts) może przekroczyć limit wojen naturalnych
 * (maxWojenNaturalnych = 1 na cywilizację, data/diplomacy-war-limit-params.json)?
 *
 * Scenariusz (żywy Chromium, ?playtest=mapa, realne endTurn NIE są potrzebne — ścieżka
 * przejęcia jest wywoływana realnym resolveSiegeSurrender):
 *  S0. Start: X = synthetic AI (pickTwoAiOwners().b, bez miast), A = realny AI (właściciel
 *      miasta), gracz = 0. Liczymy wojny naturalne X (status 'wojna' + typWojny).
 *  S1. Realna natural-wojna X↔gracz (__truceTestDebug.declareWar, bez force) → X ma 1 naturalną.
 *  S2. KONTROLA: próba NIEWYMUSZONEGO wypowiedzenia X→A (declareWar, bez force) — limit
 *      ma ją zablokować (X ma już 1 naturalną); oczekiwane: para X↔A NIE w 'wojna'.
 *  S3. Bunt/ochrona: miasto A staje się zbuntowanym miastem z oknem ochrony (20 tur,
 *      stageRebelCity, rebelPreviousOwnerId=A), po czym X zdobywa je (captureViaBattle =
 *      lejek 2: captureCityWithoutBattle, NIE lejek oblężniczy resolveSiegeSurrender)
 *      → triggerRebelProtectionWarConsequence(force=true) → wojna X↔A.
 *  S4. Pomiar po: liczba wojen naturalnych X (ma być ≤1; >1 = limit przekroczony).
 *
 * Wynik: JSON (wojny przed/po, typy, status par, właściciel miasta) do pliku w scratchpad
 * (WARLIMIT_OUT) i na stdout. Bramka: node tools/war-limit-rebel-force-live.cjs (z katalogu gra/).
 */

const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

const GRA_DIR = path.resolve(__dirname, '..');
const OUT_DIR = process.env.WARLIMIT_BUILD_DIR || '/tmp/rb-warlimit-operator-build';
const OUT_HTML = 'file://' + path.join(OUT_DIR, 'index.html') + '?playtest=mapa';
const RESULT_PATH = process.env.WARLIMIT_OUT || path.join(GRA_DIR, 'war-limit-rebel-force-result.json');
const FALLBACK_CHROME = '/opt/pw-browsers/chromium';
const PLAYER = 0;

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

async function gotoPlaytestMapa(page) {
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
  await wait(300);
}

/** Stan wojen X (ownerId) z innymi stronami: status pary + typ z meta (brak = naturalna). */
async function warSnapshot(page, x, others, label) {
  return page.evaluate(({ x, others, label }) => {
    const dbg = window.__truceTestDebug;
    const rel = window.__rebelProtectionTestDebug;
    const dump = window.__truceSaveLoadTestDebug.dumpDiploState();
    const metaByKey = new Map(dump.pairMeta.map(([k, m]) => [k, m]));
    const pairs = others.concat([-99]).map((y) => {
      const lo = Math.min(x, y), hi = Math.max(x, y);
      const key = `${lo}_${hi}`;
      const status = rel.getRelationStatus(x, y);
      const meta = metaByKey.get(key) || null;
      const typ = meta && meta.typWojny === 'epoki' ? 'epoki' : 'naturalna';
      return { other: y, key, status, typWojny: typ, peaceLocked: rel.isPeaceLocked(x, y) };
    });
    const wars = pairs.filter((p) => p.status === 'wojna');
    return {
      label,
      turn: dbg.turn(),
      pairs,
      warsTotal: wars.length,
      warsNaturalne: wars.filter((p) => p.typWojny === 'naturalna').length,
      warsEpoki: wars.filter((p) => p.typWojny === 'epoki').length,
    };
  }, { x, others, label });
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
  const consoleErrors = [];
  const snaps = [];
  let result = null;
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
      else if (/war-limit/.test(msg.text())) consoleErrors.push('[' + msg.type() + '] ' + msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push('[pageerror] ' + err.message));

    await gotoPlaytestMapa(page);
    const two = await page.evaluate(() => window.__rebelProtectionTestDebug.pickTwoAiOwners());
    if (!two) throw new Error('brak realnego AI (pickTwoAiOwners=null)');
    const A = two.a; // realny AI, właściciel miasta
    const X = two.b; // zdobywca (syntetyczny AI, limit wojen liczony na nim)
    const cityId = await page.evaluate((o) => window.__rebelProtectionTestDebug.getCityIdForOwner(o), A);
    if (!cityId) throw new Error('brak miasta AI A');
    await page.evaluate(() => window.__rebelProtectionTestDebug.disableVictoryCheckForTest());
    await page.evaluate(() => window.__rebelProtectionTestDebug.pullPlayerUnitsHome());

    const others = [PLAYER, A];
    // Macierz startowa wszystkich par (diagnostyka): gracz/A/X/rebelianci.
    const matrix = async (label) => page.evaluate(({ ids, label }) => {
      const rel = window.__rebelProtectionTestDebug;
      const out = [];
      for (const a of ids) for (const b of ids) if (a < b) out.push([a, b, rel.getRelationStatus(a, b)]);
      return { label, pary: out };
    }, { ids: [PLAYER, A, X, -99], label });
    snaps.push({ matrix0: await matrix('S0-macierz-przed-setup') });
    // Setup: gracz i A zaczynają w stanie 'wojna' w tym sandboksie (limit gracza/obrońcy
    // blokowałby S1). Kończymy tę wojnę REALNYM finalizePeaceTreatyBetween, by wyizolować X.
    await page.evaluate(({ a }) => window.__peaceRulesTestDebug.endWarByPeaceForTest(0, a), { a: A });
    snaps.push({ matrix1: await matrix('S0b-po-pokoju-gracz-A') });
    snaps.push(await warSnapshot(page, X, others, 'S0c-start-X'));

    // Scenariusze (WARLIMIT_SCEN):
    //  limit  (domyślny, Q50=B): X ma 1 wojnę naturalną (limit wyczerpany) -> zdobycie miasta A
    //         NIE tworzy drugiej wojny X-A; miasto przejęte; wojna naturalna X zostaje 1.
    //  bez_wojny (a): X bez wojny naturalnej -> zdobycie zbuntowanego miasta WYBUCHA wojna X-A (1 naturalna).
    //  gracz (d): gracz (0) zdobywa zbuntowane miasto A -> wojna 0-A wybucha (limit nie dotyczy gracza).
    // Kontrola (c) = S2 w scenariuszu 'limit': zwykłe wypowiedzenie drugiej wojny X-A odrzucone.
    const SCEN = process.env.WARLIMIT_SCEN || 'limit';
    if (!['limit', 'bez_wojny', 'gracz'].includes(SCEN)) throw new Error('WARLIMIT_SCEN nieznany: ' + SCEN);
    const ATK = SCEN === 'gracz' ? PLAYER : X; // zdobywca miasta

    if (SCEN === 'limit') {
      // S1: realna natural-wojna X->gracz (bez force). X ma 0 wojen, gracz 0 -> limit przepuszcza.
      await page.evaluate(({ x }) => window.__truceTestDebug.declareWar(x, 0), { x: X });
      snaps.push(await warSnapshot(page, X, others, 'S1-naturalna-X-gracz'));

      // S2: KONTROLA (c) niewymuszonego wypowiedzenia X->A przy osiągniętym limicie X.
      await page.evaluate(({ x, a }) => window.__truceTestDebug.declareWar(x, a), { x: X, a: A });
      snaps.push(await warSnapshot(page, X, others, 'S2-kontrola-niewymuszona-X-A'));
    }

    // S3: miasto A zbuntowane (okno ochrony 20 tur, prev=A), zdobyte przez ATK lejkiem 2
    // (captureCityWithoutBattle). Lejek oblężniczy (resolveSiegeSurrender) wymaga wojny z
    // rebeliantami (areEnemyOwners), a jej tu nie ma.
    await page.evaluate(({ cityId, prev }) => window.__rebelProtectionTestDebug.stageRebelCity(cityId, prev, 20), { cityId, prev: A });
    const protBefore = await page.evaluate((cid) => window.__rebelProtectionTestDebug.getCityProtectionState(cid), cityId);
    await page.evaluate(({ cityId, atk }) => window.__rebelProtectionTestDebug.captureViaBattle(cityId, atk), { cityId, atk: ATK });
    const protAfter = await page.evaluate((cid) => window.__rebelProtectionTestDebug.getCityProtectionState(cid), cityId);
    const othersS3 = [PLAYER, A, X].filter((o) => o !== ATK);
    snaps.push(await warSnapshot(page, ATK, othersS3, 'S3-po-zdobyciu-zbuntowanego-miasta'));

    const after = snaps[snaps.length - 1];
    const s1 = snaps.find((x) => x.label === 'S1-naturalna-X-gracz');
    const s2 = snaps.find((x) => x.label === 'S2-kontrola-niewymuszona-X-A');
    const pairAtkA = after.pairs.find((p) => p.other === A).status === 'wojna';
    const miastoPrzejete = !!protAfter && protAfter.ownerId === ATK;
    const werdykt = {
      scenariusz: SCEN,
      natural_X_po_S1: s1 ? s1.warsNaturalne : null,
      kontrola_S2_para_XA_w_wojnie: s2 ? s2.pairs.find((p) => p.other === A).status === 'wojna' : null,
      wojna_zdobywca_A_po_S3: pairAtkA,
      natural_zdobywca_po_S3: after.warsNaturalne,
      miasto_przejete: miastoPrzejete,
      limit_przekroczony: after.warsNaturalne > 1 || after.warsEpoki > 1,
    };
    // Kryteria binarne (wynik == oczekiwany), każde z osobna:
    if (SCEN === 'limit') {
      werdykt.pass = s1.warsNaturalne === 1 && werdykt.kontrola_S2_para_XA_w_wojnie === false
        && after.warsNaturalne === 1 && pairAtkA === false && miastoPrzejete && werdykt.limit_przekroczony === false;
    } else if (SCEN === 'bez_wojny') {
      werdykt.pass = pairAtkA === true && after.warsNaturalne === 1 && miastoPrzejete;
    } else {
      werdykt.pass = pairAtkA === true && miastoPrzejete;
    }
    result = {
      scenariusz: 'wojna wymuszona z ochrony rebeliantow vs limit wojen naturalnych',
      scenariusz_kod: SCEN,
      ustawienia: { maxWojenNaturalnych: 1, maxWojenEpoki: 1, flagaLimitu: 'limitWojenAktywny=true (dane)', trudnosc: 'NIE_ZMIENIANA (domyslne ustawienia sandboksa playtest=mapa)' },
      ids: { X_syntetyczny_AI: X, A_wlasciciel_miasta: A, gracz: PLAYER, zdobywca: ATK, miasto: cityId },
      ochrona_przed: protBefore,
      ochrona_po: protAfter,
      miasto_wlasciciel_po: protAfter && protAfter.ownerId,
      snapshots: snaps,
      werdykt,
      consoleErrors: consoleErrors.slice(0, 20),
    };
  } finally {
    await browser.close();
  }
  fs.writeFileSync(RESULT_PATH, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result.werdykt, null, 2));
  console.log('RESULT_PATH=' + RESULT_PATH);
  // Bramka automatyczna: exit 1 gdy kryterium scenariusza nie spełnione (przegląd Evaluatora, zarzut 2).
  process.exit(result.werdykt.pass ? 0 : 1);
}

main().catch((e) => { console.error('FAIL', e && e.stack || e); process.exit(1); });
