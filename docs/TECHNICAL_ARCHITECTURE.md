# Technical architecture

## Layers

```
js/data      facts: creatures, abilities, elements, districts
js/save      the save format: defaults, validation, migrations, storage adapters
js/systems   rules: collection, progression, cloud sync, preferences, PWA
js/screens   one module per screen: render(), and mount() for behaviour
js/app.js    connects them
```

A screen's `render` returns markup from the current state. `mount` adds listeners and may return a cleanup function. The router uses the address hash, which works on GitHub Pages without server rules.

## Saves

- `Store.update(change)` runs a change on a copy, shows it, then writes it.
- `SaveRepository` keeps `current`, `backup` and `rejected`. Writes are queued so they land in order.
- `inspectSave` rebuilds every document field by field. Bad fields fall back to defaults. If a document is beyond repair, the backup is used and the damaged copy is kept in `rejected`.
- The format is version 6. Version 1 saves gain an empty `collection.favourites` list when they are opened, and version 2 saves gain `battles` and a battle speed setting. Version 3 saves swap the grid battle `team` for an empty `deck`, and keep their record of wins. Version 4 saves swap Brackenstride, Kilnmarten and Noctavane for the creatures that took their numbers. Version 5 saves gain `collection.cards`, with each card's points and chosen look, and lose the unused level on bonded creatures.
- A save from a newer version is left alone, and the game becomes read-only for that visit.
- Storage falls back from IndexedDB to localStorage, then to memory with a warning in Settings.
- Open tabs tell each other when the save changes.

## Offline

`service-worker.js` stores a fixed list of public game files. It ignores other addresses, signed requests and anything not on the list, so account data cannot end up in it. `npm run precache` writes the list and a revision taken from the files' contents. The new version waits until the player chooses Update.

The whole roster is stored for offline play, at about 1 MB. When 3D models arrive, cache them separately and only when viewed.

## Security

A content security policy in `index.html` limits scripts, connections and styles to the game's own files. Inline styles are allowed because progress lines set their length that way. Connecting to Supabase will need its address added to a `connect-src` rule.

## Adding cloud saves in Phase 8

Nothing is connected today. `js/systems/cloud-sync.js` defines the interface, and `createCloudSync()` returns a version that says it is not connected.

1. Write `DATABASE_SCHEMA.md` and get it approved.
2. Implement `CloudSync` with Supabase. Only the publishable key belongs in `js/config.js`.
3. Pass every downloaded save through `inspectSave`.
4. Use `compareSaves` to choose between upload, download and asking the player. Never merge silently.

A starting sketch for saves: one row per player with `user_id`, `revision`, `version`, `document` and `updated_at`. Row Level Security limits each row to its owner, and an update succeeds only when the stored revision matches the one the device last saw. Anything with competitive or paid value belongs in its own tables, changed only by trusted server code.

## Later systems

| System | Where it joins |
| --- | --- |
| Battle engine | Built in `js/systems/battle/`, reading `ABILITIES` and using `js/systems/battle-rules.js`. Screens send it actions and play back its events. Keep it free of page code and randomness it does not seed, so a server can replay it |
| 3D models | `artwork.model` on each creature, currently null |
| Multiplayer, payments, guilds | Server-side first. The client has no code for them |
