'use strict';
/** Focused contract test for the Huaracoc Top 3 cost claim on the pinned game data. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const { JSDOM } = require('jsdom');
const { chromium } = require('playwright');

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, '.unit-huaracoc-cost-entry.ts');
const BUNDLE = path.join(__dirname, '.unit-huaracoc-cost-bundle.cjs');
const BRAND_ASSETS_STUB = path.join(__dirname, '.stubs/entity-card-contract-brandAssets-stub.ts');
const SCIENCE_OWL_STUB = path.join(__dirname, '.stubs/entity-card-contract-scienceOwlIcon-stub.ts');
const MINI_PREVIEW_STUB = path.join(__dirname, '.stubs/unit-info-card-migration-unitMiniPreview-stub.ts');
const units = JSON.parse(fs.readFileSync(path.join(GRA, 'data/units.json'), 'utf8'));

const stubIconsPlugin = {
  name: 'stub-icons',
  setup(build) {
    build.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: BRAND_ASSETS_STUB }));
    build.onResolve({ filter: /icons\/scienceOwlIcon$/ }, () => ({ path: SCIENCE_OWL_STUB }));
    build.onResolve({ filter: /\/unitMiniPreview$/ }, () => ({ path: MINI_PREVIEW_STUB }));
  },
};

async function main() {
  fs.writeFileSync(ENTRY, [
    "export { unitRecruitBaseMoneyCost, unitPurchaseCost, civProductionCostBonusyForCivKey } from '../src/game/production.ts';",
    "export { unitAdapter } from '../src/ui/entityCards/unitAdapter.ts';",
    "export { renderEntityCard } from '../src/ui/entityCards/renderer.ts';",
    "export { showUnitInfoCardDialog, ensureUnitInfoCardStyles } from '../src/ui/unitInfoCard.ts';",
    '',
  ].join('\n'), 'utf8');
  try {
    await esbuild.build({
      entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs',
      target: 'node18', outfile: BUNDLE, absWorkingDir: GRA,
      loader: { '.ts': 'ts', '.webp': 'dataurl' }, plugins: [stubIconsPlugin], logLevel: 'silent',
    });
    const dom = new JSDOM('<!doctype html><html><body></body></html>');
    global.window = dom.window;
    global.document = dom.window.document;
    global.HTMLElement = dom.window.HTMLElement;
    global.Node = dom.window.Node;

    const { unitRecruitBaseMoneyCost, unitPurchaseCost, civProductionCostBonusyForCivKey, unitAdapter, renderEntityCard, showUnitInfoCardDialog, ensureUnitInfoCardStyles } = require(BUNDLE);
    const unit = units.find((row) => row.Jednostka === 'Procarz (Huaracoc)');
    assert.ok(unit, 'F994 units.json contains Procarz (Huaracoc)');
    assert.equal(unit.Epoka, 'Brąz');
    assert.equal(unit.Kultura, 'Inkowie');
    assert.equal(unit['Pieniądz (koszt)'], 4);
    assert.equal(unit.Nacja, 'Inkowie');
    assert.equal(unit.Tech, '-');

    const baseCost = unitRecruitBaseMoneyCost(unit);
    const incaBonuses = civProductionCostBonusyForCivKey('inkowie');
    assert.equal(baseCost, 16, 'base recruitment cost is raw 4 × Bronze epoch 2 × Bronze recruit extra 2');
    assert.equal(incaBonuses.find((row) => row.matrixParamId === 'prod_koszt_jednostki_proc')?.wartosc, 0,
      'Inca matrix has no general unit recruitment discount');
    const expected = { niski: 16, normalny: 32, wysoki: 64 };
    for (const [pace, price] of Object.entries(expected)) {
      for (const ownerId of [0, 1]) {
        for (const difficulty of ['easy', 'normal', 'hard']) {
          assert.equal(unitPurchaseCost(unit, incaBonuses, pace, ownerId, difficulty), price,
            `${pace} pace / owner ${ownerId} / ${difficulty} difficulty`);
        }
      }
    }

    const top3 = unit.Top3;
    assert.equal(top3[2].tytul, 'Koszt zależny od tempa');
    assert.equal(top3[2].tekst, 'Kwota rekrutacji zależy od wybranego tempa kosztów jednostek.');
    assert.ok(!/\b\d+\s*(?:pieni[aą]dz|zł)\b/i.test(`${top3[2].tytul} ${top3[2].tekst}`),
      'the revised card claim no longer presents a fixed money amount');

    const card = renderEntityCard(unitAdapter(unit, {}));
    const visibleTop3 = card.querySelector('[data-section-key="top3"]');
    assert.ok(visibleTop3, 'actual entity-card renderer presents the Top 3 section');
    assert.ok(visibleTop3.textContent.includes(top3[2].tytul));
    assert.ok(visibleTop3.textContent.includes(top3[2].tekst));
    const recruitSection = card.querySelector('[data-section-key="cost-recruit"]');
    assert.ok(recruitSection, 'actual details card includes its recruitment-cost section');
    assert.ok(recruitSection.textContent.includes('Koszt bazowy'), 'raw Huaracoc record value is explicitly labeled as base cost');
    assert.ok(recruitSection.textContent.includes('4'), 'base value remains unchanged');
    assert.ok(!recruitSection.textContent.includes('Koszt Pieniądza'), 'base value is not mislabeled as the current recruitment price');

    // Exercise the real card/modal builder and CSS in Chromium at desktop and narrow width.
    const { counters } = { counters: [] };
    ensureUnitInfoCardStyles();
    showUnitInfoCardDialog(unit, { counters });
    const markup = dom.serialize();
    const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
    try {
      for (const viewport of [{ width: 928, height: 600, name: '928x600' }, { width: 360, height: 640, name: '360x640' }]) {
        const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
        await page.setContent(markup);
        const dialog = page.locator('.unit-info-card-dialog');
        const cardEl = page.locator('.entity-card-unit');
        assert.equal(await dialog.count(), 1, `${viewport.name}: actual unit-info modal exists`);
        assert.equal(await cardEl.count(), 1, `${viewport.name}: actual entity card exists`);
        for (const [label, selector] of [
          ['base-cost row', '[data-section-key="cost-recruit"]'],
          ['Top3', '[data-section-key="top3"]'],
        ]) {
          const target = cardEl.locator(selector);
          await target.scrollIntoViewIfNeeded();
          const geometry = await target.evaluate((el) => {
            const r = el.getBoundingClientRect();
            const d = el.closest('.unit-info-card-dialog').getBoundingClientRect();
            const range = document.createRange(); range.selectNodeContents(el);
            const textRects = Array.from(range.getClientRects()).map(x => ({ top: x.top, bottom: x.bottom, left: x.left, right: x.right }));
            return { x:r.x,y:r.y,width:r.width,height:r.height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight,
              dialog:{x:d.x,y:d.y,right:d.right,bottom:d.bottom},textRects,dialogScrollTop:el.closest('.unit-info-card-dialog').scrollTop };
          });
          assert.ok(geometry.width > 0 && geometry.height > 0, `${viewport.name}: ${label} has rendered geometry`);
          assert.ok(geometry.x >= geometry.dialog.x - 1 && geometry.x + geometry.width <= geometry.dialog.right + 1,
            `${viewport.name}: ${label} remains within dialog width`);
          assert.ok(geometry.y >= geometry.dialog.y - 1 && geometry.y + geometry.height <= geometry.dialog.bottom + 1,
            `${viewport.name}: ${label} is reachable within scrolled dialog`);
          assert.ok(geometry.textRects.length > 0, `${viewport.name}: ${label} text has visible line boxes`);
          assert.ok(geometry.textRects.every(r => r.left >= geometry.dialog.x - 1 && r.right <= geometry.dialog.right + 1),
            `${viewport.name}: ${label} text does not overflow dialog horizontally`);
          const screenshot = path.join(__dirname, '..', '..', 'dyspozycje', 'autobot', 'runs', 'R-WEB-UNIT-HUARACOC-COST-CARD-Q1', `${viewport.name}-${label.replaceAll(' ', '-')}.png`);
          await page.screenshot({ path: screenshot });
          console.log(`[chromium] ${viewport.name} ${label}: box=${JSON.stringify({x:geometry.x,y:geometry.y,w:geometry.width,h:geometry.height})} dialogScrollTop=${geometry.dialogScrollTop} screenshot=${path.basename(screenshot)}`);
        }
        await page.close();
      }
    } finally { await browser.close(); }
    console.log('[unit-huaracoc-cost-card-contract-test] PASS: Inca recruitment prices 16/32/64, base-cost label and Top3 rendered; Chromium checked 928x600 and 360x640.');
    console.log('[unit-huaracoc-cost-card-contract-test] Scope: source/function plus isolated browser render; not a natural-game recruitment observation.');
  } finally {
    try { fs.unlinkSync(ENTRY); } catch (_e) { /* noop */ }
    try { fs.unlinkSync(BUNDLE); } catch (_e) { /* noop */ }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
