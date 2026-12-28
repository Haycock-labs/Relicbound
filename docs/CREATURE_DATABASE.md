# Creature database

Made from the game data by `npm run creature-doc`. Edit `js/data/creatures/`, not this file.

There are 30 creatures: 10 cute, 10 strange, 10 terrifying. The target for the first full roster is 30.

## Roster

| No. | Name | Element | Rarity | Category | Role | Found in | Evolves into |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Mosskip | Verdant | Uncommon | Cute | Defender, Support | Mossgate | Brackenstride, level 16 |
| 2 | Brackenstride | Verdant | Rare | Strange | Defender, Support | Mossgate |  |
| 3 | Cindrel | Ember | Uncommon | Cute | Striker, Swift | Cinder Yards | Kilnmarten, level 16 |
| 4 | Kilnmarten | Ember | Rare | Strange | Striker, Swift | Cinder Yards |  |
| 5 | Noxling | Umbral | Uncommon | Cute | Disruptor, Tactician | The Unlit Mile | Noctavane, level 16 |
| 6 | Noctavane | Umbral | Rare | Strange | Disruptor, Tactician | The Unlit Mile |  |
| 7 | Puddlemote | Tidal | Common | Cute | Support | Lowtide Locks |  |
| 8 | Wickmoth | Lumen | Common | Cute | Support, Swift | Highgrid |  |
| 9 | Cobblet | Neutral | Common | Cute | Defender | Mossgate |  |
| 10 | Tramcoil | Volt | Uncommon | Strange | Striker, Swift | Highgrid |  |
| 11 | Panewhorl | Lumen | Uncommon | Strange | Defender, Support | Glasswick |  |
| 12 | Hushbell | Neutral | Rare | Strange | Support, Disruptor | Glasswick |  |
| 13 | Tickspindle | Volt | Rare | Strange | Swift, Tactician | Glasswick |  |
| 14 | Drainmaw | Tidal | Rare | Terrifying | Striker, Disruptor | Lowtide Locks |  |
| 15 | Clinkerjaw | Ember | Epic | Terrifying | Striker | Cinder Yards |  |
| 16 | Marrowick | Umbral | Epic | Terrifying | Disruptor, Tactician | The Unlit Mile |  |
| 17 | Tenebrick | Neutral | Legendary | Terrifying | Defender, Striker | Highgrid |  |
| 18 | Meridrake | Lumen | Mythic | Terrifying | Striker, Support | Glasswick |  |
| 19 | Potkin | Verdant | Common | Cute | Defender, Tactician | Mossgate | Topiarch, level 18 |
| 20 | Topiarch | Verdant | Epic | Terrifying | Defender, Tactician | Mossgate |  |
| 21 | Squabble | Volt | Common | Cute | Disruptor, Swift | Highgrid |  |
| 22 | Brollop | Tidal | Common | Cute | Defender | Lowtide Locks |  |
| 23 | Smoulderpip | Ember | Uncommon | Cute | Swift, Support | Cinder Yards |  |
| 24 | Latchet | Neutral | Uncommon | Strange | Tactician | The Unlit Mile |  |
| 25 | Trunkcall | Volt | Common | Strange | Support, Disruptor | Glasswick |  |
| 26 | Wadelight | Lumen | Rare | Strange | Support, Tactician | Lowtide Locks |  |
| 27 | Mildread | Verdant | Uncommon | Terrifying | Disruptor | Highgrid |  |
| 28 | Hackmare | Umbral | Rare | Terrifying | Striker, Swift | The Unlit Mile |  |
| 29 | Gantrix | Volt | Epic | Terrifying | Striker, Tactician | Cinder Yards |  |
| 30 | Keelhaunt | Tidal | Legendary | Terrifying | Defender, Disruptor | Lowtide Locks |  |

## Attributes at level 1

Health runs from 4 to 15, and bigger creatures cost more energy to play. Leaving health and energy aside, a creature that can still evolve has 25 points in total, and every other creature has 30. Rarity makes no difference. [BATTLE_SYSTEM.md](BATTLE_SYSTEM.md) explains what the numbers do and how they were checked.

| Name | Health | Attack | Defence | Speed | Accuracy | Resistance | Energy |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mosskip | 7 | 4 | 5 | 5 | 4 | 7 | 4 |
| Brackenstride | 12 | 5 | 7 | 6 | 5 | 7 | 5 |
| Cindrel | 5 | 6 | 3 | 7 | 5 | 4 | 4 |
| Kilnmarten | 8 | 7 | 4 | 8 | 8 | 3 | 5 |
| Noxling | 6 | 5 | 4 | 6 | 6 | 4 | 5 |
| Noctavane | 9 | 6 | 5 | 7 | 6 | 6 | 6 |
| Puddlemote | 8 | 6 | 6 | 5 | 4 | 9 | 5 |
| Wickmoth | 4 | 5 | 4 | 8 | 8 | 5 | 5 |
| Cobblet | 12 | 6 | 8 | 3 | 5 | 8 | 3 |
| Tramcoil | 9 | 6 | 5 | 8 | 7 | 4 | 4 |
| Panewhorl | 13 | 6 | 8 | 2 | 6 | 8 | 5 |
| Hushbell | 7 | 5 | 6 | 5 | 6 | 8 | 6 |
| Tickspindle | 4 | 5 | 3 | 9 | 10 | 3 | 5 |
| Drainmaw | 12 | 8 | 6 | 3 | 6 | 7 | 4 |
| Clinkerjaw | 8 | 7 | 4 | 6 | 8 | 5 | 4 |
| Marrowick | 11 | 8 | 6 | 4 | 5 | 7 | 6 |
| Tenebrick | 15 | 7 | 9 | 2 | 4 | 8 | 4 |
| Meridrake | 12 | 6 | 6 | 6 | 7 | 5 | 6 |
| Potkin | 6 | 5 | 6 | 4 | 3 | 7 | 4 |
| Topiarch | 13 | 7 | 7 | 4 | 6 | 6 | 5 |
| Squabble | 5 | 6 | 5 | 8 | 6 | 5 | 5 |
| Brollop | 11 | 5 | 8 | 5 | 4 | 8 | 4 |
| Smoulderpip | 5 | 5 | 4 | 8 | 7 | 6 | 5 |
| Latchet | 11 | 6 | 8 | 4 | 7 | 5 | 5 |
| Trunkcall | 9 | 7 | 5 | 4 | 6 | 8 | 5 |
| Wadelight | 8 | 6 | 5 | 5 | 8 | 6 | 6 |
| Mildread | 9 | 6 | 5 | 4 | 6 | 9 | 5 |
| Hackmare | 6 | 8 | 2 | 10 | 7 | 3 | 4 |
| Gantrix | 13 | 8 | 4 | 5 | 9 | 4 | 6 |
| Keelhaunt | 14 | 7 | 8 | 2 | 6 | 7 | 4 |

## Attacks and abilities

| Name | Attack | Special | Passive |
| --- | --- | --- | --- |
| Mosskip | Spring Heel (power 3) | Dewlight (heals 3, one ally, 3 energy) | Soft Landing |
| Brackenstride | Bramble Sweep (power 3) | Fern Mantle (shields 2, all allies, 3 energy) | Evergreen |
| Cindrel | Spark Nip (power 2) | Ember Dash (power 4, one enemy, 2 energy) | Banked Coals |
| Kilnmarten | Spark Nip (power 2) | Kiln Rush (power 5, one enemy, 3 energy) | Banked Coals |
| Noxling | Dusk Flit (power 2) | Lights Out (power 2, an enemy and those beside it, 2 energy) | Night Eyes |
| Noctavane | Dusk Flit (power 2) | Falling Dark (power 5, one enemy, 3 energy) | Night Eyes |
| Puddlemote | Splash Hello (power 3) | Ripple Ward (shields 3, one ally, 3 energy) | Puddle Jump |
| Wickmoth | Glint (power 3) | Light Left On (heals 3, one ally, 3 energy) | Porch Light |
| Cobblet | Kerb Roll (power 3) | Make Way (power 4, one enemy, 2 energy) | Load Bearing |
| Tramcoil | Filament (power 2) | Live Wire (power 3, an enemy and those beside it, 3 energy) | Overhead Line |
| Panewhorl | Glint (power 3) | Stained Light (power 2, all enemies, 3 energy) | Coloured Shade |
| Hushbell | Low Note (power 3) | Soundless Toll (heals 2, all allies, 3 energy) | Quiet Room |
| Tickspindle | Needle Step (power 2) | Second Hand (power 4, one enemy, 2 energy) | On the Hour |
| Drainmaw | Drain Snap (power 3) | Swallow Whole (power 5, one enemy, 3 energy) | Rising Water |
| Clinkerjaw | Grate Bite (power 3) | Slag Breath (power 2, an enemy and those beside it, 3 energy) | Iron Appetite |
| Marrowick | Cold Hand (power 3) | Borrowed Breath (power 3, heals 2, one enemy, 3 energy) | Last Candle |
| Tenebrick | Brick Fist (power 4) | Eviction (power 4, one enemy, 3 energy) | Load Bearing |
| Meridrake | Waking Strike (power 3) | Fault Line (power 3, an enemy and those beside it, 3 energy) | Older Than Roads |
| Potkin | Trowel Tap (power 2) | Plant Ahead (power 4, one enemy, 2 energy) | Deep Roots |
| Topiarch | Shear Claw (power 3) | Hard Prune (power 5, one enemy, 3 energy) | Deep Roots |
| Squabble | Crackle Peck (power 2) | Crossed Lines (power 2, an enemy and those beside it, 3 energy) | Good Reception |
| Brollop | Drip Flick (power 3) | Room Under Here (shields 3, one ally, 2 energy) | Waterproof |
| Smoulderpip | Cinder Sneeze (power 2) | Flue Dive (power 4, one enemy, 2 energy) | Warm Air |
| Latchet | Key Scratch (power 3) | Skeleton Key (power 5, one enemy, 3 energy) | Spare Key |
| Trunkcall | Receiver Swing (power 3) | Call Home (heals 3, one ally, 3 energy) | Long Distance |
| Wadelight | Lamplit Jab (power 3) | Pool of Light (shields 1, heals 1, all allies, 3 energy) | Dusk till Dawn |
| Mildread | Damp Patch (power 2) | Black Spores (power 3, an enemy and those beside it, 3 energy) | Rising Damp |
| Hackmare | Iron Hoof (power 3) | Last Fare (power 5, one enemy, 3 energy) | Meter Running |
| Gantrix | Hook Strike (power 3) | Magnet Off (power 3, an enemy and those beside it, 3 energy) | Dead Still |
| Keelhaunt | Anchor Drag (power 3) | All Hands (power 3, an enemy and those beside it, 3 energy) | Waterlogged |
