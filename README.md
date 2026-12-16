# Matter Meadows & Moonbloom

Start at the game picker and choose **Matter Meadows** (the campfire + fishing build) or **Moonbloom 3D** (Space). Both games can take you back to the picker. Existing storage keys are unchanged; games keep separate saves on the same browser origin. The older flat Moonbloom and standalone kitchen remain in their original branches.

## Run

From the repo root, serve the files over HTTP:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

On Windows, use `py` instead of `python3`. Open <http://127.0.0.1:3000/> in a browser with WebGL. No build or account is required.

- [meadows/](meadows/README.md): terrain, wildlife, campfire cooking and lure-ring fishing. The older Vector Vale demos remain here.
- [space/](space/README.md): Moonbloom 3D, including Atlas gravity, belts and the Outer Reach.
- `shared/`: picker styling and the shared [Three.js dependency and license](shared/vendor/LICENSE). Gameplay code and assets stay with each game.
- `tests/`: game-specific and entry-point checks.

## Test

```sh
node tests/kitchen-rules.cjs
node tests/butterflies.cjs
node tests/moon-friends.cjs
# With the local server running, Node, Playwright and Chromium:
node tests/game-picker.cjs
node tests/fishing.cjs
node tests/kitchen-browser.cjs
node tests/moonbloom-flight.cjs
```

Set `CHROMIUM_PATH` to override the Chromium executable. For picker and full flight tests, `GAME_URL` takes the site root. For individual Meadows tests, it takes the Meadows page URL. Run browser suites serially on low-memory machines.

This branch combines the latest campfire-and-fishing and Moonbloom 3D review builds with the fishing test timing fix. It is not the live Pages source.
