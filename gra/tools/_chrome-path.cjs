'use strict';
// R-WEB-TESTINFRA-PLAYWRIGHT-CHROME-PATH-FALLBACK-ALL-TESTS-Q1: wspolny wybor binarki Chromium dla testow live
// (Playwright executablePath). Jedyne miejsce z logika wyboru; testy wolaja resolveChromePath().
// Kolejnosc (pierwszy istniejacy plik wygrywa):
//   1. PLAYWRIGHT_CHROMIUM_EXECUTABLE
//   2. CHROME_PATH
//   3. CHROMIUM_PATH
//   4. /opt/pw-browsers/chromium-<wersja>/chrome-linux64/chrome (najnowsza wersja)
//   5. /usr/bin/google-chrome
//   6. /usr/bin/chromium
// Brak kandydata = undefined (Playwright uzywa domyslnej przegladarki swojej instalacji).
// Parametry opcjonalne (env, exists, pwRoot, readdir) sluza tylko testowi helpera.
const fs = require('fs');
const path = require('path');

const DEFAULT_PW_ROOT = '/opt/pw-browsers';

function listPwBrowserCandidates(pwRoot, readdir) {
  let entries = [];
  try {
    entries = readdir(pwRoot);
  } catch (_e) {
    return [];
  }
  return entries
    .map((name) => {
      const m = /^chromium-(\d+)$/.exec(name);
      return m ? { version: Number(m[1]), name } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.version - a.version)
    .map((x) => path.join(pwRoot, x.name, 'chrome-linux64', 'chrome'));
}

function resolveChromePath(opts = {}) {
  const env = opts.env || process.env;
  const exists = opts.exists || fs.existsSync;
  const pwRoot = opts.pwRoot || DEFAULT_PW_ROOT;
  const readdir = opts.readdir || ((p) => fs.readdirSync(p));
  const candidates = [
    env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    env.CHROME_PATH,
    env.CHROMIUM_PATH,
    ...listPwBrowserCandidates(pwRoot, readdir),
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  return candidates.find((p) => p && exists(p)) || undefined;
}

module.exports = { resolveChromePath, listPwBrowserCandidates };
