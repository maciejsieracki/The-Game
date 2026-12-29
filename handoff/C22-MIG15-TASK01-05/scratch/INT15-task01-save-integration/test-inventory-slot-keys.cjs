'use strict';
const assert = require('node:assert/strict');
const { inventorySlotKeys, DB_NAME } = require('./inventory-slot-keys.cjs');
const approvedOrigin = 'http://127.0.0.1:41731';
const location = { origin: approvedOrigin };
function local(keys = []) {
  return { get length() { return keys.length; }, key: i => keys[i] ?? null };
}
function fakeIdb({ names = [], keys = [], enumerationError = null, upgrade = false, store = true } = {}) {
  const calls = [];
  return {
    calls,
    databases: async () => {
      calls.push('databases');
      if (enumerationError) throw enumerationError;
      return names.map(name => ({ name }));
    },
    open(name) {
      calls.push(`open:${name}`);
      const req = { result: null, error: null, transaction: { abort() { calls.push('upgrade-abort'); } } };
      queueMicrotask(() => {
        if (upgrade) {
          req.onupgradeneeded?.();
          req.onerror?.();
          return;
        }
        req.result = {
          objectStoreNames: { contains: value => store && value === 'kv' },
          transaction(storeName, mode) {
            calls.push(`transaction:${storeName}:${mode}`);
            assert.equal(mode, 'readonly');
            return {
              objectStore(name) {
                assert.equal(name, 'kv');
                return { getAllKeys() {
                  calls.push('getAllKeys');
                  const request = { result: keys.slice(), error: null };
                  queueMicrotask(() => { request.onsuccess?.(); queueMicrotask(() => tx.oncomplete?.()); });
                  return request;
                } };
              },
              oncomplete: null,
              onerror: null,
              onabort: null,
            };
            // tx is captured below via holder object
          },
          close() { calls.push('close'); },
        };
        req.onsuccess?.();
      });
      return req;
    },
  };
}
// Simple helper replacing transaction method to retain tx for completion event.
function fakeExisting(keys) {
  const f = fakeIdb({ names: [DB_NAME], keys });
  f.open = name => {
    f.calls.push(`open:${name}`);
    const request = { result: null, error: null, transaction: null };
    queueMicrotask(() => {
      request.result = {
        objectStoreNames: { contains: value => value === 'kv' },
        transaction(storeName, mode) {
          f.calls.push(`transaction:${storeName}:${mode}`);
          assert.equal(mode, 'readonly');
          const tx = { oncomplete: null, onerror: null, onabort: null, error: null,
            objectStore(name) {
              assert.equal(name, 'kv');
              return { getAllKeys() {
                f.calls.push('getAllKeys');
                const req = { result: keys.slice(), error: null };
                queueMicrotask(() => { req.onsuccess?.(); queueMicrotask(() => tx.oncomplete?.()); });
                return req;
              } };
            } };
          return tx;
        },
        close() { f.calls.push('close'); },
      };
      request.onsuccess?.();
    });
    return request;
  };
  return f;
}
async function blocked(code, action) {
  await assert.rejects(action, error => error?.code === code, `expected ${code}`);
}
(async () => {
  // Empty database listing must not call open(), so it cannot create the DB.
  {
    const idb = fakeIdb();
    const result = await inventorySlotKeys({ indexedDB: idb, localStorage: local(), location, approvedOrigin });
    assert.deepEqual(result.slotIds, []);
    assert.deepEqual(idb.calls, ['databases']);
  }
  // IDB and legacy localStorage keys are deduplicated and internal keys omitted.
  {
    const idb = fakeExisting(['thegame.save.shared', 'thegame.save._lastPlayed', 'unrelated']);
    const result = await inventorySlotKeys({ indexedDB: idb, localStorage: local(['thegame.save.shared', 'thegame.save.legacy', 'thegame.save._meta']), location, approvedOrigin });
    assert.deepEqual(result.slotIds, ['legacy', 'shared']);
    assert(idb.calls.indexOf('databases') < idb.calls.findIndex(x => x.startsWith('open:')));
    assert(idb.calls.includes('transaction:kv:readonly'));
    assert(idb.calls.includes('getAllKeys'));
    assert(!idb.calls.some(x => x.includes('readwrite')));
  }
  // Legacy-only slots remain visible when the database is absent.
  {
    const idb = fakeIdb();
    const result = await inventorySlotKeys({ indexedDB: idb, localStorage: local(['thegame.save.legacy-only']), location, approvedOrigin });
    assert.deepEqual(result.slotIds, ['legacy-only']);
    assert.deepEqual(idb.calls, ['databases']);
  }
  // Internal keys alone do not become slots.
  {
    const idb = fakeExisting(['thegame.save._lastPlayed']);
    const result = await inventorySlotKeys({ indexedDB: idb, localStorage: local(['thegame.save._other']), location, approvedOrigin });
    assert.deepEqual(result.slotIds, []);
  }
  // Enumeration denial is BLOCK, never an empty inventory.
  {
    const idb = fakeIdb({ enumerationError: new Error('denied') });
    await blocked('BLOCK_DATABASE_ENUMERATION_DENIED', () => inventorySlotKeys({ indexedDB: idb, localStorage: local(), location, approvedOrigin }));
  }
  // A missing database racing into existence is aborted on upgrade.
  {
    const idb = fakeIdb({ names: [DB_NAME], upgrade: true });
    await blocked('BLOCK_DATABASE_UPGRADE', () => inventorySlotKeys({ indexedDB: idb, localStorage: local(), location, approvedOrigin }));
    assert(idb.calls.includes('upgrade-abort'));
  }
  // A blocked localStorage read also fails closed.
  {
    const deniedStorage = { get length() { throw new Error('denied'); }, key() { return null; } };
    await blocked('BLOCK_LOCALSTORAGE_DENIED', () => inventorySlotKeys({ indexedDB: fakeIdb(), localStorage: deniedStorage, location, approvedOrigin }));
  }
  await blocked('BLOCK_WRONG_ORIGIN', () => inventorySlotKeys({ indexedDB: fakeIdb(), localStorage: local(), location: { origin: 'https://example.invalid' }, approvedOrigin }));
  process.stdout.write('PASS: empty/no-create, dedupe, legacy-only, internal-key exclusion, access-denied BLOCK, upgrade-abort, readonly transaction, and origin gate\n');
})().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
