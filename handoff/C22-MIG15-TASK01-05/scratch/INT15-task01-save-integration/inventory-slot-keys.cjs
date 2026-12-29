'use strict';

const DB_NAME = 'thegame-saves';
const STORE_NAME = 'kv';
const SAVE_PREFIX = 'thegame.save.';

function block(code, message) {
  const error = new Error(message);
  error.code = code;
  throw error;
}

function verifyOrigin(location, approvedOrigin) {
  if (!location || typeof location.origin !== 'string' || typeof approvedOrigin !== 'string') {
    block('BLOCK_ORIGIN_UNVERIFIED', 'current and approved origins are required');
  }
  let approved;
  try { approved = new URL(approvedOrigin); }
  catch { block('BLOCK_ORIGIN_UNVERIFIED', 'approved origin is not a valid URL origin'); }
  if (approved.origin !== approvedOrigin || approved.protocol !== 'http:' || approved.hostname !== '127.0.0.1' || !approved.port) {
    block('BLOCK_ORIGIN_NOT_APPROVED', 'approved origin must be the exact loopback build origin');
  }
  if (location.origin !== approvedOrigin) block('BLOCK_WRONG_ORIGIN', 'current page is outside the approved local build origin');
}

function slotFromKey(key) {
  if (typeof key !== 'string' || !key.startsWith(SAVE_PREFIX)) return null;
  const slot = key.slice(SAVE_PREFIX.length);
  if (slot.startsWith('_')) return null;
  return slot;
}

function addSlots(target, keys) {
  for (const raw of keys) {
    const slot = slotFromKey(String(raw));
    if (slot !== null) target.add(slot);
  }
}

async function listDatabaseNames(indexedDB) {
  if (!indexedDB || typeof indexedDB.databases !== 'function') {
    block('BLOCK_DATABASE_ENUMERATION_UNSUPPORTED', 'indexedDB.databases() is required to avoid creating a missing database');
  }
  let dbs;
  try { dbs = await indexedDB.databases(); }
  catch (error) { block('BLOCK_DATABASE_ENUMERATION_DENIED', `indexedDB.databases() failed: ${error?.message || error}`); }
  if (!Array.isArray(dbs)) block('BLOCK_DATABASE_ENUMERATION_INVALID', 'indexedDB.databases() did not return an array');
  return dbs;
}

function openExistingOnly(indexedDB) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (code, message) => {
      if (settled) return;
      settled = true;
      reject(Object.assign(new Error(message), { code }));
    };
    let request;
    try { request = indexedDB.open(DB_NAME); }
    catch (error) { fail('BLOCK_DATABASE_OPEN_DENIED', `opening existing DB failed: ${error?.message || error}`); return; }
    request.onupgradeneeded = () => {
      // A database disappearing between databases() and open() would otherwise
      // make open() create it. Abort that upgrade immediately and fail closed.
      try { request.transaction?.abort(); } catch { /* still fail closed below */ }
      fail('BLOCK_DATABASE_UPGRADE', 'database upgrade/create attempted; aborted');
    };
    request.onerror = () => fail('BLOCK_DATABASE_OPEN_DENIED', `opening existing DB failed: ${request.error?.message || request.error || 'unknown error'}`);
    request.onblocked = () => fail('BLOCK_DATABASE_OPEN_BLOCKED', 'opening the existing database was blocked');
    request.onsuccess = () => {
      if (settled) { try { request.result?.close(); } catch {} return; }
      const db = request.result;
      try {
        if (!db?.objectStoreNames?.contains(STORE_NAME)) {
          db?.close?.();
          fail('BLOCK_STORE_MISSING', `existing ${DB_NAME} database has no ${STORE_NAME} store`);
          return;
        }
      } catch (error) {
        db?.close?.();
        fail('BLOCK_STORE_INSPECTION_DENIED', `could not inspect existing object stores: ${error?.message || error}`);
        return;
      }
      settled = true;
      resolve(db);
    };
  });
}

function getAllKeysReadonly(db) {
  return new Promise((resolve, reject) => {
    let tx;
    let request;
    let keys;
    let requestDone = false;
    let settled = false;
    const fail = (code, message) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch {}
      reject(Object.assign(new Error(message), { code }));
    };
    try {
      tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      request = store.getAllKeys();
      request.onsuccess = () => {
        try {
          if (!Array.isArray(request.result)) return fail('BLOCK_KEY_READ_INVALID', 'getAllKeys() returned a non-array result');
          keys = request.result.map(key => String(key));
          requestDone = true;
        } catch (error) { fail('BLOCK_KEY_READ_DENIED', `could not read key list: ${error?.message || error}`); }
      };
      request.onerror = () => fail('BLOCK_KEY_READ_DENIED', `getAllKeys() failed: ${request.error?.message || request.error || 'unknown error'}`);
      tx.oncomplete = () => {
        if (settled) return;
        if (!requestDone) return fail('BLOCK_KEY_READ_INCOMPLETE', 'readonly key request completed without a result');
        settled = true;
        try { db.close(); } catch {}
        resolve(keys);
      };
      tx.onerror = () => fail('BLOCK_READ_TRANSACTION_FAILED', `readonly transaction failed: ${tx.error?.message || tx.error || 'unknown error'}`);
      tx.onabort = () => fail('BLOCK_READ_TRANSACTION_ABORTED', `readonly transaction aborted: ${tx.error?.message || tx.error || 'unknown error'}`);
    } catch (error) {
      fail('BLOCK_READ_TRANSACTION_FAILED', `could not start readonly key transaction: ${error?.message || error}`);
    }
  });
}

function localStorageKeys(storage) {
  if (!storage) block('BLOCK_LOCALSTORAGE_UNAVAILABLE', 'localStorage is unavailable');
  const keys = [];
  try {
    const count = storage.length;
    if (!Number.isInteger(count) || count < 0) block('BLOCK_LOCALSTORAGE_INVALID', 'localStorage.length is invalid');
    for (let i = 0; i < count; i++) {
      const key = storage.key(i);
      if (key !== null) keys.push(String(key));
    }
  } catch (error) {
    if (error?.code?.startsWith?.('BLOCK_')) throw error;
    block('BLOCK_LOCALSTORAGE_DENIED', `localStorage key enumeration failed: ${error?.message || error}`);
  }
  return keys;
}

/**
 * One-shot, read-only save-slot key inventory scoped to an approved loopback
 * origin. Calls databases() before any open; absent DB is treated as empty and
 * is never opened. Existing DB uses only a readonly getAllKeys transaction.
 */
async function inventorySlotKeys({ indexedDB, localStorage, location, approvedOrigin }) {
  verifyOrigin(location, approvedOrigin);
  const databases = await listDatabaseNames(indexedDB);
  const exists = databases.some(db => db && db.name === DB_NAME);
  const slots = new Set();
  let indexedDbKeys = [];
  if (exists) {
    const db = await openExistingOnly(indexedDB);
    indexedDbKeys = await getAllKeysReadonly(db);
    addSlots(slots, indexedDbKeys);
  }
  const legacyKeys = localStorageKeys(localStorage);
  addSlots(slots, legacyKeys);
  return Object.freeze({
    origin: approvedOrigin,
    complete: true,
    valuesRead: false,
    indexedDB: Object.freeze({
      status: exists ? 'complete' : 'absent',
      enumeratedDatabases: true,
      dbName: exists ? DB_NAME : null,
      storeName: exists ? STORE_NAME : null,
      transactionMode: exists ? 'readonly' : null,
      getAllKeysComplete: exists,
      upgradeSeen: false,
      keys: Object.freeze(indexedDbKeys.slice()),
    }),
    localStorage: Object.freeze({ status: 'complete', keys: Object.freeze(legacyKeys.slice()) }),
    slotIds: Object.freeze([...slots].sort()),
  });
}

module.exports = { DB_NAME, STORE_NAME, SAVE_PREFIX, inventorySlotKeys };
