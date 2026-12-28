# Instructions for Claude

Read `MASTER_SPECIFICATION.md` first. It is the authority, and section 19 has the development rules. Do not edit it without Luke's decision.

## Always

- Work on one milestone at a time. Check `docs/DEVELOPMENT_ROADMAP.md` for what is real today.
- Vanilla HTML, CSS and JavaScript ES modules. No framework, build step or runtime dependency.
- Use relative paths, or `assetUrl()` in JavaScript. The game is served from `/Relicbound/`.
- Run `npm run precache` after changing any shipped file, then `npm test`.
- Update the matching document in `docs/` and `CHANGELOG.md` in the same change.
- Test at 320 px wide, on a phone in both orientations, and on desktop.

## Never

- Show a feature as working when it is not. Placeholder screens say what is missing.
- Add runtime AI, paid random packs, pay-to-win, or fake online or payment features.
- Commit secrets. Everything in this repository is public.
- Deploy, apply a database migration or publish an Edge Function without Luke's explicit approval.

## How the code is arranged

- `js/data` holds facts, `js/systems` holds rules, `js/screens` draws. Rules never touch the page, so they can be tested and later run on a server.
- Change state only through `store.update()`. Read and write saves only through `SaveRepository`.
- To change the save format, raise `SAVE_VERSION`, add a step in `js/save/migrations.js` and test it with a real old save.
- Build markup with the `html` template tag, which escapes values. Use `raw()` only for constants in the code.
- Interface text uses British English and plain words. Call creatures Relics when speaking about them as a kind.

## Adding a creature

1. Add a record to the right file in `js/data/creatures/`. Use the next free number.
2. Give it from 4 to 15 health, to suit its size. `creatureCost` sets its energy cost from that and its attacks. Keep its other attributes, energy aside, within `ATTRIBUTE_BUDGET`. Rarity must not buy strength.
3. Give it one attack, one special move and one passive from `js/data/abilities.js`. The special move is a second attack, a heal or a shield.
4. Run `npm run balance` and follow the targets in `docs/BATTLE_SYSTEM.md`.
5. Add `assets/creatures/<id>/<id>-card.webp`, 720 x 720 with a transparent background.
6. Run `npm run creature-doc`, `npm run precache` and `npm test`.
