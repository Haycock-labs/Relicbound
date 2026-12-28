/**
 * The battle arithmetic. Pure rules with no randomness, so a server can replay them.
 * js/systems/battle/engine.js plays battles with these, the Codex explains them and tools/battle-sim.mjs tests them.
 * docs/BATTLE_SYSTEM.md explains the choices.
 */

/** Every creature has the same health, so an attack's power means the same thing against all of them. */
export const MAX_HEALTH = 10;
/** Each full step between attack and defence moves the damage by one. */
export const GAP_PER_DAMAGE = 3;
/** Every hit does something, and no creature falls to a single hit from full health. */
export const MIN_DAMAGE = 1;
export const MAX_DAMAGE = 6;
/** Taken off each attack made by a dazzled creature. */
export const DAZZLED_PENALTY = 1;
/** Energy gained at the start of each turn. Creatures begin a battle with none. */
export const ENERGY_PER_TURN = 1;

export const attackPower = (ability) => ability.effects.find(({ type }) => type === 'damage')?.power ?? 0;
export const isAttack = (ability) => attackPower(ability) > 0;

export function damageDealt({ power, attack, defence, dazzled = false }) {
  const gap = Math.trunc((attack - defence) / GAP_PER_DAMAGE);
  return Math.min(MAX_DAMAGE, Math.max(MIN_DAMAGE, power + gap - (dazzled ? DAZZLED_PENALTY : 0)));
}
