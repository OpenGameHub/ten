---
name: add-levels
description: Adds or changes Ten! levels while keeping every level beatable and saved stars correct. Use when adding levels or tuning difficulty.
---

# Add levels

Levels live in `src/levels.js`, made by `tools/make-levels.js`. `rate` is how often a careful bot clears the board. `line` is one solution, as boxes `x0,y0,x1,y1`.

1. Add new levels to the end of the list. Saved stars are keyed by level number, so inserting in the middle or remaking the whole list hands players stars for the wrong level.
2. To make candidates, change `PLAN` in `tools/make-levels.js` and run it on a copy: it overwrites `src/levels.js`. Copy the levels you want to the end of the real list.
3. If a level introduces something new, add a line to `tips` in `src/game.js`.
4. Update the level count in `test/rules.test.js` and `README.md`, then run `node --test test/*.test.js`. Done when it passes: the test replays every stored solution.
