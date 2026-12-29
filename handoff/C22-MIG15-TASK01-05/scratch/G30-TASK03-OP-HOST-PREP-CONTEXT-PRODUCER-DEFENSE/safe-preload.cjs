'use strict';

const Module = require('node:module');
const { protectBrowser } = require('./safe-disconnect.cjs');
const originalLoad = Module._load;
const patched = Symbol.for('c22.safe-cdp-preload-patched');

function patchPlaywright(loaded) {
  const chromium = loaded?.chromium;
  if (!chromium || typeof chromium.connectOverCDP !== 'function' || chromium[patched]) return loaded;
  const connect = chromium.connectOverCDP.bind(chromium);
  Object.defineProperty(chromium, 'connectOverCDP', {
    configurable: true,
    writable: true,
    value: async (...args) => protectBrowser(await connect(...args)),
  });
  Object.defineProperty(chromium, patched, { value: true });
  return loaded;
}

Module._load = function c22SafeCdpLoad(request, parent, isMain) {
  const loaded = originalLoad.call(this, request, parent, isMain);
  if (request === 'playwright' || request === 'playwright-core') return patchPlaywright(loaded);
  return loaded;
};

module.exports = { patchPlaywright };
