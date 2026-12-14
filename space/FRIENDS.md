# Friends and snack trail

Moonbloom has four hand-built decorative actors: a lilac alien saucer, a tiny greenhouse craft, a helmeted bunny and a helmeted fox. They drift near the launch view but stay outside the seed approach. They are scenery, not collision objects or targets.

Load `friends.js` after Three.js and before `moon.js`. Construct once and use the game's elapsed seconds every frame:

```js
const friends=MoonFriends.create(THREE,scene)
const snacks=MoonFriends.snacks(THREE,scene)
// In the frame loop:
friends.update(now)
snacks.update(now)
const found=snacks.near(shipPosition,foundIDs)
if(found){foundIDs.add(found.id);snacks.hide(found.id)}
```

Restore recorded known IDs by calling `snacks.hide(id)` after creation. Six optional pickups (two doughnuts, two star cookies and two strawberries) do not affect the mission. The initial strawberry doughnut floats along the normal departure path. `near` does not modify state; it ignores hidden and collected items.

The art uses indexed static batches with vertex colours, shallow transparent helmet glass and bounded motion. In total it adds 19 draw calls, no real lights and no extra network resources. There are no new controls.

Run `node tests/moon-friends.cjs`. For opening and close-up checks, serve the repository root and run `GAME_URL=http://127.0.0.1:3000/space/ node tests/moon-friends-browser.cjs`. Set `MOON_FRIENDS_SCREENSHOTS` to an existing output directory to save images. The browser checks can preview the module alone by adding it to an unchanged flight page; they do not test pickup persistence, which belongs to the flight game.
