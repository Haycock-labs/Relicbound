# Game design

This records how the current build works, and which parts were working decisions rather than the specification's.

## What the player can do today

1. Compare the three starters and bond with one. The choice is kept. All three are added to the Codex.
2. Browse cards, search, filter and sort them, mark favourites, compare two creatures and open Codex entries. Undiscovered Relics show a silhouette, element, district and rumour.
3. Greet their companion on the home screen, and share one evening with it each day.

4. Pick a team of up to five and fight six computer opponents in turn. Beating one opens the next.

## Working decisions to confirm

The specification does not settle these. Each is easy to change.

| Decision | Where |
| --- | --- |
| Three starters are discovered as soon as one is chosen | `js/systems/collection.js` |
| Sharing an evening once a day raises bond and Society rank. Missing a day costs nothing | `js/systems/progression.js` |
| Bond is separate from level and has five ranks | `js/systems/progression.js` |
| Six districts of Bellwether City: Mossgate, Highgrid, Glasswick, Cinder Yards, Lowtide Locks, the Unlit Mile | `js/data/districts.js` |
| The Fracture shows as two cracks in the Veil under the city, drawn in jade and blue | `js/data/districts.js` |
| All creatures at the same evolution stage share one attribute total | `js/data/elements.js` |
| Rarity and role filters leave out undiscovered creatures, and sorting puts them last, so neither gives anything away | `js/systems/collection.js` |
| Damage, energy, and the power of every attack | `js/systems/battle-rules.js`, `js/data/abilities.js` |
| The Society lends any creature the player has met, so someone with one bonded creature can still field a full team. The three starters are met at the start | `js/systems/battle/roster.js` |
| Facing a creature in battle counts as meeting it, win or lose | `js/systems/battle/roster.js` |
| The six opponents, their names, teams and order | `js/data/opponents.js` |
| How far creatures move, and what guarding does | `js/systems/battle/engine.js` |
| Starters evolve at level 16 | `js/data/creatures/starters.js` |
| Potkin, a Common, evolves into Topiarch at level 18 | `js/data/creatures/cute.js` |
| The 27 creatures besides the starters, and every ability | `js/data` |
