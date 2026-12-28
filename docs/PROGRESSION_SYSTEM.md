# Progression system

## Society rank

Society experience raises the player's rank. Reaching rank `n` takes `20 x n x (n - 1)` experience in total: 0, 40, 120, 240, 400 and so on. The only source today is sharing an evening, worth 20. Phase 5 and 6 should add several more, so no single activity is the only way forward.

## Bond

Each creature the player owns has a bond from 0 to 100. Sharing an evening adds 5.

| Bond | Rank |
| --- | --- |
| 0 | New bond |
| 20 | Familiar |
| 45 | Trusted |
| 75 | Devoted |
| 100 | Relicbound |

Bond has no effect on combat attributes.

## Card levels

Luke decided on 28 December 2026 that levels change looks only. They never change attack, health, cost or moves, so every battle stays fair.

A card earns 1 point for each finished battle it was played in, and 2 if that battle was won. Leaving a battle early earns nothing, and points can't be bought. Borrowed cards earn points too, because most of a new player's deck is borrowed.

| Level | Points in total | Look |
| --- | --- | --- |
| 1 | 0 | Classic |
| 2 | 2 | Silver |
| 3 | 6 | Element, in the creature's own colour |
| 4 | 12 | Foil, with a moving sheen |
| 5 | 20 | Midnight, dark with a glowing edge |

A sixth look, Keepsake, needs a Trusted bond (45), so only a bonded creature can have it. The player picks a look on the creature's Codex page. It shows in the collection, the deck builder and on the player's side in battle.

The numbers and the looks are working choices that Luke has not confirmed. They live in `js/systems/card-levels.js` and `js/data/looks.js`, and the drawing is in `css/codex.css` and `css/battle.css`.

Bonding makes a card permanently the player's instead of borrowed. Not built yet: a way to bond with more creatures than the starter, and the stories a stronger bond should unlock.

Creatures do not evolve. Luke decided the same day that every creature is separate and unrelated.

Local progress can be edited by anyone with browser tools. It must never be trusted for online rewards or ranking.
