# Matter Meadows status

## On the dot branch

- **Draw first.** An angled overhead view opens with Add, Remove and Undo. A tap or drag edits one layer of the terrain. A second stroke on top raises it again. A fixed starting plane and continuous segment sampling keep the height even and fill gaps between pointer events. Cached terrain shadows show depth.
- **Walk inside.** Walk switches to the first-person game near the drawing. A thumb pad moves, a drag looks around and a tap sculpts. Draw returns to the overhead view. Mouse and keyboard controls remain available.
- **Free play.** Draw leaves the saved matter reserve untouched. Walk starts without limits, with the existing matter and stamina challenge available in More → Walking tools.
- **More.** Materials, the two-point Stretch tool and the wildlife journal are optional. Stretch uses the existing density edits, not a separate model. Old terrain, including earlier spans, is still ordinary editable matter. The journal keeps the best photo of each species and exports individual JPEGs.

## Verification

Tested through the default index.html entry in Chromium with software WebGL. Run the local server in README.md and execute each file in tests/ with Node and Playwright. Set CHROMIUM_PATH and GAME_URL if needed.

- tests/drawing.cjs uses 390 × 844 emulated touch events and a 1366 × 768 mouse/keyboard viewport. Starting from the normal game view, it pans without drawing, opens the camera, stretches across a cut, undoes it, draws a zigzag floor and three wall layers with a doorway, removes and restores matter, reloads and walks inside. It checks the reserve and terrain, not just the appearance of the controls.
- tests/bridge.cjs checks optional Stretch in the metered first-person mode, including cancellation, preview cost, insufficient matter, walking across, undo and reload.
- tests/journal.cjs covers framing, line of sight, scoring, download, reset and negative coordinates. The six other suites cover sculpting, deep and distant saves, movement, wildlife, collapse and resources.
- Separate compatibility check: saved an actual gold crossing in the previous 03c929b build and loaded it in this build under the same browser origin. The stored balance, edited sample count and gold surface survived in Draw and Walk.

## Limits

No real child or physical mobile device was used for this check. Other browsers, long sessions and lower-powered hardware still need hands-on testing. Draw edits the visible surface and locks each stroke to its initial height. Use Walk for tunnels and side faces. Stretch is a 75 cm thick straight strip with a horizontal run of 1–12 m and a maximum rise of half the run. It does not check overhead clearance or create vertical walls. Undo history is session-only; the terrain, reserve and best photos are stored locally.
