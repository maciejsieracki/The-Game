// Run-scoped cleanup for the gate tools (R-CLAUDE-D5-BRAMKI-DYSK-20270101).
//
// A gate run registers every temporary path it creates. cleanup() removes only the registered
// paths that still exist. Nothing is removed by pattern matching: other topics keep their own
// directories under the same temporary root. A path that already exists when reserve() is called
// is never registered, so it is never removed. installAbortCleanup() runs the cleanup on normal
// exit and on SIGINT / SIGTERM, so an interrupted gate does not leave a cargo target behind.
//
// Tests: node --test tools/sprzatanie-biegu.test.mjs

import { lstatSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function lstatOrNull(p) {
  try {
    return lstatSync(p);
  } catch {
    return null;
  }
}

// Creates a tracker for one run. tmpRoot is where mkTemp() creates directories.
export function createRunTracker({ tmpRoot = os.tmpdir() } = {}) {
  const registered = [];
  const known = new Set();

  function register(abs) {
    if (!known.has(abs)) {
      known.add(abs);
      registered.push(abs);
    }
    return abs;
  }

  return {
    tmpRoot,
    // Creates a fresh temporary directory under tmpRoot; the run created it, so it is registered.
    mkTemp(prefix) {
      return register(path.resolve(mkdtempSync(path.join(tmpRoot, prefix))));
    },
    // Registers a directory the caller created during this run (no existence check).
    adopt(dir) {
      return register(path.resolve(dir));
    },
    // Registers a path the run is about to create. Returns false and registers nothing when the
    // path already exists, so pre-existing files and directories are never removed by this run.
    reserve(p) {
      const abs = path.resolve(p);
      if (lstatOrNull(abs) !== null) {
        return false;
      }
      register(abs);
      return true;
    },
    // Removes every registered path that still exists (newest first). Returns the removed paths.
    cleanup() {
      const removed = [];
      while (registered.length > 0) {
        const p = registered.pop();
        known.delete(p);
        if (lstatOrNull(p) === null) {
          continue;
        }
        rmSync(p, { recursive: true, force: true });
        removed.push(p);
      }
      return removed;
    },
    registered() {
      return [...registered];
    },
  };
}

// Runs cleanable.cleanup() on normal exit and on SIGINT / SIGTERM (then exits with 128 + signal).
// Returns a function that removes the handlers; call it after the normal cleanup.
export function installAbortCleanup(cleanable) {
  let active = true;
  const runCleanup = () => {
    try {
      cleanable.cleanup();
    } catch (err) {
      process.stderr.write(`cleanup failed: ${err.message}\n`);
    }
  };
  const onExit = () => {
    if (active) {
      runCleanup();
    }
  };
  const onSignal = (signal) => {
    uninstall();
    runCleanup();
    process.exit(128 + os.constants.signals[signal]);
  };
  function uninstall() {
    if (!active) {
      return;
    }
    active = false;
    process.off('exit', onExit);
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
  }
  process.on('exit', onExit);
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);
  return uninstall;
}

// Size in bytes of a file or a directory tree (symbolic links are not followed). Missing path: 0.
export function measureBytes(p) {
  const st = lstatOrNull(p);
  if (st === null) {
    return 0;
  }
  if (!st.isDirectory()) {
    return st.size;
  }
  return readdirSync(p).reduce((sum, name) => sum + measureBytes(path.join(p, name)), 0);
}
