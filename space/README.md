# Moonbloom · Matter Meadows

Moonbloom is a zero-gravity Matter Meadows playtest, not the earlier flat activity. Launch the repo's static server and open `/space/`:

```sh
python3 -m http.server 8349 --bind 127.0.0.1
```

Open <http://127.0.0.1:8349/space/> with WebGL enabled. No build, downloaded assets or account: the flight reuses the repository's vendored Three.js. The asteroid volumes adapt the same signed-density and Surface Nets approach used for Matter Meadows' terrain, omitting the island's downward gravity/support pass. Nothing in the island entry, terrain, meals or save data is changed. When deploying the standalone `space/` directory, include `vendor/three.min.js` next to it.

- Fly **W/A/S/D**, **Space** to rise, **Shift** to descend, **E** to boost. Drag to look (or enable mouse look with **F**); arrow keys pan and tilt. Touch uses a left thumbpad, drag-to-look and hold-to-rise/descend/boost buttons.
- Recover the seed by flying close enough to its beacon and pressing **X**. Follow the ice-seam marker; aim your crosshair and cut some of the actual asteroid to collect water ice. Fly to the garden dock and plant the Moonbloom.
- **C** carves the aimed-at volume; **B** switches from cut to add; **Z** undoes the latest brush. Controls are also on screen. No fuel prices, time limits or failure timer.
- **H** or **Home** returns to the launch marker with mission progress intact. Edits and the mission use a separate local-browser save; the old Moonbloom and island save aren't read or overwritten.
- The playable belt is bounded (about 182 metres across). The ringed planet and distant rocks are background scenery, not landable destinations. Flight uses assisted brakes, not orbital simulation.

## Verification

With the server running and Playwright/Chromium installed:

```sh
CHROMIUM_PATH=/usr/bin/chromium node tests/moonbloom-flight.cjs
```

Set `GAME_URL` to override the server and `MOON_OPEN_SHOT` or `MOON_SHOT` for optional local screenshots. The test flies the real browser route with keyboard, mouse and touchscreen inputs, inspects the 3D state, changes real matter, plants the seed, and reloads. Touch is emulated, not a physical-device test.
