/**
 * Plays computer against computer with the real battle engine to check the balance. Run with `npm run balance`.
 * Every pair of random decks is played twice, with the sides swapped, so the decks and who goes first even out.
 */
import { pathToFileURL } from 'node:url';
import { CREATURES } from '../js/data/creatures.js';
import { act, createBattle, creatureCost } from '../js/systems/battle/engine.js';
import { chooseAction, chooseBlocks } from '../js/systems/battle/opponent.js';
import { buildDeck, DECK_CREATURES } from '../js/systems/battle/roster.js';

/** A small seeded generator, so every run gives the same answer. */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Plays one battle to the end. `skills` is the player's level, then the opponent's. */
export function playOut(battle, skills) {
  let current = battle;
  while (!current.over) {
    const action = current.phase === 'block' ? { type: 'block', blocks: chooseBlocks(current, skills[1 - current.active]) }
      : chooseAction(current, skills[current.active]);
    current = act(current, action).battle;
  }
  return current;
}

/** `wins` is how often the first level wins, and `winRate` how often a deck holding each creature does. */
export function simulate({ pairs = 100, seed = 10, skills = ['steady', 'steady'] } = {}) {
  const random = seededRandom(seed);
  const tally = new Map(CREATURES.map(({ id }) => [id, { wins: 0, played: 0 }]));
  const turns = [];
  let wins = 0;
  let firstWins = 0;
  for (let i = 0; i < pairs; i += 1) {
    const pool = CREATURES.map(({ id }) => ({ id, order: random() })).sort((a, b) => a.order - b.order).map(({ id }) => id);
    const decks = [pool.slice(0, DECK_CREATURES), pool.slice(DECK_CREATURES, 2 * DECK_CREATURES)];
    for (const better of [0, 1]) {
      const levels = better === 0 ? skills : [skills[1], skills[0]];
      const { winner, turn } = playOut(createBattle({ decks: decks.map(buildDeck), seed: seed * 1000 + i, first: i % 2 }).battle, levels);
      turns.push(turn);
      if (winner === better) wins += 1;
      if (winner === i % 2) firstWins += 1;
      decks.forEach((deck, side) => deck.forEach((id) => {
        tally.get(id).played += 1;
        if (side === winner) tally.get(id).wins += 1;
      }));
    }
  }
  const played = pairs * 2;
  return {
    turns: turns.sort((a, b) => a - b), wins: wins / played, firstWins: firstWins / played,
    winRate: new Map([...tally].map(([id, count]) => [id, count.wins / count.played])),
  };
}

export const percentile = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const percent = (value) => `${Math.round(value * 100)}%`;
  const { turns, firstWins, winRate } = simulate({ pairs: 400 });
  console.log(`Turns, counting both sides: shortest ${turns[0]}, usually ${percentile(turns, 0.1)} to ${percentile(turns, 0.9)}, middle ${percentile(turns, 0.5)}, longest ${turns.at(-1)}`);
  console.log(`Going first wins ${percent(firstWins)}`);
  for (const [better, worse] of [['steady', 'novice'], ['sharp', 'steady']]) console.log(`${better} beats ${worse} ${percent(simulate({ pairs: 60, skills: [better, worse] }).wins)}`);
  console.log('\nHow often a deck with this creature wins, and what it costs:');
  for (const creature of [...CREATURES].sort((a, b) => winRate.get(b.id) - winRate.get(a.id))) {
    console.log(creature.name.padEnd(16), percent(winRate.get(creature.id)).padStart(4), `  ${creatureCost(creature)} energy`);
  }
}
