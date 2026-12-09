'use strict';
/**
 * city-panel-growth-pace-reason-test.cjs -- R-WEB-UI-POPULATION-GROWTH-PACE-REASON-TEXT-Q1
 * Run (z gra/): node tools/city-panel-growth-pace-reason-test.cjs [--shots <katalog>]
 *
 * Pilnuje podpowiedzi przy napisie „Tempo ×…” w sekcji WZROST ludności panelu miasta:
 * gracz ma widzieć, że mnożnik wynika z ustawienia gry „Wzrost ludności” (wspólnego dla
 * wszystkich cywilizacji).
 *   1. ŹRÓDŁO -- renderMagazyn buduje wiersz Tempo przez growthPaceRowHtml(...), a nie przez
 *      surowy markup (bez tego test nie ma czego bundlować).
 *   2. PRAWDZIWY MARKUP -- bundlowany jest PRAWDZIWY src/ui/cityPanel.ts (esbuild, stuby
 *      ikon/HUD z tools/.stubs, eksport growthPaceRowHtml dokładany tylko w buforze esbuild,
 *      jak w citypanel-uwagi-hostcard-removed-real-render-test.cjs). Chromium renderuje
 *      zwrócony HTML wiersza; asercje idą po DOM (atrybut title, tekst widoczny).
 *   3. TREŚĆ -- dla wolny/normalny/wysoki: wiodące zdanie podpowiedzi zawiera BIEŻĄCY mnożnik
 *      i nazwę ustawienia; całość mówi o wszystkich cywilizacjach.
 *   4. ZRZUT -- przy ×0,5 wiersz najechany myszą (hover), zrzut do --shots.
 *      Uwaga: natywny dymek title rysuje system operacyjny, więc nie jest widoczny na zrzucie
 *      headless; dowodem jest atrybut title odczytany z DOM po hoverze.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const { resolveChromePath } = require('./_chrome-path.cjs');

let chromium;
try { ({ chromium } = require(path.resolve(__dirname, '..', 'node_modules', 'playwright'))); }
catch (e) {
  console.error('[city-panel-growth-pace-reason-test] playwright missing — npm ci w gra/');
  process.exit(1);
}

const GRA = path.resolve(__dirname, '..');
const STUB_DIR = path.resolve(__dirname, '.stubs');
const BRAND_ASSETS_STUB = path.resolve(STUB_DIR, 'citypanel-uwagi-hostcard-brandAssets-stub.ts');
const SCIENCE_OWL_STUB = path.resolve(STUB_DIR, 'citypanel-uwagi-hostcard-scienceOwlIcon-stub.ts');
const HUD_STUB = path.resolve(STUB_DIR, 'citypanel-uwagi-hostcard-hud-stub.ts');
const LEADER_PORTRAITS_STUB = path.resolve(STUB_DIR, 'citypanel-uwagi-hostcard-leaderPortraits-stub.ts');
const CITY_PANEL_TS = path.resolve(GRA, 'src', 'ui', 'cityPanel.ts');
const ENTRY = path.resolve(__dirname, '.city-panel-growth-pace-reason-entry.ts');
const OUTFILE = path.resolve(__dirname, '.city-panel-growth-pace-reason-bundle.js');
const FALLBACK_CHROME = '/opt/pw-browsers/chromium';

const argOf = (flag) => {
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : null;
};
const SHOTS = argOf('--shots');

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); }
}

const stubPlugin = {
  name: 'stub-icons-only',
  setup(build) {
    build.onResolve({ filter: /(^|\/)brandAssets$/ }, () => ({ path: BRAND_ASSETS_STUB }));
    build.onResolve({ filter: /(^|\/)scienceOwlIcon$/ }, () => ({ path: SCIENCE_OWL_STUB }));
    build.onResolve({ filter: /(^|\/)hud$/ }, () => ({ path: HUD_STUB }));
    build.onResolve({ filter: /(^|\/)leaderPortraits$/ }, () => ({ path: LEADER_PORTRAITS_STUB }));
    build.onLoad({ filter: /cityPanel\.ts$/ }, (args) => {
      let src = fs.readFileSync(args.path, 'utf8');
      if (!/export function growthPaceRowHtml\(/.test(src)) {
        throw new Error('kotwica growthPaceRowHtml nie znaleziona w cityPanel.ts');
      }
      return { contents: src, loader: 'ts' };
    });
  },
};

async function launchBrowser() {
  const exe = resolveChromePath();
  try {
    return await chromium.launch({ headless: true, ...(exe ? { executablePath: exe, args: ['--no-sandbox'] } : {}) });
  } catch (e) {
    console.log('[city-panel-growth-pace-reason-test] domyślny Chromium niedostępny, fallback na', FALLBACK_CHROME);
    return await chromium.launch({ headless: true, executablePath: FALLBACK_CHROME, args: ['--no-sandbox'] });
  }
}

const CASES = [
  { key: 'wolny', mult: 0.5, nazwa: 'Wolny', mnoznik: '×0,5' },
  // formatLiczbaPl(1.0) = „1” (bez miejsc po przecinku) -- tak samo jak wiersz Tempo przed zmianą.
  { key: 'normalny', mult: 1.0, nazwa: 'Normalny', mnoznik: '×1' },
  { key: 'wysoki', mult: 1.5, nazwa: 'Wysoki', mnoznik: '×1,5' },
];

async function main() {
  const src = fs.readFileSync(CITY_PANEL_TS, 'utf8');

  // 1. Źródło: renderMagazyn używa helpera, a surowy markup wiersza Tempo nie wrócił.
  check('źródło: renderMagazyn wstawia wiersz przez growthPaceRowHtml(bd.paceMultiplier, bd.paceDelta)',
    src.includes('growthPaceRowHtml(bd.paceMultiplier ?? 1, bd.paceDelta ?? 0)'));
  check('źródło: brak surowego markupu „Tempo ×” w renderMagazyn (tylko w helperze)',
    (src.match(/Tempo ×\$\{formatLiczbaPl\(bd\.paceMultiplier/g) || []).length === 0);
  if (fail > 0) { finish(); return; }

  fs.writeFileSync(
    ENTRY,
    [
      "import { growthPaceRowHtml, growthPaceReasonTitle } from '../src/ui/cityPanel.ts';",
      'window.__row = growthPaceRowHtml;',
      'window.__title = growthPaceReasonTitle;',
      '',
    ].join('\n'),
    'utf8',
  );
  await esbuild.build({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'browser',
    format: 'iife',
    target: 'es2020',
    outfile: OUTFILE,
    absWorkingDir: GRA,
    loader: { '.ts': 'ts', '.webp': 'dataurl' },
    plugins: [stubPlugin],
    logLevel: 'silent',
  });

  const browser = await launchBrowser();
  const page = await browser.newPage({ viewport: { width: 420, height: 140 }, deviceScaleFactor: 2 });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  await page.setContent(`
    <style>body{background:#12181f;color:#eee;font-family:sans-serif;font-size:14px;}
      #box{margin:20px;width:360px;padding:10px;background:#1e2730;border:1px solid #445;}
      .growth-bd-row{display:flex;justify-content:space-between;}
      .muted{color:#9aa;}
    </style>
    <div id="box"><div class="growth-bd-block"><div class="growth-bd-hd">WZROST ludności</div><div id="mount"></div></div></div>
  `);
  await page.addScriptTag({ content: fs.readFileSync(OUTFILE, 'utf8') });

  for (const c of CASES) {
    const res = await page.evaluate(({ mult }) => {
      const mount = document.getElementById('mount');
      mount.innerHTML = window.__row(mult, 0);
      const span = mount.querySelector('.growth-bd-row span');
      return { title: span ? span.getAttribute('title') : null, text: span ? span.textContent : null };
    }, { mult: c.mult });

    const expectedLead = `Tempo wzrostu ludności ${c.mnoznik} — ustawienie gry „Wzrost ludności: ${c.nazwa}”`;
    check(`${c.key}: widoczny napis wiersza to „Tempo ${c.mnoznik}”`, res.text === `Tempo ${c.mnoznik}`, res);
    check(`${c.key}: podpowiedź (DOM title) zaczyna się od bieżącego mnożnika i nazwy ustawienia`,
      !!res.title && res.title.startsWith(expectedLead), res.title);
    check(`${c.key}: podpowiedź mówi, że ustawienie dotyczy wszystkich cywilizacji`,
      !!res.title && res.title.includes('dotyczy wszystkich cywilizacji'), res.title);
    check(`${c.key}: podpowiedź zawiera tabelę wartości Wolny=×0,5, Normalny=×1,0, Wysoki=×1,5`,
      !!res.title && res.title.includes('Wolny = ×0,5, Normalny = ×1,0, Wysoki = ×1,5'), res.title);
  }

  // 4. Hover i zrzut przy ×0,5 (wartość, którą zgłosił właściciel).
  const span = page.locator('#mount .growth-bd-row span').first();
  await page.evaluate(() => { document.getElementById('mount').innerHTML = window.__row(0.5, 0); });
  await span.hover();
  const hoverTitle = await span.getAttribute('title');
  check('hover ×0,5: atrybut title odczytany po najechaniu zawiera „Wzrost ludności: Wolny”',
    !!hoverTitle && hoverTitle.includes('„Wzrost ludności: Wolny”'), hoverTitle);
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await page.screenshot({ path: path.join(SHOTS, 'tempo-x05-hover.png') });
  }
  check('brak błędów strony podczas renderu', pageErrors.length === 0, pageErrors);

  await browser.close();
  finish();
}

function finish() {
  for (const f of [ENTRY, OUTFILE, OUTFILE.replace(/\.js$/, '.css')]) { try { fs.unlinkSync(f); } catch (_) { /* brak pliku */ } }
  console.log(`\n${pass} PASS / ${fail} FAIL`);
  console.log(fail === 0 ? 'ALL PASS' : `${fail} FAIL(S)`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('[city-panel-growth-pace-reason-test] error:', e && (e.stack || e.message || e));
  process.exit(1);
});
