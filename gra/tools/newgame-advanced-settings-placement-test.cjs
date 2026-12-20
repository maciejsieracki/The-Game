'use strict';

/** Focused DOM/contract regression for the two settings moved into advanced groups. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const { JSDOM } = require('jsdom');

const GRA = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'newgame-advanced-placement-'));
const entry = path.join(temp, 'entry.ts');
const bundle = path.join(temp, 'bundle.js');

async function main() {
  fs.writeFileSync(entry, `
import { showNewGameFlow } from ${JSON.stringify(path.join(GRA, 'src/ui/newGameFlow.ts'))};
import { DEFAULT_PLAYER_CIV_ID, DEFAULT_START_EPOCH_ID } from ${JSON.stringify(path.join(GRA, 'src/map/newGameMapDefaults.ts'))};
const civ = { id: DEFAULT_PLAYER_CIV_ID, name: 'Grecy', epokiStartowe: [DEFAULT_START_EPOCH_ID], epokaWejscia: DEFAULT_START_EPOCH_ID };
window.__openWizard = () => showNewGameFlow({ getCivs: () => [civ], onStart: p => { window.__params = p; } });
window.__openWizard();
`);
  await esbuild.build({
    entryPoints: [entry], bundle: true, platform: 'browser', format: 'iife', target: 'es2020',
    outfile: bundle, absWorkingDir: GRA, logLevel: 'silent',
    plugins: [{ name: 'browser-asset-stubs', setup(build) {
      build.onResolve({ filter: /data\/loader$/ }, () => ({ path: 'loader', namespace: 'stub' }));
      build.onLoad({ filter: /.*/, namespace: 'stub' }, args => {
        if (args.path === 'loader') return { contents: 'export const loadGameData=()=>null;', loader: 'js' };
        if (args.path === 'brands') return { contents: 'export const civIconSvg=()=>""; export const epochIconSvg=()=>""; export const newGameIntroEmblemSvg=()=>""; export const settingIconSvg=()=>"";', loader: 'js' };
        if (args.path === 'tokens') return { contents: 'export const CIV_BRAND_SCOPE_VARS=""; export const ensureBrandRootTokens=()=>{};', loader: 'js' };
        if (args.path === 'tooltip') return { contents: 'export const installHudTitleTooltips=()=>{};', loader: 'js' };
        return null;
      });
      build.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: 'brands', namespace: 'stub' }));
      build.onResolve({ filter: /brandTokenVars$/ }, () => ({ path: 'tokens', namespace: 'stub' }));
      build.onResolve({ filter: /hero-intro\.png\?url$/ }, () => ({ path: 'hero', namespace: 'asset-stub' }));
      build.onLoad({ filter: /.*/, namespace: 'asset-stub' }, () => ({ contents: 'export default "";', loader: 'js' }));
      build.onResolve({ filter: /hudTitleTooltip$/ }, () => ({ path: 'tooltip', namespace: 'stub' }));
    } }],
  });

  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/', runScripts: 'outside-only', pretendToBeVisual: true,
  });
  dom.window.eval(fs.readFileSync(bundle, 'utf8'));
  const { document } = dom.window;
  const click = selector => {
    const node = document.querySelector(selector);
    assert.ok(node, `expected DOM node ${selector}`);
    node.click();
  };
  click('.civ-newgame .cta-hero');
  click('.civ-newgame .nav .next');
  click('.civ-newgame .nav .next');

  const mainLabels = [...document.querySelectorAll('.civ-newgame .sett-grid .sl')].map(e => e.textContent.trim());
  assert.equal(mainLabels.length, 12, 'main grid remains at 12 cards');
  assert.ok(!mainLabels.includes('Administratorzy'));
  assert.ok(!mainLabels.includes('Odkrywanie mapy klawiszem F (tryb testowy)'));
  click('.civ-newgame .btn-adv');

  const labels = [...document.querySelectorAll('.civ-newgame .adv-modal .adv-lbl')].map(e => e.textContent.trim());
  assert.equal(labels.length, 23, 'advanced modal contains 23 options');
  assert.ok(labels.includes('Administratorzy'));
  assert.ok(labels.includes('Odkrywanie mapy klawiszem F (tryb testowy)'));
  assert.deepEqual([...document.querySelectorAll('.civ-newgame .adv-group-title')].map(e => e.textContent.trim()), [
    'Reguły gry i zarządzanie', 'Mapa i narzędzia testowe',
  ]);

  const getRow = label => [...document.querySelectorAll('.adv-row')].find(row => row.querySelector('.adv-lbl')?.textContent.trim() === label);
  const admin = getRow('Administratorzy');
  const fog = getRow('Odkrywanie mapy klawiszem F (tryb testowy)');
  assert.equal(admin.querySelector('.sv').textContent.trim(), 'Wyłączone');
  assert.equal(admin.querySelector('.ng-info').title, 'Brak administratorów i automatyzacji budowy — budynki i ulepszenia terenu budujesz ręcznie. Wybór obowiązuje przez całą grę');
  admin.querySelectorAll('.arr')[0].click();
  assert.equal(admin.querySelector('.sv').textContent.trim(), 'Włączone');
  assert.equal(admin.querySelector('.ng-info').title, 'Możesz zatrudniać administratora państwa i administratorów miast (koszt ze skarbca państwa); tylko z nimi działa automatyczna budowa budynków i automatyczne ulepszenia terenu. Wybór obowiązuje przez całą grę');
  admin.querySelectorAll('.arr')[1].click();
  assert.equal(fog.querySelector('.sv').textContent.trim(), 'Wyłączone');
  assert.equal(fog.querySelector('.ng-info').title, 'Klawisz F nic nie robi; mgła wojny działa normalnie');
  fog.querySelectorAll('.arr')[0].click();
  assert.equal(fog.querySelector('.sv').textContent.trim(), 'Włączone');
  assert.equal(fog.querySelector('.ng-info').title, 'Klawisz F odkrywa całą mapę (wyłącza mgłę wojny) — tylko do testów');
  fog.querySelectorAll('.arr')[1].click();
  assert.equal(new Set([...mainLabels, ...labels]).size, mainLabels.length + labels.length, 'no option is duplicated between grid and advanced modal');
  console.log('newgame-advanced-settings-placement-test: PASS (12 main cards, 23 advanced rows, groups, defaults, toggles, dynamic tooltips, no duplicates)');
  dom.window.close();
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  fs.rmSync(temp, { recursive: true, force: true });
});
