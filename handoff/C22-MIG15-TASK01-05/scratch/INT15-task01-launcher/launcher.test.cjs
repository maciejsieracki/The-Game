'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const launcher = require('./launcher.cjs');

test('exact copied helper and four build inputs pass their byte pins', () => {
  const result = launcher.verifyPinnedInputs();
  assert.equal(result.uiPrepare.sha256, 'b5b6f9bf04bb487a3f9e36a6a0a3f361c3ff1e6b98810089472f7e17847ecf9a');
  assert.deepEqual(result.buildFiles.map(x => x.name), launcher.BUILD_PINS.map(x => x.name));
});

test('foreign profile is refused before the browser factory can run', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'int15-ui-idb-foreign-'));
  const runDir = path.join(root, 'attempt');
  fs.mkdirSync(runDir);
  const profileDir = path.join(runDir, 'chrome-profile');
  let launches = 0;
  try {
    await assert.rejects(() => launcher.openIsolatedBrowser({
      runDir, profileDir, foreignProfileDir: 'C:\\Users\\owner\\AppData\\Local\\Google\\Chrome\\User Data',
      launchPersistentContext: async () => { launches += 1; return {}; },
    }), /BLOCK: foreign\/external Chrome profile is forbidden/);
    assert.equal(launches, 0);
    assert.equal(fs.existsSync(profileDir), false);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('an existing profile path is refused without deleting its contents', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'int15-ui-idb-existing-'));
  const runDir = path.join(root, 'attempt');
  const profileDir = path.join(runDir, 'chrome-profile');
  fs.mkdirSync(profileDir, { recursive: true });
  const sentinel = path.join(profileDir, 'owner-data-sentinel');
  fs.writeFileSync(sentinel, 'keep');
  try {
    assert.throws(() => launcher.allocateFreshProfile({ runDir, profileDir }), /BLOCK: profile path already exists/);
    assert.equal(fs.readFileSync(sentinel, 'utf8'), 'keep');
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('a supplied profile path outside the attempt is refused', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'int15-ui-idb-path-'));
  const runDir = path.join(root, 'attempt');
  fs.mkdirSync(runDir);
  try {
    assert.throws(() => launcher.allocateFreshProfile({ runDir, profileDir: path.join(root, 'foreign-profile') }), /BLOCK: profile path must be the fresh profile/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
