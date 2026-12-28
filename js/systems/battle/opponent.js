/**
 * How computer opponents choose. Ordinary programmed rules: try what is allowed on a copy of the battle,
 * score the table that results, and take the best. It never looks at the player's hand or at either deck.
 */
import { getCreature } from '../../data/creatures.js';
import { act, canAttack, canBlock, creatureCost, findOnTable, fullHealth, hitFor, needsTarget, playBlocked, specialBlocked, targetsFor } from './engine.js';

/**
 * specials  whether it uses special moves
 * charms    whether it uses charms
 * plans     whether it works out which attack is best. Without this it sends everyone except its toughest creature
 * blockers  how many attackers it will block at once
 * caution   how much it keeps back to answer the next attack. 0 never thinks of it
 */
export const SKILLS = Object.freeze({
  novice: { name: 'Novice', specials: false, charms: false, plans: false, blockers: 1, caution: 0 },
  steady: { name: 'Steady', specials: true, charms: true, plans: true, blockers: Infinity, caution: 0 },
  sharp: { name: 'Sharp', specials: true, charms: true, plans: true, blockers: Infinity, caution: 0.25 },
});

/** Being close to losing matters more than the same health earlier on. */
const keeperWorth = (health) => (health <= 0 ? -200 : health + (health < 10 ? (health - 10) * 0.8 : 0));

function creatureWorth(card) {
  if (card.health <= 0) return 0;
  const hindered = Object.values(card.statuses).reduce((sum, turns) => sum + turns, 0);
  return 1 + creatureCost(getCreature(card.id)) * (0.6 + 0.9 * card.health / fullHealth(card)) + card.shield * 0.35 - hindered * 0.5;
}

/** What the other side's creatures could do to this Keeper next turn, less what is awake to block. */
function exposure(battle, side) {
  const hits = battle.keepers[1 - side].table.filter((card) => !card.statuses.rooted).map((card) => hitFor(card, null)).sort((a, b) => b - a);
  const guards = battle.keepers[side].table.filter(canBlock).length;
  return hits.slice(guards).reduce((sum, hit) => sum + hit, 0);
}

function score(battle, side, skill) {
  const worth = (which) => {
    const { health, table, hand } = battle.keepers[which];
    return keeperWorth(health) + table.reduce((sum, card) => sum + creatureWorth(card), 0) + hand.length * 1.1;
  };
  const { health } = battle.keepers[side];
  const exposed = skill.caution ? exposure(battle, side) : 0;
  return worth(side) - worth(1 - side) - skill.caution * (keeperWorth(health) - keeperWorth(health - exposed));
}

/** Chooses who blocks whom, for the side under attack. */
export function chooseBlocks(battle, skillId) {
  const skill = SKILLS[skillId];
  const side = 1 - battle.active;
  const attackers = battle.attackerIds.map((id) => findOnTable(battle, id));
  const guards = battle.keepers[side].table.filter(canBlock);
  let coming = attackers.reduce((sum, card) => sum + hitFor(card, null), 0);
  const { health } = battle.keepers[side];
  const lost = (card, amount) => creatureWorth(card) - creatureWorth({ ...card, health: card.health - Math.max(0, amount - card.shield), shield: Math.max(0, card.shield - amount) });
  const blocks = {};
  const options = attackers.flatMap((attacker) => guards.map((guard) => ({
    attacker, guard, spared: hitFor(attacker, null), trade: lost(attacker, hitFor(guard, attacker)) - lost(guard, hitFor(attacker, guard)),
  })));
  const free = ({ attacker, guard }) => !blocks[attacker.cardId] && !Object.values(blocks).includes(guard.cardId);
  for (;;) {
    const gain = ({ spared, trade }) => trade + keeperWorth(health - coming + spared) - keeperWorth(health - coming);
    const [best] = options.filter(free).sort((a, b) => gain(b) - gain(a));
    if (!best || gain(best) <= 0 || Object.keys(blocks).length >= skill.blockers) return blocks;
    blocks[best.attacker.cardId] = best.guard.cardId;
    coming -= best.spared;
  }
}

/** The best attack and what it is worth, or null when staying home is better. */
function chooseAttack(battle, skill) {
  const side = battle.active;
  const able = battle.keepers[side].table.filter((card) => canAttack(battle, card));
  if (!able.length) return null;
  if (!skill.plans) {
    const guard = able.reduce((toughest, card) => (card.health > toughest.health ? card : toughest));
    const home = battle.keepers[side].table.some((card) => canBlock(card) && !able.includes(card)) ? null : guard;
    const attackers = able.filter((card) => card !== home);
    return attackers.length ? { type: 'attack', attackerIds: attackers.map(({ cardId }) => cardId) } : null;
  }
  let best = { value: score(battle, side, skill), action: null };
  for (let mask = 1; mask < 2 ** able.length; mask += 1) {
    const action = { type: 'attack', attackerIds: able.filter((_, index) => mask & (1 << index)).map(({ cardId }) => cardId) };
    const attacking = act(battle, action).battle;
    const value = score(act(attacking, { type: 'block', blocks: chooseBlocks(attacking, 'steady') }).battle, side, skill);
    if (value > best.value + 1e-9) best = { value, action };
  }
  return best.action;
}

/** Every card and special that could be used now, with each target. */
function options(battle, skill) {
  const { hand, table } = battle.keepers[battle.active];
  const aimed = (type, card) => ((type === 'special' || card.kind === 'charm') && needsTarget(card)
    ? targetsFor(battle, card).map(({ cardId }) => ({ type, cardId: card.cardId, targetId: cardId })) : [{ type, cardId: card.cardId }]);
  return [
    ...hand.filter((card) => (skill.charms || card.kind === 'creature') && !playBlocked(battle, card)).flatMap((card) => aimed('play', card)),
    ...(skill.specials ? table.filter((card) => !specialBlocked(battle, card)).flatMap((card) => aimed('special', card)) : []),
  ];
}

/**
 * The next thing to do in the opponent's own turn. Called again after each action until it ends the turn.
 * A special tires its user, so it has to beat what that creature would add to an attack.
 */
export function chooseAction(battle, skillId = 'steady') {
  const skill = SKILLS[skillId];
  const side = battle.active;
  const now = score(battle, side, skill);
  let best = { value: 0.05, action: null };
  for (const action of options(battle, skill)) {
    let value = score(act(battle, action).battle, side, skill) - now;
    if (action.type === 'special') {
      const user = findOnTable(battle, action.cardId);
      if (canAttack(battle, user)) value -= 1;
    }
    // Hidden draws are not looked at: a drawn card is only counted as a card.
    if (value > best.value) best = { value, action };
  }
  if (best.action) return best.action;
  return chooseAttack(battle, skill) ?? { type: 'end' };
}
