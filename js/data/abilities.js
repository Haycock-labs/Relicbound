/**
 * Ability definitions, ready for the Phase 4 battle engine. Nothing resolves them yet, and the
 * numbers are first-pass values that have not been balanced.
 *
 * slot      basic | active | passive. Each creature has one basic, two active and one passive.
 * target    who can be chosen: enemy, ally (includes itself), self, enemies, allies, area
 * range     reach in tiles on the 5 x 5 grid, 0 for itself
 * effects   list of { type: damage | heal | shield | status | push | pull | step, ... }
 * energy, cooldown   cost to use, and turns before it can be used again
 * animation, vfx     names the 3D and effects layers will look up
 * upgrades  filled in by Phase 5
 */
export const ABILITY_SLOTS = Object.freeze({ basic: 'Basic', active: 'Active', passive: 'Passive' });
export const TARGETS = Object.freeze({
  enemy: 'One enemy', ally: 'One ally', self: 'Itself', enemies: 'All enemies', allies: 'All allies', area: 'An area',
});
export const STATUSES = Object.freeze({
  burning: 'Loses health each turn.',
  dazzled: 'Accuracy is lowered.',
  rooted: 'Cannot move.',
  silenced: 'Cannot use active abilities.',
  slowed: 'Acts later in the turn order.',
});

const damage = (power) => ({ type: 'damage', power });
const heal = (power) => ({ type: 'heal', power });
const shield = (power) => ({ type: 'shield', power });
const status = (id, turns) => ({ type: 'status', status: id, turns });
const push = (tiles) => ({ type: 'push', tiles });
const pull = (tiles) => ({ type: 'pull', tiles });
const step = (tiles) => ({ type: 'step', tiles });

function defineAbility(slot, element, id, name, description, rules = {}) {
  return Object.freeze({
    id, name, element, slot, description,
    target: null, range: 0, effects: [], energy: 0, cooldown: 0,
    animation: { basic: 'attack', active: 'ability', passive: null }[slot],
    vfx: slot === 'passive' ? null : `${element}-${slot}`,
    upgrades: [],
    ...rules,
  });
}
const basic = (element, id, name, description, range = 1, power = 30) =>
  defineAbility('basic', element, id, name, description, { target: 'enemy', range, effects: [damage(power)] });
const active = (element, id, name, description, target, range, energy, cooldown, ...effects) =>
  defineAbility('active', element, id, name, description, { target, range, energy, cooldown, effects });
const passive = (element, id, name, description) => defineAbility('passive', element, id, name, description);

export const ABILITIES = Object.freeze([
  basic('verdant', 'spring-heel', 'Spring Heel', 'Bounces off the nearest wall and lands feet first.'),
  basic('verdant', 'bramble-sweep', 'Bramble Sweep', 'One slow swing of the antlers clears a path.', 1, 34),
  active('verdant', 'dewlight', 'Dewlight', 'The bud on its head opens, and a wound closes.', 'ally', 3, 2, 1, heal(35)),
  active('verdant', 'moss-wall', 'Moss Wall', 'Grows a thick, springy cushion around a friend.', 'ally', 2, 2, 2, shield(35)),
  active('verdant', 'fern-mantle', 'Fern Mantle', 'Unrolls its mane over everyone behind it.', 'allies', 5, 3, 3, shield(25)),
  active('verdant', 'undergrowth', 'Undergrowth', 'Roots lift the paving and catch at ankles.', 'area', 3, 3, 2, damage(20), status('rooted', 1)),
  passive('verdant', 'soft-landing', 'Soft Landing', 'The first blow it takes in each battle is cushioned by moss.'),
  passive('verdant', 'evergreen', 'Evergreen', 'Recovers a little health whenever it ends a turn without moving.'),

  basic('ember', 'spark-nip', 'Spark Nip', 'A small bite that keeps on burning.', 1, 32),
  basic('ember', 'grate-bite', 'Grate Bite', 'Closes its jaw. The fire bars do the rest.', 1, 36),
  active('ember', 'ember-dash', 'Ember Dash', 'Darts past its target and leaves a line of sparks.', 'enemy', 3, 2, 1, step(2), damage(42)),
  active('ember', 'smoke-tail', 'Smoke Tail', 'Fans out its tail and vanishes behind the smoke.', 'area', 2, 2, 2, status('dazzled', 2)),
  active('ember', 'kiln-rush', 'Kiln Rush', 'Charges with every rib alight.', 'enemy', 3, 3, 2, step(2), damage(58)),
  active('ember', 'slag-breath', 'Slag Breath', 'Opens the grate and lets the furnace out.', 'area', 3, 4, 3, damage(48), status('burning', 2)),
  active('ember', 'clamp', 'Clamp', 'Takes hold and does not let go.', 'enemy', 1, 2, 2, damage(34), status('rooted', 1)),
  passive('ember', 'banked-coals', 'Banked Coals', 'Its next attack is stronger after a turn spent waiting.'),
  passive('ember', 'iron-appetite', 'Iron Appetite', 'Gains energy whenever it breaks a shield.'),

  basic('umbral', 'dusk-flit', 'Dusk Flit', 'Slips through your shadow and out the other side.', 2, 28),
  basic('umbral', 'cold-hand', 'Cold Hand', 'It only touches your sleeve.', 2, 30),
  active('umbral', 'hush-now', 'Hush Now', 'Stares until its target forgets what it was about to do.', 'enemy', 3, 2, 2, status('silenced', 1)),
  active('umbral', 'lights-out', 'Lights Out', 'Every lamp nearby goes off at once.', 'area', 3, 2, 2, damage(18), status('dazzled', 1)),
  active('umbral', 'falling-dark', 'Falling Dark', 'Folds its wings and becomes the night coming down.', 'enemy', 4, 3, 2, step(3), damage(56)),
  active('umbral', 'borrowed-breath', 'Borrowed Breath', 'Takes a little life, and means to give it back.', 'enemy', 3, 3, 2, damage(32), heal(20)),
  active('umbral', 'snuff-out', 'Snuff Out', 'Pinches out the brightest thing in the room.', 'enemy', 2, 3, 3, damage(44), status('silenced', 1)),
  passive('umbral', 'night-eyes', 'Night Eyes', 'Cannot be dazzled.'),
  passive('umbral', 'last-candle', 'Last Candle', 'Healing is weaker for every enemy standing beside it.'),

  basic('tidal', 'splash-hello', 'Splash Hello', 'It only wanted to say hello.', 2, 26),
  basic('tidal', 'grate-snap', 'Drain Snap', 'You were standing too close.', 1, 36),
  active('tidal', 'ripple-ward', 'Ripple Ward', 'Rings of water turn a blow aside.', 'ally', 3, 2, 1, shield(30)),
  active('tidal', 'cool-rain', 'Cool Rain', 'A very small cloud, for a very good friend.', 'allies', 5, 3, 3, heal(20)),
  active('tidal', 'undertow', 'Undertow', 'Something takes hold from below.', 'enemy', 4, 2, 2, pull(2), status('slowed', 1)),
  active('tidal', 'swallow-whole', 'Swallow Whole', 'The street goes quiet, and then there is less street.', 'enemy', 1, 4, 3, damage(72)),
  passive('tidal', 'puddle-jump', 'Puddle Jump', 'Water never slows it down.'),
  passive('tidal', 'rising-water', 'Rising Water', 'Grows stronger each time an ally or enemy falls.'),

  basic('volt', 'filament', 'Filament', 'A thread of white-hot light.', 3, 28),
  basic('volt', 'needle-step', 'Needle Step', 'Eight legs, each one a sharp point.', 1, 34),
  active('volt', 'live-wire', 'Live Wire', 'Coils once and discharges.', 'area', 3, 3, 2, damage(44)),
  active('volt', 'tramline', 'Tramline', 'Runs the length of the street and arrives exactly on time.', 'enemy', 5, 2, 2, step(4), damage(30)),
  active('volt', 'second-hand', 'Second Hand', 'Strikes one second before you see it move.', 'enemy', 2, 2, 1, damage(44)),
  active('volt', 'borrowed-minute', 'Borrowed Minute', 'Takes a moment from its target and keeps it.', 'enemy', 4, 2, 2, status('slowed', 2)),
  passive('volt', 'overhead-line', 'Overhead Line', 'Acts first in the opening round.'),
  passive('volt', 'on-the-hour', 'On the Hour', 'Gains extra energy every third turn.'),

  basic('lumen', 'glint', 'Glint', 'A flash of light, straight to the eyes.', 3, 26),
  basic('lumen', 'waking-strike', 'Waking Strike', 'It has not opened its eyes yet.', 2, 34),
  active('lumen', 'lamp-dance', 'Lamp Dance', 'Circles until nobody can look away.', 'area', 3, 2, 2, status('dazzled', 1), damage(18)),
  active('lumen', 'light-left-on', 'Light Left On', 'A lit window, so you can find your way back.', 'ally', 4, 2, 1, heal(30)),
  active('lumen', 'stained-light', 'Stained Light', 'Turns its shell to the sun and picks a colour for you.', 'enemies', 5, 3, 3, damage(24)),
  active('lumen', 'leaded-shell', 'Leaded Shell', 'Lends out its shell, one pane each.', 'allies', 5, 3, 3, shield(24)),
  active('lumen', 'fault-line', 'Fault Line', 'The ground splits, and there is morning underneath.', 'area', 5, 4, 3, damage(52)),
  active('lumen', 'first-light', 'First Light', 'For one moment nobody remembers being hurt.', 'allies', 5, 4, 4, heal(30)),
  passive('lumen', 'porch-light', 'Porch Light', 'Allies beside it are harder to hit.'),
  passive('lumen', 'coloured-shade', 'Coloured Shade', 'Takes less damage from the element that hit it last.'),
  passive('lumen', 'older-than-roads', 'Older Than Roads', 'Cannot be rooted, pushed or pulled.'),

  basic('neutral', 'kerb-roll', 'Kerb Roll', 'Tucks in and rolls downhill. There is always a downhill.', 2, 28),
  basic('neutral', 'low-note', 'Low Note', 'You feel it in your teeth.', 3, 26),
  basic('neutral', 'brick-fist', 'Brick Fist', 'Two storeys of it.', 1, 38),
  active('neutral', 'set-in-stone', 'Set in Stone', 'Refuses to move, very successfully.', 'self', 0, 2, 2, shield(48)),
  active('neutral', 'make-way', 'Make Way', 'Keeps walking. It is up to you to step aside.', 'enemy', 1, 2, 1, damage(30), push(2)),
  active('neutral', 'soundless-toll', 'Soundless Toll', 'A note nobody hears, and everybody feels better for.', 'allies', 5, 3, 3, heal(24)),
  active('neutral', 'held-breath', 'Held Breath', 'The whole room stops talking.', 'area', 3, 3, 3, status('silenced', 1)),
  active('neutral', 'eviction', 'Eviction', 'You no longer live here.', 'enemy', 2, 4, 3, damage(60), push(2)),
  active('neutral', 'lock-in', 'Lock-In', 'Every door on the street closes together.', 'enemies', 5, 3, 4, status('rooted', 1)),
  passive('neutral', 'load-bearing', 'Load Bearing', 'Takes part of every blow aimed at an ally beside it.'),
  passive('neutral', 'quiet-room', 'Quiet Room', 'Enemies beside it pay one more energy for active abilities.'),
]);

const byId = new Map(ABILITIES.map((entry) => [entry.id, entry]));
export const getAbility = (id) => byId.get(id) ?? null;
