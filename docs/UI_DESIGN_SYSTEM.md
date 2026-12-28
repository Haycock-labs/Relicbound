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

One component, `js/components/creature-card.js`. Rarity shows as a count of lit stops and a word, as well as the frame. Epic and above gain an inner rule. Legendary and Mythic gain an outer glow.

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
