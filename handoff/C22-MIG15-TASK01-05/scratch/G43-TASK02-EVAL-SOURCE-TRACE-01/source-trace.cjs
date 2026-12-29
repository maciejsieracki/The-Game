'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OP_DIR = path.join(ROOT, 'scratch', 'G43-TASK02-OP-HOTSEAT-PAGE-SESSION-01');
const inputFile = path.join(OP_DIR, 'input-pins.json');
const inputBytes = fs.readFileSync(inputFile);
const inputSha256 = crypto.createHash('sha256').update(inputBytes).digest('hex');
const input = JSON.parse(inputBytes.toString('utf8'));
const commit = 'cfbe3ae0';
const operatorArtifacts = [
  ['adapter.cjs', 12098, 'f102dd5dfd8937aa402eb01b2e28367f65b648c101bd0c93c0703100a4f8b33d'],
  ['adapter.test.cjs', 4298, '1aa2aa18d280a6a274e2c9e330f5fdad61f3a20e81a2de399ea722dd34d29b53'],
  ['input-pins.json', 1242, 'a7abb0fb04d8a6e7267c579b97f30e2c125067b26b345e175aae061d64dbe7d2'],
  ['artifact-pins.json', 807, '5ef8ed969f00ed77f631731534bfc66c6728dee4e6a83488e065ae0d82fdcfdc'],
];

const operatorPins = operatorArtifacts.map(([name, expectedBytes, expectedSha]) => {
  const file = path.join(OP_DIR, name);
  const bytes = fs.readFileSync(file);
  const actual = { path: file, bytes: bytes.length, sha256: sha(bytes) };
  if (actual.bytes !== expectedBytes || actual.sha256 !== expectedSha) throw new Error(`operator input pin mismatch: ${name}`);
  return actual;
});

function git(args, maxBuffer = 12 * 1024 * 1024) {
  return execFileSync('git', ['-C', path.join(ROOT, 'The-Game'), ...args], { cwd: ROOT, maxBuffer });
}
function sha(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function source(pathInRepo) {
  const spec = `${commit}:${pathInRepo}`;
  const bytes = git(['cat-file', 'blob', spec]);
  const object = git(['rev-parse', spec], 1024).toString('utf8').trim();
  return { path: pathInRepo, spec, object, bytes: bytes.length, sha256: sha(bytes), text: bytes.toString('utf8') };
}
function lineRef(src, needle, occurrence = 1) {
  let at = -1;
  let from = 0;
  for (let i = 0; i < occurrence; i++) {
    at = src.text.indexOf(needle, from);
    if (at < 0) return { path: src.path, needle, found: false };
    from = at + needle.length;
  }
  return { path: src.path, line: src.text.slice(0, at).split('\n').length, needle };
}
function scanLocalMainFiles(targetSha) {
  let output;
  let scanWarning = null;
  try {
    output = execFileSync('rg', ['--files', '-g', 'main.ts', 'The-Game', 'scratch'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  } catch (error) {
    output = (error.stdout || Buffer.alloc(0)).toString('utf8');
    scanWarning = (error.stderr || Buffer.alloc(0)).toString('utf8').trim() || 'rg returned nonzero';
  }
  const candidates = output.split('\n').map(s => s.trim()).filter(Boolean);
  let readableFiles = 0;
  const matches = [];
  for (const candidate of candidates) {
    try {
      const bytes = fs.readFileSync(path.resolve(ROOT, candidate));
      readableFiles++;
      if (sha(bytes) === targetSha) matches.push({ path: candidate, bytes: bytes.length });
    } catch (error) {
      scanWarning = scanWarning || `unreadable candidate: ${candidate}`;
    }
  }
  return { scope: 'rg --files -g main.ts The-Game scratch', readableFiles, matches, scanWarning };
}

const paths = [
  'gra/src/main.ts',
  'gra/src/ui/mainMenu.ts',
  'gra/src/ui/newGameFlow.ts',
  'gra/src/ui/mapToolbarHud.ts',
  'gra/src/ui/hud.ts',
  'gra/src/ui/interHumanDiplomacyHud.ts',
  'gra/src/ui/hotSeatHandoff.ts',
  'gra/src/ui/mapLoadingOverlay.ts',
];
const files = Object.fromEntries(paths.map(p => [p, source(p)]));
const main = files['gra/src/main.ts'];
const wizard = files['gra/src/ui/newGameFlow.ts'];
const menu = files['gra/src/ui/mainMenu.ts'];
const toolbar = files['gra/src/ui/mapToolbarHud.ts'];
const hud = files['gra/src/ui/hud.ts'];
const ihd = files['gra/src/ui/interHumanDiplomacyHud.ts'];
const handoff = files['gra/src/ui/hotSeatHandoff.ts'];
const loader = files['gra/src/ui/mapLoadingOverlay.ts'];

const lines = [
  lineRef(menu, "buttons.appendChild(btn('<span style=\"color:#8a6418;\">▶</span> Rozpocznij grę'"),
  lineRef(main, 'onNewGame: () => {'),
  lineRef(main, 'showNewGameFlow({'),
  lineRef(wizard, "const cta = el('button', 'cta-hero'"),
  lineRef(wizard, 'cta.addEventListener(\'click\', () => { curStep = 2; render(); });'),
  lineRef(wizard, "const action = el('button', 'nb next'"),
  lineRef(wizard, 'function renderGenStep(host: HTMLElement): void {'),
  lineRef(wizard, 'if (cfg) cfg.onStart(p);'),
  lineRef(main, 'async function doStartGame(params: NewGameParams): Promise<void> {'),
  lineRef(main, 'hideNewGameFlow();', 4),
  lineRef(main, 'const loading = showMapLoadingOverlay({', 2),
  lineRef(main, 'async function runBuildSceneWithOverlay('),
  lineRef(main, 'loading.hide();'),
  lineRef(toolbar, 'data-act="interhuman"'),
  lineRef(toolbar, 'interhuman: config.onOpenInterHumanDiplo'),
  lineRef(main, 'onOpenInterHumanDiplo: () => {'),
  lineRef(main, 'toggleInterHumanDiplomacyHud();'),
  lineRef(hud, "'<div class=\"right\"><span class=\"turn\">Tura <b>'"),
  lineRef(handoff, "const OVERLAY_CLASS = 'hot-seat-handoff-overlay';"),
  lineRef(handoff, "const OVERLAY_ID = 'hot-seat-handoff';"),
  lineRef(ihd, "root.className = 'civ-ihd-overlay';"),
  lineRef(ihd, 'class="dip-gold-btn ihd-new-submit"'),
  lineRef(loader, '.civ-map-load-overlay{'),
  lineRef(loader, "? 'civ-map-load-overlay civ-map-load-overlay--load'"),
  lineRef(loader, 'hide() {'),
];

const rawMain = Buffer.from(main.text, 'utf8');
const transformedMain = {
  raw: sha(rawMain),
  lfNormalized: sha(Buffer.from(main.text.replace(/\r\n/g, '\n'), 'utf8')),
  crlfConverted: sha(Buffer.from(main.text.replace(/\r?\n/g, '\r\n'), 'utf8')),
  utf8BomAdded: sha(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), rawMain])),
};
const localMainTsScan = scanLocalMainFiles(input.frozenSource.mainTsSha256);

const sourceFiles = Object.fromEntries(Object.entries(files).map(([p, src]) => [p, {
  object: src.object,
  bytes: src.bytes,
  sha256: src.sha256,
}]));
const inputPin = {
  path: inputFile,
  bytes: inputBytes.length,
  sha256: inputSha256,
  claimedMainTsSha256: input.frozenSource.mainTsSha256,
};
if (input.frozenSource.repositoryTree !== 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81') throw new Error('repository tree pin mismatch');
if (inputSha256 !== 'a7abb0fb04d8a6e7267c579b97f30e2c125067b26b345e175aae061d64dbe7d2') throw new Error('Task02 input-pins file pin mismatch');
if (main.sha256 !== '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7') throw new Error('raw main.ts SHA-256 mismatch');
if (main.bytes !== 3118332 || main.object !== 'f12b03f9613eb4487666a18c196b63fa9589b14c') throw new Error('raw main.ts blob metadata mismatch');

process.stdout.write(`${JSON.stringify({
  taskKey: 'C22/MIG15/TASK02/G43/EVAL/SOURCE-TRACE/01',
  verdict: 'SOURCE_TRACE_CONFIRMS_SELECTOR_FAMILY; MAIN_SHA256_PROVENANCE_UNRESOLVED; WAITER_READINESS_NOT_PROVEN',
  operatorInputPins: operatorPins,
  inputPin,
  mainClaimComparison: {
    rawGitBlob: { tree: 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81', blob: main.object, bytes: main.bytes, sha256: main.sha256 },
    claimedSha256: input.frozenSource.mainTsSha256,
    matches: input.frozenSource.mainTsSha256 === main.sha256,
    testedByteForms: transformedMain,
    localMainTsScan,
    sourceOfClaim: 'not identifiable from available local main.ts copies or simple line-ending/UTF-8-BOM variants; the recorded hash cannot be attributed to the cfbe3ae0 blob',
  },
  sourceFiles,
  lineRefs: lines,
  findings: {
    supported: [
      'Main-menu visible label is Rozpocznij grę and its callback is onNewGame; main.ts calls showNewGameFlow.',
      'Wizard CTA renders at curStep 1 and advances to epoch step 2; the .nb.next action advances step 2 to civilization and step 3 to settings.',
      'The wizard renders a human civ grid with .civ-grid/.cn and a separate .ai-civ-grid; the seat-2 toggle, seat-2 distance option and seat-2 screen use the selectors asserted by the adapter.',
      'The step-4 seat-2 start action advances to step 5; renderGenStep invokes cfg.onStart, matching the adapter click that starts doStartGame.',
      'mapToolbarHud creates data-act="interhuman" only when interHumanVisible and maps the action to onOpenInterHumanDiplo; main.ts callback toggles the interhuman HUD.',
      'hud.ts emits the visible .turn text as Tura <number>; hotSeatHandoff.ts defines the exact id/class names probed by the adapter; interHumanDiplomacyHud.ts defines .civ-ihd-overlay and .ihd-new-submit.',
    ],
    exactDifferences: [
      'Task02 input-pins.json mainTsSha256 b7c6... does not equal the raw cfbe3ae0 main.ts hash 753757...; no newline or UTF-8-BOM variation tested matches the claim.',
      'Adapter waiter requires hidden .civ-newgame plus any >=80%-viewport canvas. Source doStartGame hides the wizard before starting asynchronous map generation and mounts .civ-map-load-overlay; loader completion is later signaled through finishMapLoadWithPerfReport/loading.hide. The waiter does not require loader absence or an app-level map-ready signal.',
      'Adapter checks its handoff selector and turn/canvas evidence once after a fixed 250 ms delay. It does not poll parkAtInterHumanDiplomacy until the loading overlay disappears; while the map is still covered, validateMapEvidence can block on mapUncovered.',
    ],
    missingEvidence: [
      'No runtime/browser observation was performed, by scope; source presence does not prove that the rendered selectors are unique, visible, enabled, or stable in the target UI.',
      'No independent provenance explains the b7c6... digest; scanned 330 readable local main.ts paths under The-Game/scratch and found no matching SHA-256.',
      'No app-level ready condition is included in adapter.test.cjs; offline tests exercise pure validators and forbidden-selector checks, not the live wizard/loader/HUD transitions.',
    ],
  },
}, null, 2)}\n`);
