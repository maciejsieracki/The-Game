'use strict';
/**
 * empire-stockpile-toggle-style-test.cjs
 *
 * TEMAT: R-WEB-UI-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1
 *
 * ZGŁOSZENIE (właściciel, 2026-12-04): w panelu imperium, sekcja „Domyślne wyżywienie”, pod
 * przyciskiem „Włącz Auto-Żywienie” stał surowy systemowy checkbox „Korzystaj z zapasów”.
 * Ma wyglądać w stylu brandbooka cywilizacji, a nie jak zwykły przycisk systemowy.
 *
 * CO PILNUJE TEN TEST:
 *  (S) źródło: natywny input[data-autofeed-stockpile] zostaje, ma klasę stylu, aria-describedby,
 *      etykietę, tooltip `title`; CSS ma reguły stanu WŁ/WYŁ i fokusu klawiaturowego.
 *  (L) prawdziwa przeglądarka (Chromium, esbuild bundle z realnego empireDetailPanel.ts):
 *      - nazwa dostępności checkboxa = „Korzystaj z zapasów” (test i czytniki);
 *      - klik w etykietę przełącza stan i wywołuje onOwnerAutoRationsStockpileChange;
 *      - Space na fokusie klawiaturowym przełącza stan; fokus ma widoczny obrys;
 *      - stan po ponownym renderze (zmiana suwaka) zgodny z getOwnerAutoRationsStockpile;
 *      - pigułka WŁ i WYŁ mają RÓŻNY wygląd (computed style), kontrast nazwy i opisu >= 4,5:1;
 *      - hover zmienia ramkę.
 *  (M) mutacja: bundle bez reguł CSS `.civ-emp-stock*` MUSI wykryć brak różnicy WŁ/WYŁ (czerwony).
 *
 * Usage (z gra/): node tools/empire-stockpile-toggle-style-test.cjs [--shots <katalog>] [--panel <plik.ts>]
 *   --shots   zrzuty PNG (deviceScaleFactor 2) przy szerokości 606 px i 380 px:
 *             <katalog>/{szer606|szer380}-{wyl,wl,hover,focus}.png
 *   --panel   inny plik empireDetailPanel.ts (np. wersja z origin/main) — do sprawdzenia czerwono-zielonego
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const GRA = path.resolve(__dirname, '..');
const argOf = (flag) => {
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : null;
};
const SHOTS = argOf('--shots');
const PANEL = path.resolve(argOf('--panel') || path.join(GRA, 'src', 'ui', 'empireDetailPanel.ts'));

let esbuild;
let chromium;
try { esbuild = require(path.join(GRA, 'node_modules', 'esbuild')); }
catch (e) { console.error('[empire-stockpile-toggle-style-test] esbuild missing — npm ci w gra/'); process.exit(1); }
try { ({ chromium } = require(path.join(GRA, 'node_modules', 'playwright'))); }
catch (e) { console.error('[empire-stockpile-toggle-style-test] playwright missing — npm ci w gra/'); process.exit(1); }

const FALLBACK_CHROME = (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || require('./_chrome-path.cjs').resolveChromePath()) ?? '/opt/pw-browsers/chromium';
const WORK = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'stock-toggle-'));
const ENTRY = path.join(WORK, 'entry.ts');
const OUT = path.join(WORK, 'bundle.cjs');

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('PASS: ' + name); }
  else { fail++; console.log('FAIL: ' + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); }
}

/* ── (S) źródło ─────────────────────────────────────────────────────────────────────── */
function staticChecks(panelSrc) {
  check('(S) natywny input[data-autofeed-stockpile] zachowany w markupie',
    /<input type="checkbox" class="civ-emp-stock-input" data-autofeed-stockpile/.test(panelSrc));
  check('(S) etykieta ma klasę stylu .civ-emp-stock i tooltip title',
    /<label class="civ-emp-stock" title="Auto-Żywienie może pokryć niedobór/.test(panelSrc));
  check('(S) opis dostępności przez aria-describedby → id istnieje w markupie',
    /aria-describedby="emp-stock-desc"/.test(panelSrc) && /id="emp-stock-desc"/.test(panelSrc));
  check('(S) CSS: reguła stanu WŁ (:checked) pigułki',
    /\.civ-emp-stock:has\(\.civ-emp-stock-input:checked\) \.civ-emp-stock-pill\{/.test(panelSrc));
  check('(S) CSS: reguła fokusu klawiaturowego (:focus-visible) obrysu',
    /\.civ-emp-stock:has\(\.civ-emp-stock-input:focus-visible\)\{outline/.test(panelSrc));
  check('(S) CSS: stan WYŁ wygaszony (przerywany obrys) reguła :not(:checked)',
    /\.civ-emp-stock:has\(\.civ-emp-stock-input:not\(:checked\)\)\{border-style:dashed/.test(panelSrc));
  check('(S) CSS: hover stanu WYŁ (zielona ramka) ma wyższą specyficzność niż reguła WYŁ',
    /\.civ-emp-stock:has\(\.civ-emp-stock-input:not\(:checked\)\):hover\{border-color:#4e9a3f/.test(panelSrc));
  check('(S) zmiana nie dodaje emoji w etykiecie (ikona SVG brandu)',
    !/Korzystaj z zapasów[^<]*[\u{1F300}-\u{1FAFF}]/u.test(panelSrc));
}

/* ── bundle ─────────────────────────────────────────────────────────────────────────── */
const BRAND_DIR = path.resolve(GRA, 'src', 'ui', 'icons', 'brand');
const BRAND_ASSETS_TS = path.resolve(GRA, 'src', 'ui', 'icons', 'brandAssets.ts');
function listSvgs(dir, prefix, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listSvgs(p, prefix + e.name + '/', out);
    else if (e.name.endsWith('.svg')) out[prefix + e.name] = fs.readFileSync(p, 'utf8');
  }
  return out;
}
/** `*.svg?raw` i `import.meta.glob` nie istnieja w golym esbuildzie: inline'ujemy prawdziwe pliki
 * (ten sam wzorzec co autowyzywienie-stan-przycisku-test.cjs). */
const viteCompatPlugin = {
  name: 'vite-compat',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, (args) => ({
      path: path.resolve(args.resolveDir, args.path.replace(/\?raw$/, '')), namespace: 'raw-file',
    }));
    build.onLoad({ filter: /.*/, namespace: 'raw-file' }, (args) => ({
      contents: fs.readFileSync(args.path, 'utf8'), loader: 'text',
    }));
    build.onLoad({ filter: /brandAssets\.ts$/ }, (args) => {
      if (path.resolve(args.path) !== BRAND_ASSETS_TS) return null;
      const src = fs.readFileSync(args.path, 'utf8').replace(
        /import\.meta\.glob\('\.\/brand\/\*\*\/\*\.svg',\s*\{[\s\S]*?\}\)/,
        JSON.stringify(listSvgs(BRAND_DIR, './brand/', {})),
      );
      return { contents: src, loader: 'ts', resolveDir: path.dirname(args.path) };
    });
    build.onLoad({ filter: /\.ts$/ }, (args) => {
      const src = fs.readFileSync(args.path, 'utf8');
      if (!src.includes('import.meta.glob')) return null;
      return {
        contents: 'const __viteGlobStub = () => ({});\n' + src.replace(/import\.meta\.glob/g, '__viteGlobStub'),
        loader: 'ts', resolveDir: path.dirname(args.path),
      };
    });
  },
};

function exposePlugin(panelPath, mutateCss) {
  return {
    name: 'expose-empire-panel',
    setup(build) {
      build.onLoad({ filter: /empireDetailPanel\.ts$/ }, (args) => {
        if (path.resolve(args.path) !== path.resolve(panelPath)) return null;
        let src = fs.readFileSync(args.path, 'utf8');
        if (mutateCss) {
          // Mutacja (M): wycięcie wszystkich reguł pigułki — brak różnicy WŁ/WYŁ.
          const before = src.length;
          // Tylko reguły CSS (kotwica na początku linii); markup i komentarze zostają.
          src = src.replace(/^\.civ-emp-stock[^{}]*\{[^}]*\}\n?/gm, '');
          if (src.length === before) throw new Error('mutacja (M): kotwica CSS nie znaleziona');
        }
        return {
          contents: src + '\nexport { renderDefaultPoziomRacjiSection as __renderRacjeSection,'
            + ' ensureStyles as __ensureEmpireStyles };\n',
          loader: 'ts', resolveDir: path.dirname(args.path),
        };
      });
    },
  };
}

async function buildBundle(panelPath, mutateCss) {
  fs.writeFileSync(ENTRY, [
    "import { configureEmpireGlobalDefaults, __renderRacjeSection, __ensureEmpireStyles } from '"
      + path.join(GRA, 'src', 'ui', 'empireDetailPanel.ts').replace(/\\/g, '/') + "';",
    'window.__configure = configureEmpireGlobalDefaults;',
    'window.__renderRacjeSection = __renderRacjeSection;',
    'window.__ensureStyles = __ensureEmpireStyles;',
  ].join('\n'));
  await esbuild.build({
    entryPoints: [ENTRY], bundle: true, platform: 'browser', format: 'iife', target: 'es2020',
    outfile: OUT, absWorkingDir: GRA, loader: { '.ts': 'ts' }, logLevel: 'silent',
    plugins: [viteCompatPlugin, exposePlugin(panelPath, mutateCss)],
  });
  return fs.readFileSync(OUT, 'utf8');
}

async function launchBrowser() {
  try { return await chromium.launch({ headless: true }); }
  catch (e) {
    return chromium.launch({ headless: true, executablePath: FALLBACK_CHROME, args: ['--no-sandbox'] });
  }
}

/* ── (L) live ───────────────────────────────────────────────────────────────────────── */
async function liveRun(browser, bundleSrc, shotDir) {
  const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 700, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message)));
  await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0b0f16"></body></html>');
  await page.addScriptTag({ content: bundleSrc });
  await page.evaluate(() => {
    window.__state = {};
    window.__calls = [];
    window.__configure({
      getActiveOwnerId: () => 7,
      getOwnerAutoRationsStockpile: () => window.__state.on === true,
      onOwnerAutoRationsStockpileChange: (oid, en) => { window.__calls.push([oid, en]); window.__state.on = en; },
      getOwnerDefaultPoziomRacji: () => 4,
      onOwnerDefaultPoziomRacjiChange: () => {},
      onOwnerSetAutoWyzywienieForAll: () => {},
    });
    window.__ensureStyles();
    window.__mount = (width) => {
      let host = document.getElementById('emp-stage');
      if (!host) {
        host = document.createElement('div');
        host.id = 'emp-stage';
        host.className = 'civ-emp-panel open';
        host.style.cssText = 'position:relative;transform:none;padding:12px;background:#0d1118;';
        document.body.appendChild(host);
      }
      host.style.width = width + 'px';
      host.innerHTML = window.__renderRacjeSection();
    };
  });
  // wireDefaultPoziomRacjiInputs odpala się w queueMicrotask po renderze — poczekaj na nią.
  const render = async (w) => { await page.evaluate((w) => window.__mount(w), w); await page.waitForTimeout(30); };
  await render(606);

  const cb = page.getByRole('checkbox', { name: 'Korzystaj z zapasów' });
  check('(L) nazwa dostępności checkboxa = „Korzystaj z zapasów”', await cb.count() === 1);
  check('(L) stan startowy WYŁ (getter zwraca false)', !(await cb.isChecked()));

  // Klik w tekst etykiety (hit-area całej etykiety).
  // Niewidoczny checkbox pokrywa całą etykietę (hit-area), więc klik w tekst trafia w input:
  // `force` pomija tylko test „czy element przyjmuje zdarzenie”, nie zmienia celu kliknięcia.
  await page.locator('.civ-emp-stock-name').click({ force: true });
  check('(L) klik w etykietę włącza stan', await cb.isChecked());
  const calls1 = await page.evaluate(() => window.__calls.slice());
  check('(L) klik wywołuje onOwnerAutoRationsStockpileChange(7, true)',
    calls1.length === 1 && calls1[0][0] === 7 && calls1[0][1] === true, calls1);

  // Klawiatura: fokus + Space.
  await cb.focus();
  await page.keyboard.press('Space');
  check('(L) Space na fokusie przełącza stan na WYŁ', !(await cb.isChecked()));
  await page.keyboard.press('Space');
  check('(L) Space ponownie przełącza na WŁ', await cb.isChecked());

  // Stan po przebudowie panelu (zmiana suwaka = re-render) zgodny z getterem.
  await page.evaluate(() => { window.__state.on = false; });
  await render(606);
  check('(L) po re-renderze stan zgodny z getOwnerAutoRationsStockpile (WYŁ)',
    !(await page.getByRole('checkbox', { name: 'Korzystaj z zapasów' }).isChecked()));

  // Tooltip.
  const title = await page.locator('label.civ-emp-stock').getAttribute('title');
  check('(L) tooltip (title) zachowany', typeof title === 'string' && title.startsWith('Auto-Żywienie może pokryć'), title);

  // Różnica wizualna WŁ/WYŁ i kontrast.
  const styleOf = (sel) => page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor, border: cs.borderColor, shadow: cs.boxShadow, color: cs.color };
  }, sel);
  await render(606);
  const pillOff = await styleOf('.civ-emp-stock-pill');
  const nameOff = await styleOf('.civ-emp-stock-name');
  await page.evaluate(() => { window.__state.on = true; });
  await render(606);
  const pillOn = await styleOf('.civ-emp-stock-pill');
  const nameOn = await styleOf('.civ-emp-stock-name');
  check('(L) pigułka WŁ wygląda inaczej niż WYŁ (tło i poświata)',
    pillOn.bg !== pillOff.bg && pillOn.shadow !== pillOff.shadow, { on: pillOn, off: pillOff });
  check('(L) nazwa WŁ jest w złocie, WYŁ nie', nameOn.color !== nameOff.color, { on: nameOn.color, off: nameOff.color });

  const contrast = await page.evaluate(() => {
    const lum = (rgb) => {
      const m = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => {
        const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
    };
    const bgOf = (el) => {
      let e = el; while (e) { const c = getComputedStyle(e).backgroundColor; if (c && c !== 'rgba(0, 0, 0, 0)') return c; e = e.parentElement; }
      return 'rgb(13, 17, 24)';
    };
    const ratio = (sel) => {
      const el = document.querySelector(sel);
      const fg = lum(getComputedStyle(el).color);
      const bg = lum(getComputedStyle(document.querySelector('.civ-emp-stock')).backgroundColor.startsWith('rgba(78') ? 'rgb(23, 30, 42)' : bgOf(el));
      const [a, b] = fg > bg ? [fg, bg] : [bg, fg];
      return (a + 0.05) / (b + 0.05);
    };
    return { name: ratio('.civ-emp-stock-name'), desc: ratio('.civ-emp-stock-desc') };
  });
  check('(L) kontrast opisu >= 4,5:1 (WCAG AA, mały tekst)', contrast.desc >= 4.5, contrast);
  check('(L) kontrast nazwy >= 4,5:1', contrast.name >= 4.5, contrast);

  // Hover: ramka zmienia kolor w OBU stanach (WŁ i WYŁ); WYŁ ma wygaszony obrys, ale hover musi
  // dać zieloną ramkę jak .civ-emp-autofeed-btn:hover (#4e9a3f = rgb(78, 154, 63)).
  await render(606);
  const borderBefore = (await styleOf('.civ-emp-stock')).border;
  await page.locator('label.civ-emp-stock').hover();
  await page.waitForTimeout(250);
  const borderHover = (await styleOf('.civ-emp-stock')).border;
  check('(L) hover zmienia ramkę kafelka (WŁ)', borderHover !== borderBefore, { borderBefore, borderHover });
  await page.evaluate(() => { window.__state.on = false; });
  await render(606);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(120);
  const borderOffIdle = (await styleOf('.civ-emp-stock')).border;
  await page.locator('label.civ-emp-stock').hover();
  await page.waitForTimeout(250);
  const borderOffHover = (await styleOf('.civ-emp-stock')).border;
  check('(L) hover zmienia ramkę kafelka (WYŁ)', borderOffHover !== borderOffIdle, { borderOffIdle, borderOffHover });
  check('(L) hover w stanie WYŁ daje zieloną ramkę rgb(78, 154, 63)', borderOffHover.includes('78, 154, 63'), borderOffHover);
  await page.evaluate(() => { window.__state.on = true; });
  await render(606);

  // Fokus klawiaturowy: outline widoczny (realny Tab, nie klik).
  await page.mouse.click(5, 5);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const onInput = await page.evaluate(() => document.activeElement && document.activeElement.matches('input[data-autofeed-stockpile]'));
    if (onInput) break;
  }
  await page.waitForTimeout(80);
  const focusOutline = await page.evaluate(() => {
    const lab = document.querySelector('label.civ-emp-stock');
    const inp = document.querySelector('input[data-autofeed-stockpile]');
    return { focused: document.activeElement === inp, outline: getComputedStyle(lab).outlineStyle, outlineWidth: getComputedStyle(lab).outlineWidth };
  });
  check('(L) Tab ustawia fokus na checkboxie i pokazuje obrys (focus-visible)',
    focusOutline.focused && focusOutline.outlineStyle !== 'none', focusOutline);

  if (shotDir) {
    fs.mkdirSync(shotDir, { recursive: true });
    for (const w of [606, 380]) {
      const tag = 'szer' + w;
      await render(w);
      await page.evaluate(() => { window.__state.on = false; });
      await render(w);
      await page.locator('#emp-stage').screenshot({ path: path.join(shotDir, tag + '-wyl.png') });
      await page.evaluate(() => { window.__state.on = true; });
      await render(w);
      await page.locator('#emp-stage').screenshot({ path: path.join(shotDir, tag + '-wl.png') });
      await page.locator('label.civ-emp-stock').hover();
      await page.waitForTimeout(250);
      await page.locator('#emp-stage').screenshot({ path: path.join(shotDir, tag + '-hover.png') });
      await page.mouse.move(0, 0);
      // Fokus jawnie na przełączniku „Korzystaj z zapasów” (nie na suwaku Wyżywienie):
      // Tab aż activeElement = input[data-autofeed-stockpile], potem zrzut.
      await page.evaluate(() => { document.activeElement && document.activeElement.blur(); });
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        const onInput = await page.evaluate(() => document.activeElement && document.activeElement.matches('input[data-autofeed-stockpile]'));
        if (onInput) break;
      }
      const onStock = await page.evaluate(() => document.activeElement && document.activeElement.matches('input[data-autofeed-stockpile]'));
      check('(Z) zrzut focus: fokus na przełączniku (' + tag + ')', onStock === true);
      await page.waitForTimeout(80);
      await page.locator('#emp-stage').screenshot({ path: path.join(shotDir, tag + '-focus.png') });
    }
    console.log('zrzuty: ' + shotDir);
  }
  check('(L) brak błędów JS na stronie', errors.length === 0, errors);
  await page.close();
}

(async () => {
  const panelSrc = fs.readFileSync(PANEL, 'utf8');
  staticChecks(panelSrc);

  const browser = await launchBrowser();
  try {
    await buildBundle(PANEL, false);
    const good = fs.readFileSync(OUT, 'utf8');
    await liveRun(browser, good, SHOTS ? path.resolve(SHOTS) : null);

    // (M) mutacja: bez reguł CSS pigułki stany WŁ i WYŁ NIE mogą się różnić.
    const mutBundle = await buildBundle(PANEL, true);
    const mutPage = await browser.newPage();
    await mutPage.setContent('<!doctype html><html><body></body></html>');
    await mutPage.addScriptTag({ content: mutBundle });
    const same = await mutPage.evaluate(() => {
      window.__state = {};
      window.__configure({
        getActiveOwnerId: () => 7,
        getOwnerAutoRationsStockpile: () => window.__state.on === true,
        onOwnerAutoRationsStockpileChange: () => {},
        getOwnerDefaultPoziomRacji: () => 4, onOwnerDefaultPoziomRacjiChange: () => {}, onOwnerSetAutoWyzywienieForAll: () => {},
      });
      window.__ensureStyles();
      const host = document.createElement('div'); host.id = 'emp-stage'; document.body.appendChild(host);
      const pill = (on) => { window.__state.on = on; host.innerHTML = window.__renderRacjeSection(); return getComputedStyle(host.querySelector('.civ-emp-stock-pill')).backgroundColor + '|' + getComputedStyle(host.querySelector('.civ-emp-stock-pill')).boxShadow; };
      return pill(false) === pill(true);
    });
    check('(M) mutacja bez CSS pigułki: WŁ i WYŁ wyglądają IDENTYCZNIE (test nietautologiczny)', same === true);
    await mutPage.close();
  } finally {
    await browser.close();
    fs.rmSync(WORK, { recursive: true, force: true });
  }

  console.log(`\n${fail === 0 ? 'OK' : 'FAILED'} — pass ${pass}, fail ${fail}`);
  process.exit(fail === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
