# Matter Meadows

A first-person, low-poly browser sandbox. Sculpt an island, tunnel into rock, grow towers and see what falls when you remove a support. Nearby rabbits, foxes and chicks make occasional text calls.

## Run locally

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open [the game](http://127.0.0.1:3000/) in a WebGL-enabled browser. No build step is required. Edits are saved locally in your browser for the current site.

## Controls

| Control | Action |
| --- | --- |
| Shift on foot, C | Sprint, duck |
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

## License

SPDX-License-Identifier: GPL-3.0-or-later

Matter Meadows is free software. You can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed without any warranty. See [LICENSE](LICENSE) for the full terms.

The bundled [Three.js](https://github.com/mrdoob/three.js/tree/r160) library retains its [MIT license](vendor/LICENSE).
