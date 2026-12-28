/**
 * SaveRepository: the only module that reads or writes the save document.
 *
 * Three slots are kept:
 *   current   the latest save
 *   backup    the save before it, used when `current` is damaged
 *   rejected  the last document that failed validation, kept so nothing is silently destroyed
 */
import { createSave, inspectSave } from './save/schema.js';
import { LocalStorageAdapter, openBestAdapter } from './save/adapters.js';

export class SaveRepository {
  constructor(adapter, { now = () => new Date() } = {}) {
    this.adapter = adapter;
    this.now = now;
    this.readOnly = false;
    this.lastWritten = null;
    this.queue = Promise.resolve();
  }

  static async open() {
    return new SaveRepository(await openBestAdapter());
  }

  get kind() { return this.adapter.kind; }

  /**
   * Never throws. `outcome` says what happened:
   * new | loaded | repaired | recovered (from backup) | reset (nothing usable) | newer | unreadable
   */
  async load() {
    const fresh = (outcome, issues = []) => ({ outcome, issues, save: createSave(this.now()) });
    let current;
    let backup;
    try {
      current = await this.adapter.get('current') ?? await this.adoptFallback();
      backup = await this.adapter.get('backup');
    } catch (error) {
      this.readOnly = true;
      return fresh('unreadable', [error.message]);
    }

    if (current === undefined && backup === undefined) return fresh('new');

    const result = inspectSave(current, this.now());
    if (result.status === 'newer') {
      this.readOnly = true;
      return fresh('newer', result.issues);
    }
    if (result.save) {
      this.lastWritten = result.save;
      return { outcome: result.status === 'ok' ? 'loaded' : 'repaired', issues: result.issues, save: result.save };
    }

    await this.adapter.put({ rejected: current ?? null }).catch(() => {});
    const restored = inspectSave(backup, this.now());
    if (restored.save) {
      this.lastWritten = restored.save;
      return { outcome: 'recovered', issues: result.issues, save: restored.save };
    }
    return fresh('reset', result.issues);
  }

  /** If an earlier visit had to fall back to localStorage, bring that save into IndexedDB. */
  async adoptFallback() {
    if (this.adapter.kind !== 'indexeddb') return undefined;
    try { return await new LocalStorageAdapter().get('current'); } catch { return undefined; }
  }

  /** Writes are queued, so a slow write can never land on top of a later one. */
  save(save) {
    const snapshot = structuredClone(save);
    const write = this.queue.then(async () => {
      if (this.readOnly) throw new Error('This save is read-only');
      await this.adapter.put({ current: snapshot, backup: this.lastWritten ?? snapshot });
      this.lastWritten = snapshot;
    });
    this.queue = write.catch(() => {});
    return write;
  }

  /** Permanently erases every slot on this device. */
  erase() {
    const wipe = this.queue.then(async () => {
      await this.adapter.clear();
      try { await new LocalStorageAdapter().clear(); } catch { /* no localStorage to clear */ }
      this.lastWritten = null;
      this.readOnly = false;
    });
    this.queue = wipe.catch(() => {});
    return wipe;
  }
}

const MAX_IMPORT_LENGTH = 2_000_000;

/** Reads a save file the player chose. Returns the same shape as `inspectSave`. */
export function parseSaveFile(text) {
  if (text.length > MAX_IMPORT_LENGTH) return { status: 'invalid', save: null, issues: ['The file is too large.'] };
  try {
    return inspectSave(JSON.parse(text));
  } catch {
    return { status: 'invalid', save: null, issues: ['The file is not valid JSON.'] };
  }
}
