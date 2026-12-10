'use strict';
// Z2 (r3): nazwy terenów na żywo — najechanie myszą na heksy mapy (?playtest=mapa, ?civTest=1), z zaznaczoną jednostką (ścieżka ruchu) i bez.
// Zbiera teksty kart/tooltipów terenu (.cp-hero-names) i szuka: "Płytkie morze" (nie "Wybrzeże"), "Polarny" (nie "Śnieg").
// Usage: node live-z2.cjs <indexHtmlAbs> <outDirAbs> <gra/node_modules>
const path = require('path'); const fs = require('fs');
const INDEX = process.argv[2], OUT = process.argv[3];
const { chromium } = require(path.join(process.argv[4], 'playwright'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const errors = []; const res = { seen: {}, samples: {}, forbidden: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + INDEX + '?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__mglaSciezkaTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0, undefined, { timeout: 900000 });
    await wait(1000);
    // zamknij ewentualny ekran powitalny
    const w = await page.$('text=Kliknij aby kontynuować'); if (w) await w.click().catch(() => {});
    const scout = await page.evaluate(() => {
      const f = window.__mglaSciezkaTestDebug.findFreeLandNearPlayerCity(2, 4);
      if (!f) return null; const id = window.__mglaSciezkaTestDebug.spawnPlayerScout(f.q, f.r);
      return { f, id };
    });
    res.scout = scout;
    await wait(800);
    const grab = async () => page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.cp-hero-names').forEach((e) => out.push((e.textContent || '').trim()));
      // tooltip ścieżki ruchu / inne etykiety terenu
      document.querySelectorAll('[class*="tooltip"], [class*="tip"], [role="tooltip"]').forEach((e) => {
        const t = (e.textContent || '').replace(/\s+/g, ' ').trim();
        if (/Płytkie morze|Wybrzeże|Polarny|Śnieg/.test(t) && t.length < 400) out.push('TIP:' + t);
      });
      return out;
    });
    const modes = ['z_jednostka'];
    for (const mode of modes) {
      for (let y = 90; y < 290; y += 30) {
        for (let x = 180; x < 900; x += 45) {
          await page.mouse.dblclick(x, y);
          await wait(120);
          const names = await grab();
          for (const n of names) {
            res.seen[n] = (res.seen[n] || 0) + 1;
            if (!res.samples[n]) res.samples[n] = { x, y };
            if (/Wybrzeże|Śnieg/.test(n)) res.forbidden.push({ n, x, y });
          }
        }
      }
    }
    // zrzut na pierwszym znalezionym "Płytkie morze"
    const s = res.samples['Płytkie morze'] || Object.entries(res.samples).find(([k]) => /Płytkie morze/.test(k))?.[1];
    if (s) { await page.mouse.dblclick(s.x, s.y); await wait(500); await page.screenshot({ path: path.join(OUT, 'z2-plytkie-morze.png') }); }
    res.polarSample = Object.entries(res.samples).find(([k]) => /Polarny/.test(k)) || null;
  } catch (e) { res.error = String((e && e.message) || e).slice(0, 800); }
  finally {
    res.consoleErrors = errors.slice(0, 20);
    fs.writeFileSync(path.join(OUT, 'z2-result.json'), JSON.stringify(res, null, 1));
    console.log(JSON.stringify(res).slice(0, 4000));
    await browser.close();
  }
})();
