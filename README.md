# Matter Meadows

A first-person, low-poly browser sandbox. Sculpt an island, tunnel into rock, grow towers and see what falls when you remove a support. Photograph the wandering rabbits, foxes and chicks to fill your wildlife journal.

## Run locally

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open [the game](http://127.0.0.1:3000/) in a WebGL-enabled browser. No build step is required. Edits are saved locally in your browser for the current site.

## Controls

| Control | Action |
| --- | --- |
| Shift on foot, C | Sprint, duck |
| V, then two clicks | Preview and build a bridge between solid banks |
| P, J | Toggle the wildlife camera, open your journal |
| In the camera | Drag to aim, click or press Enter to take a photo |
| G | Eat a nearby animal in front of you to restore stamina |
| WASD, F, Esc | Move, enable mouse look, release mouse |
| Space | Jump or double-tap to toggle flight |
| Space, Shift, E | Rise, descend, fly faster |
| Left / right mouse | Dig / add matter |
| B | Switch between vertical and surface building |
| Wheel, R, 1–8 | Adjust radius, change shape, choose material |
| Q while brushing, Alt | Smooth, snap to grid |
| Z, H | Undo a stroke, return home |

Digging replenishes matter and building consumes it. Undo restores the corresponding balance. Sprinting and jumping cost stamina, which recovers gradually when you rest.

## Build a bridge

Press **V**, click the first bank and aim at the far side. Scroll for deck width and choose a material with **1–8**. The preview shows the matter cost after allowing for existing terrain. Narrow the span to save matter, or leave bridge mode and dig to replenish it. A second click places it. Right-click or **Z** cancels an anchor. **V** returns to the brush.

A span can run 1–12 m horizontally and rise or fall by at most half that distance. The new deck is editable terrain: walk across it, dig it apart or use a single undo to restore your matter and the ground underneath.

## Wildlife journal

Find one of each animal within 10 m. The frame picks the animal nearest its centre that has a clear line of sight. Get within 6 m for a second star. Centre the subject within 4.5 m for three. Nine stars earns the Golden Lens. Photos do not change terrain, consume matter or disturb the animals.

The journal keeps only the highest-scoring shot per species. Use **Save JPG** before replacing the island or clearing browser storage. Photos are local crops of the game, not images from a device camera. If storage is unavailable, shots remain usable for the current session only.

## Browser tests

Start the local server above. With Node.js, Playwright and Chromium installed, run `node tests/journal.cjs` and the other files in `tests/`. Set `CHROMIUM_PATH` to your Chromium executable if it differs from `/usr/bin/chromium`. Set `GAME_URL` if using a different server. Each suite runs in a fresh browser context.

## License

SPDX-License-Identifier: GPL-3.0-or-later

Matter Meadows is free software. You can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed without any warranty. See [LICENSE](LICENSE) for the full terms.

The bundled [Three.js](https://github.com/mrdoob/three.js/tree/r160) library retains its [MIT license](vendor/LICENSE).
