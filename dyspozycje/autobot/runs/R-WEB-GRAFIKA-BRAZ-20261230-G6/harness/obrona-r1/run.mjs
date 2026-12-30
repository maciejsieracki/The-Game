import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { writeFileSync } from 'node:fs';
const S = '/tmp/claude-0/s/652261097068/scratchpad/obrona-g6';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
writeFileSync(S + '/work/index.html', '<!doctype html><meta charset="utf-8"><body><script src="bundle.js"></script></body>');
await page.goto('file://' + S + '/work/index.html');
await page.waitForFunction(() => window.H);
for (const job of JSON.parse(process.argv[2])) {
  const [kind, file, ...args] = job;
  const r = await page.evaluate(([k, a]) => window.H[k](...a), [kind, args]);
  if (kind === 'ndc') console.log(JSON.stringify(r)); else writeFileSync(file, Buffer.from(r.split(',')[1], 'base64'));
}
await browser.close();
