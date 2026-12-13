# Meadow Kitchen · experiment plan and status

**Goal:** Let children make their own doughnuts, pizza and ice cream without reading a recipe, racing a clock, or spending anything from their island. The experiment lives entirely in `kitchen/`. No existing Matter Meadows files, game mechanics or storage keys change.

## Play

Open [the kitchen](../../kitchen/index.html) or serve the checkout as a static site and visit `/kitchen/`. The four files in that directory can also be hosted at a preview root. All graphics are original inline SVG drawings generated locally. No build, remote fonts, API, analytics, account or network access is needed for play.

- **Doughnut:** choose a round, star or heart cutter, pick icing, then tap the doughnut to aim colourful sprinkles. The Sprinkles button also works.
- **Pizza:** spread sauce, shake cheese, add tomatoes, basil or mushrooms. Tap the pizza to place the last ingredient by hand. Swipe a line to cut at your chosen angle, or tap Slice for four diagonal quarters.
- **Ice cream:** stack three scoops in any order and finish with a cherry, wafer or strawberry.
- **Undo** takes back a step before serving. **Serve** packs the treat in the picnic basket. Tap the basket to see your latest three creations. Make again starts a fresh draft while keeping your served creation. Switching recipes preserves drafts.

## Branch status · 14 Dec 2026 (Sydney)

Based on the timed-fishing snapshot: local `31f4212`, corresponding to GitHub's `dot` commit `611f04d`. The experiment is intentionally separate from the main game. No change to the island launcher or production deployment is part of this branch.

- [x] Three recipes with visible choices, undo, replays, an expressive fox baker and a three-treat picnic.
- [x] Touch, mouse and keyboard alternatives. No action requires dragging. Animations respect reduced motion.
- [x] Save only the current recipe, bounded move lists and latest dishes in `matter-kitchen-v1` for this browser and origin. Validate each move before drawing it. Recover independent recipes if one draft is corrupt. Storage disabled or full: show the warning and continue in memory.
- [x] Verify local Chromium play, swipes, refresh, responsive controls and failure cases. See below.
- [ ] Separate handoff: the project owner coordinates branch publication and the private phone preview. Physical phones and play by a child have not been tested.

## Verification and handoff

Run `node tests/kitchen.cjs` from the checkout with Node, Playwright and Chromium. Set `CHROMIUM_PATH` for a non-default browser executable; optionally use `KITCHEN_URL` for an isolated test copy or `KITCHEN_SHOTS` for screenshots in an existing directory. The default uses a fresh browser context with local files, not a live save.

The suite exercises all three end-to-end recipes on emulated touch at 320×568, 320×640, 390×844 and 844×390 and mouse at 1300×800. It checks 44-pixel targets, the rendered dish after undo and reload, stroke angle and Slice fallback, tab switching, repeating and bounding ingredients, the full picnic, keyboard actions, bad JSON, invalid moves, quota and access errors, and preservation of unrelated storage.

**Finding:** a swipe on a phone can end without a browser click. Finish the cut on pointer release, cancel on interruption, and leave the button path available. Use a continuous finger stroke in the regression test, not a synthetic one-frame flick.
