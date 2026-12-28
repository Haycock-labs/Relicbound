/**
 * Charms: cards that do one thing and are then spent. Every deck holds one of each for now.
 *
 * target   foe (one creature of theirs), friend (one of yours), foes, friends (everyone), keeper (theirs), self
 * effects  damage | heal | shield (health), ready (true: may attack again), draw (cards), wound (health a Keeper loses)
 */
export const CHARMS = Object.freeze([
  { id: 'spent-match', name: 'Spent Match', element: 'ember', cost: 1, target: 'foe', effects: { damage: 3 }, text: 'Takes 3 from one foe.' },
  { id: 'hot-tea', name: 'Hot Tea', element: 'verdant', cost: 1, target: 'friend', effects: { heal: 4 }, text: 'Gives 4 health back to one of yours.' },
  { id: 'borrowed-umbrella', name: 'Borrowed Umbrella', element: 'tidal', cost: 1, target: 'friend', effects: { shield: 4 }, text: 'Shields one of yours for 4.' },
  { id: 'last-orders', name: 'Last Orders', element: 'neutral', cost: 2, target: 'friend', effects: { ready: true }, text: 'Wakes one of yours, so it can act again.' },
  { id: 'lost-property', name: 'Lost Property', element: 'lumen', cost: 2, target: 'self', effects: { draw: 2 }, text: 'Draw 2 cards.' },
  { id: 'power-cut', name: 'Power Cut', element: 'umbral', cost: 2, target: 'keeper', effects: { wound: 3 }, text: 'Takes 3 from the other Keeper.' },
  { id: 'loose-slates', name: 'Loose Slates', element: 'neutral', cost: 3, target: 'foes', effects: { damage: 2 }, text: 'Takes 2 from every foe.' },
  { id: 'third-rail', name: 'Third Rail', element: 'volt', cost: 4, target: 'foe', effects: { damage: 6 }, text: 'Takes 6 from one foe.' },
].map(Object.freeze));

const byId = new Map(CHARMS.map((charm) => [charm.id, charm]));
export const getCharm = (id) => byId.get(id) ?? null;
