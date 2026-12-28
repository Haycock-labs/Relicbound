# Battle system

The attacks and the damage rule are decided. The battle itself is Phase 4 and cannot be played yet.

Luke asked on 28 December 2026 for 10 health on every creature, and one or two attacks each with a power sized against it. That replaces two parts of the Master Specification: health as a different number for each creature (3.7), and two active abilities each (3.8).

## Rules

- Every creature has 10 health.
- Attack and defence run from 1 to 10 and are shown at the bottom of the card.
- **Damage is the attack's power, plus 1 for every full 3 points the attacker's attack is above the target's defence, or minus 1 for every full 3 points below.** A hit takes at least 1 and at most 6, so nothing falls to a single hit from full health.
- There is no luck in it. The same attack on the same target always does the same damage.
- Energy starts at 0 and rises by 1 each turn, up to the creature's energy attribute. The first attack is free. The special move costs 2 or 3.
- Dazzled takes 1 off each attack. Burning takes 1 health a turn. Silenced stops the special move. Slowed acts last. Rooted cannot move.
- Speed decides who acts first.

Example: Cindrel has 6 attack and Mosskip has 5 defence. The gap is under 3, so Ember Dash (power 4) takes 4 of Mosskip's 10 health.

## Moves

Each creature has three:

| Slot | What it is |
| --- | --- |
| Attack | Free, power 2 or 3 |
| Special | A second attack for 22 creatures. The other 8 heal or shield, so they have one attack |
| Passive | Always on. Passives have no numbers yet |

## How the numbers were checked

`npm run balance` plays every pair of creatures against each other, and 20,000 battles between random teams of five with three on the field. Both sides follow the same simple plan. `tests/balance.test.mjs` checks these targets with fewer battles:

| Target | Result |
| --- | --- |
| Nothing falls in fewer than 3 rounds, one against one | Yes. Most take 3 to 5, and the longest took 15 |
| Team battles usually last 6 to 14 rounds | 7 to 12, with 9 in the middle |
| Teams with any given creature win about 40% to 60% of the time. The test, with fewer battles, allows 37% to 63% | 39% (Potkin) to 59% (Kilnmarten) |
| Every evolved form does better than the form before it | Yes, for all four families |
| Every battle ends | Yes |

One against one is far less even, because creatures that hit an area or help a team are at their best in a team. The specification's battles are always between teams.

The simulation leaves out the grid, movement, range, elements, passives and swapping creatures. It cannot say whether a battle is fun, so the numbers need checking again when Phase 4 can be played.

## Still to decide

- The element matrix. Nothing is stronger against anything else yet.
- What accuracy and resistance do. They are recorded, but the damage rule does not use them.
- Numbers for the passives.
- How levels change attack and defence without breaking the 10 health scale.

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
