const fs = require('fs');
const GRA = '/home/user/The-Game/.claude/worktrees/wf_3bc639cb-d4d-1/gra';
const OUTDIR = '/home/user/The-Game/.claude/worktrees/wf_3bc639cb-d4d-1/dyspozycje/autobot/runs/R-WEB-BATTLE-TEXTS-UI-B6-Q1/K5';
const esbuild = require(GRA + '/node_modules/esbuild');
const { chromium } = require(GRA + '/node_modules/playwright');
const STUB = GRA + '/tools/.stubs';
const OUT = '/tmp/claude-0/b6q1/bundle.js';
const stub = {
  name: 's',
  setup(b) {
    b.onResolve({ filter: /icons\/brandAssets$/ }, () => ({ path: STUB + '/unit-info-card-badges-brandAssets-stub.ts' }));
    b.onResolve({ filter: /icons\/scienceOwlIcon$/ }, () => ({ path: STUB + '/unit-info-card-badges-scienceOwlIcon-stub.ts' }));
    b.onResolve({ filter: /\/unitMiniPreview$/ }, () => ({ path: STUB + '/unit-info-card-badges-mini-preview-stub.ts' }));
  },
};
(async () => {
  const entry = GRA + '/tools/.k5-entry.ts';
  fs.writeFileSync(entry, "import { buildUnitInfoCard, ensureUnitInfoCardStyles } from '../src/ui/unitInfoCard.ts';\nwindow.__b=buildUnitInfoCard;window.__s=ensureUnitInfoCardStyles;\n");
  await esbuild.build({ entryPoints: [entry], bundle: true, platform: 'browser', format: 'iife', target: 'es2020', outfile: OUT, absWorkingDir: GRA, plugins: [stub], loader: { '.webp': 'dataurl', '.png': 'dataurl' }, logLevel: 'error' });
  fs.unlinkSync(entry);
  fs.mkdirSync(OUTDIR, { recursive: true });
  const units = JSON.parse(fs.readFileSync(GRA + '/data/units.json', 'utf8'));
  const browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome', args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 920, height: 1200 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setContent('<body style="background:#1b1b1f"><div id="root" style="width:880px"></div></body>');
  await page.addScriptTag({ content: fs.readFileSync(OUT, 'utf8') });
  for (const name of process.argv.slice(2)) {
    const u = units.find((x) => x.Jednostka === name);
    if (!u) { console.log('brak', name); continue; }
    const txt = await page.evaluate(({ u }) => {
      window.__s();
      const c = window.__b(u, {}, {});
      const r = document.getElementById('root');
      r.innerHTML = '';
      r.appendChild(c);
      return Array.from(c.querySelectorAll('.entity-card-row')).map((x) => x.textContent);
    }, { u });
    console.log(name, JSON.stringify(txt.filter((t) => /Zasięg|Rzut|pocisk|Atak/.test(t))));
    await page.locator('#root').screenshot({ path: OUTDIR + '/panel-' + name.replace(/\s/g, '_') + '.png' });
  }
  console.log('errors', JSON.stringify(errs));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
