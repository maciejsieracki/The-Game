'use strict';
// R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1 (Operator, obrona): pomiar na zywo, czy okno bitwy
// barbarzynskiej zaslania przycisk "Menu" i pozycje "Zapisz" w menu gry.
// Scenariusz: Rzymianie, male Kontynenty, seed 4242, poziom maksymalny (Trudny, koszty jednostek Wysoki,
// kultura trudna, dyplomacja trudna, barbarzyncy trudny, rzeki Dużo, civTypes 14), jak w runnerze #241.
// Pomiar: elementFromPoint w srodku przycisku Menu i (po otwarciu menu) w srodku Zapisz,
// prawdziwy klik myszą w Menu, na 3 rozmiarach okna. Bez zmian stanu gry poza inscenizacja glodu z runnera.
// Uzycie: CHROME_PATH=... BWM_HTML=<build>/index.html BWM_OUT=<katalog> node tools/battle-window-save-menu-measure.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const OUTDIR = process.env.BWM_OUT || '/tmp/bobr-obrona-out';
const HTML = path.resolve(process.env.BWM_HTML || '/tmp/bobr-obrona-build/index.html');
const ARMY = Number(process.env.BWM_ARMY ?? 40);
const MAXT = Number(process.env.BWM_MAXT ?? 40);
const VIEWPORTS = [[1280, 720], [1366, 768], [1920, 1080]];
const START = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: 4242,
  mapQualityLabel: 'Niska', mapQuality: 'low', renderQualityLabel: 'Niska', mapDetailQualityLabel: 'Niska',
  renderQuality: 'low', mapDetailQuality: 'low', civTypesCount: 14, cityStatesCount: 0,
  worldDensity: { resources: 'medium', rivers: 'high', desert: 'medium', forest: 'medium', relief: 'medium' },
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', cityLimitBase: 10, kosztJednostekPace: 'wysoki',
    kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny', diplomacyWarLevel: 'trudna',
  },
  kosztJednostekPace: 'wysoki', villageRewardsEnabled: true,
};
const result = {
  task: 'R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1', start: START, army: ARMY, maxTurns: MAXT,
  steps: [], measures: [], pageErrors: [], unexpected404: [], outcome: 'RUNNING',
};
const reportPath = path.join(OUTDIR, 'result.json');
function flush() { fs.mkdirSync(OUTDIR, { recursive: true }); fs.writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n'); }
function step(s) { result.steps.push({ at: new Date().toISOString(), ...s }); flush(); }

async function closeWelcomeCards(page) {
  const root = page.locator('#civ-welcome-screen-root');
  for (let i = 0; i < 30 && await root.count(); i++) {
    const btn = root.locator('button[data-cww="close"]');
    if (!(await btn.count())) throw new Error('welcome screen missing Close button');
    await btn.click({ force: true, timeout: 30000 });
    await page.waitForTimeout(150);
  }
}
async function clickKontynuuj(page) {
  const box = await page.evaluate(() => {
    const els = [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /^kontynuuj$/i.test((e.textContent || '').trim()) && e.getBoundingClientRect().height > 0);
    const el = els[0]?.closest('button, [role="button"], div') || els[0];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (!box) return false;
  await page.mouse.click(box.x, box.y);
  await page.waitForTimeout(600);
  return true;
}
async function resolveProductionGate(page) {
  const card = page.locator('.civ-side-panel .sp-event.sp-blocking').filter({ hasText: 'Produkcja:' });
  if (!(await card.count())) return true;
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.mouse.click(700, 396);
  await page.waitForTimeout(1200);
  await page.keyboard.press('1');
  await page.locator('.bld-compact-row').first().waitFor({ state: 'visible', timeout: 10000 });
  const buildBtn = page.locator('.bld-compact-row button.can-build').filter({ hasText: 'Buduj' }).first();
  if (!(await buildBtn.count())) {
    const txt = await page.evaluate(() => [...document.querySelectorAll('.bld-compact-row')].map(e => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 90)));
    step({ step: 'production gate: no buildable Buduj row', rows: txt.slice(0, 8), card: (await card.first().innerText()).replace(/\s+/g, ' ').slice(0, 160) });
    await page.keyboard.press('Escape');
    return false;
  }
  await buildBtn.click();
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  step({ step: 'production gate resolved via city panel Buduj (real UI)' });
  return true;
}
// Oferty dyplomatyczne AI blokuja koniec tury: odrzucamy je przez widoczny Audiencje Dyplomacji (klik gracza, jak runner #241).
async function rejectAiOffersViaUi(page) {
  for (let attempt = 0; attempt < 8; attempt++) {
    await closeWelcomeCards(page);
    const cards = page.locator('.civ-side-panel .sp-event.sp-blocking').filter({ hasText: 'Dyplomacja:' });
    if (!(await cards.count())) return;
    await cards.first().click();
    const audience = page.locator('.civ-diplo-aud');
    try { await audience.waitFor({ state: 'visible', timeout: 4000 }); } catch {
      const act = cards.first().locator('.sp-action-btn').first();
      if (await act.count()) await act.click();
      await audience.waitFor({ state: 'visible', timeout: 10000 });
    }
    let reject = audience.locator('button[data-negot-act="reject-package"]').first();
    if (!(await reject.count())) reject = audience.locator('.da-negot[data-negot-id] button[data-negot-act="reject"]').first();
    if (!(await reject.count())) throw new Error('Diplomacy Audience has no reject action');
    await reject.click();
    step({ step: 'AI diplomacy offer rejected via Diplomacy Audience (real UI)' });
    const back = page.locator('.civ-diplo-aud .civ-diplo-aud-back');
    if (await back.count()) await back.click();
    await page.waitForTimeout(500);
  }
}
async function battleState(page) {
  return page.evaluate(() => window.__aiTradeWiringTestDebug?.battleState?.() ?? null);
}
// Jedna tura: zakonczenie tury albo zatrzymanie, gdy otwarte okno bitwy/przedbitewne.
async function advanceOneTurn(page) {
  await closeWelcomeCards(page);
  const from = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
  if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) {
    if (!(await resolveProductionGate(page))) return 'blocked';
  }
  if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) {
    const gi = await page.evaluate(() => window.__nnsMeasureDebug.gateInfo());
    await rejectAiOffersViaUi(page);
    if (await page.evaluate(() => window.__nnsMeasureDebug.canEnd())) return 'ok';
    const blockingCards = await page.evaluate(() => [...document.querySelectorAll('.civ-side-panel .sp-event.sp-blocking')].map(e => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 160)));
    const nnsBlocked = await page.evaluate(() => window.__aiTradeWiringTestDebug?.nnsGateBlocked?.() ?? null);
    step({ step: 'gate blocked; diagnostics', gateInfo: gi, blockingCards, nnsBlocked });
    step({ step: 'gold-only grant (same as runner #241)' });
    await page.evaluate(() => { window.__aiTradeWiringTestDebug.grantPlayerGold(2000); });
    if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) return 'blocked';
  }
  await page.evaluate(() => window.__nnsMeasureDebug.endTurn());
  await page.waitForFunction((f) => {
    const d = window.__eraTestDebug;
    const st = window.__aiTradeWiringTestDebug?.battleState?.();
    return (d.getWorldState().turn > f && !d.isEndTurnInProgress()) || (st && (st.preBattleOpen || st.sceneOpen || st.summaryOpen));
  }, from, { timeout: 300000, polling: 300 });
  return 'ok';
}
// Pomiar: element pod srodkiem przycisku Menu, klik myszą w Menu, (gdy menu otwarte) element pod Zapisz.
async function measure(page, label, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(500);
  const probe = await page.evaluate(() => {
    const describe = (el) => el ? { tag: el.tagName, id: el.id, cls: String(el.className).slice(0, 90), text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 40) } : null;
    const st = window.__aiTradeWiringTestDebug?.battleState?.() ?? null;
    const mb = document.querySelector('button.b-menu[data-act="menu"]');
    const out = { battleState: st, menuBtnFound: !!mb, viewport: [innerWidth, innerHeight] };
    if (mb) {
      const r = mb.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const el = document.elementFromPoint(cx, cy);
      out.menuRect = [r.left, r.top, r.width, r.height].map(v => Math.round(v));
      out.menuCenter = [Math.round(cx), Math.round(cy)];
      out.elAtMenuCenter = describe(el);
      out.menuReachable = !!el && (el === mb || mb.contains(el));
    }
    out.fixedFullscreenLayers = [...document.body.children].filter(e => {
      const cs = getComputedStyle(e);
      return cs.position === 'fixed' && cs.display !== 'none' && e.getBoundingClientRect().width >= innerWidth * 0.9 && e.getBoundingClientRect().height >= innerHeight * 0.9;
    }).map(e => ({ id: e.id, cls: String(e.className).slice(0, 70), z: getComputedStyle(e).zIndex, pe: getComputedStyle(e).pointerEvents }));
    return out;
  });
  let click = null;
  if (probe.menuReachable !== undefined && probe.menuCenter) {
    await page.mouse.click(probe.menuCenter[0], probe.menuCenter[1]);
    await page.waitForTimeout(800);
    const dlg = page.locator('[role="dialog"][aria-label="Menu gry"]');
    const opened = (await dlg.count()) > 0 && await dlg.first().isVisible();
    click = { menuOpenedByRealClick: opened };
    if (opened) {
      click.saveHit = await page.evaluate(() => {
        const b = document.querySelector('[role="dialog"][aria-label="Menu gry"] button[data-act="save"]');
        if (!b) return null;
        const r = b.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const el = document.elementFromPoint(cx, cy);
        return { rect: [r.left, r.top, r.width, r.height].map(v => Math.round(v)), center: [Math.round(cx), Math.round(cy)], reachable: !!el && (el === b || b.contains(el)), elTag: el?.tagName, elCls: String(el?.className || '').slice(0, 60) };
      });
      await page.screenshot({ path: path.join(OUTDIR, `${label}-${w}x${h}-menu.png`) });
      if (click.saveHit && click.saveHit.reachable) {
        await page.mouse.click(click.saveHit.center[0], click.saveHit.center[1]);
        await page.waitForTimeout(700);
        const sd = page.locator('[role="dialog"][aria-label="Zapisz grę"]');
        click.saveDialogOpenedByRealClick = (await sd.count()) > 0 && await sd.first().isVisible();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
  }
  await page.screenshot({ path: path.join(OUTDIR, `${label}-${w}x${h}.png`) });
  const m = { label, w, h, probe, click };
  result.measures.push(m); flush();
  return m;
}

async function main() {
  fs.mkdirSync(OUTDIR, { recursive: true });
  const server = http.createServer((req, res) => {
    const p = req.url?.split('?')[0];
    if (p === '/' || p === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      fs.createReadStream(HTML).pipe(res);
    } else if (p && p.startsWith('/') && fs.existsSync(path.join(path.dirname(HTML), p.slice(1))) && fs.statSync(path.join(path.dirname(HTML), p.slice(1))).isFile()) {
      const ext = path.extname(p).toLowerCase();
      const type = { '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' }[ext] || 'application/octet-stream';
      res.writeHead(200, { 'content-type': type });
      fs.createReadStream(path.join(path.dirname(HTML), p.slice(1))).pipe(res);
    } else { res.writeHead(404); res.end('not found'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', e => { result.pageErrors.push(e.message); flush(); });
    page.on('response', r => { if (r.status() === 404 && !/audio-pack-[123]\.js$/.test(r.url())) result.unexpected404.push(r.url()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html?civTest=1`, { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__nnsMeasureDebug && !!window.__eraTestDebug, null, { timeout: 120000 });
    await page.evaluate(p => window.__settingsLive.startNewGame(p), START);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    await page.waitForFunction(() => !document.body.innerText.includes('Tworzenie świata'), null, { timeout: 600000, polling: 1000 });
    assert.equal(await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity()), true, 'found first human city');
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === false, null, { timeout: 30000 });
    await closeWelcomeCards(page);
    await page.evaluate(() => window.__nnsMeasureDebug.setFast(true));
    await page.evaluate((n) => { window.__nnsMeasureDebug.setPlayerGranary(0); return window.__nnsMeasureDebug.spawnAiUnits(0, n); }, ARMY);
    step({ step: 'city founded; starvation setup (granary 0, army +' + ARMY + ')' });

    // Przewijanie tur az do pierwszego okna przedbitewnego/bitwy.
    let found = null;
    for (let t = 0; t < MAXT && !found; t++) {
      const st = await battleState(page);
      if (st && (st.preBattleOpen || st.sceneOpen)) { found = st; break; }
      if (st && st.summaryOpen) { await clickKontynuuj(page); continue; }
      const r = await advanceOneTurn(page);
      const turn = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
      step({ step: 'advance', iter: t, result: r, turn, battleState: await battleState(page) });
      if (r === 'blocked') break;
    }
    if (!found) { const st = await battleState(page); if (st && (st.preBattleOpen || st.sceneOpen)) found = st; }
    step({ step: 'battle window reached', found });
    if (!found) { result.outcome = 'NIE_ODTWORZONO_SCENARIUSZ'; flush(); return; }

    // Pomiar w stanie: okno bitwy/przedbitewne otwarte, na 3 rozmiarach.
    for (const [w, h] of VIEWPORTS) {
      await measure(page, 'battle-open', w, h);
    }
    // Kontrola: po rozstrzygnieciu bitwy (AUTO) i zamknieciu podsumowania, na 3 rozmiarach.
    const bar = page.locator('button', { hasText: 'WYCOFAJ' }).first().locator('xpath=..');
    const auto = bar.locator('button', { hasText: 'AUTO' }).first();
    if (await auto.count()) {
      await auto.click();
      step({ step: 'pre-battle resolved via AUTO (real click)' });
    }
    await page.waitForFunction(() => { const s = window.__aiTradeWiringTestDebug?.battleState?.(); return !s || (!s.preBattleOpen && !s.sceneOpen); }, null, { timeout: 300000, polling: 300 }).catch(() => step({ step: 'battle did not close within timeout' }));
    for (let i = 0; i < 5; i++) { const st = await battleState(page); if (!st?.summaryOpen) break; await clickKontynuuj(page); }
    for (const [w, h] of VIEWPORTS) {
      await measure(page, 'control-after-battle', w, h);
    }
    if (process.env.BWM_ASSERT === '1') {
      const bad = result.measures.filter(m => m.label === 'battle-open' || m.label === 'control-after-battle').filter(m => !(m.probe.menuReachable && m.click?.menuOpenedByRealClick && m.click?.saveHit?.reachable && m.click?.saveDialogOpenedByRealClick));
      result.assertFailures = bad.map(m => `${m.label} ${m.w}x${m.h}`);
      result.outcome = bad.length ? 'RED_SAVE_NOT_REACHABLE' : 'GREEN_SAVE_REACHABLE_ALL_SIZES';
      flush();
      if (bad.length) process.exitCode = 3;
      return;
    }
    result.outcome = 'MEASURED';
    flush();
  } catch (e) {
    result.outcome = 'ERROR';
    result.failure = String(e?.stack || e);
    flush();
    throw e;
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(e => { console.error(result.failure || e.stack || e); process.exitCode = 1; });
