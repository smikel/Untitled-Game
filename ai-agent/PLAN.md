# Matter Meadows development plan

**Goal:** Make sculpting useful for exploring the island. A player should be able to see a gap, estimate what it will cost to cross, gather matter and test a solution without losing work.

## Current loop

1. Find wildlife or terrain worth exploring. Keep the photo challenge optional.
2. Dig or recover matter, then preview a span between two solid banks.
3. Change the width or material, build, walk across, carve the deck or undo it.
4. Reload the island with the same terrain, matter balance and best photos.

## Next experiments, in order

- **Choose a crossing.** Prototype an optional trail marked by a pair of distant landmarks. Count arrival on foot rather than requiring a particular building tool. Keep free flight and unstructured play usable without accepting a challenge.
- **Make hills legible.** Give the bridge preview rise and grade indicators. Test inclined and diagonal crossings on narrow ledges, across chunk seams and below the original sea level before relaxing the current slope limit.
- **Make editing recoverable.** Explore bounded redo for ordinary strokes and bridge builds. Require exact restoration of materials, reserve and collapsed matter. Avoid an unbounded history of input events.
- **Measure before scaling.** Profile the longest preview, rebuilding a deck cut and reloading a heavily edited world separately. Optimise whichever dominates on real devices.

## Acceptance rules

- Leave existing island coordinates and storage keys compatible. No network calls are required to play. Keep photos local to the game.
- A cancelled or invalid preview must not spend matter or change voxels. Charge only for the actual density change. One undo must reverse one build.
- Use the default index.html entry, not the archived demos. Exercise normal play and the affected browser tests before updating the development branch.
