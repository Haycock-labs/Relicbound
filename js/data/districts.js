/**
 * Districts of Bellwether City. `position` is a percentage on the city map in the Explore screen, and `line` names
 * the crack in the Veil that runs under it.
 * Names and layout are working ideas: see docs/GAME_DESIGN.md.
 */
export const DISTRICTS = Object.freeze([
  { id: 'mossgate', name: 'Mossgate', line: 'jade', position: { x: 16, y: 24 }, description: 'Terraces the gardens took back. Every paving slab here has something growing under it, and some of it is listening.' },
  { id: 'highgrid', name: 'Highgrid', line: 'jade', position: { x: 50, y: 14 }, description: 'Tower blocks and tram wire. The lights never quite agree on which windows should be lit.' },
  { id: 'glasswick', name: 'Glasswick', line: 'both', position: { x: 50, y: 48 }, description: 'The old clock and chapel quarter. Coloured glass, stopped watches, bells that ring without a sound.' },
  { id: 'cinder-yards', name: 'Cinder Yards', line: 'jade', position: { x: 84, y: 68 }, description: 'Kilns and furnaces that were shut down years ago. They are still warm.' },
  { id: 'lowtide-locks', name: 'Lowtide Locks', line: 'blue', position: { x: 18, y: 72 }, description: 'Canals, culverts and storm drains. Keep your feet back from the grates after rain.' },
  { id: 'unlit-mile', name: 'The Unlit Mile', line: 'blue', position: { x: 82, y: 32 }, description: 'One long road where no street lamp has ever stayed on. Nobody agrees on how long it is.' },
]);

const byId = new Map(DISTRICTS.map((district) => [district.id, district]));
export const getDistrict = (id) => byId.get(id) ?? null;
