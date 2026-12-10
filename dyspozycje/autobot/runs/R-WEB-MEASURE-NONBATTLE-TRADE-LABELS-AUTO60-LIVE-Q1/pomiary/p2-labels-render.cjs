'use strict';
/**
 * P2 (r5) — render etykiet ofert w headless Chromium z PRAWDZIWYCH modułów gry (esbuild IIFE) dla BAZY i KANDYDATA.
 * Użycie: node p2-labels-render.cjs <esbuildDir> <playwrightDir> <graBase> <graCand> <outDir>
 * Moduły: game/diplomacy-goods.ts (tradableGoodsForOwner), ui/diplomacyGoodsLabel.ts (tylko kandydat), game/diplomacy-display.ts
 * (resourceDisplayLabel), map/terrain-names.ts (TEREN_LABEL_PL). Baza: lambda z main.ts (g.label+' ×'+g.ilosc) odtworzona 1:1.
 */
const fs = require('fs'), path = require('path');
const [esb, pw, graBase, graCand, outArg] = process.argv.slice(2);
const out = path.resolve(outArg);
const esbuild = require(path.join(esb, 'node_modules/esbuild'));
const { chromium } = require(path.join(pw, 'node_modules/playwright'));
fs.mkdirSync(out, { recursive: true });
function bundle(gra, tag) {
  const entry = path.join(gra, 'src', `.p2-entry-${tag}.ts`);
  const hasLabel = fs.existsSync(path.join(gra, 'src/ui/diplomacyGoodsLabel.ts'));
  fs.writeFileSync(entry, `
import { tradableGoodsForOwner } from './game/diplomacy-goods';
import { resourceDisplayLabel } from './game/diplomacy-display';
import { TEREN_LABEL_PL } from './map/terrain-names';
${hasLabel ? "import { priceableGoodOptionLabel } from './ui/diplomacyGoodsLabel';" : ''}
(window as any).M = { tradableGoodsForOwner, resourceDisplayLabel, TEREN_LABEL_PL, hasLabelModule: ${hasLabel},
  optionLabel: ${hasLabel ? 'priceableGoodOptionLabel' : "(g: any) => g.ilosc != null ? g.label + ' ×' + g.ilosc : g.label"} };
`);
  const outfile = path.join(out, `bundle-${tag}.js`);
  esbuild.buildSync({ entryPoints: [entry], bundle: true, format: 'iife', platform: 'browser', outfile, absWorkingDir: gra, logLevel: 'error' });
  fs.unlinkSync(entry);
  return outfile;
}
(async () => {
  const bundles = { base: bundle(graBase, 'base'), cand: bundle(graCand, 'cand') };
  const browser = await chromium.launch({ headless: true, executablePath: process.env.HOTSEAT_CHROME_PATH || '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const result = {};
  for (const tag of ['base', 'cand']) {
    const page = await browser.newPage({ viewport: { width: 700, height: 620 } });
    const errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.setContent('<html><body style="font:14px sans-serif"><div id="r"></div></body></html>');
    await page.addScriptTag({ path: bundles[tag] });
    const data = await page.evaluate(() => {
      const M = window.M;
      const input = { activeResourceLabels: ['Sól', 'Koń', 'Żelazo', 'Ruda', 'Ruda żelaza', 'Ruda cyny', 'Drewno'],
        citySurowceSum: { sol: 0, kon: 3, zelazo: 0, ruda: 5, ruda_zelaza: 2, drewno: 7 } };
      const goods = M.tradableGoodsForOwner(input);
      const rows = goods.map(g => ({ key: g.key, ilosc: g.ilosc ?? null, option: M.optionLabel(g) }));
      const g2 = M.tradableGoodsForOwner({ activeResourceLabels: [], citySurowceSum: { ruda_zelaza: 4, ruda: 1 } })
        .map(g => ({ key: g.key, option: M.optionLabel(g) }));
      const keyLabels = ['ruda', 'ruda_zelaza', 'ruda_cyny', 'sol', 'kon', 'zelazo'].map(k => [k, M.resourceDisplayLabel(k)]);
      const ter = { polarny: M.TEREN_LABEL_PL.polarny, plytkie_morze: M.TEREN_LABEL_PL.plytkie_morze, morze: M.TEREN_LABEL_PL.morze };
      const wybrz = Object.values(M.TEREN_LABEL_PL).filter(v => /Wybrze/.test(v));
      const html = '<h3>Lista ofert (' + (M.hasLabelModule ? 'kandydat' : 'baza') + ')</h3><select size="9">' + rows.map(r => '<option>' + r.option + '</option>').join('') + '</select>'
        + '<h3>Klucz -> etykieta (karta umowy)</h3><ul>' + keyLabels.map(([k, l]) => '<li>' + k + ' -> ' + l + '</li>').join('') + '</ul>'
        + '<h3>Teren</h3><ul>' + Object.entries(ter).map(([k, l]) => '<li>' + k + ' -> ' + l + '</li>').join('') + '</ul>';
      document.getElementById('r').innerHTML = html;
      return { hasLabelModule: M.hasLabelModule, rows, fallbackRows: g2, keyLabels, ter, wybrzezeInTerrainLabels: wybrz };
    });
    await page.screenshot({ path: path.join(out, `p2-${tag}.png`) });
    result[tag] = { ...data, pageErrors: errs };
    await page.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(out, 'p2-wyniki.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
  for (const t of Object.values(bundles)) fs.unlinkSync(t);
})().catch(e => { console.error(e); process.exit(1); });
