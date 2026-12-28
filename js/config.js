/** Build-wide constants. Never put secrets in this file: everything here is public. */
export const APP_ID = 'relicbound';
export const APP_VERSION = '0.1.0';

/**
 * Cloud sync is not connected. A later milestone can set this to
 * `{ url, publishableKey }` and supply a Supabase implementation of CloudSync
 * (see js/systems/cloud-sync.js and docs/ARCHITECTURE.md).
 */
export const CLOUD_CONFIG = null;
