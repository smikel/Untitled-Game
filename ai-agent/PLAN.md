# Matter Meadows development plan

## Moonbloom · isolated space experiment

Goal: a child can turn a barren moon green with a few taps or strokes, discover how water spreads and meet a tiny visitor. This is a stand-alone 2D garden, not a replacement for the 3D island.

- [x] Start from `dot` at `611f04d`. Keep play, art and saves inside a separate entry point; no dependencies on island scripts or hosted services.
- [x] Ship the playable loop: sculpt a trail, flood connected craters, plant, shine light, bloom, replay. Let one Undo restore a whole stroke or a newly reset garden.
- [x] Verify real pointer and keyboard input, mobile layouts, reload, damaged/unavailable storage and save isolation. See STATUS.md.
- [ ] On a physical phone, check whether new players discover the drag shortcut and can tell connected craters from separated ones. Keep the four tools unless evidence suggests a change.

Keep the experiment on its own branch. For a separate playtest copy only `space/`; the original root entry is deliberately untouched.

**Goal:** A young player can draw a fort, fix a mistake and go inside without reading a manual, collecting materials or choosing a ready-made object. Treat this as a design goal, not an age-tested claim.

## Design rules

- Mouse: left removes, right adds. Keep touch and pen tool selection separate. Never replace a browser context menu outside the canvas. Keep Camera and Stretch interactions distinct.
- One Draw stroke changes one layer. Pausing or crossing the line must not create spikes. Undo restores the whole stroke, including any collapse. Keep the free build and movement loop free of resource gates.
- Show matter and stamina without covering the play area. Explain when an action is blocked. Eating should have a visible target and result without adding a second hunger system or a permanent inventory panel.
- Keep foraging and fishing optional. Both berries and mushrooms should be visible from home, and the shore shortcut should lead to real water. Use one snack to make a pet, no bait shop, friendship levels or timers for the player to race.
- Keep at most two active companions. Give each species two stable coat shades and each follower its own heart, resting spot and dry-ground recovery. A full pair must never spend a snack or switch pets automatically. Let the player choose which pet to release in More. Keep former friends safe from Eat. Carry the old single-pet identity, friendships and snacks forward on that island only.
- Keep rare discoveries off the starting screen, without a new menu, shopping or timers. Keep the bamboo and its possible resident stable for each island. A panda is optional for both the photo challenge and pet play. Avoid changes to the terrain generator, old saves or per-frame searches.
- Keep the camera outside actual rendered terrain, including thin corners, low ceilings and restored structures. Do not hide a collision failure behind a blank frame. Test the actual vertical motion before probing below the feet. Keep a short trail of reachable steps for undo and collapse, not a shortcut through walls. Offer an explicit nearby escape from pits on both touch and desktop.
- Preserve local chunk coordinates, existing deep tunnels and the first three photo slots. Add species to the same world and album without a new menu. Keep photos local. Require no network access for play.

## Next checks

1. Watch a first-time player draw a doorway and walk through it on a real phone or tablet. Prefer improving the interaction over adding another permanent control.
2. Verify the camera on unusual screen ratios, thin diagonals and rapidly changing slopes. Profile nearby triangle selection, terrain meshing, support checks and cached shadows on low-powered hardware.
3. Check how easy it is to find wildlife around heavily edited shores and meadows. Retain natural movement, clear sightlines and hidden respawns. Check two companions following through narrow doorways and across irregular ledges. Watch whether a first-time player can distinguish two pets of the same species and choose the right one to let roam.
4. On a real phone, check whether a player can recognise jointed bamboo from overhead, enter its clearing and take a photo. Use a separate seeded playtest world, never replace a player's island to look for a panda.

Use the real index.html entry and run all browser tests before updating the development branch. Verify standalone builds against the same committed source. Do not change main or publish a deployment as part of this work.

## Woodland wildlife

Add squirrels around standing generated trees, not in the middle of builds. Reuse the existing Feed, pet capacity and journal. Add fluttering butterflies as small, local scenery around flowers; no new button or save key. Verify existing islands, the two-pet limit, bonus photo compatibility and mobile sightlines before updating the private playtest.

## Timing and friendship fishing pass

- [x] Keep the existing shore shortcut and one-button cast/reel. Add a visible striped catch zone, repeat the marker at a child-friendly pace and only award a fish after a correctly timed press.
- [x] Verify an early press or a miss cannot add food, waiting is safe, a three-miss attempt clears cleanly, and Escape, Done and mode changes remove the timing UI.
- [x] Make caught fish a favourite offering for penguins and foxes without breaking the existing two-pet limit or other animal diets. Verify no consumption when a friendship cannot start.
- [x] Verify desktop and touch, save/reload, a stocked pouch, including the full catch-to-fox flow. Publish only to the existing private playtest; preserve save keys and the separate panda playtest.
