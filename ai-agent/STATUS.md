# Matter Meadows status

## On the dot branch

- **Draw and Walk.** Left mouse removes and right adds in both views. Middle drag or Space-drag pans in Draw. Touch and pen keep Add, Remove and Undo. Touch uses the thumb pad to walk and its outer edge to sprint. Camera and Stretch keep their own controls.
- **Feedback.** Matter and stamina are visible in both views. Free play tracks stamina without blocking movement or charging for terrain. In Walk, G or Eat targets a visible animal within 6 m after a run or jump. An on-screen result shows the gain (up to 35) or explains why no meal was taken. A consumed animal leaves play for 20 seconds before returning out of view.
- **Digging.** A Draw stroke changes one 75 cm layer, down to 6 m below each original column. In Walk the 6 m reach applies to actual removal samples, including brush edges. This still allows tunnelling by moving with the excavation. Existing deep saves remain readable.
- **Camera.** The near plane stays within a 4 cm radius at every supported aspect ratio. The head collider checks nearby rendered triangles as well as the field. Camera smoothing is constrained at low overhangs. Undo and collapse recover the player when matter reappears around them.
- **Wildlife.** Penguins and sheep join rabbits, foxes and chicks. The five-species journal preserves old slots and allows 15 stars. Local JPEG export and terrain sightlines are unchanged.
- **Optional tools.** Stretch is under More. It lays a straight 75 cm thick strip between solid points 1–12 m apart, with a maximum rise of half the horizontal run. The result is editable matter, not a prefab. The original first-person resource challenge is under More → Walking tools.

## Verification

Serve the project root as described in README.md. Run the scripts in tests/ sequentially with Node, Playwright and WebGL Chromium. Use CHROMIUM_PATH and GAME_URL to override defaults.

- tests/drawing.cjs draws a zigzag floor and three wall layers with a doorway, removes and restores matter, reloads and walks inside on a 390 × 844 emulated touch viewport and 1366 × 768 desktop. It checks both meters and the optional tools.
- tests/controls.cjs covers the physical mouse buttons, middle/Space navigation, context menus, ordinary jump/sprint and eating, blocked and full states, capped gains, cooldown and touch input.
- tests/camera-clearance.cjs checks wall-coloured WebGL pixels, real mesh clearance at a thin corner, turning, pitching, portrait/landscape changes, undo recovery and crouch smoothing. The low-overhang fixture initially put the eye inside solid matter for eight simulation steps. The corrected path has zero.
- tests/reach.cjs checks out-of-reach rejection, a clipped 2 m brush, its refund, a trench, the Draw floor and undo history.
- tests/journal.cjs covers five species, three-slot album compatibility, obstruction, scoring, JPEG export, persistence and reset. tests/bridge.cjs covers metered Stretch cancellation, cost, walking across, undo and reload.
- The other six suites cover deep and distant saves, growth, movement, collapse, wildlife, sculpting and resource behaviour.

## Limits

These are software WebGL browser tests, not playtests with a child or measurements on a physical mobile device. Other browsers, large saves and low-powered hardware still need hands-on testing. Undo history is session-only. Terrain, reserve and best photos use local browser storage; a separately opened file may have a different save from a local web server.
