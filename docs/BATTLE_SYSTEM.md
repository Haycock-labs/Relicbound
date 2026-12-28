# Battle system

Battles are a card game for one player against computer opponents. Element advantages and passives are still to come.

Luke made these decisions on 28 December 2026. They replace parts of the Master Specification:

- One or two attacks for each creature, with a power sized against health. That replaces the two active abilities in 3.8.
- Each creature has its own health. An earlier rule gave all of them 10.
- A full card game instead of the 5 × 5 grid. That replaces 6.2 to 6.4. The rules, names and cards are Relicbound's own, as set out under "Keeping it our own".

## How a battle is won

Each side is a Keeper with 25 health. Take the other Keeper to nothing to win.

## The deck

- 24 cards: eight different creatures with two copies of each, and one of each of the eight charms.
- The player chooses the eight creatures. Every Common can be borrowed from the Society at the start, and so can any creature the player has met, so somebody with one bonded creature still has a full deck.
- Creatures that come to the table on either side are added to the Codex, win or lose.

## A turn

1. Tired creatures wake. Burning takes 1 health from each burning creature.
2. Energy refills. It is 3 on a Keeper's first turn and grows by 1 each turn, up to 8. Unspent energy is lost. **The Veil gives back:** a Keeper who lost creatures since their last turn began has 1 extra energy for each, up to 2.
3. Draw a card, except on the very first turn of the battle. With 8 cards in hand the new card is thrown away. With no cards left to draw, the Keeper loses 2 health instead.
4. In any order, play cards, use special moves, and attack once.
5. End the turn. Conditions on that side's creatures count down.

Each side starts with 5 cards. Whoever goes second starts with 7, because going first is an advantage.

## Creatures

- Health runs from 4 (Wickmoth and Tickspindle) to 15 (Tenebrick). Small creatures are cheap and quick to fall. Large ones cost more, last longer and mostly hit harder.
- A creature costs 1 to 6 energy, worked out by `creatureCost` from its health, attack, defence, attack power, speed and special move. Rarity is not part of it.
- Each side can have five on the table.
- A new creature waits until its Keeper's next turn before it attacks or uses its special move. **Swift** creatures, with 8 speed or more, do not wait. Any creature that is not tired can block.
- Damage stays until it is healed. A creature with no health left is out of the battle.

## Attacking and blocking

- Choose any number of creatures to attack together. They become tired, so they cannot block until they wake.
- The other side then chooses blockers. Each blocks one attacker, and each attacker has one blocker at most.
- A blocked attacker and its blocker hit each other at the same moment.
- An attacker nobody blocks hits the Keeper.

## Damage

- **Damage is the attack's power, plus 1 for every full 3 points the attacker's strength is above the target's defence, or minus 1 for every full 3 points below.** A hit takes at least 1 and at most 6, so only the smallest creatures can fall to a single hit.
- **Attack** on a card is the damage of its free attack, before strength and defence. **Strength** is the attribute called `attack` in the code.
- A Keeper is hit as if it had 6 defence.
- Charms do exactly what they say, whatever the target's defence.
- The only chance in a battle is the shuffle. The same attack on the same target always does the same damage.

Example: Cindrel has 6 strength and Mosskip has 6 defence. The gap is under 3, so an attack with power 4 takes 4 of Mosskip's 7 health.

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
| Novice | Plays creatures only. Attacks with everyone except its toughest creature, and blocks one attacker at a time. No charms or special moves |
| Steady | Uses charms and special moves, attacks when it gains and blocks when the trade is good |
| Sharp | The same, and keeps more creatures back to block |

In computer battles, Novice blocks about 76% of attacks, Steady 73% and Sharp 61%.

The six opponents and their decks are in `js/data/opponents.js`.

## Keeping it our own

Luke wants battles in the style of Magic: The Gathering, but not a copy. Copyright generally does not cover how a game is played. It can cover the wording of rules, names, art and card design, and a look that could be mistaken for another game brings other risks. This is a working guide, not legal advice, so ask a solicitor before selling the game.

What is shared with many card games: a shuffled deck, a hand, creatures, and attackers and blockers.

What is Relicbound's own:

- Energy grows by itself. There are no cards for it in the deck.
- Damage stays on creatures, and depends on attack against defence.
- Every creature has a special move, and conditions such as Rooted and Dazzled.
- The Veil gives energy to a Keeper who has lost creatures.
- Decks are always eight pairs and the charms, and Keepers have 25 health.
- Resting creatures fade and shrink. Do not turn cards sideways to show it.

When adding to the game, write rules in Relicbound's own words. Do not use another game's card names, symbols, keywords, frame or colour system.

## Moves

Each creature has three:

| Slot | What it is |
| --- | --- |
| Attack | Free, power 2 to 4 |
| Special | A second attack for 22 creatures. The other 8 heal or shield, so they have one attack |
| Passive | Always on. Passives have no numbers yet |

## How the numbers were checked

`npm run balance` plays computer battles between random decks with the real rules. `tests/balance.test.mjs` checks these targets with fewer battles:

| Target | Result |
| --- | --- |
| Battles usually last 8 to 26 turns, counting both sides | Usually 12 to 23, with 15 in the middle. The shortest was 9 and the longest 34 |
| Going first is not decisive, 42% to 62% | Whoever goes first wins 53% |
| Decks with any given creature win 33% to 67% of the time | 41% (Topiarch) to 60% (Wickmoth) |
| Each level of opponent beats the one before it | Steady beats Novice 76%, Sharp beats Steady 58% |
| Every battle ends | Yes |

Look at Topiarch and Gantrix first when the numbers are next changed.

## Still to decide

- The element matrix. Nothing is stronger against anything else yet.
- What accuracy and resistance do. They are recorded, but the damage rule does not use them.
- Numbers for the passives.
- Which frames and effects each level unlocks. Levels never change attack, health or moves.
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
