'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');
const cp = require('node:child_process');

const TASK_KEY = 'C22/MIG15/TASK05/G42/OP/ARMY-RELOAD-BOUNDARY/01';
const HEAD = '0168941e3d084207402bd8fc4c21457764b3f703';
const TREE = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
const BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02');
const CANDIDATE = path.resolve(__dirname, '..', 'candidate-mig15');
const BUILD_PINS = Object.freeze({
  'index.html': [21656369, '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'],
  'audio-pack-1.js': [39803262, '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d'],
  'audio-pack-2.js': [39999512, '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0'],
  'audio-pack-3.js': [11556324, '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb'],
});
const SOURCE_PINS = Object.freeze({
  'gra/src/ui/saveLoadDialog.ts': [27361, '1526cb061fcb5ec2252adc85163ac6dab38583f65f50be775027f4ebd7049564'],
  'gra/src/ui/gamePauseMenu.ts': [18099, 'c8d48115630ae2fe7950b64f2c8f1290ec96c06b697630007a6b35f8ec37f442'],
  'gra/src/main.ts': [3118332, '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7'],
});
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const block = message => { throw new Error(`BLOCK: ${message}`); };
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const saveToastFor = label => `Gra zapisana: «${label}»`;
const loadToastFor = label => `Wczytano: «${label}»`;

function verifyPinnedInputs() {
  const head = cp.execFileSync('git', ['-C', CANDIDATE, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const tree = cp.execFileSync('git', ['-C', CANDIDATE, 'write-tree'], { encoding: 'utf8' }).trim();
  if (head !== HEAD || tree !== TREE) block(`candidate identity mismatch: HEAD=${head} indexTree=${tree}`);
  const files = [];
  for (const [name, [bytes, expectedHash]] of Object.entries(SOURCE_PINS)) {
    const data = fs.readFileSync(path.join(CANDIDATE, name));
    const actualHash = hash(data);
    if (data.length !== bytes || actualHash !== expectedHash) block(`source pin mismatch: ${name}`);
    const source = data.toString('utf8');
    const contracts = {
      'gra/src/ui/saveLoadDialog.ts': ['civ-sl-name', 'civ-sl-row-title', 'civ-sl-idbwarn', 'civ-sl-primary'],
      'gra/src/ui/gamePauseMenu.ts': ['data-act="save"', 'data-act="load"'],
      'gra/src/main.ts': ['civ-hint-toast', 'Gra zapisana:', 'Wczytano:'],
    };
    for (const token of contracts[name] || []) if (!source.includes(token)) block(`pinned source UI contract missing ${JSON.stringify(token)} in ${name}`);
    files.push({ kind: 'source', name, bytes, sha256: actualHash });
  }
  for (const [name, [bytes, expectedHash]] of Object.entries(BUILD_PINS)) {
    const data = fs.readFileSync(path.join(BUILD, name));
    const actualHash = hash(data);
    if (data.length !== bytes || actualHash !== expectedHash) block(`frozen output pin mismatch: ${name}`);
    files.push({ kind: 'build-output', name, bytes, sha256: actualHash });
  }
  return { head, indexTree: tree, files };
}

function makeUniqueLabel(now = new Date(), randomHex = crypto.randomBytes(8).toString('hex')) {
  if (!/^[a-f0-9]{16}$/i.test(randomHex)) block('unique label nonce must be 16 hexadecimal characters');
  return `C22-ARMY-RELOAD-${now.toISOString().replace(/[-:.]/g, '')}-${randomHex.toLowerCase()}`;
}

function requireMeasurement(value, phase) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) block(`measurement callback returned no public snapshot for ${phase}`);
  try { JSON.stringify(value); } catch { block(`measurement callback result is not JSON serializable for ${phase}`); }
  return value;
}

// Only this protocol may invoke the callback after the initial observation.
// A normal DOM reread, save toast, closed dialog, or selected list row is not
// load proof; the loader must attest the exact same label and public success toast.
async function runBoundaryProtocol({ label, measure, saveNew, loadSame }) {
  if (typeof label !== 'string' || !/^C22-ARMY-RELOAD-[A-Z0-9-]+$/i.test(label)) block('label is not a generated task-unique label');
  if (typeof measure !== 'function' || typeof saveNew !== 'function' || typeof loadSame !== 'function') block('measure, saveNew, and loadSame callbacks are required');
  const before = requireMeasurement(await measure({ phase: 'before-save', label }), 'before-save');
  const saved = await saveNew(label);
  if (!saved || saved.created !== true) block('save path did not confirm creation of a new slot');
  if (saved.label !== label) block(`save label mismatch: expected ${JSON.stringify(label)} got ${JSON.stringify(saved.label)}`);
  if (saved.overwritePromptSeen !== false) block('overwrite confirmation occurred or could not be excluded');
  if (saved.saveToast !== saveToastFor(label)) block('public save success toast for the exact label is missing');

  const loaded = await loadSame(label);
  if (!loaded || loaded.loadConfirmed !== true) block('missing successful public load evidence; ordinary DOM reread is not sufficient');
  if (loaded.selectedLabel !== label || loaded.loadedLabel !== label) block('load evidence does not bind selection and successful loaded state to the same new label');
  if (loaded.loadToast !== loadToastFor(label)) block('public load success toast for the exact label is missing');
  if (loaded.staleListWarning === true) block('load list displayed the IndexedDB-unavailable stale-list warning');
  const after = requireMeasurement(await measure({ phase: 'after-confirmed-load', label, loadEvidence: loaded }), 'after-confirmed-load');
  return {
    taskKey: TASK_KEY,
    verdict: 'PUBLIC_SAME_LABEL_RELOAD_BOUNDARY_OBSERVED',
    label,
    beforeSave: before,
    afterConfirmedLoad: after,
    evidence: {
      newSlotCreated: true,
      overwritePromptSeen: false,
      selectedLabel: loaded.selectedLabel,
      loadedLabel: loaded.loadedLabel,
      loadToast: loaded.loadToast,
      loadDialogClosed: loaded.loadDialogClosed === true,
      staleListWarning: false,
      saveSlotBytesHash: null,
    },
    limitation: 'The exact public label and successful load toast are observed. Save-slot bytes/hash are not exposed by the public UI and were not read from IndexedDB or private state.',
  };
}

async function visible(locator) {
  try { return await locator.isVisible(); } catch { return false; }
}

async function openPauseMenu(page) {
  const pause = page.locator('.civ-pause[role="dialog"][aria-label="Menu gry"]');
  if (!(await visible(pause))) {
    await page.keyboard.press('Escape');
    await pause.waitFor({ state: 'visible', timeout: 5000 }).catch(() => block('public pause menu did not open with Escape'));
  }
  if (await pause.count() !== 1) block('public pause menu is missing or ambiguous');
  return pause;
}

async function saveNewThroughPublicUi(page, label, timeoutMs) {
  const pause = await openPauseMenu(page);
  const saveButton = pause.locator('button[data-act="save"]');
  if (await saveButton.count() !== 1 || !(await visible(saveButton)) || !(await saveButton.isEnabled())) block('unique enabled public Save button is missing');
  await saveButton.click();
  const dialog = page.locator('.civ-sl[role="dialog"][aria-label="Zapisz grę"]');
  await dialog.waitFor({ state: 'visible', timeout: 5000 }).catch(() => block('public save dialog did not open'));
  const input = dialog.locator('#civ-sl-name');
  const button = dialog.locator('button.civ-sl-primary');
  if (await input.count() !== 1 || await button.count() !== 1) block('public save label input or save button is missing/ambiguous');
  await input.fill(label);
  if ((await input.inputValue()) !== label) block('public save label input did not retain the exact generated label');

  let overwritePromptSeen = false;
  let anyDialogSeen = false;
  const onDialog = async browserDialog => {
    anyDialogSeen = true;
    if (/nadpisa|overwrite|replace/i.test(browserDialog.message())) overwritePromptSeen = true;
    await browserDialog.dismiss();
  };
  page.on('dialog', onDialog);
  try {
    await button.click();
    await page.waitForFunction(expected => {
      const el = document.querySelector('#civ-hint-toast');
      if (!el || getComputedStyle(el).display === 'none') return false;
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      return text.startsWith(`Gra zapisana: «${expected}»`);
    }, label, { timeout: timeoutMs });
  } catch (error) {
    if (overwritePromptSeen) block('overwrite confirmation was raised; dismissed without writing');
    if (anyDialogSeen) block('browser confirmation/alert occurred; uncertain save was not accepted');
    throw error;
  } finally {
    page.off('dialog', onDialog);
  }
  if (overwritePromptSeen || anyDialogSeen) block('browser confirmation/alert occurred; no overwrite or uncertain save was accepted');
  const saveToast = clean(await page.locator('#civ-hint-toast').innerText());
  if (!saveToast.startsWith(saveToastFor(label))) block('public save toast label does not match the generated label');
  if (await visible(dialog)) block('save dialog remained open after the save attempt');
  return { created: true, label, overwritePromptSeen: false, saveToast: saveToastFor(label), observedSaveToast: saveToast };
}

async function loadSameThroughPublicUi(page, label, timeoutMs) {
  const pause = page.locator('.civ-pause[role="dialog"][aria-label="Menu gry"]');
  if (!(await visible(pause))) block('pause menu not visible after public save; refusing to open another path');
  const loadButton = pause.locator('button[data-act="load"]');
  if (await loadButton.count() !== 1 || !(await visible(loadButton)) || !(await loadButton.isEnabled())) block('unique enabled public Load button is missing');
  await loadButton.click();
  const dialog = page.locator('.civ-sl[role="dialog"][aria-label="Wczytaj grę"]');
  await dialog.waitFor({ state: 'visible', timeout: 5000 }).catch(() => block('public load dialog did not open'));

  const warning = dialog.locator('.civ-sl-idbwarn');
  const warningVisible = await visible(warning);
  if (warningVisible) block('IndexedDB-unavailable warning makes the public list potentially stale');
  await page.waitForFunction(expected => {
    const d = document.querySelector('.civ-sl[role="dialog"][aria-label="Wczytaj grę"]');
    const warning = d && d.querySelector('.civ-sl-idbwarn');
    if (!d || (warning && getComputedStyle(warning).display !== 'none')) return true;
    return [...d.querySelectorAll('.civ-sl-row-title')].some(title => (title.innerText || title.textContent || '').replace(/\s+/g, ' ').trim() === expected);
  }, label, { timeout: timeoutMs });
  if (await visible(warning)) block('IndexedDB-unavailable warning appeared while the save list was being populated');

  const rows = await dialog.locator('.civ-sl-row').evaluateAll(elements => elements.map((row, index) => ({
    index,
    slotId: row.getAttribute('data-slot'),
    label: (row.querySelector('.civ-sl-row-title')?.innerText || row.querySelector('.civ-sl-row-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
  })));
  const matches = rows.filter(row => row.label === label);
  if (matches.length !== 1 || !matches[0].slotId) block(`expected exactly one public load row for newly created label, found ${matches.length}`);
  if (matches[0].slotId.startsWith('fsa:')) block('new manual save resolved to an FSA/rotational slot rather than the newly created label slot');
  const row = dialog.locator('.civ-sl-row').nth(matches[0].index);
  await row.click();
  await row.waitFor({ state: 'visible', timeout: 3000 });
  const selected = await row.evaluate(element => ({
    selected: element.classList.contains('sel'),
    slotId: element.getAttribute('data-slot'),
    label: (element.querySelector('.civ-sl-row-title')?.innerText || element.querySelector('.civ-sl-row-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
  }));
  if (!selected.selected || selected.slotId !== matches[0].slotId || selected.label !== label) block('public selected load row changed identity before confirmation');
  const load = dialog.locator('button.civ-sl-primary');
  if (await load.count() !== 1 || !(await visible(load)) || !(await load.isEnabled())) block('unique enabled public Load confirmation button is missing');
  await load.click();
  await page.waitForFunction(expected => {
    const d = document.querySelector('.civ-sl[role="dialog"][aria-label="Wczytaj grę"]');
    const toast = document.querySelector('#civ-hint-toast');
    if (!toast || getComputedStyle(toast).display === 'none') return false;
    const text = (toast.innerText || toast.textContent || '').replace(/\s+/g, ' ').trim();
    return !d && text.startsWith(`Wczytano: «${expected}»`);
  }, label, { timeout: timeoutMs });
  const loadToast = clean(await page.locator('#civ-hint-toast').innerText());
  if (!loadToast.startsWith(loadToastFor(label))) block('public load completion toast does not name the exact selected label');
  return {
    loadConfirmed: true,
    selectedLabel: selected.label,
    loadedLabel: label,
    loadToast: loadToastFor(label),
    observedLoadToast: loadToast,
    loadDialogClosed: !(await visible(dialog)),
    staleListWarning: false,
    publicSlotId: selected.slotId,
  };
}

async function runPinnedPublicReloadBoundary({ page, measure, timeoutMs = 120000, now, randomHex } = {}) {
  const pins = verifyPinnedInputs();
  if (!page || typeof page.url !== 'function' || typeof page.locator !== 'function' || typeof page.keyboard?.press !== 'function') block('an existing Playwright Page is required');
  const expectedUrl = pathToFileURL(path.join(BUILD, 'index.html')).href;
  if (page.url().split(/[?#]/, 1)[0] !== expectedUrl) block(`page is not the exact pinned local build: ${page.url()}`);
  if (typeof measure !== 'function') block('measurement callback is required; runner does not implement army counting');
  const label = makeUniqueLabel(now, randomHex);
  return runBoundaryProtocol({
    label,
    measure: request => measure({ ...request, page }),
    saveNew: uniqueLabel => saveNewThroughPublicUi(page, uniqueLabel, timeoutMs),
    loadSame: uniqueLabel => loadSameThroughPublicUi(page, uniqueLabel, timeoutMs),
  }).then(result => ({ ...result, sourcePins: { head: pins.head, indexTree: pins.indexTree, files: pins.files } }));
}

function selfTest() {
  const pins = verifyPinnedInputs();
  const label = makeUniqueLabel(new Date('2026-12-29T00:00:00.000Z'), '0123456789abcdef');
  const makeDeps = (savePatch = {}, loadPatch = {}) => {
    const calls = [];
    return {
      calls,
      measure: async request => { calls.push(request.phase); return { phase: request.phase, sample: 'PUBLIC_FIXTURE_ONLY' }; },
      saveNew: async expected => ({ created: true, label: expected, overwritePromptSeen: false, saveToast: saveToastFor(expected), ...savePatch }),
      loadSame: async expected => ({ loadConfirmed: true, selectedLabel: expected, loadedLabel: expected, loadToast: loadToastFor(expected), loadDialogClosed: true, staleListWarning: false, ...loadPatch }),
    };
  };
  async function expectBlock(action, pattern, check) {
    try { await action(); } catch (error) {
      if (!pattern.test(error.message)) throw new Error(`self-test wrong BLOCK reason: ${error.message}`);
      check?.();
      return;
    }
    throw new Error('self-test expected BLOCK but protocol returned');
  }
  return (async () => {
    const good = makeDeps();
    const valid = await runBoundaryProtocol({ label, ...good });
    if (valid.verdict !== 'PUBLIC_SAME_LABEL_RELOAD_BOUNDARY_OBSERVED' || good.calls.join(',') !== 'before-save,after-confirmed-load') throw new Error('valid protocol failed or measurement callback phases differ');

    const overwrite = makeDeps({ overwritePromptSeen: true });
    await expectBlock(() => runBoundaryProtocol({ label, ...overwrite }), /overwrite confirmation/, () => {
      if (overwrite.calls.join(',') !== 'before-save') throw new Error('overwrite case invoked after-load measurement');
    });
    const foreign = makeDeps({ label: `${label}-foreign` });
    await expectBlock(() => runBoundaryProtocol({ label, ...foreign }), /save label mismatch/, () => {
      if (foreign.calls.join(',') !== 'before-save') throw new Error('foreign save label invoked after-load measurement');
    });
    const ordinaryRead = makeDeps({}, { loadConfirmed: false, loadToast: 'ordinary DOM reread' });
    await expectBlock(() => runBoundaryProtocol({ label, ...ordinaryRead }), /ordinary DOM reread is not sufficient/, () => {
      if (ordinaryRead.calls.join(',') !== 'before-save') throw new Error('ordinary reread invoked after-load measurement');
    });
    const foreignLoad = makeDeps({}, { selectedLabel: `${label}-foreign`, loadedLabel: `${label}-foreign` });
    await expectBlock(() => runBoundaryProtocol({ label, ...foreignLoad }), /same new label/, () => {
      if (foreignLoad.calls.join(',') !== 'before-save') throw new Error('foreign load label invoked after-load measurement');
    });
    const noToast = makeDeps({}, { loadToast: '' });
    await expectBlock(() => runBoundaryProtocol({ label, ...noToast }), /success toast/, () => {
      if (noToast.calls.join(',') !== 'before-save') throw new Error('missing load toast invoked after-load measurement');
    });
    const stale = makeDeps({}, { staleListWarning: true });
    await expectBlock(() => runBoundaryProtocol({ label, ...stale }), /stale-list warning/, () => {
      if (stale.calls.join(',') !== 'before-save') throw new Error('stale list invoked after-load measurement');
    });
    return {
      taskKey: TASK_KEY,
      verdict: 'OFFLINE_PASS',
      checks: ['valid exact-label public save/load protocol', 'overwrite confirmation blocked', 'foreign save label blocked', 'ordinary DOM reread blocked', 'foreign loaded label blocked', 'missing load toast blocked', 'stale IndexedDB listing blocked'],
      sourcePins: { head: pins.head, indexTree: pins.indexTree, checkedFiles: pins.files.length },
      browserUsed: false,
      productRuntimeUsed: false,
    };
  })();
}

if (require.main === module) {
  if (process.argv.includes('--self-test')) {
    selfTest().then(result => process.stdout.write(JSON.stringify(result, null, 2) + '\n'))
      .catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
  } else {
    process.stderr.write('Reusable host API: runPinnedPublicReloadBoundary({ page, measure, timeoutMs? }); no CLI host runner is provided because task-specific measurement belongs to the caller.\n');
    process.exitCode = 2;
  }
}

module.exports = { TASK_KEY, BUILD_PINS, SOURCE_PINS, makeUniqueLabel, verifyPinnedInputs, runBoundaryProtocol, runPinnedPublicReloadBoundary, saveNewThroughPublicUi, loadSameThroughPublicUi };
