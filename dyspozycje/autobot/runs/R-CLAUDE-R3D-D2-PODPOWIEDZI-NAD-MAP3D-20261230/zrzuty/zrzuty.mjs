// Screenshots of the message: the web pin next to the port page, in two window sizes.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const WT = '/tmp/claude-0/s/463370339795/scratchpad/d2-70';
const FRONT = `${WT}/src-tauri/frontend-v2`;
const OUT = `${WT}/dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/zrzuty`;
const require = createRequire(`${FRONT}/package.json`);
const esbuild = require('esbuild');
const { chromium } = createRequire('/usr/lib/node_modules/x.js')('playwright');
const { i18nPlugin } = await import(pathToFileURL(`${FRONT}/tools/dom-harness/build.mjs`));

const main = execFileSync('git', ['show', '07d2fbd72:gra/src/main.ts'], { cwd: WT, encoding: 'utf8', maxBuffer: 1 << 28 });
const cut = (from, to) => main.slice(main.indexOf(from), main.indexOf(to, main.indexOf(from)));
const webCode = `
const endTurnInProgress = false; const deferredEotHints = [];
const shouldDeferEotEvents = (x) => x; const isPreBattleOpen = () => false;
const isMainMenuOpen = () => false; const isEmpireDetailPanelOpen = () => false;
${cut("const hintToast = document.createElement('div');", 'document.documentElement.appendChild(hintToast);')}
document.documentElement.appendChild(hintToast);
${cut('let hintOverrideTimer', '/** Awans epoki gracza')}
window.__say = (m, ms) => showHintMessage(m, ms);
`;
const web = esbuild.transformSync(webCode, { loader: 'ts', format: 'iife' }).code;
const port = (await esbuild.build({
  entryPoints: [`${FRONT}/src/battlePanels/page.ts`], bundle: true, format: 'iife', write: false, logLevel: 'error',
  platform: 'browser', target: 'es2022', nodePaths: [`${FRONT}/node_modules`], plugins: [i18nPlugin],
  define: { 'import.meta.env': '{"DEV":false}' },
})).outputFiles[0].text;

const fixture = JSON.parse(readFileSync(`${WT}/src-tauri/src/gpu3d/testdata/map-hint.json`, 'utf8'));
// A stand-in for the map under the window (one flat colour keeps the files small): the same for both sides.
const MAP = `html{background-image:linear-gradient(#5f8048,#5f8048);}
body{margin:0;width:100vw;height:100vh;overflow:hidden;}`;
const base = readFileSync(`${FRONT}/battle-panels.html`, 'utf8').replace(/<script.*<\/script>/, '');
const pageHtml = base.replace('</head>', `<style>${MAP} html,body{background-color:transparent}</style></head>`);

const browser = await chromium.launch();
const messages = { short: 'mh-city-no-route', long: 'mh-march-foreign-city' };
const sizes = [[1280, 800], [640, 480]];
const report = [];
for (const [w, h] of sizes) {
  for (const [name, key] of Object.entries(messages)) {
    const c = fixture.cases.find((x) => x.key === key);
    const shots = {};
    for (const side of ['web', 'port']) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      page.on('pageerror', (e) => console.error(side, String(e)));
      // The web page has the base of index.html; here only the CSS of the message and the map.
      await page.setContent(side === 'web'
        ? `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}${MAP}</style></head><body></body></html>`
        : pageHtml);
      if (side === 'web') {
        await page.addScriptTag({ content: web });
        await page.evaluate(([m, ms]) => window.__say(m, ms), [c.web, c.ms]);
      } else {
        await page.evaluate(() => {
          window.__calls = []; window.__events = {};
          window.__TAURI__ = {
            core: { invoke: async (cmd, args) => { window.__calls.push([cmd, args]); } },
            event: { listen: async (n, h) => { window.__events[n] = h; return () => {}; } },
          };
        });
        await page.addScriptTag({ content: port });
        await page.waitForFunction(() => window.__events['battle-panels://state']);
        await page.evaluate(([hint]) => window.__events['battle-panels://state']({ payload: {
          seq: 1, language: 'pl', panels: { siege: null, battle: null, tempo: null, hint },
        } }), [{ id: 1, key: c.key, args: c.args, ms: c.ms }]);
      }
      await page.waitForTimeout(150);
      const box = await page.evaluate(() => {
        const e = document.getElementById('civ-hint-toast');
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return { x: r.x, y: r.y, w: r.width, h: r.height, font: s.font, pe: s.pointerEvents, z: s.zIndex,
          hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.id ?? null };
      });
      shots[side] = { png: await page.screenshot(), box };
      if (side === 'port') {
        const layout = await page.evaluate(() => window.__calls.filter(([, a]) => a.input.kind === 'layout').at(-1)[1].input.rects);
        shots.port.layout = layout;
      }
      await page.close();
    }
    const same = shots.web.png.equals(shots.port.png);
    report.push({ size: `${w}x${h}`, message: name, key, identicalPixels: same, web: shots.web.box, port: shots.port.box, portLayout: shots.port.layout });
    const sheet = await browser.newPage({ viewport: { width: w * 2 + 12, height: h + 24 } });
    const img = (b, label, x) => `<div style="position:absolute;left:${x}px;top:0;color:#fff;font:14px sans-serif">${label}</div><img style="position:absolute;left:${x}px;top:24px" src="data:image/png;base64,${b.toString('base64')}">`;
    await sheet.setContent(`<body style="margin:0;background:#111">${img(shots.web.png, `web 07d2fbd72 ${w}x${h}`, 0)}${img(shots.port.png, `port ${w}x${h}`, w + 12)}</body>`);
    await sheet.screenshot({ path: `${OUT}/web-port-${w}x${h}-${name}.png` });
    await sheet.close();
  }
}
await browser.close();
writeFileSync(`${OUT}/pomiar.json`, `${JSON.stringify(report, null, 1)}\n`);
console.log(JSON.stringify(report, null, 1));
