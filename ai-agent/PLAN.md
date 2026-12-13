# Matter Meadows development plan

**Goal:** A young player can draw a fort, fix a mistake and go inside without reading a manual, collecting materials or choosing a ready-made object. Treat this as a design goal, not an age-tested claim.

## Design rules

- Start ready to draw. Keep Add, Remove and Undo visible, big enough for a finger and paired with recognisable icons. The first stroke must work without a menu or tutorial.
- One drag changes one layer. Pausing or crossing back over the line must not create spikes. One undo restores the whole stroke, including any collapse.
- Keep free drawing separate from the optional resource challenge. Keep colours, Stretch and photos available without putting them on the main toolbar. Stretch is a two-point edit, not a catalogue of objects.
- Preserve arbitrary shapes, material changes, collision, negative coordinates and the local chunk save format. Keep photos local. Require no network access for play.

## Next checks

1. Watch a first-time player make an entrance, repair a wall and walk inside on a real phone or tablet. Note where they ask for help, especially when tracing the top of a wall. Prefer helping at that moment over adding permanent controls.
2. Profile long strokes and slow devices. Compare time in sample edits, meshing, support checks and the cached shadow pass. Watch for skipped frames and memory growth on large saves.
3. Exercise two-finger navigation across steep hills and the world edges. Check that zooming never leaves an accidental mark. Consider bounded redo only if Undo itself becomes a frequent source of mistakes.

Use the actual index.html entry and run the browser tests before updating the development branch. Do not change main or publish a deployment as part of this work.
