/** Small, dependency-free guards for reading data we do not trust. */

export const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/** Returns `value` when it is one of `allowed`, otherwise `fallback`. */
export const oneOf = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

/** Returns a whole number within the range, or `fallback` when it is not a usable number. */
export function toInteger(value, { min = 0, max = Number.MAX_SAFE_INTEGER, fallback = min } = {}) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

/** Returns a normalised ISO timestamp, or `fallback`. */
export function toTimestamp(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const time = Date.parse(value);
  return Number.isNaN(time) ? fallback : new Date(time).toISOString();
}

/** Trims, strips control characters, collapses spaces and limits length by visible characters. */
export function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[\p{Cc}\p{Cf}]/gu, (char) => (char === '\u200d' ? char : ' '));
  return Array.from(cleaned.replace(/\s+/g, ' ').trim()).slice(0, maxLength).join('').trim();
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDayKey = (value) =>
  typeof value === 'string' && DAY.test(value) && !Number.isNaN(Date.parse(value));
