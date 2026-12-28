/**
 * Computer opponents, easiest first. Beating one opens the next. Names and wording are working ideas:
 * see docs/GAME_DESIGN.md. The first three in a team start on the field, and the rest wait in reserve.
 *
 * skill      a key of SKILLS in js/systems/battle/opponent.js
 * obstacles  tiles nobody can enter, counted from 0 at the top left, five to a row
 * No opponent uses a starter's evolved form, a Legendary or a Mythic, so those are still a surprise.
 */
export const OPPONENTS = Object.freeze([
  {
    id: 'wren-abara', name: 'Wren Abara', role: 'Allotment keeper', district: 'mossgate', skill: 'novice',
    team: ['potkin', 'cobblet', 'puddlemote'], obstacles: [],
    greeting: 'Mind the seedlings. Everything else out here can look after itself.',
    beaten: 'Well, the marrows never put up a fight like that.',
  },
  {
    id: 'dez-marlow', name: 'Dez Marlow', role: 'Kiln-yard scrapper', district: 'cinder-yards', skill: 'novice',
    team: ['smoulderpip', 'squabble', 'latchet', 'potkin', 'cobblet'], obstacles: [12],
    greeting: 'Five of mine. I hope you brought more than one.',
    beaten: 'Fine. You can have the good bit of wall to sit on.',
  },
  {
    id: 'hob-tarn', name: 'Hob Tarn', role: 'Night lock-keeper', district: 'lowtide-locks', skill: 'steady',
    team: ['brollop', 'wadelight', 'drainmaw', 'puddlemote', 'mildread'], obstacles: [10, 14],
    greeting: 'Water is patient. So am I.',
    beaten: 'The level drops for everybody in the end.',
  },
  {
    id: 'ines-vantry', name: 'Ines Vantry', role: 'Clock restorer', district: 'glasswick', skill: 'steady',
    team: ['tickspindle', 'panewhorl', 'hushbell', 'trunkcall', 'wickmoth'], obstacles: [11, 13],
    greeting: 'I have allowed eleven minutes for this.',
    beaten: 'Early. How annoying.',
  },
  {
    id: 'cass-orrin', name: 'Cass Orrin', role: 'Tower rigger', district: 'highgrid', skill: 'keen',
    team: ['tramcoil', 'clinkerjaw', 'squabble', 'mildread', 'wickmoth'], obstacles: [10, 12, 14],
    greeting: 'Stay off the live rail, and keep up.',
    beaten: 'You read that better than I did.',
  },
  {
    id: 'night-conductor', name: 'The Night Conductor', role: 'Last tram on the Unlit Mile', district: 'unlit-mile', skill: 'sharp',
    team: ['hackmare', 'topiarch', 'marrowick', 'gantrix', 'hushbell'], obstacles: [7, 17],
    greeting: 'Tickets, please.',
    beaten: 'This is your stop, then. Well travelled.',
  },
].map(Object.freeze));

const byId = new Map(OPPONENTS.map((opponent) => [opponent.id, opponent]));
export const getOpponent = (id) => byId.get(id) ?? null;
export const isOpponentId = (id) => byId.has(id);
