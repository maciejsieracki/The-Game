'use strict';
const path = require('path'); const fs = require('fs');
const GRA = '/home/user/The-Game/.claude/worktrees/wf_9c86b883-b82-1/gra';
const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
const { resolveChromePath } = require(path.join(GRA, 'tools', '_chrome-path.cjs'));
const { closeCivWelcome } = require(path.join(GRA, 'tools', '_live-ready.cjs'));
const OUT = process.env.OUT_DIR; const W = +(process.env.VW || 1920), H = +(process.env.VH || 1080);
const SHOTS = path.join(OUT, 'pomiary'); fs.mkdirSync(SHOTS, { recursive: true });
const HTML = 'file:///tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/bundle/index.html';
const krok = (page, tag) => page.evaluate(() => document.querySelector('.civ-newgame .ni')?.textContent || 'brak').then((v) => { console.log('   KROK', tag, v); return v; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const res = { viewport: [W, H], steps: [], turns: [], consoleErrors: [], pageErrors: [] };
const save = () => fs.writeFileSync(path.join(OUT, 'wynik.json'), JSON.stringify(res, null, 2));
const step = (name, status, extra) => { res.steps.push({ name, status, ...(extra || {}) }); save(); console.log(new Date().toISOString(), name, status); };
(async () => {
  const exe = resolveChromePath();
  const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => { if (m.type() === 'error') res.consoleErrors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => res.pageErrors.push(String(e).slice(0, 300)));
  const shot = async (n) => page.screenshot({ path: path.join(SHOTS, `${W}x${H}-${n}.png`) }).catch(() => {});
  try {
    await page.goto(HTML, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await wait(300);
    step('start-menu', 'OK');
    await page.locator('.civ-menu button', { hasText: 'Rozpocznij gr' }).first().click();
    await page.waitForSelector('.civ-newgame', { timeout: 30000 });
    const heading = () => page.evaluate(() => Array.from(document.querySelectorAll('.civ-newgame h2')).map((h) => (h.textContent || '').trim()).join(' | '));
    let done = false;
    for (let i = 0; i < 12 && !done; i += 1) {
      await wait(400);
      const h = await heading();
      const hasCta = await page.evaluate(() => !!document.querySelector('.civ-newgame .cta-hero'));
      console.log('   KROK-H', i, JSON.stringify(h), 'cta=' + hasCta);
      if (hasCta) { await page.locator('.civ-newgame .cta-hero').click(); step('kreator-intro', 'OK'); continue; }
      if (/Ustawienia Rozgrywki/.test(h)) {
        await wait(300); await shot('krok4-ustawienia');
        const krok4 = await page.evaluate(() => {
          const root = document.querySelector('.civ-newgame');
          const txt = root?.textContent || '';
          return { szczegolowoscWWidoku: txt.includes('Szczegółowość świata'), przywrocWidoczny: txt.includes('Przywróć domyślne'), fragment: txt.slice(0, 200) };
        });
        step('kreator-krok4-ustawienia', krok4.przywrocWidoczny ? 'OK' : 'BLAD', krok4);
        const adv = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => /Zaawansowane/.test(x.textContent || '')); if (b) { b.click(); return true; } return false; });
        await wait(400);
        const szczeg = await page.evaluate(() => (document.body.textContent || '').includes('Szczegółowość świata'));
        await shot('krok4-zaawansowane');
        step('kreator-szczegolowosc-swiata', szczeg ? 'OK' : 'NIE ZMIERZONO', { otwarteZaawansowane: adv });
        await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /Zamknij|Anuluj|Gotowe|^OK$/.test((x.textContent || '').trim())); if (b) b.click(); });
        await wait(250);
        await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => (x.textContent || '').includes('Przywróć domyślne')); if (b) b.click(); });
        await wait(250); await shot('krok4-przywroc');
        step('kreator-przywroc-domyslne', 'ZMIERZONO-KLIK');
        await page.locator('.civ-newgame button.nb.next').click();
        done = true; break;
      }
      if (/Wybór Cywilizacji/.test(h)) {
        await page.waitForSelector('.civ-newgame .civ-grid .card', { timeout: 15000 });
        const picked = await page.evaluate(() => { const t = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card')).find((c) => (c.querySelector('.cn')?.textContent || '').trim() === 'Grecy'); if (t) t.click(); return !!t; });
        await wait(300); await shot('krok3-cywilizacja');
        step('kreator-krok3-cywilizacja', picked ? 'OK' : 'BLAD', { note: 'wybór Grecy' });
        await page.locator('.civ-newgame button.nb.next').click(); continue;
      }
      if (/Wybór Epoki|Epoka/.test(h) || await page.evaluate(() => !!document.querySelector('.civ-newgame .nb.next'))) {
        await shot('krok-' + i);
        await page.locator('.civ-newgame button.nb.next').click(); step('kreator-dalej-' + i, 'OK', { h }); continue;
      }
      if (/Generowanie|Tworzenie/.test(h)) { done = true; break; }
    }
    await wait(300);
    res.worldStart = Date.now();
    await page.waitForFunction(() => !!(window).__cityStateStartUnitsTestDebug, undefined, { timeout: 300000, polling: 500 });
    await page.waitForFunction(() => { const ov = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null); const st = (window).__cityStateStartUnitsTestDebug.dumpState(); return !ov && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null; }, undefined, { timeout: 900000, polling: 500 });
    res.worldSeconds = Math.round((Date.now() - res.worldStart) / 1000);
    step('swiat-wygenerowany', 'OK', { sekundy: res.worldSeconds });
    await closeCivWelcome(page).catch(() => {});
    await page.evaluate(() => (window).__cityStateStartUnitsTestDebug.foundPlayerStartCity());
    await wait(400); await shot('start-stolica');
    step('start-zalozenie-stolicy', 'OK', { note: 'przez hak testowy foundPlayerStartCity (harness, nie klik na mapie)' });
    const stock = await page.evaluate(() => Array.from(document.querySelectorAll('[class*="stock"], [aria-label*="zapas"]')).map((e) => (e.className || '') + '|' + (e.textContent || '').slice(0, 60)).slice(0, 8));
    res.stockProbe = stock;
    step('przelacznik-zapasow-widoczny', stock.length ? 'OK' : 'NIE ZMIERZONO', { probe: stock });
    for (let t = 1; t <= 25; t += 1) {
      const t0 = Date.now();
      await closeCivWelcome(page).catch(() => {});
      const gate = await page.evaluate(() => { const b = document.querySelector('.end-turn'); return { exists: !!b, disabled: b ? (b.disabled || b.getAttribute('aria-disabled') === 'true') : null }; });
      const before = await page.evaluate(() => { try { return (window).__cityStateStartUnitsTestDebug.dumpState().turn ?? null; } catch (e) { return null; } });
      const errBefore = res.consoleErrors.length;
      await page.locator('.end-turn').first().click({ timeout: 20000 }).catch((e) => { res.turns.push({ tura: t, klikBlad: String(e).slice(0, 120) }); });
      await page.waitForFunction((b) => { try { return (window).__cityStateStartUnitsTestDebug.dumpState().turn !== b; } catch (e) { return true; } }, before, { timeout: 120000, polling: 300 }).catch(() => {});
      const after = await page.evaluate(() => { try { return (window).__cityStateStartUnitsTestDebug.dumpState().turn ?? null; } catch (e) { return null; } });
      res.turns.push({ tura: t, przed: before, po: after, przeszla: after !== before, czasTurySek: +((Date.now() - t0) / 1000).toFixed(1), przyciskPrzed: gate, bledyKonsoliWTurze: res.consoleErrors.length - errBefore });
      save();
      if (t % 5 === 0) await shot(`tura${t}`);
      if (after === before) { await shot(`blokada-tura${t}`); step(`tura-${t}`, 'BLOKADA-lub-BLAD'); break; }
      await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(OK|Dalej|Zamknij|Kontynuuj)$/i.test((x.textContent || '').trim())); if (b) b.click(); });
    }
    const passed = res.turns.filter((x) => x.przeszla).length;
    step('25-tur', passed >= 25 ? 'OK' : 'BLAD', { przeszlo: passed });
    await shot('koniec-25');
  } catch (e) {
    step('wyjatek', 'BLAD', { msg: String(e).slice(0, 400) });
    await shot('wyjatek');
  } finally {
    res.uniqueConsoleErrors = [...new Set(res.consoleErrors)].slice(0, 30);
    res.consoleErrorCount = res.consoleErrors.length;
    save();
    console.log('DONE');
    await Promise.race([browser.close().catch(() => {}), wait(8000)]);
    process.exit(0);
  }
})();
