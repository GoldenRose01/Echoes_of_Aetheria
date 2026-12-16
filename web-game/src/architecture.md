# Echoes of Aetheria - Web Game Modules

The game is plain browser JavaScript made of ES modules. No build step and no dependencies, but it must be served over HTTP (see the root README); opening `index.html` directly from disk will not load the modules.

## Module map

- `data.js`: static content: Nodes, Catalysts, Distortions, element names and CSS mappings. The only place where card data is defined.
- `utils.js`: shared helpers for DOM lookup, random selection and shuffling.
- `rules/`: rule values split by topic. Imported by `game.js`. See `rules/README.md`.
- `game.js`: runtime. Setup, turn engine, Distortion resolution, node stabilization and victory, bot turns (one action per step), advisor suggestions, and rendering of the table. Click and keyboard events use delegation on `#nodes`, `#hand` and `#advisor`; there are no inline click handlers.
- `interface.js`: the Rules tab (navigation, card index, search).
- `../assets/cards/`: card artwork folders and image fallbacks.

## Known gaps

- Catalysts with a text effect that the runtime does not enforce yet: C04, C08, C12, C15, C18, C20, C26, C27. Their text is shown on the card, but playing them has no extra effect.
- Human players do not pick targets yet. Distortions with a choice (for example D01, D02, D07) use the runtime's default target.

## Next extraction targets

- `render.js`: players, nodes, hand, log and advisor rendering (currently inside `game.js`).
- `advisor.js`: suggested human moves.
- `bot.js`: bot move selection.
