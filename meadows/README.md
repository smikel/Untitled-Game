# Matter Meadows

Draw an island with your finger or mouse, then walk through what you made. Each stroke changes the ground itself. Cut into a wall, smooth a corner or remove a support and watch the loose matter fall.

## Run locally

From the repository root, run `python3 -m http.server 3000 --bind 127.0.0.1` and open [the game](http://127.0.0.1:3000/meadows/) in a WebGL-enabled browser. No build step is required. Edits are saved locally in your browser for the current site.

## Start drawing

**Mouse:** left removes, right adds. Click or drag on the island. This works in Draw and Walk, regardless of the last touch tool. In Draw, use a middle-button drag or hold Space and drag to pan. Scroll to zoom.

**Touch or pen:** choose Add or Remove. Tap for a dot or drag for a continuous stroke. Move the view with two fingers and pinch to zoom.

Each Draw stroke changes one 75 cm layer, even if you pause or double back. Let go and trace the top again to make it taller. Undo reverses the whole stroke, including falling matter. The current session keeps up to 24 undos.

**Try a fort:** Draw a tight zigzag for the floor. Trace around its edge, leaving a gap towards you. Trace the wall twice more. Choose **Walk** and go through your doorway. Choose **Draw** to return. The island starts in free play, with no resource limits.

- **Stuck?** Choose **Walk → More → Get unstuck**. It looks for open, dry ground nearby and leaves your island and undo history alone. **Back home** also looks beside the starting spot if you have dug a hole there or enclosed it in walls.
- In Walk, drag the thumb pad to move, drag the scene to look and tap to sculpt. On desktop, use WASD to move and F or middle drag to look around.
- **More (•••)** holds the materials, Stretch, fishing, the camera, your album and the way home. Walking tools are available in Walk. A new island replaces the old one, including your food, pets and photos, after confirmation.

## Make two friends

1. Choose **Walk**. Look for a pink berry bush or purple mushrooms in the clearing. Choose **Pick** (X) within 4.5 m. A patch gives you two snacks if you have room. Walk away and return to find more.
2. Face a rabbit, fox, chick, penguin, sheep or squirrel within 6 m. **Feed** (T) names the animal and shows what it will eat. One snack makes it your pet. No friendship meter or waiting.
3. Feed a second animal to have **two pets** follow you. Look for a pink and a purple heart. You can have two of the same species: each has its own stable shade, such as a tan rabbit and a cream rabbit.
4. To change pets, choose **More** and tap the button naming the pet you want to let roam. Check the coat colour and heart to tell them apart. If both spots are taken, pressing T or the pets button opens this list instead of spending food or replacing anyone. Current and former pets are safe from Eat.

Your pets can still appear in wildlife photos, without the hearts. They don't block walking or sculpting. Each pet looks for safe dry ground near you if you travel far away or build around it. It can wait out of sight until there's room. Both pets, old friends and up to nine of each food stay with the island in this browser when storage is available. Earlier one-pet saves keep their pet and snacks.

## Woodland squirrels

Look around the tree line for a chestnut or grey squirrel with a bushy tail. Face one in **Walk** and use **Feed** when you have a berry. A squirrel can follow as one of your two pets. You can also take a bonus photo without changing the five original Golden Lens goals.

## Wildflowers and butterflies

Look just ahead and to the right when you first choose **Walk**. Butterflies flutter over small flower patches, and you can find different colours as you travel. They are scenery and don’t take up a pet slot.

## A secret in the grass

A small bamboo grove sometimes grows on the starting island. Usually it is much farther away, beyond the shore. Look for tall, striped green stalks with fans of leaves. You can explore in Draw by dragging with two fingers or the middle mouse button. Centre a clearing and choose **Walk** to step into it.

Not every grove has a panda. If a little bear is munching a sprig there, try the camera or offer one berry. A panda can be one of your two pets and goes back to its grove if you let it roam. It is never food. Its photo is a bonus: the same five ordinary animals still earn the Golden Lens. Your island remembers its grove, so reloading is not a new roll.

The joystick and build controls share the bottom edge on phones. The free-mode meters are hidden there: Matter appears in Walk with resource limits on, and Stamina appears below full in that mode. The More menu explains both. Desktop keeps the existing visible bars.

## Go fishing

Choose **More → Go fishing**. Walk to blue water or choose **To shore** to visit an open bank. **Cast**, then wait for a bite. Choose **Reel in!** as the shrinking ring around the float meets the white target ring. The ring repeats until you reel, so waiting is fine. A closer match earns Nice, Great or Perfect quality. Find four different fish and track your best catches under **Log**. Three mistimed presses let that fish go, and you can cast again right away. Tap the button or the water, or press Space or Enter. **Done** or Esc puts the rod away. Eat a fish or offer it to a penguin or fox to make friends. There is no bait to buy and the two-pet limit is unchanged.

A catch gives you one fish. Eat it after a sprint or feed it to a new pet. Penguins prefer fish when you have one, but any food works for all five common animals. Pandas and squirrels only accept berries.

## Grow and cook in the meadow

Choose **More → Meadow kitchen**. The camp is by the starting meadow, in the same world as Draw, Walk, the wildlife and the shore. The **Dish book → Go to camp** button brings you back if you wander far away.

1. Look at the coloured wild seed patch and **Gather seeds**. Refill the flask at the blue spring or at shore water: walk to the water’s edge, look down and choose **Fill flask**. The filter flask holds three garden pours.
2. Pick a garden bed and plant any seed you have. Water it once, then watch it sprout, fill out and ripen. Leave it to grow while you work on another bed or the fire. Harvest when it is ripe.
3. Chop the fallen log twice for two pieces of firewood. At the stone ring, build the fire and light it. Each stack heats three cooking batches.
4. At the fire, try any combination of collected crops and press **Cook**. Each pair tastes different, all three make a bigger pot, and single crops make a tasting bowl. Changing your mind before you press **Cook** does not spend anything. The dish book records discoveries and lets you eat a serving for up to 55 stamina.

**Harvest a standing tree:** In the Dish book choose **Find ribbon tree**. Put the kitchen tools away and use **Remove** on the real trunk at the gold ribbon (left-click on desktop; select Remove and tap on touch). Reopen **More → Meadow kitchen** at the cut and choose **Gather firewood**. The two pieces build one campfire. It is one marked source per island: Undo can restore its terrain but never grants extra firewood. The fallen log still works separately.

Walk and turn as usual. While using kitchen tools, **E**, a tap on the scene, or the context button acts on the highlighted nearby spot. Choose **Add** or **Remove** to put the kitchen tools away and sculpt again. Kitchen progress is stored locally with this island, apart from terrain and pets; it is reset with **New island**.

## Digging and eating

- **Draw** stops at 6 m below each original ground column. **Walk** lets you dig deeper by moving closer: only matter within 6 m of your viewpoint can be removed, even by a large brush. The game tells you when you reach the limit. An entirely rejected cut leaves your reserve and undo history untouched.
- **Stamina** drops when you jump or sprint in Walk. Hold Shift while moving or push the thumb pad to its outer edge to sprint. Rest, or press **G** or tap **Eat** to use one collected snack. The button names the food and the result shows how much stamina you regained, up to 35. You never eat at full stamina.
- Both meters stay visible during normal play. **∞ Free** means building costs nothing and low stamina never limits movement. For the optional challenge choose **Walk → More → Walking tools → Resource limits**. Digging then replenishes matter, building spends it and low stamina can limit jumping or sprinting. In this mode only, an empty pocket lets you eat a visible wild animal within 6 m. Pandas, squirrels and animals you have befriended are always protected. Draw stays free. Reloading keeps terrain and reserve but starts in free play.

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
| Left / right mouse | Remove / add in Draw and Walk |
| X or Pick in Walk | Collect nearby berries or mushrooms |
| T or Feed in Walk | Give one snack to a visible animal to make it your pet |
| G or Eat in Walk | Eat a snack to restore stamina |
| B | Switch between vertical and surface building in Walk |
| Wheel, R | Adjust radius, change shape in Walk |
| Q while brushing, Alt | Smooth, snap to grid in Walk |

## Wildlife journal

Look for a rabbit, fox, chick, penguin and sheep within 10 m. Sheep favour grass and roaming penguins prefer the shore. Earlier three-animal albums keep their photos and gain two new spaces. The frame picks the animal nearest its centre that has a clear line of sight. Get within 6 m for a second star. Centre the subject within 4.5 m for three. Fifteen stars earn the Golden Lens. Photos do not change terrain, consume matter or disturb the animals.

The journal keeps only the highest-scoring shot per species. Use **Save JPG** before replacing the island or clearing browser storage. Photos are local crops of the game, not images from a device camera. If storage is unavailable, shots remain usable for the current session only.

## Browser tests

Start the local server above. With Node.js, Playwright and Chromium installed, run `node tests/drawing.cjs` and the other files in `tests/`. Set `CHROMIUM_PATH` to your Chromium executable if it differs from `/usr/bin/chromium`. Set `GAME_URL` if using a different server. Each suite runs in a fresh browser context. For cooking, run `node tests/kitchen-rules.cjs` and `node tests/kitchen-browser.cjs`. The browser test completes two dishes on desktop and touch. Run one at a time on low-memory systems.

## License

SPDX-License-Identifier: GPL-3.0-or-later

Matter Meadows is free software. You can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed without any warranty. See [LICENSE](LICENSE) for the full terms.

The bundled [Three.js](https://github.com/mrdoob/three.js/tree/r160) library retains its [MIT license](../shared/vendor/LICENSE).
