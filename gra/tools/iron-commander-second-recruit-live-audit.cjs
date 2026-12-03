'use strict';
/**
 * iron-commander-second-recruit-live-audit.cjs — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 (runda 1, Operator).
 * DIAGNOSTYKA NA ŻYWEJ GRZE (bez zmian kodu gry): vite build -> Chromium (?playtest=mapa&civTest=1),
 * era Żelaza (3), stolica z Koszarami, Praca 100%, maksymalne zasoby. Zakup generała idzie REALNĄ ścieżką
 * UI: panel Armia -> karta generała w stolicy -> przycisk „Rekrutuj”. Dla każdego wariantu zapisujemy:
 * tekst podsumowania (żywi / limit · w kolejce), stan przycisku, komunikat (toast), zmianę skarbca i kolejki.
 * Wynik surowy: runs/R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1/live-results.json (checkpoint po każdym wariancie).
 * Run z gra/: node tools/iron-commander-second-recruit-live-audit.cjs [--shot]
 */
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const GRA = path.resolve(__dirname, '..');
const RUN_DIR = path.resolve(GRA, '..', 'dyspozycje', 'autobot', 'runs', 'R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1');
const RESULTS = path.join(RUN_DIR, 'live-results.json');
fs.mkdirSync(RUN_DIR, { recursive: true });
const results = fs.existsSync(RESULTS) ? JSON.parse(fs.readFileSync(RESULTS, 'utf8')) : { base: 'd6752ee5c', era: null, praca: 100, variants: {} };
const save = () => fs.writeFileSync(RESULTS, JSON.stringify(results, null, 2));
const log = (...a) => console.log(...a);

(async () => {
  const outDir = '/tmp/iron-cmd-live-' + process.pid;
  log('build ->', outDir);
  try { execSync(`node ./node_modules/vite/bin/vite.js build --outDir ${outDir} --emptyOutDir`, { cwd: GRA, stdio: 'pipe', timeout: 520000 }); }
  catch (e) { results.buildError = String(e.message).slice(0, 400); save(); process.exit(1); }
  const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

  async function open() {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.errs = [];
    page.on('pageerror', e => page.errs.push(e.message));
    await page.goto('file://' + outDir + '/index.html?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0 && window.__empireRecruitTestDebug && window.__civTest && window.__frozenTestDebug && window.__buildRequestTestDebug, null, { timeout: 180000 });
    await page.waitForTimeout(1500);
    return page;
  }
  const D = (page, fn, ...a) => page.evaluate(([f, x]) => window.__empireRecruitTestDebug[f](...x), [fn, a]);
  const C = (page, fn, ...a) => page.evaluate(([f, x]) => (typeof window.__civTest[f] === 'function' ? window.__civTest[f](...x) : null), [fn, a]);
  const turn = async (page) => { await page.evaluate(() => window.__eraTestDebug.endTurn()); await page.waitForTimeout(400); };
  const toast = (page) => page.evaluate(() => { const el = document.getElementById('civ-hint-toast'); return el ? el.innerText.trim() : null; });
  const alive = async (page) => (await D(page, 'generalInfo')).length;

  async function setup(page, o) {
    await page.evaluate(() => { const v = document.getElementById('__victory_screen__'); if (v) v.remove(); });
    await page.evaluate(() => window.__buildRequestTestDebug.setPlayerEra(3));      // era Żelaza
    await C(page, 'unlockAllTech');
    await C(page, 'setPraca', 100);                                              // Praca 100% (maksimum suwaka)
    await D(page, 'setResources', 1000000, 1000000);
    const capital = (await D(page, 'playerCityIds'))[0];
    await C(page, 'adminSetup', capital, o.noBarracks ? [] : ['koszary'], 1000000, null, null);
    await D(page, 'clearQueues');
    if (o.besieged) await page.evaluate(id => window.__frozenTestDebug.setCityBesieged(id, true), capital);
    if (o.stack) {
      const pos = await D(page, 'cityPos', capital);
      await page.evaluate(([q, r, n]) => window.__frozenTestDebug.spawn(q, r, n, {}), [pos.q, pos.r, o.stack]);
    }
    if (o.oneGeneral !== false) await D(page, 'ensureAndSelectGeneral', 0);          // 1 generał żywy (po stosie: szablon klonów nie jest wodzem)
    return capital;
  }

  // Jeden zakup REALNĄ ścieżką UI: panel Armia -> karta generała w stolicy -> „Rekrutuj”.
  async function buyUi(page, capital, label) {
    await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
    await page.evaluate(() => window.__empireRecruitTestDebug.openArmyRecruitSection());
    await page.waitForSelector('#civ-empire-recruit-panel', { timeout: 10000 });
    await page.waitForTimeout(300);
    const card = await page.evaluate(() => {
      const pool = [...document.querySelectorAll('[data-general-recruitment-card] .unit-recruit-pool')].find(e => /w kolejce/.test(e.textContent));
      if (!pool) {
        const hint = [...document.querySelectorAll('[data-general-recruitment-card] *')].find(e => /rekrutowany w stolicy/.test(e.textContent) && e.children.length === 0);
        const host = document.querySelector('[data-general-recruitment-card]');
        return { summary: null, hint: hint ? hint.textContent : null, btnFound: false, hostText: host ? host.innerText.slice(0, 300) : 'NO_HOST' };
      }
      const row = pool.nextElementSibling;
      const btn = row ? row.querySelector('.unit-recruit-submit') : null;
      return {
        summary: pool.textContent, btnFound: !!btn, btnDisabled: btn ? btn.disabled : null,
        btnAria: btn ? btn.getAttribute('aria-label') : null,
        rowText: row ? row.innerText.slice(0, 240) : null,
      };
    });
    const panelDump = await page.evaluate(() => { const p = document.getElementById('civ-empire-recruit-panel'); return p ? { cls: p.className, txt: p.innerText.slice(0, 700), n: p.querySelectorAll('.unit-recruit-submit').length } : null; });
    const before = { panelDump, alive: await alive(page), queued: (await D(page, 'queue', capital)).length, gold: await D(page, 'gold') };
    let clicked = false;
    if (card.btnFound && !card.btnDisabled) {
      await page.evaluate(() => { const pool = [...document.querySelectorAll('[data-general-recruitment-card] .unit-recruit-pool')].find(e => /w kolejce/.test(e.textContent)); pool.nextElementSibling.querySelector('.unit-recruit-submit').click(); });
      clicked = true;
      await page.waitForTimeout(400);
    }
    const after = { queued: (await D(page, 'queue', capital)).length, gold: await D(page, 'gold') };
    const t = await toast(page);
    await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
    return { label, card, clicked, before, after, accepted: after.queued > before.queued, goldSpent: before.gold - after.gold, toast: t };
  }

  async function variant(name, o, fn) {
    const only = (process.env.ONLY || '').split(',').filter(Boolean);
    if (only.length && !only.some(x => name.startsWith(x))) return;
    const page = await open();
    try {
      const res = { steps: [], errs: null };
      const capital = await setup(page, o);
      res.meEra = await C(page, 'meEra');
      res.aliveStart = await alive(page);
      res.steps.push(...[]);
      if (fn) await fn(page, capital, res);
      res.errs = page.errs.slice();
      results.variants[name] = res;
      save();
      log('VARIANT', name, JSON.stringify(res).slice(0, 400));
    } finally { await page.close(); }
  }

  try {
    // V1: baza — 1 generał żywy, 0 w kolejce, Koszary, Żelazo. Pięć kolejnych prób zakupu z realną turą pomiędzy.
    await variant('V1-baza-1zywy-0kolejka', {}, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #2 (żywi 1, kolejka 0)'));
      res.steps.push(await buyUi(page, cap, 'zakup #3 (żywi 1, kolejka 1)'));
      res.steps.push(await buyUi(page, cap, 'zakup #4 (żywi 1, kolejka 2) — oczekiwany limit'));
      for (let i = 0; i < 8 && (await alive(page)) < 3; i++) await turn(page);
      res.aliveAfterTurns = await alive(page);
      res.queuedAfterTurns = (await D(page, 'queue', cap)).length;
      res.steps.push(await buyUi(page, cap, 'zakup po zrodzeniu (żywi 3 lub mniej, po turach)'));
      if (process.argv.includes('--shot')) {
        await page.evaluate(() => window.__empireRecruitTestDebug.openArmyRecruitSection());
        await page.waitForTimeout(400);
        await page.evaluate(() => { const v = document.getElementById('__victory_screen__'); if (v) v.remove(); });
        await page.evaluate(() => { const e = document.querySelector('[data-general-recruitment-card]'); if (e) e.scrollIntoView({ block: 'center' }); });
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(RUN_DIR, 'V1-karta-generala-stolica.png') });
      }
    });

    // V2: kolejka generała już zakupiona (1 żywy + 1 w kolejce) -> zapis, wczytanie, drugi zakup.
    await variant('V2-zapis-wczytanie', {}, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup przed zapisem (żywi 1, kolejka 0)'));
      const saved = await page.evaluate(() => window.__empireRecruitTestDebug.quickSave('iron-cmd-live-slot'));
      res.saved = saved;
      await page.evaluate(() => window.__empireRecruitTestDebug.loadSlot('iron-cmd-live-slot'));
      await page.waitForTimeout(1500);
      res.afterLoad = { alive: await alive(page), queued: (await D(page, 'queue', cap)).length, meEra: await C(page, 'meEra') };
      res.steps.push(await buyUi(page, cap, 'zakup po wczytaniu'));
    });

    // V3: stolica oblężona (flaga oblężenia), żywi 1, kolejka 0.
    await variant('V3-stolica-oblezona', { besieged: true }, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup w oblężonej stolicy'));
    });

    // V4: pełny stos w stolicy (30 jednostek na heksie stolicy), żywi 1, kolejka 0.
    await variant('V4-pelny-stos-stolica', { stack: 30 }, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup przy pełnym stosie (30 jednostek)'));
    });

    // V5: brak Koszar w stolicy (brak odblokowanej jednostki wojskowej w mieście).
    await variant('V5-brak-koszar', { noBarracks: true }, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup bez Koszar'));
    });

    // V6: brak żywego generała (0 żywych, 0 w kolejce) — po zabiciu pierwszego generała.
    await variant('V6-po-zabiciu-generala', { oneGeneral: true }, async (page, cap, res) => {
      const gid = (await D(page, 'generalInfo'))[0]?.id ?? null;
      res.killedId = gid;
      if (gid) await D(page, 'killGeneral', gid);
      res.aliveAfterKill = await alive(page);
      res.steps.push(await buyUi(page, cap, 'zakup po zabiciu (żywi 0, kolejka 0)'));
      res.steps.push(await buyUi(page, cap, 'zakup #2 po zabiciu (żywi 0, kolejka 1)'));
    });

    results.notMeasured = {
      'V7-generał-w-kolejce-innego-miasta': 'NIE_ZMIERZONO: brak hooka do zamówienia generała poza stolicą (oferta jest tylko w stolicy); kolejka generała w innym mieście nie da się ustawić bez zmian kodu testu.',
      'poziomy-trudnosci-i-kosztow-jednostek': 'NIE_ZMIERZONO: poziom trudności (Trudny) i koszty jednostek (Wysoki x4), rzek 9 i liczby cywilizacji 14 ustawiane są w kreatorze nowej gry; tryb playtest=mapa startuje na domyślnym Normalnym. Nie znaleziono hooka ustawiającego je w biegu.',
    };
    save();
  } finally { await browser.close(); fs.rmSync(outDir, { recursive: true, force: true }); }
  log('DONE', RESULTS);
})().catch(e => { results.fatal = String(e && e.stack || e).slice(0, 800); save(); console.error(e); process.exit(1); });
