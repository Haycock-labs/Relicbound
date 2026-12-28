# Changelog

## Unreleased

- Cards in the collection and deck builder say their attack and HP in the middle, in place of the element. The attack number is now the same one the battle table shows. The attribute behind it is called Strength.
- No creature evolves or is related to another. Withypede, Strikehare and Shuttersloth, with placeholder artwork, replace Brackenstride, Kilnmarten and Noctavane. The save format is now version 5.
- The first two opponents keep a creature back and block. Before, they attacked with everything. The battle now says who blocks whom.
- Cards level up by being played in battles, borrowed ones included. Levels unlock four new looks, and a Trusted bond unlocks a fifth. Pick one on the creature's page. A look never changes a card's strength. The save format is now version 6.
- The collection shows every creature on the painted card frame.
- Painted artwork for Puddlemote.
- Collection: filter by rarity and role, and sort by number, name, level or rarity.
- Favourites, marked with a star and kept in the save. The save format is now version 2, and version 1 saves are upgraded when opened.
- Battles against six computer opponents are now a card game, which replaces the 5 × 5 grid. Build a deck of eight Relics, draw cards, spend energy, attack and block. Eight charms are new. Element advantages and passives are not in yet.
- The Society lends you every Common and any Relic you have met, and seeing one in battle adds it to your Codex. The save format is now version 4. Version 3 saves keep their wins and lose only the chosen grid team.
- Attack and defence now sit at the bottom of the full card, which also lists the creature's moves with their power.
- Each creature has its own health, from 4 to 15, and its energy cost follows. Keepers have 25 health, and a Keeper who loses creatures gets extra energy next turn.
- Each creature has one or two attacks with a power measured against health. Each has one special move instead of two, and attributes now run from 1 to 10. The rules and checks are in `docs/BATTLE_SYSTEM.md`, and `npm run balance` runs them.
- Compare any two discovered creatures side by side.

## 0.1.0 (unreleased)

First playable milestone.

- 12 more creatures with placeholder artwork and 47 more abilities, which completes the first roster of 30: 10 cute, 10 strange and 10 terrifying. Art briefs are in `docs/CREATURE_ART_BRIEFS.md`.
- App shell with loading screen, main menu, six-stop navigation and settings, for portrait and landscape.
- 18 original creatures, 15 of them still with placeholder artwork, 64 data-driven abilities and six districts.
- Starter selection with Mosskip, Cindrel and Noxling.
- Painted artwork for the three starters, and a painted frame for the full card in each discovered Codex entry.
- Card collection with search, element and status filters, and Codex entries for discovered and undiscovered creatures.
- Local saves in IndexedDB with versioning, validation, repair, backup, file export and restore.
- Bond and Society rank, raised by sharing one evening a day with a companion.
- Installable, with offline play.
- Clearly marked placeholders for Battle, Explore and Sanctuary.
