/**
 * Plays thousands of simple battles to check the balance of attacks, attack and defence. Run with `npm run balance`.
 *
 * This is a test of the numbers, not the battle engine. It uses the rules in js/systems/battle-rules.js and
 * leaves out the grid, movement, range, elements, passives and switching, which arrive with Phase 4.
 */
import { pathToFileURL } from 'node:url';
import { getAbility } from '../js/data/abilities.js';
import { CREATURES } from '../js/data/creatures.js';
import { attackPower, damageDealt, ENERGY_PER_TURN, isAttack, MAX_HEALTH } from '../js/systems/battle-rules.js';

const ACTIVE_CREATURES = 3;
const TEAM_SIZE = 5;
const ROUND_LIMIT = 60;
/** How many foes each kind of attack reaches. An area usually catches two of the three. */
const REACH = { enemy: 1, area: 2, enemies: 3 };

/** A small seeded generator, so every run gives the same answer. */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const createFighter = (creature, side) => ({
  side, ...creature.attributes, maxEnergy: creature.attributes.energy, energy: 0, shield: 0, turns: 0, statuses: {},
  basic: getAbility(creature.abilities[0]), special: getAbility(creature.abilities[1]),
});
const alive = (fighter) => fighter.health > 0;
const damageTo = (user, target, ability) =>
  damageDealt({ power: attackPower(ability), attack: user.attack, defence: target.defence, dazzled: user.statuses.dazzled > 0 });

/** Finishes off a foe when it can, and otherwise hits whoever will fall soonest. */
const chooseTargets = (user, foes, ability) => {
  const hitsLeft = (foe) => (foe.health + foe.shield) / damageTo(user, foe, ability);
  return [...foes].sort((a, b) => hitsLeft(a) - hitsLeft(b)).slice(0, REACH[ability.target]);
};

function apply(user, targets, effect, ability) {
  for (const target of targets) {
    if (effect.type === 'damage') {
      const dealt = damageTo(user, target, ability);
      const blocked = Math.min(target.shield, dealt);
      target.shield -= blocked;
      target.health -= dealt - blocked;
    } else if (effect.type === 'heal') target.health = Math.min(MAX_HEALTH, target.health + effect.power);
    else if (effect.type === 'shield') target.shield = Math.max(target.shield, effect.power);
    else if (effect.type === 'status') target.statuses[effect.status] = Math.max(target.statuses[effect.status] ?? 0, effect.turns);
  }
}

function attackWith(user, foes, ability) {
  const targets = chooseTargets(user, foes, ability);
  for (const effect of ability.effects) apply(user, effect.type === 'heal' ? [user] : targets, effect, ability);
}

/** Healing waits until nothing would be wasted. A shield goes to whoever is most hurt. */
function support(user, allies, ability) {
  const mostHurt = [...allies].sort((a, b) => a.health - b.health)[0];
  const heal = ability.effects.find(({ type }) => type === 'heal')?.power ?? 0;
  if (heal && MAX_HEALTH - mostHurt.health < heal) return false;
  if (!heal && mostHurt.shield > 0) return false;
  const targets = ability.target === 'allies' ? allies : [mostHurt];
  for (const effect of ability.effects) apply(user, targets, effect, ability);
  return true;
}

function takeTurn(user, allies, foes) {
  user.turns += 1;
  if (user.statuses.burning > 0) user.health -= 1;
  if (alive(user)) {
    user.energy = Math.min(user.maxEnergy, user.energy + ENERGY_PER_TURN);
    const ready = user.energy >= user.special.energy && !(user.statuses.silenced > 0);
    const usedSpecial = ready && (isAttack(user.special) ? (attackWith(user, foes, user.special), true) : support(user, allies, user.special));
    if (usedSpecial) user.energy -= user.special.energy;
    else attackWith(user, foes, user.basic);
  }
  for (const id of Object.keys(user.statuses)) user.statuses[id] -= 1;
}

/** Plays one battle. `first` is the side that acts first when speeds are equal. The winner is null if nobody has won in time. */
export function simulateBattle(teams, first = 0) {
  const sides = teams.map((team, side) => team.map((creature) => createFighter(creature, side)));
  const onField = (side) => sides[side].filter(alive).slice(0, ACTIVE_CREATURES);
  const speed = (fighter) => (fighter.statuses.slowed > 0 ? 0 : fighter.speed);
  for (let round = 1; round <= ROUND_LIMIT; round += 1) {
    const order = [...onField(first), ...onField(1 - first)].sort((a, b) => speed(b) - speed(a));
    for (const user of order) {
      if (!alive(user)) continue;
      takeTurn(user, onField(user.side), onField(1 - user.side));
      const loser = [0, 1].find((side) => !sides[side].some(alive));
      if (loser !== undefined) return { winner: 1 - loser, rounds: round, turns: Math.max(...sides.flat().map((fighter) => fighter.turns)) };
    }
  }
  return { winner: null, rounds: ROUND_LIMIT };
}

/** Every pair, twice, so that each creature goes first once when their speeds are equal. */
export function simulateDuels(creatures = CREATURES) {
  const wins = new Map(creatures.map(({ id }) => [id, 0]));
  const rounds = [];
  let unfinished = 0;
  creatures.forEach((a, index) => creatures.slice(index + 1).forEach((b) => [0, 1].forEach((first) => {
    const result = simulateBattle([[a], [b]], first);
    rounds.push(result.rounds);
    if (result.winner === null) unfinished += 1;
    else wins.set([a, b][result.winner].id, wins.get([a, b][result.winner].id) + 1);
  })));
  const played = (creatures.length - 1) * 2;
  return { rounds: rounds.sort((a, b) => a - b), unfinished, winRate: new Map([...wins].map(([id, count]) => [id, count / played])) };
}

/** Random teams of five. A creature's win rate is how often a team that includes it wins. */
export function simulateTeams({ battles = 6000, seed = 10, creatures = CREATURES } = {}) {
  const random = seededRandom(seed);
  const tally = new Map(creatures.map(({ id }) => [id, { wins: 0, played: 0 }]));
  const rounds = [];
  let unfinished = 0;
  for (let i = 0; i < battles; i += 1) {
    const pool = [...creatures];
    const drawn = Array.from({ length: TEAM_SIZE * 2 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
    const teams = [drawn.slice(0, TEAM_SIZE), drawn.slice(TEAM_SIZE)];
    const { winner, rounds: length } = simulateBattle(teams, i % 2);
    rounds.push(length);
    if (winner === null) { unfinished += 1; continue; }
    teams.forEach((team, side) => team.forEach(({ id }) => {
      tally.get(id).played += 1;
      if (side === winner) tally.get(id).wins += 1;
    }));
  }
  return { rounds: rounds.sort((a, b) => a - b), unfinished, winRate: new Map([...tally].map(([id, { wins, played }]) => [id, wins / played])) };
}

export const percentile = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const duels = simulateDuels();
  const teams = simulateTeams({ battles: 20_000 });
  const lengths = ({ rounds, unfinished }) => `shortest ${rounds[0]}, usually ${percentile(rounds, 0.1)} to ${percentile(rounds, 0.9)}, middle ${percentile(rounds, 0.5)}, longest ${rounds.at(-1)} rounds, ${unfinished} unfinished`;
  const percent = (value) => `${Math.round(value * 100)}%`.padStart(5);
  console.log(`One against one: ${lengths(duels)}`);
  console.log(`Teams of five:   ${lengths(teams)}\n`);
  console.log('Wins:'.padEnd(18), 'alone', ' in a team');
  for (const { id, name, evolution } of [...CREATURES].sort((a, b) => teams.winRate.get(b.id) - teams.winRate.get(a.id))) {
    console.log(name.padEnd(18), percent(duels.winRate.get(id)), percent(teams.winRate.get(id)), evolution?.to ? ' can still evolve' : '');
  }
}
