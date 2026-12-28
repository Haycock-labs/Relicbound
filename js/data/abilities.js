/**
 * Every creature's attacks, special moves and passives. js/systems/battle/engine.js carries them
 * out, apart from passives, which have no effect yet. tools/battle-sim.mjs checks the numbers. docs/BATTLE_SYSTEM.md has the rules.
 *
 * slot      basic | active | passive. Each creature has one of each.
 *           An active that does damage is a second attack. The others heal or shield.
 * target    who can be chosen: enemy, ally (includes itself), self, enemies, allies, area
 * range     how far it reached on the old grid. Card battles do not use it, or step
 * effects   list of { type: damage | heal | shield | status | push | step, ... }
 *           power is counted in health. Creatures have from 4 to 15
 * energy    cost to use, from the energy the Keeper has each turn
 * animation, vfx     names the 3D and effects layers will look up
 * upgrades  filled in by Phase 5
 */
export const ABILITY_SLOTS = Object.freeze({ basic: 'Attack', active: 'Special', passive: 'Passive' });
export const TARGETS = Object.freeze({
  enemy: 'One enemy', ally: 'One ally', self: 'Itself', enemies: 'All enemies', allies: 'All allies', area: 'An enemy and those beside it',
});
export const STATUSES = Object.freeze({
  burning: 'Loses 1 health each turn.',
  dazzled: 'Its attacks do 1 less damage.',
  rooted: 'Cannot attack.',
  silenced: 'Cannot use its special move.',
  slowed: 'Cannot block.',
});

const damage = (power) => ({ type: 'damage', power });
const heal = (power) => ({ type: 'heal', power });
const shield = (power) => ({ type: 'shield', power });
const status = (id, turns) => ({ type: 'status', status: id, turns });
const push = (tiles) => ({ type: 'push', tiles });
const step = (tiles) => ({ type: 'step', tiles });

function defineAbility(slot, element, id, name, description, rules = {}) {
  return Object.freeze({
    id, name, element, slot, description,
    target: null, range: 0, effects: [], energy: 0,
    animation: { basic: 'attack', active: 'ability', passive: null }[slot],
    vfx: slot === 'passive' ? null : `${element}-${slot}`,
    upgrades: [],
    ...rules,
  });
}
const basic = (element, id, name, description, range, power) =>
  defineAbility('basic', element, id, name, description, { target: 'enemy', range, effects: [damage(power)] });
const active = (element, id, name, description, target, range, energy, ...effects) =>
  defineAbility('active', element, id, name, description, { target, range, energy, effects });
const passive = (element, id, name, description) => defineAbility('passive', element, id, name, description);

export const ABILITIES = Object.freeze([
  basic('verdant', 'spring-heel', 'Spring Heel', 'Bounces off the nearest wall and lands feet first.', 1, 3),
  basic('verdant', 'willow-lash', 'Willow Lash', 'One long cane, bent back and let go.', 1, 3),
  active('verdant', 'dewlight', 'Dewlight', 'The bud on its head opens, and a wound closes.', 'ally', 3, 3, heal(3)),
  active('verdant', 'wicker-wall', 'Wicker Wall', 'Weaves itself round everyone, twice.', 'allies', 5, 3, shield(2)),
  passive('verdant', 'soft-landing', 'Soft Landing', 'The first blow it takes in each battle is cushioned by moss.'),
  passive('verdant', 'still-growing', 'Still Growing', 'Recovers a little health whenever it ends a turn without moving.'),
  basic('verdant', 'trowel-tap', 'Trowel Tap', 'Digs at your shoelaces until you move.', 1, 2),
  basic('verdant', 'shear-claw', 'Shear Claw', 'Blades that were left in the hedge, and that the hedge kept.', 1, 3),
  basic('verdant', 'damp-patch', 'Damp Patch', 'It was not there when you sat down.', 2, 2),
  active('verdant', 'plant-ahead', 'Plant Ahead', 'Buries something small. You will find out later.', 'enemy', 4, 2, damage(4), status('rooted', 1)),
  active('verdant', 'hard-prune', 'Hard Prune', 'Cuts its target back to the wood.', 'enemy', 2, 3, damage(5)),
  active('verdant', 'black-spores', 'Black Spores', 'Somebody should have opened a window.', 'area', 3, 3, damage(3), status('slowed', 2)),
  passive('verdant', 'deep-roots', 'Deep Roots', 'Cannot be pushed or pulled.'),
  passive('verdant', 'rising-damp', 'Rising Damp', 'Enemies that start a turn beside it lose a little health.'),

  basic('ember', 'spark-nip', 'Spark Nip', 'A small bite that keeps on burning.', 1, 2),
  basic('ember', 'scuff', 'Scuff', 'One back foot, dragged along the brickwork.', 1, 2),
  basic('ember', 'grate-bite', 'Grate Bite', 'Closes its jaw. The fire bars do the rest.', 1, 3),
  active('ember', 'ember-dash', 'Ember Dash', 'Darts past its target and leaves a line of sparks.', 'enemy', 3, 2, step(2), damage(4)),
  active('ember', 'strike-a-light', 'Strike a Light', 'Runs the length of the wall, and catches.', 'enemy', 3, 3, step(2), damage(5)),
  active('ember', 'slag-breath', 'Slag Breath', 'Opens the grate and lets the furnace out.', 'area', 3, 3, damage(2), status('burning', 1)),
  passive('ember', 'banked-coals', 'Banked Coals', 'Its next attack is stronger after a turn spent waiting.'),
  passive('ember', 'dry-tinder', 'Dry Tinder', 'Hits harder the first time it attacks.'),
  passive('ember', 'iron-appetite', 'Iron Appetite', 'Gains energy whenever it breaks a shield.'),
  basic('ember', 'cinder-sneeze', 'Cinder Sneeze', 'It did try to hold it in.', 2, 2),
  active('ember', 'flue-dive', 'Flue Dive', 'Drops out of the chimney, and is back up it before you look.', 'enemy', 4, 2, step(3), damage(4)),
  passive('ember', 'warm-air', 'Warm Air', 'Moves over obstacles, and over anyone standing in the way.'),

  basic('umbral', 'dusk-flit', 'Dusk Flit', 'Slips through your shadow and out the other side.', 2, 2),
  basic('umbral', 'long-reach', 'Long Reach', 'You thought you were out of the way.', 2, 2),
  basic('umbral', 'cold-hand', 'Cold Hand', 'It only touches your sleeve.', 2, 3),
  active('umbral', 'lights-out', 'Lights Out', 'Every lamp nearby goes off at once.', 'area', 3, 2, damage(2), status('dazzled', 1)),
  active('umbral', 'closing-time', 'Closing Time', 'Brings the shutter down, all at once.', 'enemy', 2, 3, damage(4), status('silenced', 1)),
  active('umbral', 'borrowed-breath', 'Borrowed Breath', 'Takes a little life, and means to give it back.', 'enemy', 3, 3, damage(3), heal(2)),
  passive('umbral', 'night-eyes', 'Night Eyes', 'Cannot be dazzled.'),
  passive('umbral', 'after-hours', 'After Hours', 'Is harder to hurt while it rests.'),
  passive('umbral', 'last-candle', 'Last Candle', 'Healing is weaker for every enemy standing beside it.'),
  basic('umbral', 'iron-hoof', 'Iron Hoof', 'You hear it after it lands.', 1, 3),
  active('umbral', 'last-fare', 'Last Fare', 'Pulls up beside you with the door already open.', 'enemy', 5, 3, step(4), damage(5)),
  passive('umbral', 'meter-running', 'Meter Running', 'Hits harder for each tile it has moved this turn.'),

  basic('tidal', 'splash-hello', 'Splash Hello', 'It only wanted to say hello.', 2, 3),
  basic('tidal', 'grate-snap', 'Drain Snap', 'You were standing too close.', 1, 3),
  active('tidal', 'ripple-ward', 'Ripple Ward', 'Rings of water turn a blow aside.', 'ally', 3, 3, shield(3)),
  active('tidal', 'swallow-whole', 'Swallow Whole', 'The street goes quiet, and then there is less street.', 'enemy', 1, 3, damage(5)),
  passive('tidal', 'puddle-jump', 'Puddle Jump', 'Water never slows it down.'),
  passive('tidal', 'rising-water', 'Rising Water', 'Grows stronger each time an ally or enemy falls.'),
  basic('tidal', 'drip-flick', 'Drip Flick', 'Shakes itself dry, in your direction.', 2, 3),
  basic('tidal', 'anchor-drag', 'Anchor Drag', 'The chain goes tight first.', 2, 3),
  active('tidal', 'room-under-here', 'Room Under Here', 'Opens all the way and makes space for one more.', 'ally', 2, 2, shield(3)),
  active('tidal', 'all-hands', 'All Hands', 'Every porthole opens, and something reaches out of each one.', 'area', 2, 3, damage(3), status('rooted', 1)),
  passive('tidal', 'waterproof', 'Waterproof', 'Cannot be set burning.'),
  passive('tidal', 'waterlogged', 'Waterlogged', 'Enemies beside it act later in the turn order.'),

  basic('volt', 'filament', 'Filament', 'A thread of white-hot light.', 3, 2),
  basic('volt', 'needle-step', 'Needle Step', 'Eight legs, each one a sharp point.', 1, 2),
  active('volt', 'live-wire', 'Live Wire', 'Coils once and discharges.', 'area', 3, 3, damage(3)),
  active('volt', 'second-hand', 'Second Hand', 'Strikes one second before you see it move.', 'enemy', 2, 2, damage(4)),
  passive('volt', 'overhead-line', 'Overhead Line', 'Acts first in the opening round.'),
  passive('volt', 'on-the-hour', 'On the Hour', 'Gains extra energy every third turn.'),
  basic('volt', 'crackle-peck', 'Crackle Peck', 'Mostly static, with a beak in the middle.', 2, 2),
  basic('volt', 'receiver-swing', 'Receiver Swing', 'Hangs up on you, hard.', 2, 3),
  basic('volt', 'hook-strike', 'Hook Strike', 'It was holding still. Then it was not.', 2, 3),
  active('volt', 'crossed-lines', 'Crossed Lines', 'Plays two arguments at once until nobody can think.', 'area', 3, 3, damage(2), status('silenced', 1)),
  active('volt', 'call-home', 'Call Home', 'Puts you through to somebody who is glad you rang.', 'ally', 5, 3, heal(3)),
  active('volt', 'magnet-off', 'Magnet Off', 'It lets go. That is the dangerous part.', 'area', 3, 3, damage(3)),
  passive('volt', 'good-reception', 'Good Reception', 'Allies beside it are more accurate.'),
  passive('volt', 'long-distance', 'Long Distance', 'Its abilities reach one tile further if it has not moved this turn.'),
  passive('volt', 'dead-still', 'Dead Still', 'Harder to hit until it makes its first attack.'),

  basic('lumen', 'glint', 'Glint', 'A flash of light, straight to the eyes.', 3, 3),
  basic('lumen', 'waking-strike', 'Waking Strike', 'It has not opened its eyes yet.', 2, 3),
  active('lumen', 'light-left-on', 'Light Left On', 'A lit window, so you can find your way back.', 'ally', 4, 3, heal(3)),
  active('lumen', 'stained-light', 'Stained Light', 'Turns its shell to the sun and picks a colour for you.', 'enemies', 5, 3, damage(2)),
  active('lumen', 'fault-line', 'Fault Line', 'The ground splits, and there is morning underneath.', 'area', 5, 3, damage(3)),
  passive('lumen', 'porch-light', 'Porch Light', 'Allies beside it are harder to hit.'),
  passive('lumen', 'coloured-shade', 'Coloured Shade', 'Takes less damage from the element that hit it last.'),
  passive('lumen', 'older-than-roads', 'Older Than Roads', 'Cannot be rooted, pushed or pulled.'),
  basic('lumen', 'lamplit-jab', 'Lamplit Jab', 'One quick stab, straight down the beam.', 2, 3),
  active('lumen', 'pool-of-light', 'Pool of Light', 'Stand inside it. Nothing else will.', 'allies', 5, 3, shield(1), heal(1)),
  passive('lumen', 'dusk-till-dawn', 'Dusk till Dawn', 'Its light grows a little stronger each round, up to the fifth.'),

  basic('neutral', 'kerb-roll', 'Kerb Roll', 'Tucks in and rolls downhill. There is always a downhill.', 2, 3),
  basic('neutral', 'low-note', 'Low Note', 'You feel it in your teeth.', 3, 3),
  basic('neutral', 'brick-fist', 'Brick Fist', 'Two storeys of it.', 1, 4),
  active('neutral', 'make-way', 'Make Way', 'Keeps walking. It is up to you to step aside.', 'enemy', 1, 2, damage(4), push(2)),
  active('neutral', 'soundless-toll', 'Soundless Toll', 'A note nobody hears, and everybody feels better for.', 'allies', 5, 3, heal(2)),
  active('neutral', 'eviction', 'Eviction', 'You no longer live here.', 'enemy', 2, 3, damage(4), push(2)),
  passive('neutral', 'load-bearing', 'Load Bearing', 'Takes part of every blow aimed at an ally beside it.'),
  passive('neutral', 'quiet-room', 'Quiet Room', 'Enemies beside it pay one more energy for special moves.'),
  basic('neutral', 'key-scratch', 'Key Scratch', 'Down the whole length of the paintwork.', 1, 3),
  active('neutral', 'skeleton-key', 'Skeleton Key', 'There is a way in. There always is.', 'enemy', 2, 3, damage(5)),
  passive('neutral', 'spare-key', 'Spare Key', 'Cannot be rooted.'),
]);

const byId = new Map(ABILITIES.map((entry) => [entry.id, entry]));
export const getAbility = (id) => byId.get(id) ?? null;
