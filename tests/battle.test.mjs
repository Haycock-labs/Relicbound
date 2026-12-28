import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CHARMS } from '../js/data/charms.js';
import { CREATURES, getCreature } from '../js/data/creatures.js';
import { getDistrict } from '../js/data/districts.js';
import { ELEMENTS } from '../js/data/elements.js';
import { OPPONENTS } from '../js/data/opponents.js';
import { createSave, inspectSave, SAVE_VERSION } from '../js/save/schema.js';
import { isDiscovered } from '../js/systems/collection.js';
import {
  act, canAttack, canBlock, costOf, createBattle, creatureCost, findOnTable, FIRST_ENERGY, forecast, hitFor, KEEPER_HEALTH, MAX_ENERGY, OPENING_HAND, OPPONENT, PLAYER,
  playBlocked, specialBlocked, TABLE_SIZE, targetsFor, VEIL_GIFT_LIMIT,
} from '../js/systems/battle/engine.js';
import { chooseAction, chooseBlocks, SKILLS } from '../js/systems/battle/opponent.js';
import { availableCreatures, buildDeck, canUse, currentDeck, DECK_CREATURES, isOnLoan, isOpen, recordBattle } from '../js/systems/battle/roster.js';
import { NOW, saveWithStarter } from './helpers.mjs';

const DECK = buildDeck(['mosskip', 'cindrel', 'noxling', 'puddlemote', 'wickmoth', 'cobblet', 'potkin', 'squabble']);
const start = (options = {}) => createBattle({ decks: [DECK, DECK], seed: 5, first: PLAYER, ...options }).battle;
let nextId = 0;
const onTable = (id, side, changes = {}) => ({ kind: 'creature', id, cardId: `t${nextId += 1}`, side, health: getCreature(id).attributes.health, shield: 0, statuses: {}, tired: false, fresh: false, ...changes });
const inHand = (kind, id) => ({ kind, id, cardId: `h${nextId += 1}`, side: PLAYER });
/** The player's turn, with exactly these cards out and in hand, and plenty of energy. */
function arrange({ mine = [], theirs = [], hand = [], energy = 8 }) {
  const battle = structuredClone(start());
  Object.assign(battle.keepers[PLAYER], { table: mine, hand, energy });
  battle.keepers[OPPONENT].table = theirs;
  return battle;
}
const after = (battle, card) => findOnTable(battle, card.cardId);

test('a battle opens with a hand each, and an extra two cards for whoever goes second', () => {
  const battle = start();
  assert.equal(battle.active, PLAYER);
  assert.deepEqual(battle.keepers.map(({ hand }) => hand.length), [OPENING_HAND, OPENING_HAND + 2]);
  assert.deepEqual([battle.keepers[PLAYER].energy, battle.keepers[PLAYER].health], [FIRST_ENERGY, KEEPER_HEALTH]);
  assert.throws(() => createBattle({ decks: [DECK, []], seed: 1 }));
});

test('the seed decides the shuffle, and nothing else does', () => {
  assert.deepEqual(start({ seed: 9 }), start({ seed: 9 }));
  assert.notDeepEqual(start({ seed: 9 }).keepers[0].hand, start({ seed: 10 }).keepers[0].hand);
  const cards = ({ hand, deck }) => [...hand, ...deck].map(({ id }) => id).sort();
  assert.deepEqual(cards(start({ seed: 9 }).keepers[0]), DECK.map(({ id }) => id).sort());
});

test('each turn refills energy with one more, up to a limit, and draws a card', () => {
  let battle = start();
  battle = act(act(battle, { type: 'end' }).battle, { type: 'end' }).battle;
  assert.deepEqual([battle.keepers[PLAYER].energy, battle.keepers[PLAYER].hand.length], [FIRST_ENERGY + 1, OPENING_HAND + 1]);
  for (let i = 0; i < 14; i += 1) battle = act(battle, { type: 'end' }).battle;
  assert.equal(battle.keepers[PLAYER].energyLimit, MAX_ENERGY);
});

test('playing a creature costs energy, and it waits a turn unless it is swift', () => {
  const [slow, swift] = [inHand('creature', 'mosskip'), inHand('creature', 'wickmoth')];
  const before = arrange({ hand: [slow, swift] });
  const battle = act(act(before, { type: 'play', cardId: slow.cardId }).battle, { type: 'play', cardId: swift.cardId }).battle;
  assert.equal(battle.keepers[PLAYER].energy, 8 - costOf(slow) - costOf(swift));
  assert.deepEqual([canAttack(battle, after(battle, slow)), canAttack(battle, after(battle, swift))], [false, true]);
  assert.equal(before.keepers[PLAYER].table.length, 0, 'the battle passed in is unchanged');
  assert.equal(playBlocked(arrange({ hand: [slow], energy: 1 }), slow), 'energy');
  assert.equal(playBlocked(arrange({ hand: [slow], mine: Array.from({ length: TABLE_SIZE }, () => onTable('cobblet', PLAYER)) }), slow), 'full');
});

test('an attack nobody blocks hits the Keeper, and tires the attacker', () => {
  const attacker = onTable('mosskip', PLAYER);
  const attacking = act(arrange({ mine: [attacker] }), { type: 'attack', attackerIds: [attacker.cardId] }).battle;
  assert.equal(attacking.phase, 'block');
  assert.throws(() => act(attacking, { type: 'end' }));
  const done = act(attacking, { type: 'block', blocks: {} }).battle;
  assert.equal(done.keepers[OPPONENT].health, KEEPER_HEALTH - hitFor(attacker, null));
  assert.equal(canBlock(after(done, attacker)), false);
  assert.throws(() => act(done, { type: 'attack', attackerIds: [attacker.cardId] }), 'only one attack a turn');
});

test('a blocker and an attacker hit each other, and the Keeper is safe', () => {
  const [attacker, blocker] = [onTable('cindrel', PLAYER, { health: 1 }), onTable('mosskip', OPPONENT)];
  const attacking = act(arrange({ mine: [attacker], theirs: [blocker] }), { type: 'attack', attackerIds: [attacker.cardId] }).battle;
  const { battle } = act(attacking, { type: 'block', blocks: { [attacker.cardId]: blocker.cardId } });
  assert.equal(battle.keepers[OPPONENT].health, KEEPER_HEALTH);
  assert.equal(after(battle, blocker).health, 7 - 2);
  assert.equal(after(battle, attacker), null, 'it falls, but its own hit still lands');
});

test('only ready creatures block, and each blocks once', () => {
  const [a, b] = [onTable('cindrel', PLAYER), onTable('mosskip', PLAYER)];
  const [tired, slowed, ready] = [onTable('cobblet', OPPONENT, { tired: true }), onTable('cobblet', OPPONENT, { statuses: { slowed: 1 } }), onTable('cobblet', OPPONENT)];
  const attacking = act(arrange({ mine: [a, b], theirs: [tired, slowed, ready] }), { type: 'attack', attackerIds: [a.cardId, b.cardId] }).battle;
  for (const blocks of [{ [a.cardId]: tired.cardId }, { [a.cardId]: slowed.cardId }, { [a.cardId]: ready.cardId, [b.cardId]: ready.cardId }, { nobody: ready.cardId }]) {
    assert.throws(() => act(attacking, { type: 'block', blocks }));
  }
});

test('a special costs energy, tires its user and does what it says', () => {
  const [user, target] = [onTable('potkin', PLAYER), onTable('mosskip', OPPONENT)];
  const battle = arrange({ mine: [user], theirs: [target], energy: 5 });
  const action = { type: 'special', cardId: user.cardId, targetId: target.cardId };
  assert.deepEqual(forecast(battle, action).get(target.cardId), { damage: 4, heal: 0, shield: 0, falls: false });
  const done = act(battle, action).battle;
  assert.deepEqual([after(done, target).health, after(done, target).statuses.rooted, after(done, user).tired, done.keepers[PLAYER].energy], [3, 1, true, 3]);
  assert.equal(specialBlocked(done, after(done, user)), 'tired');
  assert.equal(specialBlocked(arrange({ mine: [onTable('potkin', PLAYER, { statuses: { silenced: 1 } })], theirs: [target] }), onTable('potkin', PLAYER, { statuses: { silenced: 1 } })), 'silenced');
  assert.equal(specialBlocked(arrange({ mine: [user] }), user), 'target');
});

test('an area reaches the chosen creature and those beside it', () => {
  const user = onTable('noxling', PLAYER);
  const theirs = ['mosskip', 'cindrel', 'potkin', 'cobblet'].map((id) => onTable(id, OPPONENT));
  const done = act(arrange({ mine: [user], theirs }), { type: 'special', cardId: user.cardId, targetId: theirs[1].cardId }).battle;
  assert.deepEqual(theirs.map((card) => after(done, card).health < 10), [true, true, true, false]);
});

test('the Veil gives a Keeper extra energy for creatures they lost, up to a limit', () => {
  const battle = arrange({ theirs: ['mosskip', 'cindrel', 'potkin'].map((id) => onTable(id, OPPONENT, { health: 1 })), hand: [inHand('charm', 'loose-slates')] });
  const hit = act(battle, { type: 'play', cardId: battle.keepers[PLAYER].hand[0].cardId }).battle;
  assert.equal(hit.keepers[OPPONENT].table.length, 0);
  const { battle: next, events } = act(hit, { type: 'end' });
  assert.equal(next.keepers[OPPONENT].energy, next.keepers[OPPONENT].energyLimit + VEIL_GIFT_LIMIT);
  assert.equal(events.find(({ type }) => type === 'turn').gift, VEIL_GIFT_LIMIT);
  const later = act(act(next, { type: 'end' }).battle, { type: 'end' }).battle;
  assert.equal(later.keepers[OPPONENT].energy, later.keepers[OPPONENT].energyLimit, 'only once');
});

test('a push stops a creature blocking this turn', () => {
  const [user, target] = [onTable('cobblet', PLAYER), onTable('mosskip', OPPONENT)];
  const done = act(arrange({ mine: [user], theirs: [target] }), { type: 'special', cardId: user.cardId, targetId: target.cardId }).battle;
  assert.equal(canBlock(after(done, target)), false);
});

test('statuses do what they say and wear off', () => {
  const [rooted, burning] = [onTable('mosskip', PLAYER, { statuses: { rooted: 1 } }), onTable('mosskip', OPPONENT, { health: 1, statuses: { burning: 1 } })];
  const battle = arrange({ mine: [rooted], theirs: [burning] });
  assert.equal(canAttack(battle, rooted), false);
  const next = act(battle, { type: 'end' }).battle;
  assert.deepEqual(after(next, rooted).statuses, {});
  assert.equal(after(next, burning), null, 'burning takes the last health');
  assert.equal(hitFor(onTable('mosskip', PLAYER, { statuses: { dazzled: 1 } }), null), hitFor(rooted, null) - 1);
});

test('shields soak up damage and do not add together, and healing stops at full health', () => {
  const [hurt, whole] = [onTable('mosskip', PLAYER, { health: 5 }), onTable('mosskip', PLAYER, { shield: 4 })];
  const [tea, umbrella] = [inHand('charm', 'hot-tea'), inHand('charm', 'borrowed-umbrella')];
  const battle = arrange({ mine: [hurt, whole], hand: [tea, umbrella] });
  assert.deepEqual(targetsFor(battle, tea).map(({ cardId }) => cardId), [hurt.cardId]);
  assert.deepEqual(targetsFor(battle, umbrella).map(({ cardId }) => cardId), [hurt.cardId]);
  assert.equal(after(act(battle, { type: 'play', cardId: tea.cardId, targetId: hurt.cardId }).battle, hurt).health, 7, 'it stops at its own full health');
  assert.throws(() => act(battle, { type: 'play', cardId: tea.cardId, targetId: whole.cardId }));
});

test('every charm does something and is then gone', () => {
  assert.equal(new Set(CHARMS.map(({ id }) => id)).size, CHARMS.length);
  for (const { id, element, text, cost } of CHARMS) {
    assert.ok(ELEMENTS[element] && text && cost > 0, id);
    const card = inHand('charm', id);
    const battle = arrange({ mine: [onTable('mosskip', PLAYER, { health: 5, tired: true })], theirs: [onTable('mosskip', OPPONENT)], hand: [card] });
    const { battle: done, events } = act(battle, { type: 'play', cardId: card.cardId, targetId: targetsFor(battle, card)[0]?.cardId });
    assert.ok(events.length > 1, id);
    assert.ok(!done.keepers[PLAYER].hand.some(({ cardId }) => cardId === card.cardId), id);
  }
});

test('a Keeper with no health loses, and an empty deck costs health until someone does', () => {
  const attacker = onTable('mosskip', PLAYER);
  const last = arrange({ mine: [attacker] });
  last.keepers[OPPONENT].health = 1;
  const won = act(act(last, { type: 'attack', attackerIds: [attacker.cardId] }).battle, { type: 'block', blocks: {} }).battle;
  assert.deepEqual([won.over, won.winner], [true, PLAYER]);
  assert.throws(() => act(won, { type: 'end' }));
  let idle = start();
  while (!idle.over) idle = act(idle, { type: 'end' }).battle;
  assert.ok(idle.turn < 80);
});

test('an opponent blocks when it would otherwise lose', () => {
  const [attacker, guard] = [onTable('mosskip', PLAYER), onTable('cindrel', OPPONENT)];
  const battle = arrange({ mine: [attacker], theirs: [guard] });
  battle.keepers[OPPONENT].health = 2;
  const attacking = act(battle, { type: 'attack', attackerIds: [attacker.cardId] }).battle;
  for (const skill of Object.keys(SKILLS)) assert.deepEqual(chooseBlocks(attacking, skill), { [attacker.cardId]: guard.cardId }, skill);
});

test('every opponent defends: beginners keep somebody at home, and all of them block when it is worth it', () => {
  const [small, tough] = [onTable('cindrel', PLAYER), onTable('cobblet', PLAYER)];
  assert.deepEqual(chooseAction(arrange({ mine: [small, tough] }), 'novice'), { type: 'attack', attackerIds: [small.cardId] });
  assert.deepEqual(chooseAction(arrange({ mine: [tough] }), 'novice'), { type: 'end' });
  const [attacker, guard] = [onTable('cindrel', PLAYER), onTable('cobblet', OPPONENT)];
  const attacking = act(arrange({ mine: [attacker], theirs: [guard] }), { type: 'attack', attackerIds: [attacker.cardId] }).battle;
  for (const skill of Object.keys(SKILLS)) assert.deepEqual(chooseBlocks(attacking, skill), { [attacker.cardId]: guard.cardId }, skill);
});

test('every opponent has a full deck, and leaves the rarest creatures as a surprise', () => {
  for (const { deck, district, skill, greeting, beaten } of OPPONENTS) {
    assert.ok(getDistrict(district) && SKILLS[skill] && greeting && beaten);
    assert.equal(new Set(deck).size, DECK_CREATURES);
    for (const id of deck) assert.ok(!['legendary', 'mythic'].includes(getCreature(id).rarity), id);
  }
});

test('a new player can build a full deck from the starters and the Commons', () => {
  const save = saveWithStarter('noxling');
  const deck = currentDeck(save);
  assert.equal(new Set(deck).size, DECK_CREATURES);
  assert.deepEqual([deck[0], isOnLoan(save, 'noxling'), isOnLoan(save, 'mosskip')], ['noxling', false, true]);
  assert.ok(availableCreatures(save).length > DECK_CREATURES);
  assert.ok(!canUse(save, getCreature('tenebrick')));
  for (const creature of CREATURES) assert.ok(creatureCost(creature) >= 1 && creatureCost(creature) <= 6, creature.id);
});

test('creatures that came to the table are met win or lose, but only a win opens the next opponent', () => {
  const save = saveWithStarter();
  const [first, second] = OPPONENTS;
  assert.ok(isOpen(save, first.id) && !isOpen(save, second.id) && !isOpen(save, 'nobody'));
  assert.deepEqual(recordBattle(save, first.id, { winner: OPPONENT, seen: ['potkin', 'mosskip', 'potkin'], played: ['mosskip'] }, NOW), { met: ['potkin'], raised: [] });
  assert.ok(isDiscovered(save, 'potkin') && !isOpen(save, second.id));
  assert.deepEqual(recordBattle(save, first.id, { winner: PLAYER, seen: [], played: ['mosskip'] }, NOW), { met: [], raised: [{ id: 'mosskip', level: 2, looks: ['Silver'] }] });
  assert.ok(isOpen(save, second.id));
  assert.deepEqual([save.battles.fought, save.battles.won], [2, 1]);
  const { status, save: reread } = inspectSave(save, NOW);
  assert.equal(status, 'ok');
  assert.deepEqual(reread, save);
});

const withoutLevels = (collection) => ({ ...collection, owned: collection.owned.map(({ level, ...entry }) => entry), cards: {} });

test('real saves from versions 2 and 3 keep everything', async () => {
  const read = async (version) => JSON.parse(await readFile(new URL(`./fixtures/save-v${version}.json`, import.meta.url), 'utf8'));
  const second = await read(2);
  const upgraded = inspectSave(second, NOW);
  assert.equal(upgraded.status, 'ok');
  assert.deepEqual(upgraded.save, { ...second, version: SAVE_VERSION, collection: withoutLevels(second.collection), battles: createSave(NOW).battles, settings: { ...second.settings, battleSpeed: 'normal' } });
  const third = await read(3);
  assert.equal(third.version, 3);
  const { status, save } = inspectSave(third, NOW);
  assert.equal(status, 'ok');
  assert.deepEqual(save, { ...third, version: SAVE_VERSION, collection: withoutLevels(third.collection), battles: { deck: [], fought: 1, won: 1, beaten: third.battles.beaten } });
});

test('a real version 4 save swaps each evolved form for the creature that took its place', async () => {
  const fourth = JSON.parse(await readFile(new URL('./fixtures/save-v4.json', import.meta.url), 'utf8'));
  assert.equal(fourth.version, 4);
  const { status, save } = inspectSave(fourth, NOW);
  assert.equal(status, 'ok');
  assert.ok(isDiscovered(save, 'withypede') && !('brackenstride' in save.collection.discovered));
  assert.deepEqual([save.collection.favourites, save.battles.deck], [['withypede'], ['mosskip', 'withypede', 'cobblet']]);
  assert.deepEqual([save.collection.owned, save.battles.beaten, save.profile], [withoutLevels(fourth.collection).owned, fourth.battles.beaten, fourth.profile]);
});

test('a real version 5 save gains card levels and loses nothing else', async () => {
  const fifth = JSON.parse(await readFile(new URL('./fixtures/save-v5.json', import.meta.url), 'utf8'));
  assert.equal(fifth.version, 5);
  const { status, save } = inspectSave(fifth, NOW);
  assert.equal(status, 'ok');
  assert.deepEqual(save, { ...fifth, version: SAVE_VERSION, collection: withoutLevels(fifth.collection) });
});

test('damaged battle records are repaired', () => {
  const save = { ...saveWithStarter(), battles: { deck: ['cindrel', 'nobody', 'cindrel'], fought: 2, won: 9, beaten: { nobody: 'x', 'wren-abara': 'x' } } };
  const { status, save: fixed } = inspectSave(save, NOW);
  assert.equal(status, 'repaired');
  assert.deepEqual([fixed.battles.deck, fixed.battles.won, Object.keys(fixed.battles.beaten)], [['cindrel'], 2, ['wren-abara']]);
});
