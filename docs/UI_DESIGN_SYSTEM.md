# Interface design system

## The idea

The Fracture runs under Bellwether City as two lines, one jade and one electric blue, drawn like a transit map. That line with its stops is used throughout: navigation, rarity, attributes, progress and the city map. Use it when a new element needs to show position, order or amount.

## Tokens

All colours, sizes and timings are in `css/tokens.css`. Do not write raw colours in other files unless they are a transparent tint of a token.

- **Ink** (`--ink-950` to `--ink-600`) for surfaces.
- **Jade** for the main action and current place. One main button per view.
- **Blue** for links, focus and the second line.
- **Lamp** for notices about unfinished features.
- Each element has a colour, set by `data-element` and read as `--el`. Each rarity has one, set by `data-rarity` and read as `--rarity`.

## Type

Grenze Gotisch for names and headings, in sentence case, never in capitals. Instrument Sans for everything else.

## Cards

Every card uses the painted frame in `assets/cards/frames/relic-frame.webp` (832 x 1248) and comes from `js/components/creature-card.js`. The game writes the text and numbers, so never bake them into an image. Text on parchment uses `--parchment-ink`.

- **Full**, `framedCard`, at the top of a discovered Codex entry. Health and speed sit in the upper sockets, attack and defence in the lower ones, and the parchment lists the two moves with their power.
- **Compact**, the same card in the collection grid, through `creatureCard`. Below 240 px wide, a container query in `css/codex.css` hides the small print and draws the rest larger. It has a ring in the rarity colour as well as the rarity's name, and Legendary and Mythic gain an outer glow.
- **Undiscovered**: the frame is darkened and shows only an outline, the number and the element.

| File in `assets/creatures/<id>/` | What it is |
| --- | --- |
| `<id>-card.webp` | The creature alone, 720 x 720, transparent. Used on every screen. Set `painted: true` on the creature's record once it is finished art |
| `<id>-scene.webp` | The painting for the frame's window, 618 x 578, transparent at the window's cut corners. Set `scene: true` when you add it |

The window starts 107 px from the left and 222 px from the top of the frame. A creature without a scene stands on the bare parchment. The original paintings are in `art-source/cards`.

## Browsing the collection

- Search and element chips are always visible. Sorting and the other filters sit behind one button on phones and stay open on wide screens. The button counts the filters in use.
- A favourite is a filled star, with the word for screen readers.
- Compare marks the higher value with an arrow and heavier type, not only colour.
- Styles are in `css/browse.css`. Cards and Codex entries are in `css/codex.css`.

## Layout

- Portrait: navigation along the bottom.
- Phones held sideways, and windows from 900 px: navigation down the left, two columns.
- `--pad-*` in `css/layout.css` already include the device safe areas.
- Only the main area scrolls. The page itself never does.

## Accessibility rules

- Nothing is shown by colour alone.
- Touch targets are at least 40 px.
- Text fields are never below 16 px, which stops iOS zooming in. Pinch zoom stays available.
- Motion follows the device setting unless the player changes it.
- Dialogs use the native `<dialog>` element, which manages focus.
