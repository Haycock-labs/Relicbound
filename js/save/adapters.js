/**
 * Storage adapters. Each one offers the same three calls:
 *   get(key) -> value or undefined, put(entries) -> all or nothing, clear()
 */
import { APP_ID } from '../config.js';

const STORE = 'saves';
const OPEN_TIMEOUT_MS = 4000;

const asPromise = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

export class IndexedDbAdapter {
  static kind = 'indexeddb';

  static open(factory = globalThis.indexedDB) {
    return new Promise((resolve, reject) => {
      if (!factory) { reject(new Error('IndexedDB is not available')); return; }
      // Some browsers leave the request hanging instead of failing it.
      const timer = setTimeout(() => reject(new Error('IndexedDB did not open in time')), OPEN_TIMEOUT_MS);
      const request = factory.open(APP_ID, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => { clearTimeout(timer); resolve(new IndexedDbAdapter(request.result, factory)); };
      request.onerror = () => { clearTimeout(timer); reject(request.error); };
    });
  }

  constructor(db, factory) {
    this.kind = IndexedDbAdapter.kind;
    this.factory = factory;
    this.attach(db);
  }

  attach(db) {
    this.db = db;
    db.onversionchange = () => db.close();
  }

  /** iOS can drop the connection while the app is in the background, so reopen once and retry. */
  async store(mode) {
    try {
      return this.db.transaction(STORE, mode).objectStore(STORE);
    } catch (error) {
      if (error.name !== 'InvalidStateError') throw error;
      this.attach((await IndexedDbAdapter.open(this.factory)).db);
      return this.db.transaction(STORE, mode).objectStore(STORE);
    }
  }

  async get(key) {
    return asPromise((await this.store('readonly')).get(key));
  }

  async write(change) {
    const store = await this.store('readwrite');
    return new Promise((resolve, reject) => {
      store.transaction.oncomplete = () => resolve();
      store.transaction.onabort = () => reject(store.transaction.error ?? new Error('The save was aborted'));
      change(store);
    });
  }

  put(entries) {
    return this.write((store) => Object.entries(entries).forEach(([key, value]) => store.put(value, key)));
  }

  clear() {
    return this.write((store) => store.clear());
  }
}

export class LocalStorageAdapter {
  constructor(storage = globalThis.localStorage) {
    this.kind = 'localstorage';
    this.storage = storage;
    const probe = `${APP_ID}:probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
  }

  async get(key) {
    const text = this.storage.getItem(`${APP_ID}:${key}`);
    if (text === null) return undefined;
    try { return JSON.parse(text); } catch { return text; } // Damaged text is left for validation to reject.
  }

  async put(entries) {
    for (const [key, value] of Object.entries(entries)) this.storage.setItem(`${APP_ID}:${key}`, JSON.stringify(value));
  }

  async clear() {
    for (const key of Object.keys(this.storage)) if (key.startsWith(`${APP_ID}:`)) this.storage.removeItem(key);
  }
}

export class MemoryAdapter {
  constructor(entries = {}) {
    this.kind = 'memory';
    this.entries = new Map(Object.entries(entries));
  }

  async get(key) { return structuredClone(this.entries.get(key)); }
  async put(entries) { for (const [key, value] of Object.entries(entries)) this.entries.set(key, structuredClone(value)); }
  async clear() { this.entries.clear(); }
}

/** Best storage this browser allows, in order: IndexedDB, localStorage, memory for this visit only. */
export async function openBestAdapter() {
  try { return await IndexedDbAdapter.open(); } catch (error) { console.info('Relicbound: IndexedDB unavailable.', error.message); }
  try { return new LocalStorageAdapter(); } catch { return new MemoryAdapter(); }
}
