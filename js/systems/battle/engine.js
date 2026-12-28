/**
 * The card battle engine. docs/BATTLE_SYSTEM.md has the rules.
 *
 * It never touches the page or the clock. Shuffling comes from a seed, so the same seed and the same
 * actions always give the same battle. It can be tested, replayed and later checked by a server.
 *
 * act(battle, action) returns { battle, events } and never changes the battle passed in. Actions:
 *   { type: 'play', cardId, targetId }     play a card from the hand. Only some charms need a target
 *   { type: 'special', cardId, targetId }  use a creature's special move, which tires it
 *   { type: 'attack', attackerIds }        once a turn. The other side then answers with a block
 *   { type: 'block', blocks }              { attackerId: blockerId }, from the side under attack
 *   { type: 'end' }                        end the turn
 */
import { getAbility } from '../../data/abilities.js';
import { getCharm } from '../../data/charms.js';
import { getCreature } from '../../data/creatures.js';
import { attackPower, damageDealt, isAttack } from '../battle-rules.js';

export const PLAYER = 0;
export const OPPONENT = 1;
export const KEEPER_HEALTH = 25;
/** A Keeper takes hits as a creature with this defence would. */
export const KEEPER_DEFENCE = 6;
export const TABLE_SIZE = 5;
export const HAND_LIMIT = 8;
export const OPENING_HAND = 5;
export const FIRST_ENERGY = 3;
export const MAX_ENERGY = 8;
/** Lost at the start of each turn once the deck has run out, so every battle ends. */
export const EMPTY_DECK_LOSS = 2;
/** Extra energy the Veil gives a Keeper next turn for each creature they lose, up to a limit. */
export const VEIL_GIFT = 1;
export const VEIL_GIFT_LIMIT = 2;
/** Creatures this fast can attack on the turn they arrive. */
export const SWIFT_SPEED = 8;

const attributesOf = ({ id }) => getCreature(id).attributes;
/** A creature's full health, from its attributes. */
export const fullHealth = (card) => attributesOf(card).health;
export const isSwift = (creature) => creature.attributes.speed >= SWIFT_SPEED;
export const basicOf = ({ id }) => getAbility(getCreature(id).abilities[0]);
export const specialOf = ({ id }) => getAbility(getCreature(id).abilities[1]);

/** What a creature costs to play, from what it brings to the table. */
export function creatureCost(creature) {
  const { attack, defence, health } = creature.attributes;
  const [basic, special] = creature.abilities.map(getAbility);
  const reachesMany = ['area', 'enemies'].includes(special.target);
  const strength = 0.7 * health + attack + defence / 2 + 2 * attackPower(basic) + (isSwift(creature) ? 1 : 0) + (reachesMany ? 2 : 0);
  return Math.min(6, Math.max(1, Math.round((strength - 10.5) / 2.7)));
}
export const costOf = (card) => (card.kind === 'charm' ? getCharm(card.id).cost : creatureCost(getCreature(card.id)));

const copyCard = (card) => (card.statuses ? { ...card, statuses: { ...card.statuses } } : card);
const copyBattle = (battle) => ({
  ...battle,
  attackerIds: [...battle.attackerIds],
  keepers: battle.keepers.map((keeper) => ({ ...keeper, deck: [...keeper.deck], hand: [...keeper.hand], table: keeper.table.map(copyCard) })),
});

export const findOnTable = (battle, cardId) => battle.keepers.flatMap(({ table }) => table).find((card) => card.cardId === cardId) ?? null;
const has = (card, status) => card.statuses[status] > 0;

/* Setting up. */

function shuffle(cards, seed) {
  let state = seed | 0;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * @param {{ decks: { kind: string, id: string }[][], seed: number, first?: number }} options
 *   the player's cards, then the opponent's
 */
export function createBattle({ decks, seed, first = PLAYER }) {
  const known = (card) => (card.kind === 'charm' ? getCharm(card.id) : getCreature(card.id));
  if (!decks.every((deck) => deck.length > OPENING_HAND && deck.every(known))) throw new Error('A deck is too small or holds an unknown card');
  const keepers = decks.map((deck, side) => {
    const cards = shuffle(deck.map((card, index) => ({ kind: card.kind, id: card.id, cardId: `${side}-${index}`, side })), seed * 2 + side);
    // Whoever goes second starts with two more cards.
    const size = OPENING_HAND + (side === first ? 0 : 2);
    return { health: KEEPER_HEALTH, energy: 0, energyLimit: FIRST_ENERGY - 1, hand: cards.slice(0, size), deck: cards.slice(size), table: [], lost: 0 };
  });
  const battle = { keepers, turn: 0, active: 1 - first, phase: 'main', attacked: false, attackerIds: [], over: false, winner: null };
  const events = [];
  startTurn(battle, events);
  return { battle, events };
}

/* Changes, always made to a copy. Each event carries what a screen needs to show it. */

function checkOver(battle, events) {
  if (battle.over) return true;
  const down = [PLAYER, OPPONENT].filter((side) => battle.keepers[side].health <= 0);
  if (!down.length) return false;
  Object.assign(battle, { over: true, winner: down.length === 2 ? null : 1 - down[0], phase: 'over' });
  events.push({ type: 'over', winner: battle.winner });
  return true;
}

function draw(battle, events, side) {
  const keeper = battle.keepers[side];
  const card = keeper.deck.shift();
  if (!card) {
    wound(battle, events, side, EMPTY_DECK_LOSS, 'empty');
  } else if (keeper.hand.length >= HAND_LIMIT) {
    events.push({ type: 'discard', side, card });
  } else {
    keeper.hand.push(card);
    events.push({ type: 'draw', side, card });
  }
}

function wound(battle, events, side, amount, cause) {
  const keeper = battle.keepers[side];
  keeper.health = Math.max(0, keeper.health - amount);
  events.push({ type: 'wound', side, amount, cause, health: keeper.health });
}

function hurt(battle, events, card, amount, { cause = 'hit', by = null } = {}) {
  const blocked = cause === 'burn' ? 0 : Math.min(card.shield, amount);
  card.shield -= blocked;
  card.health = Math.max(0, card.health - (amount - blocked));
  events.push({ type: 'hurt', cardId: card.cardId, by, amount: amount - blocked, blocked, cause, after: copyCard(card) });
}

/** Clears away every creature with no health left. Called once all of an action's damage is done. */
function clearFallen(battle, events) {
  for (const keeper of battle.keepers) {
    for (const card of keeper.table.filter(({ health }) => health <= 0)) {
      keeper.lost += 1;
      events.push({ type: 'fall', cardId: card.cardId, after: copyCard(card) });
    }
    keeper.table = keeper.table.filter(({ health }) => health > 0);
  }
}

function startTurn(battle, events) {
  battle.turn += 1;
  Object.assign(battle, { active: 1 - battle.active, phase: 'main', attacked: false, attackerIds: [] });
  const side = battle.active;
  const keeper = battle.keepers[side];
  keeper.energyLimit = Math.min(MAX_ENERGY, keeper.energyLimit + 1);
  const gift = Math.min(VEIL_GIFT_LIMIT, keeper.lost * VEIL_GIFT);
  keeper.energy = keeper.energyLimit + gift;
  keeper.lost = 0;
  events.push({ type: 'turn', side, turn: battle.turn, gift });
  for (const card of keeper.table) {
    Object.assign(card, { tired: false, fresh: false });
    if (has(card, 'burning')) hurt(battle, events, card, 1, { cause: 'burn' });
  }
  clearFallen(battle, events);
  if (battle.turn > 1) draw(battle, events, side);
  checkOver(battle, events);
}

function heal(events, card, power) {
  const amount = Math.min(power, fullHealth(card) - card.health);
  if (amount <= 0) return;
  card.health += amount;
  events.push({ type: 'heal', cardId: card.cardId, amount, after: copyCard(card) });
}

function shield(events, card, power) {
  if (power <= card.shield) return;
  card.shield = power;
  events.push({ type: 'shield', cardId: card.cardId, amount: power, after: copyCard(card) });
}

/* What is allowed. */

/** Damage one creature's move does to another, or to a Keeper when `target` is null, before any shield. */
export const hitFor = (user, target, ability = basicOf(user)) => damageDealt({
  power: attackPower(ability), attack: attributesOf(user).attack, defence: target ? attributesOf(target).defence : KEEPER_DEFENCE, dazzled: has(user, 'dazzled'),
});

export const canAttack = (battle, card) => battle.phase === 'main' && !battle.attacked && card.side === battle.active && !card.tired
  && !has(card, 'rooted') && (!card.fresh || isSwift(getCreature(card.id)));
export const canBlock = (card) => !card.tired && !has(card, 'slowed');

const inMain = (battle) => !battle.over && battle.phase === 'main';
const canBeHealed = (card, power) => power > 0 && card.health < fullHealth(card);

/** Creatures a card or special can be aimed at. Those that need no choice list what they would reach. */
export function targetsFor(battle, card) {
  const mine = battle.keepers[card.side].table;
  const theirs = battle.keepers[1 - card.side].table;
  if (card.kind === 'charm') {
    const { target, effects } = getCharm(card.id);
    if (target === 'foe' || target === 'foes') return theirs;
    if (target === 'friend' || target === 'friends') {
      return mine.filter((friend) => (effects.ready ? friend.tired || (friend.fresh && !isSwift(getCreature(friend.id)))
        : canBeHealed(friend, effects.heal ?? 0) || (effects.shield ?? 0) > friend.shield));
    }
    return [];
  }
  const ability = specialOf(card);
  if (isAttack(ability)) return theirs;
  const power = (type) => ability.effects.find((effect) => effect.type === type)?.power ?? 0;
  const useful = mine.filter((friend) => canBeHealed(friend, power('heal')) || power('shield') > friend.shield);
  return ability.target === 'self' ? useful.filter(({ cardId }) => cardId === card.cardId) : useful;
}

const CHOOSES = { charm: ['foe', 'friend'], creature: ['enemy', 'ally', 'area'] };
/** Whether the player must pick a target for this charm or special. */
export const needsTarget = (card) => CHOOSES[card.kind].includes(card.kind === 'charm' ? getCharm(card.id).target : specialOf(card).target);

/** Why a card in the hand cannot be played now, or null. */
export function playBlocked(battle, card) {
  const keeper = battle.keepers[card.side];
  if (!inMain(battle) || battle.active !== card.side) return 'turn';
  if (costOf(card) > keeper.energy) return 'energy';
  if (card.kind === 'creature') return keeper.table.length >= TABLE_SIZE ? 'full' : null;
  return ['self', 'keeper'].includes(getCharm(card.id).target) || targetsFor(battle, card).length ? null : 'target';
}

/** Why a creature on the table cannot use its special move now, or null. */
export function specialBlocked(battle, card) {
  if (!inMain(battle) || battle.active !== card.side) return 'turn';
  if (card.tired) return 'tired';
  if (card.fresh && !isSwift(getCreature(card.id))) return 'fresh';
  if (has(card, 'silenced')) return 'silenced';
  if (specialOf(card).energy > battle.keepers[card.side].energy) return 'energy';
  return targetsFor(battle, card).length ? null : 'target';
}

/** Everyone a move reaches. An area is the chosen creature and those on either side of it. */
function reached(battle, side, kind, targetId) {
  const rows = { friends: battle.keepers[side].table, foes: battle.keepers[1 - side].table };
  if (['foes', 'enemies'].includes(kind)) return [...rows.foes];
  if (['friends', 'allies'].includes(kind)) return [...rows.friends];
  const row = ['foe', 'enemy', 'area'].includes(kind) ? rows.foes : rows.friends;
  const index = row.findIndex(({ cardId }) => cardId === targetId);
  return kind === 'area' ? row.slice(Math.max(0, index - 1), index + 2) : row.slice(index, index + 1);
}

/* Carrying things out. */

function playCard(battle, events, card, targetId) {
  const side = card.side;
  const keeper = battle.keepers[side];
  keeper.hand = keeper.hand.filter(({ cardId }) => cardId !== card.cardId);
  keeper.energy -= costOf(card);
  if (card.kind === 'creature') {
    const arrived = { ...card, health: fullHealth(card), shield: 0, statuses: {}, tired: false, fresh: true };
    keeper.table.push(arrived);
    events.push({ type: 'arrive', side, cardId: card.cardId, after: copyCard(arrived) });
    return;
  }
  const { target, effects } = getCharm(card.id);
  const hit = ['self', 'keeper'].includes(target) ? [] : reached(battle, side, target, targetId);
  events.push({ type: 'charm', side, card, targetIds: hit.map(({ cardId }) => cardId) });
  for (const other of hit) {
    if (effects.damage) hurt(battle, events, other, effects.damage);
    if (effects.heal) heal(events, other, effects.heal);
    if (effects.shield) shield(events, other, effects.shield);
    if (effects.ready) {
      Object.assign(other, { tired: false, fresh: false });
      events.push({ type: 'ready', cardId: other.cardId, after: copyCard(other) });
    }
  }
  if (effects.wound) wound(battle, events, 1 - side, effects.wound, 'charm');
  for (let i = 0; i < (effects.draw ?? 0); i += 1) draw(battle, events, side);
}

function useSpecial(battle, events, user, targetId) {
  const ability = specialOf(user);
  battle.keepers[user.side].energy -= ability.energy;
  user.tired = true;
  const hit = reached(battle, user.side, ability.target, ability.target === 'self' ? user.cardId : targetId);
  events.push({ type: 'special', cardId: user.cardId, abilityId: ability.id, targetIds: hit.map(({ cardId }) => cardId), after: copyCard(user) });
  for (const effect of ability.effects) {
    // An attack that also heals gives the health to its user.
    const targets = isAttack(ability) && effect.type === 'heal' ? [user] : hit.filter(({ health }) => health > 0);
    for (const target of targets) {
      if (effect.type === 'damage') hurt(battle, events, target, hitFor(user, target, ability), { by: user.cardId });
      else if (effect.type === 'heal') heal(events, target, effect.power);
      else if (effect.type === 'shield') shield(events, target, effect.power);
      else if (effect.type === 'push' && !target.tired) {
        target.tired = true;
        events.push({ type: 'tire', cardId: target.cardId, after: copyCard(target) });
      } else if (effect.type === 'status') {
        target.statuses[effect.status] = Math.max(target.statuses[effect.status] ?? 0, effect.turns);
        events.push({ type: 'status', cardId: target.cardId, status: effect.status, after: copyCard(target) });
      }
    }
  }
}

/** Blocked creatures hit each other at the same moment. The rest hit the Keeper. */
function resolveAttack(battle, events, blocks) {
  for (const attackerId of battle.attackerIds) {
    const attacker = findOnTable(battle, attackerId);
    const blocker = blocks[attackerId] ? findOnTable(battle, blocks[attackerId]) : null;
    events.push({ type: 'clash', cardId: attackerId, blockerId: blocker?.cardId ?? null, blocker: blocker && copyCard(blocker), after: copyCard(attacker) });
    if (blocker) {
      const [given, taken] = [hitFor(attacker, blocker), hitFor(blocker, attacker)];
      hurt(battle, events, blocker, given, { by: attackerId });
      hurt(battle, events, attacker, taken, { by: blocker.cardId });
    } else wound(battle, events, 1 - battle.active, hitFor(attacker, null), 'attack');
  }
  Object.assign(battle, { phase: 'main', attackerIds: [] });
}

const unique = (ids) => new Set(ids).size === ids.length;

export function act(current, action) {
  if (current.over) throw new Error('The battle is over');
  const battle = copyBattle(current);
  const events = [];
  const keeper = battle.keepers[battle.active];
  if ((action.type === 'block') !== (battle.phase === 'block')) throw new Error('It is not time for that');

  if (action.type === 'play' || action.type === 'special') {
    const card = (action.type === 'play' ? keeper.hand : keeper.table).find(({ cardId }) => cardId === action.cardId);
    if (!card || (action.type === 'play' ? playBlocked : specialBlocked)(battle, card)) throw new Error('That cannot be used now');
    if ((action.type === 'special' || card.kind === 'charm') && needsTarget(card) && !targetsFor(battle, card).some(({ cardId }) => cardId === action.targetId)) throw new Error('That cannot be aimed there');
    (action.type === 'play' ? playCard : useSpecial)(battle, events, card, action.targetId);
  } else if (action.type === 'attack') {
    const attackers = action.attackerIds.map((id) => keeper.table.find(({ cardId }) => cardId === id));
    if (!attackers.length || !unique(action.attackerIds) || !attackers.every((card) => card && canAttack(battle, card))) throw new Error('Those creatures cannot attack');
    for (const card of attackers) card.tired = true;
    Object.assign(battle, { attacked: true, attackerIds: [...action.attackerIds], phase: 'block' });
    events.push({ type: 'attack', side: battle.active, attackerIds: battle.attackerIds });
  } else if (action.type === 'block') {
    const guards = battle.keepers[1 - battle.active].table;
    const pairs = Object.entries(action.blocks);
    const legal = pairs.every(([attackerId, blockerId]) => battle.attackerIds.includes(attackerId) && guards.some((card) => card.cardId === blockerId && canBlock(card)));
    if (!legal || !unique(pairs.map(([, blockerId]) => blockerId))) throw new Error('Those creatures cannot block');
    resolveAttack(battle, events, action.blocks);
  } else if (action.type === 'end') {
    for (const card of keeper.table) for (const id of Object.keys(card.statuses)) if ((card.statuses[id] -= 1) <= 0) delete card.statuses[id];
    events.push({ type: 'end', side: battle.active });
    startTurn(battle, events);
  } else throw new Error(`Unknown action: ${action.type}`);

  clearFallen(battle, events);
  checkOver(battle, events);
  return { battle, events };
}

/**
 * What an action would do to each creature it reaches, worked out by carrying it out on a copy.
 * @returns {Map<string, { damage: number, heal: number, shield: number, falls: boolean }>} by card id
 */
export function forecast(battle, action) {
  const results = new Map();
  for (const { type, cardId, amount, blocked = 0 } of act(battle, action).events) {
    if (!['hurt', 'heal', 'shield', 'fall'].includes(type)) continue;
    const result = results.get(cardId) ?? { damage: 0, heal: 0, shield: 0, falls: false };
    if (type === 'hurt') result.damage += amount + blocked;
    else if (type === 'fall') result.falls = true;
    else result[type] += amount;
    results.set(cardId, result);
  }
  return results;
}
