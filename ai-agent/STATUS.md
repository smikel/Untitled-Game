# Matter Meadows status

## On the dot branch

- **Wildlife journal:** P enters the camera and J opens the album. The game keeps the best shot per species, checks the terrain sightline and can export individual JPEGs. Collision sampling now works at negative world coordinates.
- **Bridge tool:** V switches from sculpting to span placement. Pick a starting bank, hover over the far bank, then click to build. The material preview, cost and placed deck share one sampling routine. The resulting terrain uses the normal movement, carving, support, undo and save systems.
- **Help:** The Explore button closes the shared help/journal dialog again.

## Verification

All eight suites passed against index.html on 13 December 2026. In the bridge test, the 4 m gold crossing cost 3.66 m³, matching the preview. The player walked across without jumping. Undo restored the previous balance and terrain, and the rebuilt crossing survived a reload.

Serve the repository root as described in README.md. Use Playwright with a WebGL-enabled Chromium and run the files in tests/ individually with Node. A different browser executable can be selected using CHROMIUM_PATH. Each suite uses a fresh browser context.

- tests/bridge.cjs uses the actual game controls to dig, preview, cancel, change width and build. It checks a rejected purchase at zero matter, the charged volume, a crossing on foot, one-step undo, rebuilding and reload.
- tests/journal.cjs covers subject framing, obstructions, scoring, download, reset and negative-coordinate collision.
- tests/depth.cjs, expansion.cjs, growth.cjs, living.cjs, matter.cjs and resources.cjs cover existing terrain, movement, wildlife and resource behaviour.

## Limits and work ahead

The current tool creates straight, solid, 0.75 m thick spans, not curved paths or structural simulations. Horizontal runs are limited to 1–12 m and the maximum rise is half the run. Attachments need positive terrain samples near both ends. The tool rejects placements that would intersect the player or exceed available matter. A successful preview does not check headroom or guarantee a clear route past existing obstacles.

Browser checks used Chromium with software WebGL. Physical touch controls, other browsers and long-session performance still need testing. The optional trail and redo ideas in PLAN.md are not implemented.
