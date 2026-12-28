/**
 * Computer opponents, easiest first. Beating one opens the next. Names and wording are working ideas:
 * see docs/GAME_DESIGN.md. A deck is eight Relics, two copies of each.
 *
 * skill  a key of SKILLS in js/systems/battle/opponent.js
 * No opponent uses Withypede, Strikehare, Shuttersloth, a Legendary or a Mythic, so those are still a surprise.
 */
export const OPPONENTS = Object.freeze([
  {
    id: 'wren-abara', name: 'Wren Abara', role: 'Allotment keeper', district: 'mossgate', skill: 'novice',
    deck: ['potkin', 'cobblet', 'puddlemote', 'mosskip', 'wickmoth', 'mildread', 'trunkcall', 'brollop'],
    greeting: 'Mind the seedlings. Everything else out here can look after itself.',
    beaten: 'Well, the marrows never put up a fight like that.',
  },
  {
    id: 'dez-marlow', name: 'Dez Marlow', role: 'Kiln-yard scrapper', district: 'cinder-yards', skill: 'novice',
    deck: ['smoulderpip', 'squabble', 'latchet', 'cindrel', 'potkin', 'tramcoil', 'cobblet', 'trunkcall'],
    greeting: 'Mine come out fast. Hope you can count.',
    beaten: 'Fine. You can have the good bit of wall to sit on.',
  },
  {
    id: 'hob-tarn', name: 'Hob Tarn', role: 'Night lock-keeper', district: 'lowtide-locks', skill: 'steady',
    deck: ['brollop', 'wadelight', 'drainmaw', 'puddlemote', 'mildread', 'hushbell', 'mosskip', 'noxling'],
    greeting: 'Water is patient. So am I.',
    beaten: 'The level drops for everybody in the end.',
  },
  {
    id: 'ines-vantry', name: 'Ines Vantry', role: 'Clock restorer', district: 'glasswick', skill: 'steady',
    deck: ['tickspindle', 'panewhorl', 'hushbell', 'wickmoth', 'trunkcall', 'tramcoil', 'latchet', 'wadelight'],
    greeting: 'I have allowed eleven minutes for this.',
    beaten: 'Early. How annoying.',
  },
  {
    id: 'cass-orrin', name: 'Cass Orrin', role: 'Tower rigger', district: 'highgrid', skill: 'sharp',
    deck: ['tramcoil', 'clinkerjaw', 'squabble', 'smoulderpip', 'gantrix', 'tickspindle', 'cindrel', 'wickmoth'],
    greeting: 'Stay off the live rail, and keep up.',
    beaten: 'You read that better than I did.',
  },
  {
    id: 'night-conductor', name: 'The Night Conductor', role: 'Last tram on the Unlit Mile', district: 'unlit-mile', skill: 'sharp',
    deck: ['hackmare', 'marrowick', 'topiarch', 'noxling', 'gantrix', 'hushbell', 'tickspindle', 'drainmaw'],
    greeting: 'Tickets, please.',
    beaten: 'This is your stop, then. Well travelled.',
  },
].map(Object.freeze));

const byId = new Map(OPPONENTS.map((opponent) => [opponent.id, opponent]));
export const getOpponent = (id) => byId.get(id) ?? null;
export const isOpponentId = (id) => byId.has(id);
