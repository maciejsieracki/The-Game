'use strict';
// Harness v2 (runda 2 Obrony Operatora). Wszystkie ścieżki względne lub z env — zero ścieżek do cudzego worktree.
// Env: BUNDLE_HTML (plik index.html zbudowanego bundla, WYMAGANE), OUT_DIR (katalog wyniku, WYMAGANE),
//      VW/VH (viewport, domyślnie 1920x1080), TURNS (domyślnie 25), SET_MAX=1 (ustaw suwaki na maksimum kreatora).
// Gra budowana poza repo (vite build --outDir <poza repo>); harness nie zmienia gra/.
const path = require('path');
const fs = require('fs');
const GRA = path.resolve(__dirname, '..', '..', '..', '..', '..', 'gra');
const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
const { resolveChromePath } = require(path.join(GRA, 'tools', '_chrome-path.cjs'));
const { closeCivWelcome } = require(path.join(GRA, 'tools', '_live-ready.cjs'));

const HTML = process.env.BUNDLE_HTML ? 'file://' + path.resolve(process.env.BUNDLE_HTML) : null; const OUT = process.env.OUT_DIR;
if (!HTML || !OUT) { console.error('wymagane BUNDLE_HTML i OUT_DIR'); process.exit(2); }
const W = +(process.env.VW || 1920); const H = +(process.env.VH || 1080);
const TURNS = +(process.env.TURNS || 25); const SET_MAX = process.env.SET_MAX === '1';
const SHOTS = path.join(OUT, 'pomiary'); fs.mkdirSync(SHOTS, { recursive: true });
const PFX = `${W}x${H}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const res = { viewport: [W, H], setMax: SET_MAX, steps: [], turns: [], consoleCounts: {}, consoleErrors: [], pageErrors: [], rawLog: 'konsola-' + PFX + '.log' };
const save = () => fs.writeFileSync(path.join(OUT, 'wynik-' + PFX + '.json'), JSON.stringify(res, null, 2));
const step = (name, status, extra) => { res.steps.push({ name, status, ...(extra || {}) }); save(); console.log(new Date().toISOString(), name, status); };
const rawLines = [];

(async () => {
  const exe = resolveChromePath();
  const browser = await chromium.launch({ headless: true, ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => {
    const t = m.type(); res.consoleCounts[t] = (res.consoleCounts[t] || 0) + 1;
    rawLines.push(`[${t}] ${m.text()}`);
    if (t === 'error') res.consoleErrors.push(m.text().slice(0, 300));
  });
  page.on('pageerror', (e) => { res.pageErrors.push(String(e).slice(0, 300)); rawLines.push('[pageerror] ' + String(e)); });
  const shot = (n) => page.screenshot({ path: path.join(SHOTS, `${PFX}-${n}.png`) }).catch(() => {});
  const turnNo = () => page.evaluate(() => { try { return window.__cityStateStartUnitsTestDebug.dumpState().turn ?? null; } catch (e) { return null; } });
  // Ustawia wiersz kreatora na maksimum: klika prawą strzałkę, aż wartość przestanie się zmieniać (max 12 kliknięć).
  // Wiersz = najbliższy przodek etykiety zawierający przycisk „›”. Wiersz szukany ponownie przy każdym kliknięciu
  // (React przerysowuje węzły). Zatrzymanie, gdy kliknięcie nie zmienia wartości (maksimum lub brak strzałki).
  const findRowJs = `(l) => {
    const leaf = Array.from(document.querySelectorAll('.civ-newgame *')).find((e) => e.childElementCount === 0 && (e.textContent || '').replace(/^[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]+/, '').startsWith(l));
    let row = leaf;
    for (let up = 0; up < 6 && row; up += 1) { if (Array.from(row.querySelectorAll('button')).some((b) => /›/.test(b.textContent || ''))) break; row = row.parentElement; }
    return row || null;
  }`;
  const readRow = (lbl) => page.evaluate(`((f) => { const row = f(${JSON.stringify(lbl)}); if (!row) return { found: false }; const nxt = Array.from(row.querySelectorAll('button')).find((b) => /›/.test(b.textContent || '') && !b.disabled); return { found: true, text: (row.textContent || '').replace(/\\s+/g, ' ').slice(0, 140), hasNext: !!nxt }; })(${findRowJs})`);
  const clickNext = (lbl) => page.evaluate(`((f) => { const row = f(${JSON.stringify(lbl)}); const nxt = row && Array.from(row.querySelectorAll('button')).find((b) => /›/.test(b.textContent || '') && !b.disabled); if (nxt) { nxt.click(); return true; } return false; })(${findRowJs})`);
  const maxRow = async (lbl) => {
    const r0 = await readRow(lbl);
    if (!r0.found) return { label: lbl, found: false };
    let clicks = 0; let cur = r0;
    for (let i = 0; i < 20 && cur.hasNext; i += 1) {
      if (!(await clickNext(lbl))) break; clicks += 1; await wait(150);
      const nx = await readRow(lbl); cur = nx; if (!nx.found || nx.text === r0.text) break;
    }
    return { label: lbl, found: true, start: r0.text, end: cur.text, clicks };
  };
  try {
    await page.goto(HTML, { waitUntil: 'load', timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await wait(300); step('start-menu', 'OK');
    await page.locator('.civ-menu button', { hasText: 'Rozpocznij gr' }).first().click();
    await page.waitForSelector('.civ-newgame', { timeout: 30000 });
    const heading = () => page.evaluate(() => Array.from(document.querySelectorAll('.civ-newgame h2')).map((h) => (h.textContent || '').trim()).join(' | '));
    let done = false;
    for (let i = 0; i < 14 && !done; i += 1) {
      await wait(400);
      const h = await heading();
      const hasCta = await page.evaluate(() => !!document.querySelector('.civ-newgame .cta-hero'));
      if (hasCta) { await page.locator('.civ-newgame .cta-hero').click(); step('kreator-intro', 'OK'); continue; }
      if (/Wybór Cywilizacji/.test(h)) {
        await page.waitForSelector('.civ-newgame .civ-grid .card', { timeout: 15000 });
        const picked = await page.evaluate(() => { const t = Array.from(document.querySelectorAll('.civ-newgame .civ-grid .card')).find((c) => (c.querySelector('.cn')?.textContent || '').trim() === 'Grecy'); if (t) t.click(); return !!t; });
        await wait(300); await shot('krok3-cywilizacja');
        step('kreator-krok3-cywilizacja', picked ? 'OK' : 'BLAD', { wybor: 'Grecy' });
        await page.locator('.civ-newgame button.nb.next').click(); continue;
      }
      if (/Ustawienia Rozgrywki/.test(h)) {
        if (SET_MAX) {
          const rows = [];
          for (const lbl of ['Rozmiar mapy', 'Liczba cywilizacji', 'Typ świata', 'Udział lądu', 'Trudność', 'Barbarzyńcy', 'Wzrost ludności', 'Koszty budynków', 'Koszty jednostek', 'Bitwy']) rows.push(await maxRow(lbl));
          res.setMaxRows = rows; save();
          step('kreator-ustaw-maksimum', rows.every((r) => r.found) ? 'OK' : 'CZESCIOWO', { wiersze: rows.map((r) => `${r.label}: ${r.found ? r.end : 'NIE ZNALEZIONO'}`) });
        }
        await wait(300);
        await shot('krok4-ustawienia');
        const cards = await page.evaluate(() => {
          const hs = Array.from(document.querySelectorAll('.civ-newgame [class*="sett"], .civ-newgame [class*="card"]')).map((e) => Math.round(e.getBoundingClientRect().height)).filter((v) => v > 20 && v < 400);
          return [...new Set(hs)].sort((a, b) => a - b);
        });
        step('kreator-krok4-wysokosci-kart', cards.length ? 'ZMIERZONO' : 'NIE ZMIERZONO', { unikalneWysokosciPx: cards });
        const adv = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => /Zaawansowane/.test(x.textContent || '')); if (b) { b.click(); return true; } return false; });
        await wait(400);
        const szczeg = await page.evaluate(() => (document.body.textContent || '').includes('Szczegółowość świata'));
        await shot('krok4-zaawansowane');
        step('kreator-szczegolowosc-swiata', szczeg ? 'OK' : 'NIE ZMIERZONO', { otwarteZaawansowane: adv });
        await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /Zamknij|Anuluj|Gotowe|^OK$/.test((x.textContent || '').trim())); if (b) b.click(); });
        await wait(250);
        // Przywróć domyślne: fingerprint przed i po (zmiana wartości wymagana do sensownego wniosku; tu tylko zapis stanu).
        const fp = () => page.evaluate(() => (document.querySelector('.civ-newgame')?.textContent || '').replace(/\s+/g, ' ').slice(0, 600));
        const fpBefore = await fp();
        await page.evaluate(() => { const b = Array.from(document.querySelectorAll('.civ-newgame button')).find((x) => (x.textContent || '').includes('Przywróć domyślne')); if (b) b.click(); });
        await wait(300); const fpAfter = await fp(); await shot('krok4-przywroc');
        step('kreator-przywroc-domyslne', fpBefore === fpAfter ? 'NIE ZMIENIŁO (wartości takie jak przed kliknięciem)' : 'ZMIENIŁO', { przedPo: fpBefore === fpAfter ? 'identyczne' : 'różne' });
        await page.locator('.civ-newgame button.nb.next').click();
        done = true; break;
      }
      if (/Wybór Epoki|Epoka/.test(h) || await page.evaluate(() => !!document.querySelector('.civ-newgame .nb.next'))) {
        await shot('krok' + i + '-' + (h.split('|')[0] || 'x').trim().replace(/[^\p{L}\d]+/gu, '-').slice(0, 30));
        await page.locator('.civ-newgame button.nb.next').click(); step('kreator-dalej-' + i, 'OK', { h }); continue;
      }
    }
    await page.waitForFunction(() => !!(window).__cityStateStartUnitsTestDebug, undefined, { timeout: 300000, polling: 500 });
    res.worldStart = Date.now();
    await page.waitForFunction(() => { const ov = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null); const st = (window).__cityStateStartUnitsTestDebug.dumpState(); return !ov && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null; }, undefined, { timeout: 1500000, polling: 500 });
    res.worldSeconds = Math.round((Date.now() - res.worldStart) / 1000);
    step('swiat-wygenerowany', 'OK', { sekundy: res.worldSeconds });
    await closeCivWelcome(page).catch(() => {});
    await page.evaluate(() => (window).__cityStateStartUnitsTestDebug.foundPlayerStartCity());
    await wait(400); await shot('start-stolica');
    step('start-zalozenie-stolicy', 'OK', { note: 'przez hak testowy foundPlayerStartCity (nie klik na mapie)' });
    for (let t = 1; t <= TURNS; t += 1) {
      await closeCivWelcome(page).catch(() => {});
      // Zamknięcie okien modalnych (karta technologii, podsumowania) przed „Zakończ turę”, z zapisem co zamknięto.
      const closed = [];
      for (let k = 0; k < 6; k += 1) {
        const c = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.getClientRects().length > 0 && /^(zamknij|ok|dalej|kontynuuj)$/i.test((x.textContent || '').trim())); if (b) { const t = b.textContent.trim(); b.click(); return t; } return null; });
        if (!c) break; closed.push(c); await wait(250);
      }
      const decyzja = await page.evaluate(() => (document.body.textContent || '').includes('WYMAGA DECYZJI'));
      const before = await turnNo();
      const tGate0 = Date.now();
      const gateReady = await page.waitForFunction(() => { const b = document.querySelector('.end-turn'); return !!b && !(b.disabled || b.getAttribute('aria-disabled') === 'true'); }, undefined, { timeout: 120000, polling: 200 }).then(() => true).catch(() => false);
      const oczekiwanieNaPrzyciskSek = +((Date.now() - tGate0) / 1000).toFixed(1);
      const t1 = Date.now();
      let klikBlad = null;
      if (gateReady) await page.locator('.end-turn').first().click({ timeout: 20000 }).catch((e) => { klikBlad = String(e).slice(0, 120); });
      const errBefore = res.consoleErrors.length;
      const turnChanged = (b) => page.waitForFunction((x) => { try { return window.__cityStateStartUnitsTestDebug.dumpState().turn !== x; } catch (e) { return true; } }, b, { timeout: 120000, polling: 200 }).then(() => true).catch(() => false);
      let changed = await page.waitForFunction((b) => { try { return window.__cityStateStartUnitsTestDebug.dumpState().turn !== b; } catch (e) { return true; } }, before, { timeout: 15000, polling: 200 }).then(() => true).catch(() => false);
      // Jeśli tura nie przeszła po 15 s: zamknij okno, które mogło pojawić się po fazie AI (karta wynalazku, pierwszy kontakt), i ponów klik.
      for (let r = 0; r < 3 && !changed; r += 1) {
        const late = await page.evaluate(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.getClientRects().length > 0 && /^(zamknij|ok|dalej|kontynuuj)$/i.test((x.textContent || '').trim())); if (b) { b.click(); return b.textContent.trim(); } return null; });
        if (late) closed.push('po-fazie-AI:' + late);
        await page.locator('.end-turn').first().click({ timeout: 20000 }).catch(() => {});
        changed = await turnChanged(before);
      }
      const czasTuryAISek = +((Date.now() - t1) / 1000).toFixed(1);
      const after = await turnNo();
      res.turns.push({ tura: t, przed: before, po: after, przeszla: changed && after !== before, zamknietoModale: closed, wymagaDecyzji: decyzja, przyciskGotowy: gateReady, oczekiwanieNaPrzyciskSek, czasTuryAISek, klikBlad, bledyKonsoliWTurze: res.consoleErrors.length - errBefore });
      save();
      if (t % 5 === 0 || !changed) await shot(`tura${t}`);
      if (!changed) { await shot(`blokada-tura${t}`); step(`tura-${t}`, 'BLOKADA-lub-BLAD'); break; }
    }
    const passed = res.turns.filter((x) => x.przeszla).length;
    step(`${TURNS}-tur`, passed >= TURNS ? 'OK' : 'BLAD', { przeszlo: passed, cel: TURNS });
  } catch (e) {
    step('wyjatek', 'BLAD', { msg: String(e).slice(0, 400) });
    await shot('wyjatek');
  } finally {
    res.uniqueConsoleErrors = [...new Set(res.consoleErrors)].slice(0, 30);
    res.consoleErrorCount = res.consoleErrors.length;
    save();
    fs.writeFileSync(path.join(OUT, res.rawLog), rawLines.join('\n'));
    console.log('DONE');
    await Promise.race([browser.close().catch(() => {}), wait(8000)]);
    process.exit(0);
  }
})();
