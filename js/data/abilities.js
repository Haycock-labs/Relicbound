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
  basic('verdant', 'trowel-tap', 'Trowel Tap', 'Digs at your shoelaces until you move.', 1, 28),
  basic('verdant', 'shear-claw', 'Shear Claw', 'Blades that were left in the hedge, and that the hedge kept.', 1, 36),
  basic('verdant', 'damp-patch', 'Damp Patch', 'It was not there when you sat down.', 2, 28),
  active('verdant', 'under-the-pot', 'Under the Pot', 'Pulls down the rim and waits for it to be over.', 'self', 0, 2, 2, shield(44)),
  active('verdant', 'plant-ahead', 'Plant Ahead', 'Buries something small. You will find out later.', 'enemy', 4, 2, 2, damage(24), status('rooted', 1)),
  active('verdant', 'hedge-maze', 'Hedge Maze', 'The way out was there a moment ago.', 'area', 4, 4, 3, damage(28), status('rooted', 2)),
  active('verdant', 'hard-prune', 'Hard Prune', 'Cuts its target back to the wood.', 'enemy', 2, 3, 2, damage(56)),
  active('verdant', 'black-spores', 'Black Spores', 'Somebody should have opened a window.', 'area', 3, 3, 2, damage(26), status('slowed', 2)),
  active('verdant', 'behind-the-paper', 'Behind the Paper', 'Goes into one wall and comes out of another.', 'enemy', 4, 3, 2, step(3), damage(38), status('dazzled', 1)),
  passive('verdant', 'deep-roots', 'Deep Roots', 'Cannot be pushed or pulled while it has a shield.'),
  passive('verdant', 'rising-damp', 'Rising Damp', 'Enemies that start a turn beside it lose a little health.'),

  basic('ember', 'spark-nip', 'Spark Nip', 'A small bite that keeps on burning.', 1, 32),
  basic('ember', 'grate-bite', 'Grate Bite', 'Closes its jaw. The fire bars do the rest.', 1, 36),
  active('ember', 'ember-dash', 'Ember Dash', 'Darts past its target and leaves a line of sparks.', 'enemy', 3, 2, 1, step(2), damage(42)),
  active('ember', 'smoke-tail', 'Smoke Tail', 'Fans out its tail and vanishes behind the smoke.', 'area', 2, 2, 2, status('dazzled', 2)),
  active('ember', 'kiln-rush', 'Kiln Rush', 'Charges with every rib alight.', 'enemy', 3, 3, 2, step(2), damage(58)),
  active('ember', 'slag-breath', 'Slag Breath', 'Opens the grate and lets the furnace out.', 'area', 3, 4, 3, damage(48), status('burning', 2)),
  active('ember', 'clamp', 'Clamp', 'Takes hold and does not let go.', 'enemy', 1, 2, 2, damage(34), status('rooted', 1)),
  passive('ember', 'banked-coals', 'Banked Coals', 'Its next attack is stronger after a turn spent waiting.'),
  passive('ember', 'iron-appetite', 'Iron Appetite', 'Gains energy whenever it breaks a shield.'),
  basic('ember', 'cinder-sneeze', 'Cinder Sneeze', 'It did try to hold it in.', 2, 28),
  active('ember', 'bellows-beat', 'Bellows Beat', 'Fans its wings until everybody has their glow back.', 'allies', 5, 3, 3, heal(20)),
  active('ember', 'flue-dive', 'Flue Dive', 'Drops out of the chimney, and is back up it before you look.', 'enemy', 4, 2, 2, step(3), damage(38)),
  passive('ember', 'warm-air', 'Warm Air', 'Moves over obstacles, and over anyone standing in the way.'),

  basic('umbral', 'dusk-flit', 'Dusk Flit', 'Slips through your shadow and out the other side.', 2, 28),
  basic('umbral', 'cold-hand', 'Cold Hand', 'It only touches your sleeve.', 2, 30),
  active('umbral', 'hush-now', 'Hush Now', 'Stares until its target forgets what it was about to do.', 'enemy', 3, 2, 2, status('silenced', 1)),
  active('umbral', 'lights-out', 'Lights Out', 'Every lamp nearby goes off at once.', 'area', 3, 2, 2, damage(18), status('dazzled', 1)),
  active('umbral', 'falling-dark', 'Falling Dark', 'Folds its wings and becomes the night coming down.', 'enemy', 4, 3, 2, step(3), damage(56)),
  active('umbral', 'borrowed-breath', 'Borrowed Breath', 'Takes a little life, and means to give it back.', 'enemy', 3, 3, 2, damage(32), heal(20)),
  active('umbral', 'snuff-out', 'Snuff Out', 'Pinches out the brightest thing in the room.', 'enemy', 2, 3, 3, damage(44), status('silenced', 1)),
  passive('umbral', 'night-eyes', 'Night Eyes', 'Cannot be dazzled.'),
  passive('umbral', 'last-candle', 'Last Candle', 'Healing is weaker for every enemy standing beside it.'),
  basic('umbral', 'iron-hoof', 'Iron Hoof', 'You hear it after it lands.', 1, 36),
  active('umbral', 'last-fare', 'Last Fare', 'Pulls up beside you with the door already open.', 'enemy', 5, 3, 2, step(4), damage(48)),
  active('umbral', 'no-return', 'No Return', 'It knows where you live. It is not going there.', 'enemy', 1, 3, 3, damage(40), push(3)),
  passive('umbral', 'meter-running', 'Meter Running', 'Hits harder for each tile it has moved this turn.'),

  basic('tidal', 'splash-hello', 'Splash Hello', 'It only wanted to say hello.', 2, 26),
  basic('tidal', 'grate-snap', 'Drain Snap', 'You were standing too close.', 1, 36),
  active('tidal', 'ripple-ward', 'Ripple Ward', 'Rings of water turn a blow aside.', 'ally', 3, 2, 1, shield(30)),
  active('tidal', 'cool-rain', 'Cool Rain', 'A very small cloud, for a very good friend.', 'allies', 5, 3, 3, heal(20)),
  active('tidal', 'undertow', 'Undertow', 'Something takes hold from below.', 'enemy', 4, 2, 2, pull(2), status('slowed', 1)),
  active('tidal', 'swallow-whole', 'Swallow Whole', 'The street goes quiet, and then there is less street.', 'enemy', 1, 4, 3, damage(72)),
  passive('tidal', 'puddle-jump', 'Puddle Jump', 'Water never slows it down.'),
  passive('tidal', 'rising-water', 'Rising Water', 'Grows stronger each time an ally or enemy falls.'),
  basic('tidal', 'drip-flick', 'Drip Flick', 'Shakes itself dry, in your direction.', 2, 26),
  basic('tidal', 'anchor-drag', 'Anchor Drag', 'The chain goes tight first.', 2, 34),
  active('tidal', 'room-under-here', 'Room Under Here', 'Opens all the way and makes space for one more.', 'ally', 2, 2, 2, shield(38)),
  active('tidal', 'inside-out', 'Inside Out', 'One gust, and everything nearby goes with it.', 'area', 2, 3, 2, damage(22), push(2)),
  active('tidal', 'sunken-hull', 'Sunken Hull', 'Settles into the silt until only the boat is showing.', 'self', 0, 2, 2, shield(46)),
  active('tidal', 'all-hands', 'All Hands', 'Every porthole opens, and something reaches out of each one.', 'area', 2, 4, 3, damage(40), status('rooted', 1)),
  passive('tidal', 'waterproof', 'Waterproof', 'Cannot be set burning.'),
  passive('tidal', 'waterlogged', 'Waterlogged', 'Enemies beside it act later in the turn order.'),

  basic('volt', 'filament', 'Filament', 'A thread of white-hot light.', 3, 28),
  basic('volt', 'needle-step', 'Needle Step', 'Eight legs, each one a sharp point.', 1, 34),
  active('volt', 'live-wire', 'Live Wire', 'Coils once and discharges.', 'area', 3, 3, 2, damage(44)),
  active('volt', 'tramline', 'Tramline', 'Runs the length of the street and arrives exactly on time.', 'enemy', 5, 2, 2, step(4), damage(30)),
  active('volt', 'second-hand', 'Second Hand', 'Strikes one second before you see it move.', 'enemy', 2, 2, 1, damage(44)),
  active('volt', 'borrowed-minute', 'Borrowed Minute', 'Takes a moment from its target and keeps it.', 'enemy', 4, 2, 2, status('slowed', 2)),
  passive('volt', 'overhead-line', 'Overhead Line', 'Acts first in the opening round.'),
  passive('volt', 'on-the-hour', 'On the Hour', 'Gains extra energy every third turn.'),
  basic('volt', 'crackle-peck', 'Crackle Peck', 'Mostly static, with a beak in the middle.', 2, 26),
  basic('volt', 'receiver-swing', 'Receiver Swing', 'Hangs up on you, hard.', 2, 30),
  basic('volt', 'hook-strike', 'Hook Strike', 'It was holding still. Then it was not.', 2, 34),
  active('volt', 'crossed-lines', 'Crossed Lines', 'Plays two arguments at once until nobody can think.', 'area', 3, 3, 3, damage(16), status('silenced', 1)),
  active('volt', 'retune', 'Retune', 'Finds a clearer signal, somewhere behind you.', 'enemy', 4, 2, 2, step(2), damage(34)),
  active('volt', 'wrong-number', 'Wrong Number', 'The voice on the line is yours.', 'enemy', 5, 2, 2, damage(26), status('dazzled', 1)),
  active('volt', 'call-home', 'Call Home', 'Puts you through to somebody who is glad you rang.', 'ally', 5, 2, 2, heal(34)),
  active('volt', 'magnet-on', 'Magnet On', 'Everything in your pockets leans towards it.', 'enemies', 5, 3, 3, damage(14), pull(2)),
  active('volt', 'magnet-off', 'Magnet Off', 'It lets go. That is the dangerous part.', 'area', 3, 4, 3, damage(56)),
  passive('volt', 'good-reception', 'Good Reception', 'Allies beside it are more accurate.'),
  passive('volt', 'long-distance', 'Long Distance', 'Its abilities reach one tile further if it has not moved this turn.'),
  passive('volt', 'dead-still', 'Dead Still', 'Harder to hit until it makes its first attack.'),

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
  basic('lumen', 'lamplit-jab', 'Lamplit Jab', 'One quick stab, straight down the beam.', 2, 32),
  active('lumen', 'pool-of-light', 'Pool of Light', 'Stand inside it. Nothing else will.', 'allies', 5, 4, 3, shield(20), heal(14)),
  active('lumen', 'follow-the-lamp', 'Follow the Lamp', 'It takes one step back, and so you take one step forward.', 'enemy', 5, 2, 2, pull(2), status('dazzled', 1)),
  passive('lumen', 'dusk-till-dawn', 'Dusk till Dawn', 'Its light grows a little stronger each round, up to the fifth.'),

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
  basic('neutral', 'key-scratch', 'Key Scratch', 'Down the whole length of the paintwork.', 1, 30),
  active('neutral', 'double-locked', 'Double-Locked', 'Turns the key twice and checks the handle.', 'ally', 3, 2, 2, shield(34)),
  active('neutral', 'skeleton-key', 'Skeleton Key', 'There is a way in. There always is.', 'enemy', 2, 3, 2, damage(54)),
  passive('neutral', 'spare-key', 'Spare Key', 'Cannot be rooted.'),
]);

const byId = new Map(ABILITIES.map((entry) => [entry.id, entry]));
export const getAbility = (id) => byId.get(id) ?? null;
