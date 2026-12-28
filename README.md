# Relicbound

Relicbound is a creature-collection and tactical strategy game set in Bellwether City, where creatures called Relics are slipping through the Veil. It runs in the browser on phones, tablets and desktop, and installs as an app.

**Status: 0.1.0, first milestone.** You can choose a starter, browse the collection, read Codex entries, share a daily evening with your companion, fight six computer opponents, and back up your save. Exploration, the sanctuary, accounts and cloud saves are not built yet, and the game says so on those screens.

[MASTER_SPECIFICATION.md](MASTER_SPECIFICATION.md) is the authority on what the game should become. [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) shows what exists.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or later. There is nothing to install and no build step.

```sh
npm start
```

Open <http://localhost:8080/Relicbound/>. The server uses the same folder path as GitHub Pages, so path mistakes show up here first.

- **Offline mode** is off on localhost so your edits appear on reload. To test it, open <http://localhost:8080/Relicbound/?sw=1>, wait a few seconds, then stop the server and reload.
- **On a phone on the same Wi-Fi**, open `http://<your computer's address>:8080/Relicbound/`. Installing and offline play need HTTPS, so test those on GitHub Pages.
- **To see every creature**, turn on Settings > Codex preview. It does not change your progress.

## Test it

```sh
npm test
```

## Before you commit

If you changed anything in `index.html`, `manifest.webmanifest`, `assets/`, `css/` or `js/`, run:

```sh
npm run precache
```

This updates the offline file list in `service-worker.js`, which is how installed copies learn there is a new version. If you forget, a test fails.

## Publish with GitHub Pages

1. Merge the work into `main`.
2. On GitHub, open the repository's **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the game is at `https://haycock-labs.github.io/Relicbound/`.

Players who already have the game see "A new version of Relicbound is ready" after an update.

GitHub Pages gives every project in an account the same web address, so they share one browser storage area. Relicbound uses its own names there and never touches other projects' data.

## Find your way around

| Folder | What is in it |
| --- | --- |
| `js/data` | Creatures, abilities, elements and districts |
| `js/save`, `js/storage.js` | Save format, validation, migrations and storage |
| `js/systems` | Game rules, with no interface code |
| `js/screens`, `js/components` | The interface |
| `css` | Design tokens, then base, layout, components and screens |
| `assets` | Files the game loads |
| `art-source` | Originals the game does not load: painted cards in `cards`, vector sources for the placeholder art in `creatures` |
| `tests`, `tools` | Automated tests, local server and maintenance scripts |

Fonts are Grenze Gotisch and Instrument Sans, both under the SIL Open Font License. The licences are in `assets/fonts`.
