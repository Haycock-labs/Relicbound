# Development roadmap

Phases come from section 17 of the Master Specification.

| Phase | Status |
| --- | --- |
| 1. Foundation | Built. Needs a check on real iPhone and Android devices |
| 2. Creature collection | Partly built |
| 3. 3D creature foundation | Not started |
| 4. Battle engine | Playable as a card game against six computer opponents, with 2D art. Luke chose cards over the 5 × 5 grid. See what is left below |
| 5. Progression | Not started, apart from bond and Society rank |
| 6. Exploration | Not started. The city map is a placeholder |
| 7. Sanctuary | Not started. The screen is a placeholder |
| 8. Online foundation | Not started. The integration point exists |
| 9. Competitive features | Not started |
| 10. Commercial release | Not started |

## Left to do in Phase 2

- Finished card artwork for 26 creatures. Mosskip, Cindrel and Noxling are done. Puddlemote has finished art but no habitat scene, so it stands on bare parchment. Briefs are in [CREATURE_ART_BRIEFS.md](CREATURE_ART_BRIEFS.md).
- The description on the card itself. Today it is in the Codex entry.
- Distinct rarity versions of the painted card frame. Today every rarity shares one frame and is named on it.
- Discovery details and research progress in Codex entries.

## Left to do in Phase 4

- Element advantages and resistance.
- Passives. Every one is shown in the Codex as having no effect yet.
- What accuracy and resistance do.
- 3D creatures and their animations, once Phase 3 exists. Luke chose to build battles first, with the painted art.
- Rewards for winning, which belong with Phase 5. Today a battle adds the creatures you see to the Codex and opens the next opponent.
- Choosing charms for a deck. Today every deck has one of each.
- Keeping a battle when the game is closed. Today it is lost, and nothing else is.

## Started from Phase 5

- Card levels and the looks they unlock are built. They change looks only. Bond stories and bonding with more creatures are not. See [PROGRESSION_SYSTEM.md](PROGRESSION_SYSTEM.md).

## Documents to write when their phase starts

- The element matrix in [BATTLE_SYSTEM.md](BATTLE_SYSTEM.md).
- `DATABASE_SCHEMA.md` before Phase 8. A starting sketch is in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).

## Known gaps

- There is no sound, so there are no sound settings yet.
- Missions, events and notifications are not on the home screen, because they do not exist yet.
- Screens have been checked in Chromium at phone, tablet-width and desktop sizes, not in Safari or on real devices.
