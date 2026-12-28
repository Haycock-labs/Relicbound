# Battle system

Battles are a card game for one player against computer opponents. Element advantages and passives are still to come.

Luke made two decisions on 28 December 2026 that replace parts of the Master Specification:

- 10 health on every creature, and one or two attacks each with a power sized against it. That replaces 3.7 and 3.8.
- A full card game instead of the 5 × 5 grid. That replaces 6.2 to 6.4. The rules, names and cards are Relicbound's own.

## How a battle is won

Each side is a Keeper with 20 health. Take the other Keeper to nothing to win.

## The deck

- 24 cards: eight different creatures with two copies of each, and one of each of the eight charms.
- The player chooses the eight creatures. Every Common can be borrowed from the Society at the start, and so can any creature the player has met, so somebody with one bonded creature still has a full deck.
- Creatures that come to the table on either side are added to the Codex, win or lose.

## A turn

1. Tired creatures wake. Burning takes 1 health from each burning creature.
2. Energy refills. It is 3 on a Keeper's first turn and grows by 1 each turn, up to 8. Unspent energy is lost.
3. Draw a card, except on the very first turn of the battle. With 8 cards in hand the new card is thrown away. With no cards left to draw, the Keeper loses 2 health instead.
4. In any order, play cards, use special moves, and attack once.
5. End the turn. Conditions on that side's creatures count down.

Each side starts with 5 cards. Whoever goes second starts with 7, because going first is an advantage.

## Creatures

- A creature costs 2 to 5 energy, worked out by `creatureCost` from its attack, defence, attack power, speed and special move. Rarity is not part of it.
- Each side can have five on the table.
- A new creature waits until its Keeper's next turn before it attacks or uses its special move. **Swift** creatures, with 8 speed or more, do not wait. Any creature that is not tired can block.
- Damage stays until it is healed. A creature with no health left is out of the battle.

## Attacking and blocking

- Choose any number of creatures to attack together. They become tired, so they cannot block until they wake.
- The other side then chooses blockers. Each blocks one attacker, and each attacker has one blocker at most.
- A blocked attacker and its blocker hit each other at the same moment.
- An attacker nobody blocks hits the Keeper.

## Damage

- **Damage is the attack's power, plus 1 for every full 3 points the attacker's attack is above the target's defence, or minus 1 for every full 3 points below.** A hit takes at least 1 and at most 6, so nothing falls to a single hit from full health.
- A Keeper is hit as if it had 6 defence.
- Charms do exactly what they say, whatever the target's defence.
- The only chance in a battle is the shuffle. The same attack on the same target always does the same damage.

Example: Cindrel has 6 attack and Mosskip has 5 defence. The gap is under 3, so an attack with power 4 takes 4 of Mosskip's 10 health.

## Special moves and conditions

A special move costs the energy shown on it and tires the creature.

- **An area** covers the chosen creature and those on either side of it.
- **Shields** last until they are used up. They do not add together: the larger one stays.
- **A push** tires its target, so it cannot block that turn.
- **Dazzled** takes 1 off each attack. **Burning** takes 1 health a turn. **Rooted** cannot attack. **Slowed** cannot block. **Silenced** cannot use its special move.

## Charms

| Charm | Cost | What it does |
| --- | --- | --- |
| Spent Match | 1 | Takes 3 from one foe. |
| Hot Tea | 1 | Gives 4 health back to one of yours. |
| Borrowed Umbrella | 1 | Shields one of yours for 4. |
| Last Orders | 2 | Wakes one of yours, so it can act again. |
| Lost Property | 2 | Draw 2 cards. |
| Power Cut | 2 | Takes 3 from the other Keeper. |
| Loose Slates | 3 | Takes 2 from every foe. |
| Third Rail | 4 | Takes 6 from one foe. |

They are in `js/data/charms.js`.

The rules are in `js/systems/battle/engine.js`. It uses a seed for the shuffle and no page code, so a server can replay a battle from its seed and list of actions.

## Opponents

`js/systems/battle/opponent.js` tries what is allowed on a copy of the battle, scores the result and takes the best. It is ordinary programming, not AI, and it never looks at the player's hand or at either deck.

| Level | What it does |
| --- | --- |
| Novice | Plays cards, attacks with everything and only blocks to avoid losing. No special moves |
| Steady | Uses special moves, attacks when it gains and blocks when the trade is good |
| Sharp | The same, and keeps some creatures back to block |

The six opponents and their decks are in `js/data/opponents.js`.

## Moves

Each creature has three:

| Slot | What it is |
| --- | --- |
| Attack | Free, power 2 or 3 |
| Special | A second attack for 22 creatures. The other 8 heal or shield, so they have one attack |
| Passive | Always on. Passives have no numbers yet |

## How the numbers were checked

`npm run balance` plays computer battles between random decks with the real rules. `tests/balance.test.mjs` checks these targets with fewer battles:

| Target | Result |
| --- | --- |
| Battles usually last 8 to 22 turns, counting both sides | Usually 10 to 18, with 13 in the middle. The shortest was 7 and the longest 31 |
| Going first is not decisive, 42% to 62% | Whoever goes first wins 53% |
| Decks with any given creature win 33% to 67% of the time | 41% (Topiarch) to 64% (Wickmoth) |
| Each level of opponent beats the one before it | Steady beats Novice 73%, Sharp beats Steady 62% |
| Every battle ends | Yes |

Look at Wickmoth first when the numbers are next changed, then Topiarch and Gantrix.

## Still to decide

- The element matrix. Nothing is stronger against anything else yet.
- What accuracy and resistance do. They are recorded, but the damage rule does not use them.
- Numbers for the passives.
- How levels change attack and defence without breaking the 10 health scale.
- Whether players choose their charms, and how new ones are earned.

## Set aside

These moves were written when each creature had two specials. They are free to use for new creatures or as rewards in Phase 5.

- **Moss Wall**: Grows a thick, springy cushion around a friend.
- **Undergrowth**: Roots lift the paving and catch at ankles.
- **Under the Pot**: Pulls down the rim and waits for it to be over.
- **Hedge Maze**: The way out was there a moment ago.
- **Behind the Paper**: Goes into one wall and comes out of another.
- **Smoke Tail**: Fans out its tail and vanishes behind the smoke.
- **Clamp**: Takes hold and does not let go.
- **Bellows Beat**: Fans its wings until everybody has their glow back.
- **Hush Now**: Stares until its target forgets what it was about to do.
- **Snuff Out**: Pinches out the brightest thing in the room.
- **No Return**: It knows where you live. It is not going there.
- **Cool Rain**: A very small cloud, for a very good friend.
- **Undertow**: Something takes hold from below.
- **Inside Out**: One gust, and everything nearby goes with it.
- **Sunken Hull**: Settles into the silt until only the boat is showing.
- **Tramline**: Runs the length of the street and arrives exactly on time.
- **Borrowed Minute**: Takes a moment from its target and keeps it.
- **Retune**: Finds a clearer signal, somewhere behind you.
- **Wrong Number**: The voice on the line is yours.
- **Magnet On**: Everything in your pockets leans towards it.
- **Lamp Dance**: Circles until nobody can look away.
- **Leaded Shell**: Lends out its shell, one pane each.
- **First Light**: For one moment nobody remembers being hurt.
- **Follow the Lamp**: It takes one step back, and so you take one step forward.
- **Set in Stone**: Refuses to move, very successfully.
- **Held Breath**: The whole room stops talking.
- **Lock-In**: Every door on the street closes together.
- **Double-Locked**: Turns the key twice and checks the handle.
