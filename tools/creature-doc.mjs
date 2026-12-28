/** Writes docs/CREATURE_DATABASE.md from the game data. Run with `npm run creature-doc`. */
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { getAbility, TARGETS } from '../js/data/abilities.js';
import { CREATURES, getCreature } from '../js/data/creatures.js';
import { getDistrict } from '../js/data/districts.js';
import { ATTRIBUTE_BUDGET, ATTRIBUTES, CATEGORIES, ELEMENTS, RARITIES, ROLES } from '../js/data/elements.js';

const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((row) => `| ${row.join(' | ')} |`).join('\n');

const EFFECT_WORDS = { damage: 'power', heal: 'heals', shield: 'shields' };
const describe = ({ name, effects, energy, target }) => {
  const facts = effects.filter(({ type }) => EFFECT_WORDS[type]).map(({ type, power }) => `${EFFECT_WORDS[type]} ${power}`);
  if (energy) facts.push(TARGETS[target].toLowerCase(), `${energy} energy`);
  return facts.length ? `${name} (${facts.join(', ')})` : name;
};

export const buildCreatureDoc = () => `# Creature database

Made from the game data by \`npm run creature-doc\`. Edit \`js/data/creatures/\`, not this file.

There are ${CREATURES.length} creatures: ${Object.values(CATEGORIES).map(({ id, name }) => `${CREATURES.filter((creature) => creature.category === id).length} ${name.toLowerCase()}`).join(', ')}. The target for the first full roster is 30.

## Roster

${table(['No.', 'Name', 'Element', 'Rarity', 'Category', 'Role', 'Found in', 'Evolves into'], CREATURES.map((creature) => [
  creature.number, creature.name, ELEMENTS[creature.element].name, RARITIES[creature.rarity].name, CATEGORIES[creature.category].name,
  creature.roles.map((role) => ROLES[role]).join(', '), getDistrict(creature.habitat).name,
  creature.evolution?.to ? `${getCreature(creature.evolution.to.id).name}, level ${creature.evolution.to.level}` : '',
]))}

## Attributes at level 1

Health runs from 4 to 15, and bigger creatures cost more energy to play. Leaving health and energy aside, a creature that can still evolve has ${ATTRIBUTE_BUDGET.canEvolve} points in total, and every other creature has ${ATTRIBUTE_BUDGET.fullyGrown}. Rarity makes no difference. [BATTLE_SYSTEM.md](BATTLE_SYSTEM.md) explains what the numbers do and how they were checked.

${table(['Name', ...ATTRIBUTES.map(({ name }) => name)], CREATURES.map((creature) => [creature.name, ...ATTRIBUTES.map(({ id }) => creature.attributes[id])]))}

## Attacks and abilities

${table(['Name', 'Attack', 'Special', 'Passive'], CREATURES.map((creature) => [creature.name, ...creature.abilities.map((id) => describe(getAbility(id)))]))}
`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await writeFile(new URL('../docs/CREATURE_DATABASE.md', import.meta.url), buildCreatureDoc());
  console.log('docs/CREATURE_DATABASE.md updated');
}
