/**
 * The save document: its shape, its defaults and the rules for accepting one from disk.
 * Everything here is pure, so it runs the same in the browser, in tests and, later, on a server.
 */
import { APP_ID } from '../config.js';
import { isCreatureId, isStarterId } from '../data/creatures.js';
import { isLookId, LOOKS } from '../data/looks.js';
import { isOpponentId } from '../data/opponents.js';
import { cleanText, isDayKey, isPlainObject, oneOf, toInteger, toTimestamp } from '../utils/validation.js';
import { migrate } from './migrations.js';

export const SAVE_VERSION = 6;
export const MAX_NAME_LENGTH = 20;
export const MAX_BOND = 100;
const MAX_OWNED = 5000;
const MAX_DECK = 8;

export const SETTING_OPTIONS = Object.freeze({
  motion: ['system', 'reduced', 'full'],
  textSize: ['standard', 'large'],
  ambience: ['on', 'off'],
  codexPreview: ['off', 'on'],
  battleSpeed: ['normal', 'fast'],
});

export function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // randomUUID needs HTTPS. This keeps local-network testing over plain HTTP working.
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const defaultSettings = () =>
  Object.fromEntries(Object.entries(SETTING_OPTIONS).map(([key, options]) => [key, options[0]]));

export function createSave(now = new Date()) {
  const timestamp = now.toISOString();
  return {
    app: APP_ID,
    version: SAVE_VERSION,
    revision: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
    profile: { id: createId(), name: '' },
    starter: null,
    collection: { discovered: {}, owned: [], companionId: null, favourites: [], cards: {} },
    progression: { xp: 0, eveningsShared: 0, lastEvening: null },
    battles: { deck: [], fought: 0, won: 0, beaten: {} },
    settings: defaultSettings(),
  };
}

export function createOwnedCreature(creatureId, origin, now = new Date()) {
  return { id: createId(), creatureId, bond: 0, origin, obtainedAt: now.toISOString() };
}

/**
 * Rebuilds a save field by field from untrusted data. Unknown fields are dropped, bad values
 * fall back to defaults, and links between sections are repaired.
 */
export function sanitiseSave(input, now = new Date()) {
  const issues = [];
  const note = (path, bad) => { if (bad) issues.push(path); };
  const section = (key) => {
    note(key, !isPlainObject(input[key]));
    return isPlainObject(input[key]) ? input[key] : {};
  };
  const save = createSave(now);

  save.revision = toInteger(input.revision);
  note('revision', save.revision !== input.revision);
  save.createdAt = toTimestamp(input.createdAt, save.createdAt);
  save.updatedAt = toTimestamp(input.updatedAt, save.updatedAt);

  const profile = section('profile');
  if (typeof profile.id === 'string' && /^[\w-]{8,64}$/.test(profile.id)) save.profile.id = profile.id;
  else note('profile.id', true);
  save.profile.name = cleanText(profile.name, MAX_NAME_LENGTH);
  note('profile.name', save.profile.name !== profile.name);

  const collection = section('collection');
  const discovered = isPlainObject(collection.discovered) ? collection.discovered : {};
  note('collection.discovered', discovered !== collection.discovered);
  for (const [id, seenAt] of Object.entries(discovered)) {
    if (isCreatureId(id)) save.collection.discovered[id] = toTimestamp(seenAt, save.createdAt);
    else note(`collection.discovered.${id}`, true);
  }

  const favourites = Array.isArray(collection.favourites) ? collection.favourites : [];
  save.collection.favourites = [...new Set(favourites)].filter((id) => isCreatureId(id));
  note('collection.favourites', favourites !== collection.favourites || save.collection.favourites.length !== favourites.length);

  const cards = isPlainObject(collection.cards) ? collection.cards : {};
  note('collection.cards', cards !== collection.cards);
  for (const [id, card] of Object.entries(cards)) {
    if (!isCreatureId(id) || !isPlainObject(card)) { note(`collection.cards.${id}`, true); continue; }
    const clean = { points: toInteger(card.points), look: isLookId(card.look) ? card.look : LOOKS[0].id };
    save.collection.cards[id] = clean;
    note(`collection.cards.${id}`, clean.points !== card.points || clean.look !== card.look);
  }

  const owned = Array.isArray(collection.owned) ? collection.owned : [];
  note('collection.owned', owned !== collection.owned || owned.length > MAX_OWNED);
  const usedIds = new Set();
  owned.slice(0, MAX_OWNED).forEach((entry, index) => {
    if (!isPlainObject(entry) || !isCreatureId(entry.creatureId)
      || typeof entry.id !== 'string' || !entry.id || entry.id.length > 64 || usedIds.has(entry.id)) {
      note(`collection.owned[${index}]`, true);
      return;
    }
    usedIds.add(entry.id);
    save.collection.owned.push({
      id: entry.id,
      creatureId: entry.creatureId,
      bond: toInteger(entry.bond, { max: MAX_BOND }),
      origin: cleanText(entry.origin, 32) || 'unknown',
      obtainedAt: toTimestamp(entry.obtainedAt, save.createdAt),
    });
  });

  const starter = input.starter;
  if (isPlainObject(starter) && isStarterId(starter.creatureId)) {
    save.starter = { creatureId: starter.creatureId, chosenAt: toTimestamp(starter.chosenAt, save.createdAt) };
  } else {
    note('starter', starter !== null);
    const bonded = save.collection.owned.find((entry) => entry.origin === 'starter' && isStarterId(entry.creatureId));
    if (bonded) {
      note('starter', true);
      save.starter = { creatureId: bonded.creatureId, chosenAt: bonded.obtainedAt };
    }
  }
  if (save.starter && !save.collection.owned.some((entry) => entry.origin === 'starter')) {
    note('collection.owned.starter', true);
    save.collection.owned.unshift(createOwnedCreature(save.starter.creatureId, 'starter', new Date(save.starter.chosenAt)));
  }
  for (const entry of save.collection.owned) save.collection.discovered[entry.creatureId] ??= entry.obtainedAt;
  const companion = save.collection.owned.find((entry) => entry.id === collection.companionId);
  save.collection.companionId = (companion ?? save.collection.owned[0])?.id ?? null;
  note('collection.companionId', save.collection.companionId !== collection.companionId);

  const progression = section('progression');
  save.progression.xp = toInteger(progression.xp);
  save.progression.eveningsShared = toInteger(progression.eveningsShared);
  save.progression.lastEvening = isDayKey(progression.lastEvening) ? progression.lastEvening : null;
  note('progression', save.progression.xp !== progression.xp
    || save.progression.eveningsShared !== progression.eveningsShared
    || save.progression.lastEvening !== progression.lastEvening);

  const battles = section('battles');
  const deck = Array.isArray(battles.deck) ? battles.deck : [];
  save.battles.deck = [...new Set(deck)].filter((id) => isCreatureId(id)).slice(0, MAX_DECK);
  save.battles.fought = toInteger(battles.fought);
  save.battles.won = toInteger(battles.won, { max: save.battles.fought });
  const beaten = isPlainObject(battles.beaten) ? battles.beaten : {};
  for (const [id, wonAt] of Object.entries(beaten)) if (isOpponentId(id)) save.battles.beaten[id] = toTimestamp(wonAt, save.createdAt);
  note('battles', deck !== battles.deck || deck.length !== save.battles.deck.length || beaten !== battles.beaten
    || Object.keys(beaten).length !== Object.keys(save.battles.beaten).length
    || save.battles.fought !== battles.fought || save.battles.won !== battles.won);

  const settings = section('settings');
  for (const [key, options] of Object.entries(SETTING_OPTIONS)) {
    save.settings[key] = oneOf(settings[key], options, options[0]);
    note(`settings.${key}`, save.settings[key] !== settings[key]);
  }
  return { save, issues };
}

/**
 * Decides what to do with a document found in storage or an imported file.
 * status: 'ok' | 'repaired' | 'newer' (made by a later version, leave it alone) | 'invalid'
 */
export function inspectSave(input, now = new Date()) {
  const invalid = (reason) => ({ status: 'invalid', save: null, issues: [reason] });
  if (!isPlainObject(input) || input.app !== APP_ID) return invalid('This is not a Relicbound save.');
  if (!Number.isInteger(input.version) || input.version < 1) return invalid('The save has no usable version.');
  if (input.version > SAVE_VERSION) return { status: 'newer', save: null, issues: [`version ${input.version}`] };
  // Nothing recognisable inside: treat it as damaged rather than quietly returning an empty game.
  if (!isPlainObject(input.collection) && !isPlainObject(input.profile)) return invalid('The save has no player data.');
  try {
    const { save, issues } = sanitiseSave(migrate(input, SAVE_VERSION), now);
    return { status: issues.length ? 'repaired' : 'ok', save, issues };
  } catch (error) {
    return invalid(`The save could not be read: ${error.message}`);
  }
}
