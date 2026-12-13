# Matter Meadows development plan

**Goal:** A young player can draw a fort, fix a mistake and go inside without reading a manual, collecting materials or choosing a ready-made object. Treat this as a design goal, not an age-tested claim.

## Design rules

- Mouse: left removes, right adds. Keep touch and pen tool selection separate. Never replace a browser context menu outside the canvas. Keep Camera and Stretch interactions distinct.
- One Draw stroke changes one layer. Pausing or crossing the line must not create spikes. Undo restores the whole stroke, including any collapse. Keep the free build and movement loop free of resource gates.
- Show matter and stamina without covering the play area. Explain when an action is blocked. Eating should have a visible target and result without adding a second hunger system or inventory.
- Keep the camera outside actual rendered terrain, including thin corners, low ceilings and restored structures. Do not hide a collision failure behind a blank frame.
- Preserve local chunk coordinates, existing deep tunnels and the first three photo slots. Add species to the same world and album without a new menu. Keep photos local. Require no network access for play.

## Next checks

1. Watch a first-time player draw a doorway and walk through it on a real phone or tablet. Prefer improving the interaction over adding another permanent control.
2. Verify the camera on unusual screen ratios, thin diagonals and rapidly changing slopes. Profile nearby triangle selection, terrain meshing, support checks and cached shadows on low-powered hardware.
3. Check how easy it is to find wildlife around heavily edited shores and meadows. Retain natural movement, clear sightlines and hidden respawns.

Use the real index.html entry and run all browser tests before updating the development branch. Verify standalone builds against the same committed source. Do not change main or publish a deployment as part of this work.
