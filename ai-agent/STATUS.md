# Matter Meadows status

## On the dot branch

- **Draw and Walk.** Left mouse removes and right adds in both views. Middle drag or Space-drag pans in Draw. Touch and pen keep Add, Remove and Undo. Touch uses the thumb pad to walk and its outer edge to sprint. Camera and Stretch keep their own controls.
- **Feedback.** Matter and stamina are visible in both views. Free play tracks stamina without blocking movement or charging for terrain. G or Eat spends a collected snack after exertion. With resource limits on and no food left, it can still target an unbefriended wild animal within 6 m. The result shows the gain (up to 35) or explains why no meal was taken. A consumed wild animal leaves play for 20 seconds before returning out of view.
- **Digging.** A Draw stroke changes one 75 cm layer, down to 6 m below each original column. In Walk the 6 m reach applies to actual removal samples, including brush edges. This still allows tunnelling by moving with the excavation. Existing deep saves remain readable.
- **Camera.** The near plane stays within a 4 cm radius at every supported aspect ratio. The head collider checks nearby rendered triangles as well as the field. Camera smoothing is constrained at low overhangs. Undo and collapse recover the player when matter reappears around them.
- **Getting unstuck.** Walk and Back home check nearby dry ground when a cut or enclosure traps the spawn. More → Get unstuck looks up to 10 m away for supported ground and exit space without modifying the island or undo history. Normal movement uses no such jump. A short trail lets an undo or collapse move an embedded player back to the approach side. The controller checks the actual descent before the longer step-down probe and tests raised sills when going through tight doorways.
- **Wildlife.** Penguins and sheep join rabbits, foxes and chicks. The five-species journal preserves old slots and allows 15 stars. Local JPEG export and terrain sightlines are unchanged.
- **Food and companions.** In Walk, Pick (X) gathers berries or mushrooms within 4.5 m. Feed (T) names the visible animal within 6 m and the food to spend. One snack makes the animal a pet. A heart follows the active pet outside photos. Swap by feeding another animal, or let it roam from More. Current and former pets are safe from Eat. A seed-scoped record keeps friends, the active pet and food without changing terrain or album formats.
- **Fishing.** More → Go fishing opens a separate interaction. To shore locates dry ground beside the original sea mesh; sightlines and edits are checked again at the catch. Cast, wait for the bite, reel in one fish. There is no reaction deadline. Done, changing modes or leaving cancels a pending cast.
- **Optional tools.** Stretch is under More. It lays a straight 75 cm thick strip between solid points 1–12 m apart, with a maximum rise of half the horizontal run. The result is editable matter, not a prefab. The original first-person resource challenge is under More → Walking tools.

## Verification

Serve the project root as described in README.md. Run the scripts in tests/ sequentially with Node, Playwright and WebGL Chromium. Use CHROMIUM_PATH and GAME_URL to override defaults.

- tests/drawing.cjs draws a zigzag floor and three wall layers with a doorway, removes and restores matter, reloads and walks inside on a 390 × 844 emulated touch viewport and 1366 × 768 desktop. It checks both meters and the optional tools.
- tests/pets.cjs uses actual desktop keys and phone-width touch for picking, feeding, walking, following and reloading. Additional fixtures cover all five species, blocked sightlines, building around a pet, animal photos, swaps, release, protected friends, fish as food, old or invalid records and island reset.
- tests/fishing.cjs covers dry land, the shore shortcut, visible float and catch over water, early input, a delayed reel, moving out of reach, cancellation, food caps and persistence on desktop and emulated touch.
- tests/controls.cjs covers the physical mouse buttons, middle/Space navigation, context menus, ordinary jump/sprint and eating, blocked and full states, capped gains, cooldown and touch input.
- tests/camera-clearance.cjs checks wall-coloured WebGL pixels, real mesh clearance at a thin corner, turning, pitching, portrait/landscape changes, undo recovery and crouch smoothing. The low-overhang fixture initially put the eye inside solid matter for eight simulation steps. The corrected path has zero.
- tests/recovery.cjs cuts down through the spawn, walks deliberately into the pit, escapes and walks through a raised, low opening on both screen sizes. It also checks a closed ring of walls, gravity after a downward click and 220 motion steps along the curved wall of a large dig. A baseline reproduction left the body in the wall for 158 of those steps; the fixed reproduction had zero.
- tests/reach.cjs checks out-of-reach rejection, a clipped 2 m brush, its refund, a trench, the Draw floor and undo history.
- tests/journal.cjs covers five species, three-slot album compatibility, obstruction, scoring, JPEG export, persistence and reset. tests/bridge.cjs covers metered Stretch cancellation, cost, walking across, undo and reload.
- The other six suites cover deep and distant saves, growth, movement, collapse, wildlife, sculpting and resource behaviour.

## Limits

These are software WebGL browser tests, not playtests with a child or measurements on a physical mobile device. Other browsers, large saves and low-powered hardware still need hands-on testing. Rescue cannot guarantee a nearby spot if every candidate is blocked or submerged; Back home or Undo remains available. Undo history is session-only. The pet uses short steps and a safe landing search, not a general pathfinder. If there is no dry landing, it waits out of sight. Terrain, reserve, food, friendships and best photos use local browser storage; a separately opened file may have a different save from a local web server.
