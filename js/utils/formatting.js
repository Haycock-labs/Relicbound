/** Text formatting for display. */

export const formatNumber = (number) => String(number).padStart(3, '0');

export const clampPercent = (value, max) =>
  (max > 0 ? Math.round(Math.min(1, Math.max(0, value / max)) * 100) : 0);

export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Local calendar day, such as 2026-12-28. Not UTC, so a "day" matches the player's own. */
export function dayKey(date = new Date()) {
  const pad = (part) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
