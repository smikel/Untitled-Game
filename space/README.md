# Moonbloom · Matter Meadows

Moonbloom is a space-flight Matter Meadows playtest, not the earlier flat activity. Launch the repo's static server and open `/space/`:

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open <http://127.0.0.1:3000/space/> with WebGL enabled. No build, downloaded assets or account: the flight reuses the repository's vendored Three.js. The asteroid volumes adapt the same signed-density and Surface Nets approach used for Matter Meadows' terrain, omitting the island's downward gravity/support pass. Nothing in the island entry, terrain, meals or save data is changed. When deploying the standalone `space/` directory, serve `space/` beside `shared/` so the vendored Three.js path is available.

- Fly **W/A/S/D**, **Space** to rise, **Shift** to descend, **E** to boost. Drag to look (or enable mouse look with **F**); arrow keys pan and tilt. Touch uses a left thumbpad, drag-to-look and hold-to-rise/descend/boost buttons.
- Recover the seed by flying close enough to its beacon and pressing **X**. Follow the ice-seam marker; aim your crosshair and cut some of the actual asteroid to collect water ice. Fly to the garden dock and plant the Moonbloom.
- **C** carves the aimed-at volume; **B** switches from cut to add; **Z** undoes the latest brush. Controls are also on screen. No fuel prices, time limits or failure timer.
- **H** or **Home** returns to the launch marker with mission progress intact. Edits and the mission use a separate local-browser save; the old Moonbloom and island save aren't read or overwritten.
- The playable area is bounded (about 290 metres across). The ringed planet is distant scenery, not a landable destination.

## Verification

With the server running and Playwright/Chromium installed:

```sh
CHROMIUM_PATH=/usr/bin/chromium node tests/moonbloom-flight.cjs
```

Set `GAME_URL` to override the server and `MOON_OPEN_SHOT` or `MOON_SHOT` for optional local screenshots. The test flies the real browser route with keyboard, mouse and touchscreen inputs, inspects the 3D state, changes real matter, plants the seed, and reloads. Touch is emulated, not a physical-device test.

## Atlas gravity and belt update

Atlas is a reachable miniature gravity well. Use **Assist on** to brake and sculpt precisely. Choose **Drift on** to turn off assistance: momentum persists and Atlas pulls nearby pilots. Fly into the bright inner ring (10–15 m from Atlas' centre) and select **Enter orbit** to insert into a physically integrated circular orbit. You don't need to hold a key to keep circling. Apply thrust to leave, or flip back to Assist to brake. Equivalent shortcuts: **M** toggles flight assist, **O** inserts into orbit. Atlas uses a softened local gravity field and an artificial fade at long range; other mission sites stay stationary. The ringed planet is still scenery.

Three outer belts carry seven editable asteroids at distinct speeds. Changes to an orbiting rock follow the moving rock and persist in the browser. **Add** and **Remove** sculpt whichever real surface is under the crosshair; **Undo** reverses the previous brush. Get within 4.5 m of the gold capsule and use **Take seed** to collect it.

The passing saucer, greenhouse pod, suited rabbit and suited fox are non-colliding scenery. Optional doughnuts, berries and cookies can be collected by flying through them. Snack progress is kept separately from the seed mission. A previous 3D save loads with the same mission and carvings, plus an empty snack count. Existing island and 2D saves remain separate.

Choose **Outer Reach** to mark a purple return arch beyond the garden sector. Fly forwards through the hole in the arch to return to launch. You can repeat the loop without losing cargo, snacks, or edited matter. There is no wrapping at the world edge.
