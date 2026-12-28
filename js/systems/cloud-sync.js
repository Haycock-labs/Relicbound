/**
 * The seam for cloud saves. Nothing here talks to a network: Relicbound has no account system
 * yet, and the interface says so wherever sync is mentioned.
 *
 * A Supabase version will implement the same four members. docs/ARCHITECTURE.md has the
 * suggested table, access rules and call order.
 *
 * @typedef {object} CloudSync
 * @property {'not-connected'|'signed-out'|'ready'} status
 * @property {string|null} playerId        the signed-in user, never taken from the save file
 * @property {() => Promise<object|null>} pull   newest remote save, passed through inspectSave by the caller
 * @property {(save: object, baseRevision: number) => Promise<{revision: number}>} push
 *           must reject when the remote revision is not `baseRevision`
 */

/** @returns {CloudSync} */
export function createCloudSync() {
  const unavailable = async () => { throw new Error('Cloud sync is not connected'); };
  return Object.freeze({ status: 'not-connected', playerId: null, pull: unavailable, push: unavailable });
}

/**
 * Decides what to do when a device and the cloud both hold a save.
 * `baseRevision` is the revision both sides last agreed on.
 * @returns {'in-sync'|'push'|'pull'|'conflict'} on 'conflict', ask the player. Never merge silently.
 */
export function compareSaves(local, remote, baseRevision) {
  if (!remote) return 'push';
  if (local.profile.id !== remote.profile.id) return 'conflict';
  const localChanged = local.revision !== baseRevision;
  const remoteChanged = remote.revision !== baseRevision;
  if (localChanged && remoteChanged) return 'conflict';
  if (localChanged) return 'push';
  return remoteChanged ? 'pull' : 'in-sync';
}
