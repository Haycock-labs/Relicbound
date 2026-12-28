# Development roadmap

Phases come from section 17 of the Master Specification.

| Phase | Status |
| --- | --- |
| 1. Foundation | Built. Needs a check on real iPhone and Android devices |
| 2. Creature collection | Partly built |
| 3. 3D creature foundation | Not started |
| 4. Battle engine | Not started. Attacks and the damage rule are decided and checked by simulation, but nothing can be played |
| 5. Progression | Not started, apart from bond and Society rank |
| 6. Exploration | Not started. The city map is a placeholder |
| 7. Sanctuary | Not started. The screen is a placeholder |
| 8. Online foundation | Not started. The integration point exists |
| 9. Competitive features | Not started |
| 10. Commercial release | Not started |

## Left to do in Phase 2

- Finished card artwork, with each creature in its habitat, for the other 23 creatures. Mosskip, Cindrel and Noxling are done. Brackenstride, Kilnmarten, Noctavane and Puddlemote have finished art but no habitat scene, so they stand on bare parchment. Briefs for creatures 19 to 30 are in [CREATURE_ART_BRIEFS.md](CREATURE_ART_BRIEFS.md).
- The description on the card itself. Today it is in the Codex entry.
- Distinct rarity versions of the painted card frame. Today every rarity shares one frame and is named on it.
- Discovery details and research progress in Codex entries.

## Documents to write when their phase starts

- The rest of [BATTLE_SYSTEM.md](BATTLE_SYSTEM.md), including the element matrix, before Phase 4.
- `DATABASE_SCHEMA.md` before Phase 8. A starting sketch is in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).

## Known gaps

- There is no sound, so there are no sound settings yet.
- Missions, events and notifications are not on the home screen, because they do not exist yet.
- Screens have been checked in Chromium at phone, tablet-width and desktop sizes, not in Safari or on real devices.
