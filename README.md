# Matter Meadows

Draw an island with your finger or mouse, then walk through what you made. Each stroke changes the ground itself. Cut into a wall, smooth a corner or remove a support and watch the loose matter fall.

## Run locally

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open [the game](http://127.0.0.1:3000/) in a WebGL-enabled browser. No build step is required. Edits are saved locally in your browser for the current site.

## Start drawing

**Add**, **Remove** and **Undo** are the only tools you need to start. Tap for a dot or drag for a continuous stroke. A stroke raises or cuts a single 75 cm layer, no matter how slowly you draw. Let go and trace the top again to make it taller. Undo reverses one stroke, including falling matter. The current session keeps up to 24 undos.

**Try a fort:** Draw a tight zigzag for the floor. Trace around its edge, leaving a gap towards you. Trace the wall twice more. Choose **Walk** and go through your doorway. Choose **Draw** to return. The island starts in free play, with no resource limits.

- In Draw, use two fingers or a right-button drag to move the view. Pinch or scroll to zoom.
- In Walk, drag the thumb pad to move, drag the scene to look and tap to sculpt. On desktop, use WASD and F to look around.
- **More (•••)** holds the materials, Stretch, the camera, your album and the way home. Walking tools are available in Walk. A new island replaces the old one and its photos after confirmation.

## Stretch

Pick **More → Stretch** (V), then pick two solid spots. The current material stretches between them in a straight strip. Change the material in More or with 1–8. Scroll to change width. **Cancel** or a right click releases the first point. **Add** or **Remove** returns to drawing.

The strip is 75 cm thick. The two ends must be 1–12 m apart horizontally, with no more than 1 m of rise or fall for every 2 m across. This makes a path or gentle ramp, not a vertical wall. Walk across, carve it away or undo the entire stretch just like any other stroke.

## Optional controls

| Control | Action |
| --- | --- |
| Z, H | Undo, return home |
| 1–8, V | Choose material, toggle Stretch |
| P, J | Toggle the wildlife camera, open your journal |
| In the camera | Drag to aim, tap or press Enter to take a photo |
| In Walk: WASD, F, Esc | Move, enable mouse look, release mouse |
| Shift on foot, C | Sprint, duck |
| Space | Jump or double-tap to toggle flight |
| Space, Shift, E in flight | Rise, descend, fly faster |
| Left / right mouse in Walk | Use the selected tool / add matter |
| B | Switch between vertical and surface building in Walk |
| Wheel, R | Adjust radius, change shape in Walk |
| Q while brushing, Alt | Smooth, snap to grid in Walk |

For a resource challenge, choose **Walk → More → Walking tools → Resource limits**. In that mode, digging replenishes matter and building consumes it. Undo restores the corresponding balance. Sprinting and jumping cost stamina. Rest to regain it or press G to eat a nearby animal. Draw always leaves your reserve alone. Reloading keeps your terrain and reserve but starts in free play.

## Wildlife journal

Find one of each animal within 10 m. The frame picks the animal nearest its centre that has a clear line of sight. Get within 6 m for a second star. Centre the subject within 4.5 m for three. Nine stars earns the Golden Lens. Photos do not change terrain, consume matter or disturb the animals.

The journal keeps only the highest-scoring shot per species. Use **Save JPG** before replacing the island or clearing browser storage. Photos are local crops of the game, not images from a device camera. If storage is unavailable, shots remain usable for the current session only.

## Browser tests

Start the local server above. With Node.js, Playwright and Chromium installed, run `node tests/drawing.cjs` and the other files in `tests/`. Set `CHROMIUM_PATH` to your Chromium executable if it differs from `/usr/bin/chromium`. Set `GAME_URL` if using a different server. Each suite runs in a fresh browser context.

## License

SPDX-License-Identifier: GPL-3.0-or-later

Matter Meadows is free software. You can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed without any warranty. See [LICENSE](LICENSE) for the full terms.

The bundled [Three.js](https://github.com/mrdoob/three.js/tree/r160) library retains its [MIT license](vendor/LICENSE).
