# Rules Modules

This folder is the single source of truth for game balance and rule values. `src/game.js` imports from here; do not duplicate these values in the runtime.

- `scoring-rules.js`: Node totals, completion checks, majority scoring, universal-node rule.
- `turn-rules.js`: actions per turn, starting and maximum hand size, first-draw block, victory targets, physical-player hand privacy.
- `distortion-rules.js`: Distortion targeting notes and the priority the advisor and bots use to rank Distortions.
- `bot-rules.js`: bot difficulty settings and the catalyst scoring heuristic.

Rule behaviour that is not a value (for example how a Distortion resolves) lives in `../game.js`, next to the predicates that decide whether it can be played. The same predicate is used to execute a card, to suggest it and to let bots pick it, so these cannot disagree.
