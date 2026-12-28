/**
 * The battle arithmetic. Pure rules with no randomness, so a server can replay them.
 * js/systems/battle/engine.js plays battles with these, the Codex explains them and tools/battle-sim.mjs tests them.
 * docs/BATTLE_SYSTEM.md explains the choices.
 */

/** Each full step between attack and defence moves the damage by one. */
export const GAP_PER_DAMAGE = 3;
/** Every hit does something, and none can take a large creature out at once. */
export const MIN_DAMAGE = 1;
export const MAX_DAMAGE = 6;
/** Taken off each attack made by a dazzled creature. */
export const DAZZLED_PENALTY = 1;

export const attackPower = (ability) => ability.effects.find(({ type }) => type === 'damage')?.power ?? 0;
export const isAttack = (ability) => attackPower(ability) > 0;

export function damageDealt({ power, attack, defence, dazzled = false }) {
  const gap = Math.trunc((attack - defence) / GAP_PER_DAMAGE);
  return Math.min(MAX_DAMAGE, Math.max(MIN_DAMAGE, power + gap - (dazzled ? DAZZLED_PENALTY : 0)));
}
