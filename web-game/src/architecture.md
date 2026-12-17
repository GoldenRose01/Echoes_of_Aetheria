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

- Catalyst effects are applied automatically, without a choice for the human player: C04 moves 1 Fire power from another of your Nodes, C08 takes back a value-1 card of yours, C12 copies the element of a value-1 card on the same Node, C18 swaps with a value-1 card of yours when it improves the position, C26 protects another of your cards on the Node, C27 reduces the strongest opponent card on the Node, C20 reorders the top two cards with the strongest Catalyst on top.
- C15 Soffio Alto is an interpretation: the next channel action of the same turn may move the Soffio card to another Node when that is clearly better (score gain of at least 2). The card text does not say this exactly.
- Human players do not pick targets yet. Distortions with a choice (for example D01, D02, D07) use the runtime's default target.

## Next extraction targets

- `render.js`: players, nodes, hand, log and advisor rendering (currently inside `game.js`).
- `advisor.js`: suggested human moves.
- `bot.js`: bot move selection.
