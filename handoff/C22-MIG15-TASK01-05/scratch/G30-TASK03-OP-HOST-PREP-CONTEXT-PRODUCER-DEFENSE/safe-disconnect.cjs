'use strict';

const SAFE_MARK = Symbol.for('c22.safe-cdp-disconnect');

function connectionFor(browser) {
  const connection = browser && browser._connection;
  if (!connection || typeof connection.close !== 'function') {
    throw new Error('BLOCK: this Playwright build exposes no local CDP transport close; refusing browser.close on shared CDP');
  }
  return connection;
}

function disconnectSafely(browser) {
  const connection = connectionFor(browser);
  connection.close();
}

function protectBrowser(browser) {
  if (browser?.[SAFE_MARK]) return browser;
  const connection = connectionFor(browser);
  try {
    Object.defineProperty(browser, 'close', {
      configurable: true,
      enumerable: false,
      writable: false,
      value: () => connection.close(),
    });
    Object.defineProperty(browser, SAFE_MARK, { value: true });
  } catch (error) {
    throw new Error(`BLOCK: cannot replace shared-CDP browser.close with local transport disconnect: ${error.message}`);
  }
  return browser;
}

async function connectOverCDPSafe(chromium, endpoint) {
  if (!chromium || typeof chromium.connectOverCDP !== 'function') throw new Error('BLOCK: Playwright chromium.connectOverCDP unavailable');
  const browser = await chromium.connectOverCDP(endpoint);
  try { return protectBrowser(browser); }
  catch (error) { throw error; }
}

module.exports = { SAFE_MARK, connectionFor, disconnectSafely, protectBrowser, connectOverCDPSafe };
