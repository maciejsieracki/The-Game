'use strict';
// R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1 (Operator): pomiar na zywo, co widzi gracz, gdy zapis
// jest probowany w oknie przedbitewnym ataku AI (S4), przy otwartym podsumowaniu bitwy (S1 skrot Ctrl+S,
// S2 Menu->Zapisz), i po "Kontynuuj" (S3, kontrola). Zero zmian w gra/src i gra/data.
// Scenariusz: jak battle-window-save-menu-measure.cjs (Rzymianie, maly Kontynenty, seed 4242, poziom
// maksymalny: Trudny, koszty jednostek Wysoki, kultura trudna, dyplomacja trudna, barbarzyncy trudny,
// rzeki Dużo, civTypes 14, jakosc mapy Wysoka). Bundle: gra/tools/test-hook-setcitylimit-live-bundle.cjs
// (esbuild, poza repo). Uzycie: BSS_HTML=<katalog>/Gra-LIVE.html BSS_OUT=<katalog> node tools/battle-summary-save-measure.cjs
// Zapis uznajemy za udany wtedy, gdy konsola zawiera '[Save] slot=' lub '[Save] autosave' (sciezka persistSaveToSlot).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const OUTDIR = path.resolve(process.env.BSS_OUT || '/tmp/bss-out');
const HTML = path.resolve(process.env.BSS_HTML || '');
const ARMY = Number(process.env.BSS_ARMY ?? 40);
const MAXT = Number(process.env.BSS_MAXT ?? 40);
const START = {
  civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Maly', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: 4242,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 0,
  worldDensity: { resources: 'medium', rivers: 'high', desert: 'medium', forest: 'medium', relief: 'medium' },
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', cityLimitBase: 10, kosztJednostekPace: 'wysoki',
    kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny', diplomacyWarLevel: 'trudna',
  },
  kosztJednostekPace: 'wysoki', villageRewardsEnabled: true,
};
const result = {
  task: 'R-WEB-BATTLE-SUMMARY-MENU-SAVE-MEASURE-Q1', start: START, army: ARMY, maxTurns: MAXT,
  measures: [], steps: [], consoleSave: [], pageErrors: [], outcome: 'RUNNING',
};
const reportPath = path.join(OUTDIR, 'result.json');
function flush() { fs.mkdirSync(OUTDIR, { recursive: true }); fs.writeFileSync(reportPath, JSON.stringify(result, null, 2) + '\n'); }
function step(s) { result.steps.push({ at: new Date().toISOString(), ...s }); flush(); }

async function closeWelcomeCards(page) {
  const root = page.locator('#civ-welcome-screen-root');
  for (let i = 0; i < 30 && await root.count(); i++) {
    const btn = root.locator('button[data-cww="close"]');
    if (!(await btn.count())) break;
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
  try { await page.locator('.bld-compact-row').first().waitFor({ state: 'visible', timeout: 10000 }); } catch { step({ step: 'production gate: city panel rows not visible' }); await page.keyboard.press('Escape'); return false; }
  const buildBtn = page.locator('.bld-compact-row button.can-build').filter({ hasText: 'Buduj' }).first();
  if (!(await buildBtn.count())) {
    const rows = await page.evaluate(() => [...document.querySelectorAll('.bld-compact-row')].map(e => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 90)));
    step({ step: 'production gate: no buildable row', rows: rows.slice(0, 8) });
    await page.keyboard.press('Escape');
    return false;
  }
  await buildBtn.click();
  await page.waitForTimeout(800);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  return true;
}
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
    const back = page.locator('.civ-diplo-aud .civ-diplo-aud-back');
    if (await back.count()) await back.click();
    await page.waitForTimeout(500);
  }
}
async function battleState(page) {
  return page.evaluate(() => window.__aiTradeWiringTestDebug?.battleState?.() ?? null);
}
async function advanceOneTurn(page) {
  await closeWelcomeCards(page);
  const from = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
  if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) {
    if (!(await resolveProductionGate(page))) return 'blocked';
  }
  if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) {
    await rejectAiOffersViaUi(page);
    if (await page.evaluate(() => window.__nnsMeasureDebug.canEnd())) return 'ok';
    await page.evaluate(() => { window.__aiTradeWiringTestDebug.grantPlayerGold(2000); window.__aiTradeWiringTestDebug.grantPlayerFood(2000); });
    if (!(await page.evaluate(() => window.__nnsMeasureDebug.canEnd()))) {
      const gi = await page.evaluate(() => window.__nnsMeasureDebug.gateInfo());
      const cards = await page.evaluate(() => [...document.querySelectorAll('.civ-side-panel .sp-event.sp-blocking')].map(e => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 160)));
      step({ step: 'gate blocked; diagnostics', gateInfo: gi, blockingCards: cards });
      return 'blocked';
    }
  }
  await page.evaluate(() => window.__nnsMeasureDebug.endTurn());
  await page.waitForFunction((f) => {
    const d = window.__eraTestDebug;
    const st = window.__aiTradeWiringTestDebug?.battleState?.();
    return (d.getWorldState().turn > f && !d.isEndTurnInProgress()) || (st && (st.preBattleOpen || st.sceneOpen || st.summaryOpen));
  }, from, { timeout: 300000, polling: 300 });
  return 'ok';
}
async function hintText(page) {
  return page.evaluate(() => {
    const el = document.getElementById('civ-hint-toast');
    if (!el) return '';
    return el.style.display === 'none' ? '' : (el.textContent || '').trim();
  });
}
// Widocznosc dymka: rect, display/opacity oraz NAJWYZSZY element pod srodkiem dymka (elementFromPoint
// pomija pointer-events:none, czyli zwraca to, co faktycznie zaslania dymek dla gracza).
async function hintInfo(page) {
  return page.evaluate(() => {
    const el = document.getElementById('civ-hint-toast');
    if (!el) return { present: false };
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    const cs = getComputedStyle(el);
    const tcs = top ? getComputedStyle(top) : null;
    return {
      present: true, display: el.style.display, opacity: cs.opacity, visibility: cs.visibility,
      zIndex: cs.zIndex, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      inViewport: r.width > 0 && r.height > 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth,
      topIsToastOrInside: !!top && (top === el || el.contains(top)),
      topTag: top?.tagName ?? null, topId: top?.id ?? null, topCls: String(top?.className ?? '').slice(0, 80),
      topZIndex: tcs?.zIndex ?? null, topPosition: tcs?.position ?? null, topText: (top?.textContent || '').trim().slice(0, 60),
    };
  });
}
// Proba zapisu skrotem Ctrl+S: zwraca tekst dymka (150 ms i 700 ms po klawiszu), wpisy konsoli [Save] i stan okien.
async function tryCtrlS(page, label) {
  const before = result.consoleSave.length;
  const st0 = await battleState(page);
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(150);
  const hintAt150ms = await hintInfo(page);
  await page.screenshot({ path: path.join(OUTDIR, `${label}-ctrl-s-150ms.png`) });
  await page.waitForTimeout(550);
  const hint = await hintText(page);
  const hintAt700ms = await hintInfo(page);
  const saved = result.consoleSave.slice(before).filter(l => /\[Save\] (slot=|autosave)/.test(l));
  await page.screenshot({ path: path.join(OUTDIR, `${label}-ctrl-s.png`) });
  const stAfter = await battleState(page);
  const rec = { label, method: 'Ctrl+S', stateBefore: st0, stateAfter: stAfter, hint, hintAt150ms, hintAt700ms, savedToSlot: saved.length > 0, saveLogs: saved };
  result.measures.push(rec); flush();
  return rec;
}
// Proba Menu->Zapisz: pomiar elementFromPoint w srodku przycisku Menu, PRAWDZIWY klik myszy (bez Escape:
// Escape przy podsumowaniu zamykal je w rundzie 1, co psulo S3), zrzuty przed i po kliku.
// Jesli menu sie otworzy, klik Zapisz i sprzatanie Escape (wtedy S3 wykonuje sie po KONTYNUUJ, jesli okno jest otwarte).
async function tryMenuSave(page, label) {
  const before = result.consoleSave.length;
  const st0 = await battleState(page);
  const probe = await page.evaluate(() => {
    const mb = document.querySelector('button.b-menu[data-act="menu"]');
    if (!mb) return { menuBtnFound: false };
    const r = mb.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const el = document.elementFromPoint(cx, cy);
    return { menuBtnFound: true, center: [Math.round(cx), Math.round(cy)], reachable: !!el && (el === mb || mb.contains(el)), elTag: el?.tagName ?? null, elCls: String(el?.className || '').slice(0, 80), elText: (el?.textContent || '').trim().slice(0, 40), elZ: el ? getComputedStyle(el).zIndex : null };
  });
  await page.screenshot({ path: path.join(OUTDIR, `${label}-menu-before-click.png`) });
  let menuOpened = false, saveHit = null, saveDialogOpened = false, hint = '';
  if (probe.menuBtnFound && probe.center) {
    await page.mouse.click(probe.center[0], probe.center[1]);
    await page.waitForTimeout(800);
    const dlg = page.locator('[role="dialog"][aria-label="Menu gry"]');
    menuOpened = (await dlg.count()) > 0 && await dlg.first().isVisible();
    await page.screenshot({ path: path.join(OUTDIR, `${label}-menu-after-click.png`) });
    if (menuOpened) {
      saveHit = await page.evaluate(() => {
        const b = document.querySelector('[role="dialog"][aria-label="Menu gry"] button[data-act="save"]');
        if (!b) return null;
        const r = b.getBoundingClientRect();
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { center: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)], reachable: !!el && (el === b || b.contains(el)) };
      });
      await page.mouse.click(saveHit?.center?.[0] ?? 0, saveHit?.center?.[1] ?? 0);
      await page.waitForTimeout(700);
      saveDialogOpened = (await page.locator('[role="dialog"][aria-label="Zapisz grę"]').count()) > 0;
      hint = await hintText(page);
      await page.screenshot({ path: path.join(OUTDIR, `${label}-after-save-click.png`) });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    } else {
      hint = await hintText(page);
    }
  }
  const topAtMenu = await page.evaluate(() => { const mb = document.querySelector('button.b-menu[data-act="menu"]'); return mb ? null : 'brak przycisku'; });
  const saved = result.consoleSave.slice(before).filter(l => /\[Save\] slot=/.test(l));
  const stAfter = await battleState(page);
  const rec = { label, method: 'Menu->Zapisz (prawdziwy klik, bez Escape)', stateBefore: st0, stateAfter: stAfter, menuProbe: probe, menuOpenedByRealClick: menuOpened, saveButton: saveHit, saveDialogOpened, hint, note: topAtMenu, savedToSlot: saved.length > 0, saveLogs: saved };
  result.measures.push(rec); flush();
  return rec;
}

async function main() {
  if (!HTML) throw new Error('brak BSS_HTML');
  fs.mkdirSync(OUTDIR, { recursive: true });
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on('pageerror', e => { result.pageErrors.push(e.message); flush(); });
    page.on('console', m => { const t = m.text(); if (t.includes('[Save]') || t.includes('[Autosave]')) { result.consoleSave.push(t); flush(); } });
    await page.goto('file://' + HTML + '?civTest=1', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__nnsMeasureDebug && !!window.__eraTestDebug, null, { timeout: 120000 });
    await page.evaluate(p => window.__settingsLive.startNewGame(p), START);
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === true, null, { timeout: 600000, polling: 500 });
    await page.waitForFunction(() => !document.body.innerText.includes('Tworzenie świata'), null, { timeout: 600000, polling: 1000 });
    assert.equal(await page.evaluate(() => window.__nnsMeasureDebug.foundFirstCity()), true, 'found first human city');
    await page.waitForFunction(() => window.__nnsMeasureDebug.awaitingFirstCity() === false, null, { timeout: 30000 });
    await closeWelcomeCards(page);
    await page.evaluate(() => window.__nnsMeasureDebug.setFast(true));
    await page.evaluate((n) => { window.__nnsMeasureDebug.setPlayerGranary(0); return window.__nnsMeasureDebug.spawnAiUnits(0, n); }, ARMY);
    step({ step: 'city founded; army spawned' });

    let found = null;
    for (let t = 0; t < MAXT && !found; t++) {
      const st = await battleState(page);
      if (st && (st.preBattleOpen || st.sceneOpen)) { found = st; break; }
      if (st && st.summaryOpen) { await clickKontynuuj(page); continue; }
      const r = await advanceOneTurn(page);
      step({ step: 'advance', iter: t, result: r, battleState: await battleState(page) });
      if (r === 'blocked') break;
    }
    if (!found) { const st = await battleState(page); if (st && (st.preBattleOpen || st.sceneOpen)) found = st; }
    step({ step: 'battle window reached', found });
    if (!found) { result.outcome = 'NIE_ODTWORZONO_SCENARIUSZ'; flush(); return; }

    // S4: okno przedbitewne ataku AI (pre-battle otwarte) -- Ctrl+S (kontrola: powinien byc blok).
    if (found.preBattleOpen) {
      await tryCtrlS(page, 'S4-prebattle-window');
    } else {
      step({ step: 'S4 skipped: pre-battle window not open at detection', found });
    }

    // Rozstrzygniecie bitwy AUTO (klik gracza), czekamy na zamkniecie sceny; podsumowanie powinno sie otworzyc.
    const bar = page.locator('button', { hasText: 'WYCOFAJ' }).first().locator('xpath=..');
    const auto = bar.locator('button', { hasText: 'AUTO' }).first();
    if (await auto.count()) { await auto.click(); step({ step: 'pre-battle resolved via AUTO (real click)' }); }
    else step({ step: 'AUTO button not found; waiting for resolution' });
    await page.waitForFunction(() => { const s = window.__aiTradeWiringTestDebug?.battleState?.(); return !s || (!s.preBattleOpen && !s.sceneOpen); }, null, { timeout: 300000, polling: 300 }).catch(() => step({ step: 'battle did not close within timeout' }));
    await page.waitForTimeout(1000);
    const stSum = await battleState(page);
    step({ step: 'after battle resolution', battleState: stSum });

    if (stSum && stSum.summaryOpen) {
      // S1: podsumowanie otwarte + skrot Ctrl+S.
      await tryCtrlS(page, 'S1-summary-open');
      // S2: podsumowanie otwarte + Menu->Zapisz (bez Escape przed S3).
      await tryMenuSave(page, 'S2-summary-open');
      // S3: po PRAWDZIWYM "Kontynuuj" (klik myszy, bez Escape) + Ctrl+S.
      const stBeforeK = await battleState(page);
      const clicked = stBeforeK && stBeforeK.summaryOpen ? await clickKontynuuj(page) : false;
      await page.waitForTimeout(800);
      const stS3 = await battleState(page);
      step({ step: 'Kontynuuj clicked', clicked, battleStateBefore: stBeforeK, battleState: stS3 });
      result.measures.push({ label: 'S3-kontynuuj-click', method: 'klik KONTYNUUJ (mysz)', summaryClosedByKontynuuj: clicked && !!stBeforeK?.summaryOpen && !stS3?.summaryOpen, stateAfter: stS3 });
      await tryCtrlS(page, 'S3-after-kontynuuj');
      // S4b: okno ataku AI (flaga aiTurnAwaitingBattle/bramka, bez otwartej bitwy): hak testowy
      // __hotSeatTestDebug.forceAiTurnAwaitingBattleForTest(true) (ten sam co hotseat-drugi-fotel-tura-test).
      await page.evaluate(() => window.__hotSeatTestDebug.forceAiTurnAwaitingBattleForTest(true));
      const awaitingOn = await page.evaluate(() => { try { return window.__truceTestDebug.wearDiagForTest(0, 1).awaiting; } catch (e) { return 'ERR ' + e.message; } });
      step({ step: 'S4b flag on', awaiting: awaitingOn, battleState: await battleState(page) });
      await tryCtrlS(page, 'S4b-ai-attack-window');
      await page.evaluate(() => window.__hotSeatTestDebug.forceAiTurnAwaitingBattleForTest(false));
      await page.waitForTimeout(300);
      await tryCtrlS(page, 'S4b-control-flag-off');
    } else {
      step({ step: 'summary not open after battle; S1/S2 cannot be measured', battleState: stSum });
      await tryCtrlS(page, 'S1-no-summary-control');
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
  }
}
main().catch(e => { console.error(result.failure || e.stack || e); process.exitCode = 1; });
