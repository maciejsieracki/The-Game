const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

const waitWithWatchdog = (promise, label) => {
  let timer;
  const watchdog = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} did not settle within 2 seconds`)), 2000);
  });
  return Promise.race([promise, watchdog]).finally(() => clearTimeout(timer));
};

(async () => {
  const bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), 'turn-transition-'));
  try {
    const bundlePath = path.join(bundleDir, 'bundle.cjs');
    const sourcePath = process.env.TURN_TRANSITION_SOURCE
      ? path.resolve(process.env.TURN_TRANSITION_SOURCE)
      : path.join(__dirname, '../src/ui/turnTransitionOverlay.ts');
    await esbuild.build({
      entryPoints: [sourcePath],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      outfile: bundlePath,
      logLevel: 'silent',
    });

    const frameCallbacks = new Map();
    const cancelledFrames = [];
    const clearedTimers = [];
    let scheduledTimers = 0;
    let nextFrameId = 1;
    const nativeSetTimeout = global.setTimeout.bind(global);
    const nativeClearTimeout = global.clearTimeout.bind(global);
    global.window = global;
    global.setTimeout = (...args) => {
      scheduledTimers++;
      return nativeSetTimeout(...args);
    };
    global.clearTimeout = (id) => {
      clearedTimers.push(id);
      nativeClearTimeout(id);
    };
    global.requestAnimationFrame = (cb) => {
      const id = nextFrameId++;
      frameCallbacks.set(id, cb);
      return id;
    };
    global.cancelAnimationFrame = (id) => {
      cancelledFrames.push(id);
      frameCallbacks.delete(id);
    };
    const { yieldTurnTransitionUi } = require(bundlePath);

    let resolves = 0;
    const normal = yieldTurnTransitionUi().then(() => { resolves++; });
    const firstFrame = frameCallbacks.get(1);
    assert.equal(typeof firstFrame, 'function');
    firstFrame();
    await waitWithWatchdog(normal, 'normal rAF path');
    assert.equal(resolves, 1, 'normal rAF path resolves once');

    resolves = 0;
    const suppressed = yieldTurnTransitionUi().then(() => { resolves++; });
    const suppressedFrameId = 2;
    const staleFrame = frameCallbacks.get(suppressedFrameId);
    assert.equal(typeof staleFrame, 'function');
    await waitWithWatchdog(suppressed, 'withheld-frame fallback');
    assert.equal(resolves, 1, 'timer fallback resolves when rAF is withheld');
    assert.ok(cancelledFrames.includes(suppressedFrameId), 'fallback cancels the queued rAF');
    const scheduledBeforeStaleDelivery = scheduledTimers;
    staleFrame();
    assert.equal(scheduledTimers, scheduledBeforeStaleDelivery, 'late rAF callback schedules no work');
    assert.equal(resolves, 1, 'late callback cannot resolve twice');

    resolves = 0;
    const race = yieldTurnTransitionUi().then(() => { resolves++; });
    const raceFrameId = 3;
    const raceFrame = frameCallbacks.get(raceFrameId);
    const clearedBeforeRace = clearedTimers.length;
    raceFrame();
    await waitWithWatchdog(race, 'frame/timer race');
    assert.equal(resolves, 1, 'frame and fallback race resolves once');
    assert.ok(clearedTimers.length > clearedBeforeRace, 'winning frame path clears its fallback timer');
    console.log('PASS: normal frame, withheld-frame fallback, stale callback, and one-shot race');
  } finally {
    fs.rmSync(bundleDir, { recursive: true, force: true });
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
