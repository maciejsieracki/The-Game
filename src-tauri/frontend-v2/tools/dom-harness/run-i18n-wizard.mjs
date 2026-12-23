#!/usr/bin/env node
/**
 * run-i18n-wizard.mjs — `node tools/dom-harness/run-i18n-wizard.mjs` (R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223, wariant B).
 * Brak skryptu npm i kroku CI (decyzja orkiestratora, patrz raport obrony r2).
 * Pakiet playwright: zwykłe rozwiązanie modułów Node (node_modules projektu, NODE_PATH); jawną lokalizację podaje PLAYWRIGHT_DIR.
 * Brak pakietu → błąd harnessu (EXIT 2) z tą wskazówką.
 * Założenie wariantu B sprawdzone w PRAWDZIWYM Chromium (Playwright), na prawdziwym module kreatora:
 *   1. mysz: środek przełącznika języka pod otwartym kreatorem trafia w nakładkę kreatora (elementFromPoint), a klik
 *      nie zmienia języka;
 *   2. klawiatura: Tab i Shift+Tab z kreatora nie docierają do przełącznika (ekran startowy jest inert) — w obu kierunkach,
 *      do pełnego obiegu dokumentu; fokus programowy na przełączniku też się nie udaje;
 *   3. po anulowaniu kreatora przełącznik jest znów fokusowalny i klawiatura do niego dociera.
 * Tryb `--nolock` (strona bez blokady) jest KONTROLĄ: musi pokazać, że klawiatura bez blokady do przełącznika dociera.
 * Użycie (z katalogu `src-tauri/frontend-v2/`): node tools/dom-harness/run-i18n-wizard.mjs [--nolock] [--chromium <ścieżka>]
 * EXIT: 0 = oczekiwania spełnione (z blokadą: 1–3 zgodne; z --nolock: dostęp klawiatury wykazany); 1 = naruszenie;
 * 2 = błąd harnessu.
 */
import { createServer } from 'node:http';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { bundle } from './build.mjs';
import { detectChromium } from './chromium-path.mjs';

const args = process.argv.slice(2);
const argOf = (k) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : undefined;
};
const NOLOCK = args.includes('--nolock');
const V2_ROOT = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const ENTRY = join(V2_ROOT, 'tools/dom-harness/i18n-wizard-entry.ts');
const CHROMIUM = detectChromium(argOf('--chromium'));
// Bez zmiennej PLAYWRIGHT_DIR pakiet jest szukany standardowo od tego pliku (bez sztywnej ścieżki w kodzie).
const PW_SPEC = process.env.PLAYWRIGHT_DIR ?? 'playwright';
const TAB_LIMIT = 300;

const outdir = mkdtempSync(join(tmpdir(), 'i18n-wizard-'));
const failures = [];
const report = [];
let exitCode = 0;
let server = null;
let browser = null;

try {
  await bundle([ENTRY], outdir, { language: 'pl' });
  const script = readdirSync(outdir).find((f) => f.endsWith('.js'));
  if (!script) throw new Error('bundle nie wyprodukował pliku .js');
  writeFileSync(join(outdir, 'index.html'), `<!doctype html><html lang="pl"><head><meta charset="utf-8"></head>`
    + `<body><div id="app"></div><script type="module" src="/${script}"></script></body></html>`);
  server = createServer((req, res) => {
    const name = decodeURIComponent((req.url ?? '/').split('?')[0].replace(/^\//, '') || 'index.html');
    try {
      const body = readFileSync(join(outdir, name));
      res.writeHead(200, { 'content-type': name.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();

  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)(PW_SPEC));
  } catch (error) {
    throw new Error(`brak pakietu playwright („${PW_SPEC}”): zainstaluj go w node_modules projektu albo ustaw PLAYWRIGHT_DIR (${error?.message ?? error})`);
  }
  browser = await chromium.launch({ executablePath: CHROMIUM, args: ['--no-sandbox', '--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto(`http://127.0.0.1:${port}/index.html${NOLOCK ? '?nolock=1' : ''}`);
  await page.waitForSelector('[data-testid="new-game"]');

  const focusInfo = () => page.evaluate(() => {
    const a = document.activeElement;
    return { inApp: !!a?.closest('#app'), inWizard: !!a?.closest('.civ-newgame'), isSwitch: a?.tagName === 'SELECT' };
  });
  /** Tab (albo Shift+Tab) aż do limitu; true, gdy fokus wejdzie w ekran startowy (#app). */
  const reachesStartScreen = async (shift) => {
    for (let i = 0; i < TAB_LIMIT; i += 1) {
      await page.keyboard.press(shift ? 'Shift+Tab' : 'Tab');
      const f = await focusInfo();
      if (f.inApp) return true;
    }
    return false;
  };

  await page.click('[data-testid="new-game"]');
  await page.waitForSelector('.civ-newgame', { state: 'visible' });

  // 1. mysz
  const pointer = await page.evaluate(() => {
    const select = document.querySelector('[data-testid="language-select"]');
    const r = select.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, hitInWizard: !!hit?.closest('.civ-newgame'), before: select.value };
  });
  await page.mouse.click(pointer.x, pointer.y);
  const afterClick = await page.evaluate(() => ({
    value: document.querySelector('[data-testid="language-select"]').value,
    lang: document.documentElement.lang,
  }));
  report.push(`mysz: środek przełącznika trafia w kreator: ${pointer.hitInWizard ? 'TAK' : 'NIE'}; język po kliknięciu: ${afterClick.lang}`);
  if (!pointer.hitInWizard) failures.push('mysz: nakładka kreatora nie zasłania przełącznika (założenie wariantu B nieprawdziwe)');
  if (afterClick.value !== pointer.before) failures.push('mysz: klik pod kreatorem zmienił język');

  // 2. klawiatura, do przodu i wstecz, z pierwszego fokusowalnego elementu kreatora
  await page.evaluate(() => {
    const first = document.querySelector('.civ-newgame').querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    first?.focus();
  });
  const forwardReached = await reachesStartScreen(false);
  await page.evaluate(() => {
    const last = [...document.querySelector('.civ-newgame').querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].pop();
    last?.focus();
  });
  const backwardReached = await reachesStartScreen(true);
  const programmatic = await page.evaluate(() => {
    const select = document.querySelector('[data-testid="language-select"]');
    select.focus();
    return document.activeElement === select;
  });
  report.push(`klawiatura Tab (do przodu) dociera do ekranu startowego: ${forwardReached ? 'TAK' : 'NIE'}`);
  report.push(`klawiatura Shift+Tab (wstecz) dociera do ekranu startowego: ${backwardReached ? 'TAK' : 'NIE'}`);
  report.push(`fokus programowy na przełączniku przy otwartym kreatorze: ${programmatic ? 'TAK' : 'NIE'}`);

  // 3. anulowanie: przycisk „wstecz” kreatora (menu) — zamyka kreator i zdejmuje blokadę
  const cancelled = await page.evaluate(() => {
    const back = document.querySelector('.civ-newgame .hdr-menu-back');
    if (!(back instanceof HTMLElement)) return false;
    back.click();
    return true;
  });
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.civ-newgame')).display === 'none');
  const afterCancel = await page.evaluate(() => {
    const returnedToTrigger = document.activeElement?.dataset.testid === 'new-game';
    const select = document.querySelector('[data-testid="language-select"]');
    select.focus();
    return { returnedToTrigger, focused: document.activeElement === select, locked: !!document.querySelector('#app [inert]') };
  });
  report.push(`anulowanie kreatora (przycisk wstecz) wykonane: ${cancelled ? 'TAK' : 'NIE'}; fokus wraca na „Nowa gra”: ${afterCancel.returnedToTrigger ? 'TAK' : 'NIE'}; po anulowaniu przełącznik fokusowalny: ${afterCancel.focused ? 'TAK' : 'NIE'}; blokada zdjęta: ${afterCancel.locked ? 'NIE' : 'TAK'}`);
  if (!cancelled) failures.push('brak przycisku „wstecz” w kreatorze (menu) — nie da się zamknąć kreatora w teście');
  if (!afterCancel.returnedToTrigger) failures.push('po anulowaniu fokus nie wraca na przycisk „Nowa gra”');
  if (!afterCancel.focused) failures.push('po anulowaniu przełącznik nie jest fokusowalny (blokada nie zdjęta)');
  if (afterCancel.locked) failures.push('po anulowaniu ekran startowy nadal ma inert');

  if (NOLOCK) {
    // Kontrola: bez blokady klawiatura MUSI dotrzeć do przełącznika; inaczej założenie wariantu B byłoby puste.
    if (!forwardReached && !backwardReached) failures.push('KONTROLA: bez blokady klawiatura też nie dociera do przełącznika (test bez mocy)');
  } else {
    if (forwardReached) failures.push('klawiatura Tab z kreatora dociera do przełącznika pod spodem (brak blokady, K3)');
    if (backwardReached) failures.push('klawiatura Shift+Tab z kreatora dociera do przełącznika pod spodem (brak blokady, K3)');
    if (programmatic !== false) failures.push('fokus programowy na przełączniku przy otwartym kreatorze się udał (brak blokady)');
  }
  if (pageErrors.length) failures.push(`błędy strony: ${pageErrors.join(' | ')}`);

  console.log(`i18n-wizard — Chromium, ${NOLOCK ? 'KONTROLA bez blokady (--nolock)' : 'z blokadą ekranu startowego'}`);
  for (const line of report) console.log(`  ${line}`);
  if (failures.length === 0) {
    console.log('WYNIK: PASS');
    exitCode = 0;
  } else {
    console.log(`WYNIK: FAIL (${failures.length})`);
    for (const f of failures) console.log(`  - ${f}`);
    exitCode = 1;
  }
} catch (error) {
  console.error(`[i18n-wizard] błąd harnessu: ${error?.stack ?? error}`);
  exitCode = 2;
} finally {
  if (browser) await browser.close();
  if (server) server.close();
  rmSync(outdir, { recursive: true, force: true });
}
process.exitCode = exitCode;
