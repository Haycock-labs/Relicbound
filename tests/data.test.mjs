import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { ABILITIES, getAbility, STATUSES, TARGETS } from '../js/data/abilities.js';
import { CREATURES, getCreature, STARTERS } from '../js/data/creatures.js';
import { DISTRICTS, getDistrict } from '../js/data/districts.js';
import { ATTRIBUTE_BUDGET, ATTRIBUTES, CATEGORIES, ELEMENTS, RARITIES, ROLES } from '../js/data/elements.js';
import { isAttack, MAX_DAMAGE } from '../js/systems/battle-rules.js';
import { buildCreatureDoc } from '../tools/creature-doc.mjs';

const unique = (values) => new Set(values).size === values.length;

test('there are at least 15 creatures, with unique ids, names and numbers', () => {
  assert.ok(CREATURES.length >= 15);
  for (const key of ['id', 'name', 'number', 'epithet', 'description', 'rumour']) assert.ok(unique(CREATURES.map((creature) => creature[key])), key);
  assert.deepEqual(CREATURES.map((creature) => creature.number), CREATURES.map((_, i) => i + 1));
});

test('the starters are Mosskip, Cindrel and Noxling, with the elements in the specification', () => {
  assert.deepEqual(STARTERS.map(({ id, element }) => [id, element]), [['mosskip', 'verdant'], ['cindrel', 'ember'], ['noxling', 'umbral']]);
});

test('the roster covers every element, rarity and visual category', () => {
  for (const id of Object.keys(ELEMENTS)) assert.ok(CREATURES.some((creature) => creature.element === id), id);
  for (const id of Object.keys(RARITIES)) assert.ok(CREATURES.some((creature) => creature.rarity === id), id);
  for (const id of Object.keys(CATEGORIES)) assert.ok(CREATURES.filter((creature) => creature.category === id).length >= 5, id);
});

test('the first roster is 30 creatures, ten in each visual category', () => {
  assert.equal(CREATURES.length, 30);
  for (const id of Object.keys(CATEGORIES)) assert.equal(CREATURES.filter((creature) => creature.category === id).length, 10, id);
});

for (const creature of CREATURES) {
  test(`${creature.name} is complete and valid`, async () => {
    assert.match(creature.id, /^[a-z][a-z-]*$/);
    assert.ok(creature.description.length >= 60 && creature.rumour && creature.epithet);
    assert.ok(ELEMENTS[creature.element] && RARITIES[creature.rarity] && CATEGORIES[creature.category]);
    assert.ok(getDistrict(creature.habitat));
    assert.ok(creature.roles.length > 0 && creature.roles.every((role) => ROLES[role]));

    assert.deepEqual(Object.keys(creature.attributes), ATTRIBUTES.map(({ id }) => id));
    for (const { id, max } of ATTRIBUTES) assert.ok(Number.isInteger(creature.attributes[id]) && creature.attributes[id] > 0 && creature.attributes[id] <= max, id);

    assert.deepEqual(creature.abilities.map((id) => getAbility(id)?.slot), ['basic', 'active', 'passive']);
    for (const id of creature.abilities) assert.ok(getAbility(id).energy <= creature.attributes.energy, `${id} costs more than it can hold`);

    assert.ok(creature.attributes.health >= 4, 'even the smallest should survive a light hit');
    assert.ok(isAttack(getAbility(creature.abilities[0])), 'the first move is always an attack');

    assert.ok(creature.personality.temperament && creature.personality.traits.length >= 2 && creature.personality.lines.length >= 1);
    assert.ok(creature.artwork.alt.length > 20);
    const file = await stat(new URL(`../${creature.artwork.card}`, import.meta.url));
    assert.ok(file.size > 1000 && file.size < 150_000, 'artwork should suit mobile connections');
    if (creature.artwork.scene) assert.equal(creature.artwork.status, 'final');
    if (creature.artwork.scene) {
      const scene = await stat(new URL(`../${creature.artwork.scene}`, import.meta.url));
      assert.ok(scene.size > 1000 && scene.size < 150_000, 'the card scene should suit mobile connections');
    }
  });
}

test('rarity does not decide strength', () => {
  for (const creature of CREATURES) {
    const total = ATTRIBUTES.filter(({ id }) => id !== 'energy' && id !== 'health').reduce((sum, { id }) => sum + creature.attributes[id], 0);
    assert.equal(total, ATTRIBUTE_BUDGET, creature.name);
  }
});

test('creatures come in many sizes', () => {
  assert.ok(new Set(CREATURES.map(({ attributes }) => attributes.health)).size >= 8);
});

test('no creature is related to another', () => {
  for (const creature of CREATURES) {
    assert.ok(!('evolution' in creature), creature.name);
    const words = [creature.description, creature.epithet, creature.rumour].join(' ');
    for (const other of CREATURES) if (other !== creature) assert.ok(!words.includes(other.name), `${creature.name} mentions ${other.name}`);
  }
});

test('abilities are well formed and all in use', () => {
  assert.ok(unique(ABILITIES.map((ability) => ability.id)) && unique(ABILITIES.map((ability) => ability.name)));
  for (const ability of ABILITIES) {
    assert.ok(ELEMENTS[ability.element] && ability.description, ability.id);
    assert.ok(CREATURES.some((creature) => creature.abilities.includes(ability.id)), `${ability.id} is unused`);
    if (ability.slot !== 'passive') assert.ok(TARGETS[ability.target] && ability.effects.length && ability.animation && ability.vfx, ability.id);
    if (ability.slot === 'active') assert.ok(ability.energy > 0, ability.id);
    for (const { type, power } of ability.effects) if (['damage', 'heal', 'shield'].includes(type)) assert.ok(Number.isInteger(power) && power >= 1 && power < MAX_DAMAGE, ability.id);
    for (const effect of ability.effects) if (effect.type === 'status') assert.ok(STATUSES[effect.status], ability.id);
  }
});

test('every district has a place on the map and at least one creature', () => {
  for (const { id, position } of DISTRICTS) {
    assert.ok(position.x > 0 && position.x < 100 && position.y > 0 && position.y < 100);
    assert.ok(CREATURES.some((creature) => creature.habitat === id), id);
  }
});

test('the creature document matches the data (run `npm run creature-doc` if this fails)', async () => {
  const saved = await readFile(new URL('../docs/CREATURE_DATABASE.md', import.meta.url), 'utf8');
  assert.equal(saved.replace(/\r\n/g, '\n'), buildCreatureDoc());
});
