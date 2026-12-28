/**
 * Card looks. A look changes how a card is drawn and nothing else, so it never matters in a battle.
 *
 * level  the card's level that unlocks it
 * bond   or the bond that unlocks it, for a creature the player has bonded with
 */
export const LOOKS = Object.freeze([
  { id: 'classic', name: 'Classic', level: 1 },
  { id: 'silver', name: 'Silver', level: 2 },
  { id: 'element', name: 'Element', level: 3 },
  { id: 'foil', name: 'Foil', level: 4 },
  { id: 'midnight', name: 'Midnight', level: 5 },
  { id: 'keepsake', name: 'Keepsake', bond: 45 },
]);
export const isLookId = (id) => LOOKS.some((look) => look.id === id);
