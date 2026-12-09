'use strict';
/**
 * R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1 (Q48=A): test ZYWY (Chromium) komunikatow o czekaniu generala
 * na wolne miejsce w stosie stolicy. Run from gra/ after building the bundle:
 *   node ./node_modules/vite/bin/vite.js build --outDir /tmp/<wlasny-katalog> --emptyOutDir
 *   BUILD_DIR=/tmp/<wlasny-katalog> [SHOT_DIR=/tmp/<wlasny-katalog>/shots] node tools/iron-commander-stack-wait-live-test.cjs
 * Scenariusze (era Zelaza 3, Praca 100, zasoby maks., wzor harnessu iron-commander-birth-live-measure):
 *   (i)   stos 500 PRZED zakupem  -> przycisk „Rekrutuj” zablokowany z powodem (tooltip ORAZ widoczny tekst), kolejka bez zmian;
 *   (ii)  stos 499, zakup przyjety, stos zapelnia sie -> generał czeka (stały komunikat w karcie, toast po zakupie),
 *         narodziny wstrzymane przez >= 3 tury, zywi bez zmian; po zwolnieniu 1 miejsca generał się rodzi i komunikat znika;
 *   (iii) stos normalny -> zakup i narodziny bez zmian, BRAK komunikatu o czekaniu;
 *   (iv)  limit generalow epoki (3): zakupy do limitu, nastepny przycisk zablokowany powodem LIMITU (nie stosu), BRAK komunikatu o stosie;
 *   (v)   stos 498 -> zakup przyjety, 2 wolne miejsca po zakupie: BRAK toasta (prog nieosiagniety), BRAK komunikatu o czekaniu.
 * Zwraca kod 1 przy jakimkolwiek FAIL. Nie zapisuje nic do repo (zrzuty tylko do SHOT_DIR, jesli ustawiony).
 */
const path = require('node:path');
const fs = require('node:fs');
const GRA = path.resolve(__dirname, '..');
const BUILD_DIR = process.env.BUILD_DIR;
const SHOT_DIR = process.env.SHOT_DIR || null;
if (!BUILD_DIR) { console.error('BUILD_DIR required'); process.exit(2); }
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${detail !== undefined ? ' -- ' + JSON.stringify(detail).slice(0, 300) : ''}`); };

(async () => {
  const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
  const browser = await chromium.launch({
    executablePath: (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || require('./_chrome-path.cjs').resolveChromePath()) || '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', '--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const shot = async (page, name) => {
      if (!SHOT_DIR || !name) return;
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SHOT_DIR, name) });
    };
    const open = async () => {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      page.errs = [];
      page.on('pageerror', e => page.errs.push(e.message));
      await page.goto('file://' + BUILD_DIR + '/index.html?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 120000 });
      await page.waitForFunction(() => window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0
        && window.__empireRecruitTestDebug && window.__civTest && window.__frozenTestDebug && window.__buildRequestTestDebug,
      null, { timeout: 180000 });
      await page.waitForTimeout(1500);
      return page;
    };
    const D = (page, fn, ...a) => page.evaluate(([f, x]) => window.__empireRecruitTestDebug[f](...x), [fn, a]);
    const C = (page, fn, ...a) => page.evaluate(([f, x]) => window.__civTest[f](...x), [fn, a]);
    const F = (page, fn, ...a) => page.evaluate(([f, x]) => window.__frozenTestDebug[f](...x), [fn, a]);

    async function setup(page) {
      await page.evaluate(() => { const v = document.getElementById('__victory_screen__'); if (v) v.remove(); });
      await page.evaluate(() => { const h = window.__truceTestDebug; if (h && h.suppressVictoryForTest) h.suppressVictoryForTest(); });
      await page.evaluate(() => window.__buildRequestTestDebug.setPlayerEra(3));
      await C(page, 'unlockAllTech');
      await C(page, 'setPraca', 100);
      await D(page, 'setResources', 1000000, 1000000);
      const capital = (await D(page, 'playerCityIds'))[0];
      await C(page, 'adminSetup', capital, ['koszary'], 1000000, null, null);
      await D(page, 'clearQueues');
      // Brak wstepnego generala: kopie jednostek w hooku spawn dziedzicza flage wodza z szablonu,
      // a zakup generala nie wymaga istniejacego wodza (limit epoki 3 liczy zywych + zakolejkowanych).
      return capital;
    }
    async function fillStack(page, capital, target) {
      const p = await D(page, 'cityPos', capital);
      const cur = await page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
      if (target > cur) await F(page, 'spawn', p.q, p.r, target - cur, {});
      return page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
    }
    async function openCard(page) {
      await page.evaluate(() => window.__empireRecruitTestDebug.openArmyRecruitSection());
      await page.waitForSelector('#civ-empire-recruit-panel', { timeout: 10000 });
      await page.waitForTimeout(300);
    }
    async function cardState(page) {
      return page.evaluate(() => {
        const pool = [...document.querySelectorAll('[data-general-recruitment-card] .unit-recruit-pool')].find(e => /w kolejce/.test(e.textContent));
        const row = pool ? pool.nextElementSibling : null;
        const btn = row ? row.querySelector('.unit-recruit-submit') : null;
        const wait = document.querySelector('[data-general-stack-wait]');
        const reason = document.querySelector('[data-general-disabled-reason]');
        return { summary: pool ? pool.textContent : null, btnFound: !!btn, btnDisabled: btn ? btn.disabled : null,
          btnTitle: btn ? btn.title : null, reasonText: reason ? reason.textContent : null,
          waitNote: wait ? wait.textContent : null };
      });
    }
    async function buyUi(page, capital, shotName) {
      await openCard(page);
      const before = { queued: (await D(page, 'queue', capital)).length, alive: (await D(page, 'generalInfo')).length };
      const st = await cardState(page);
      if (st.btnFound && !st.btnDisabled) {
        await page.evaluate(() => {
          const pool = [...document.querySelectorAll('[data-general-recruitment-card] .unit-recruit-pool')].find(e => /w kolejce/.test(e.textContent));
          pool.nextElementSibling.querySelector('.unit-recruit-submit').click();
        });
        await page.waitForTimeout(400);
      }
      const toast = await page.evaluate(() => { const el = document.getElementById('civ-hint-toast'); return el ? el.innerText.trim() : null; });
      const after = { queued: (await D(page, 'queue', capital)).length };
      await shot(page, shotName);
      await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
      return { st, before, after, accepted: after.queued > before.queued, toast };
    }
    async function clearBlocks(page) {
      for (let i = 0; i < 6; i++) {
        const merge = await page.evaluate(() => { const b = document.querySelector('.civ-amp-btn[data-act="sep"]'); if (b) { b.click(); return true; } return false; });
        const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
        if (!merge && !bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen) break;
        if (bs.summaryOpen) await page.evaluate(() => window.__aiTradeWiringTestDebug.closeBattleSummary());
        else if (bs.preBattleOpen) await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="auto"]'); if (b) b.click(); });
        else if (bs.pendingAuto) await page.evaluate(() => window.__aiTradeWiringTestDebug.flushBattles());
        await page.waitForTimeout(400);
      }
    }
    async function endTurns(page, n) {
      const out = [];
      for (let i = 0; i < n; i++) {
        await clearBlocks(page);
        await page.evaluate(() => window.__eraTestDebug.endTurn());
        await page.waitForTimeout(500);
        out.push((await page.evaluate(() => window.__civTest.state())).turn);
      }
      return out;
    }
    const aliveCount = page => D(page, 'generalInfo').then(g => g.length);
    const WAIT_RE = /czeka na wolne miejsce/;

    // (i) stos 500 przed zakupem
    {
      const page = await open();
      const capital = await setup(page);
      const n = await fillStack(page, capital, 500);
      const r = await buyUi(page, capital, 'i-stos-500-przycisk-zablokowany.png');
      check('(i) stos 500 przed zakupem: zakup odrzucony (kolejka bez zmian)', !r.accepted && r.after.queued === 0, { n, r: { before: r.before, after: r.after, toast: r.toast } });
      check('(i) przycisk „Rekrutuj” wyszarzony z powodem o pelnym polu stolicy',
        r.st.btnFound && r.st.btnDisabled === true && /Pole stolicy jest pełne \(500/.test(r.st.btnTitle || ''), r.st);
      check('(i) powod widoczny w tekscie pod karta (nie tylko w tooltipie)',
        !!r.st.reasonText && /Pole stolicy jest pełne \(500/.test(r.st.reasonText), r.st.reasonText);
      check('(i) brak errorow strony', page.errs.length === 0, page.errs);
      await page.close();
    }

    // (ii) stos 499 -> zakup przyjety, stos zapelnia sie -> generał czeka -> zwolnienie miejsca -> narodziny
    {
      const page = await open();
      const capital = await setup(page);
      const p = await D(page, 'cityPos', capital);
      const n = await fillStack(page, capital, 499);
      const r = await buyUi(page, capital, 'ii-stos-499-po-zakupie.png');
      check('(ii) stos 499: zakup przyjety', r.accepted, { n, before: r.before, after: r.after });
      check('(ii) po zakupie przy zapelniajacym sie stosie toast „Generał zamówiony”',
        !!r.toast && /Generał zamówiony/.test(r.toast), r.toast);
      const aliveBefore = await aliveCount(page);
      const n500 = await fillStack(page, capital, 500); // zapelnienie stosu (jedna jednostka wiecej)
      const turnsWait = await endTurns(page, 3);
      const aliveMid = await aliveCount(page);
      const queuedMid = (await D(page, 'queue', capital)).length;
      await openCard(page);
      const stWait = await cardState(page);
      await shot(page, 'ii-stos-pelny-general-czeka.png');
      await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
      check('(ii) generał czeka: zywi bez zmian i w kolejce nadal 1 general', aliveMid === aliveBefore && queuedMid === 1,
        { n500, aliveBefore, aliveMid, queuedMid, turnsWait });
      check('(ii) karta pokazuje staly komunikat o czekaniu na wolne miejsce', !!stWait.waitNote && WAIT_RE.test(stWait.waitNote), stWait.waitNote);

      const removed = await F(page, 'removeAt', p.q, p.r, 1); // zwolnienie jednego miejsca w stosie
      const turnsBirth = await endTurns(page, 3);
      const aliveAfter = await aliveCount(page);
      const queuedAfter = (await D(page, 'queue', capital)).length;
      await openCard(page);
      const stFree = await cardState(page);
      await shot(page, 'ii-po-zwolnieniu-general-urodzony.png');
      await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
      check('(ii) po zwolnieniu miejsca generał się rodzi (zywi +1, kolejka pusta)',
        removed === 1 && aliveAfter === aliveBefore + 1 && queuedAfter === 0,
        { removed, aliveBefore, aliveAfter, queuedAfter, turnsBirth });
      check('(ii) po narodzinach komunikat o czekaniu znika', stFree.waitNote === null, stFree.waitNote);
      check('(ii) brak errorow strony', page.errs.length === 0, page.errs);
      await page.close();
    }

    // (iii) stos normalny -> zakup i narodziny bez zmian, brak komunikatu o czekaniu
    {
      const page = await open();
      const capital = await setup(page);
      const n = await fillStack(page, capital, 30);
      const r = await buyUi(page, capital);
      check('(iii) stos normalny: zakup przyjety, brak toasta o czekaniu', r.accepted && !(r.toast && /czekał|czeka|Generał zamówiony/.test(r.toast)), { n, toast: r.toast });
      const aliveBefore = await aliveCount(page);
      await endTurns(page, 3);
      const aliveAfter = await aliveCount(page);
      await openCard(page);
      const st = await cardState(page);
      await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
      check('(iii) generał rodzi sie normalnie (zywi wzrosli)', aliveAfter === aliveBefore + 1, { aliveBefore, aliveAfter });
      check('(iii) brak stałego komunikatu o czekaniu', st.waitNote === null, st.waitNote);
      check('(iii) brak errorow strony', page.errs.length === 0, page.errs);
      await page.close();
    }

    // (iv) limit generalow epoki (3): zakupy do limitu, nastepny przycisk zablokowany powodem LIMITU, nie stosu
    {
      const page = await open();
      const capital = await setup(page);
      const n = await fillStack(page, capital, 30);
      let accepted = 0;
      const buys = [];
      for (let i = 0; i < 5; i++) {
        const r = await buyUi(page, capital);
        buys.push({ accepted: r.accepted, btnDisabled: r.st.btnDisabled, reason: r.st.reasonText });
        if (!r.accepted) break;
        accepted++;
      }
      const queued = (await D(page, 'queue', capital)).length;
      await openCard(page);
      const st = await cardState(page);
      await shot(page, 'iv-limit-generalow-zablokowany.png');
      await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
      const m = /(\d+) \/ (\d+) · w kolejce/.exec(st.summary || '');
      const limit = m ? Number(m[2]) : null;
      check('(iv) zakupy przyjete dokladnie do limitu generalow (3)', limit === 3 && accepted === 3 && queued === 3,
        { limit, accepted, queued, n, buys, summary: st.summary });
      check('(iv) przycisk zablokowany z widocznym powodem LIMITU (nie stosu)',
        st.btnDisabled === true && !!st.reasonText && /Limit generałów epoki osiągnięty \(3\/3\)/.test(st.reasonText), st.reasonText);
      check('(iv) przy limicie brak komunikatu o czekaniu na stos (stos ma miejsce)', st.waitNote === null, st.waitNote);
      check('(iv) brak errorow strony', page.errs.length === 0, page.errs);
      await page.close();
    }

    // (v) stos 498 -> zakup przyjety, 2 wolne miejsca po zakupie = prog ostrzezenia nieosiagniety
    {
      const page = await open();
      const capital = await setup(page);
      const n = await fillStack(page, capital, 498);
      const r = await buyUi(page, capital, 'v-stos-498-po-zakupie.png');
      check('(v) stos 498: zakup przyjety bez toasta ostrzegawczego (2 wolne miejsca)',
        r.accepted && !(r.toast && /Generał zamówiony/.test(r.toast)), { n, toast: r.toast });
      await openCard(page);
      const st = await cardState(page);
      await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
      check('(v) stos 498: brak komunikatu o czekaniu w karcie', st.waitNote === null, st.waitNote);
      check('(v) brak errorow strony', page.errs.length === 0, page.errs);
      await page.close();
    }
  } finally {
    await browser.close();
  }
  const failed = results.filter(r => !r.ok).length;
  console.log(failed === 0 ? `ALL PASS (${results.length})` : `FAILURES: ${failed}/${results.length}`);
  process.exit(failed === 0 ? 0 : 1);
})().catch(e => { console.error('HARNESS ERROR', e && e.stack || e); process.exit(3); });
