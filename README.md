# [Play Aquifer](https://zetabun.github.io/Water/)

Mine the rock face, catch water in the shaft and bring a valley back to life. Aquifer is a portrait browser game. Open the play link on a phone or use a mouse on desktop.

## Update 0.3 — Mining and guided progression

Old saves upgrade in place. Open **Settings → Replay onboarding** at any time. Tap the water meter to see what you gain by filling the shaft. **Release** shows the effect on drill speed, submerged rows, shells and the surface before you commit.

| Tank | Effect |
| --- | --- |
| 25% | Pressure speeds up drills by 10%. |
| 50% | The bottom row floods. Water from submerged rocks increases by 50%. |
| 75% | A second row floods. Equipping the Brass Float lowers this to 70%. |
| 100% | Pressure bonus rises to 25%. Open a surveyed gate when its other requirements are met. |

Break touching wet seams or matching ore by hand to chain up to five tiles. Keep breaking within four seconds for a pick speed bonus of up to 30%. Watch for gold, water bursts and giant purple geodes. Clear all four geode tiles for gems and a fragment.

**Goals** tracks short tasks, valley restoration and mineral collections. Collect rewards and claim up to 200 medals for permanent damage, water and drill speed bonuses. **Goals → Tips** contains the reference guide and the guided tips toggle.

## Your first shaft

1. Hold the glowing blue crack to mine. Slide across the board to change targets. With a keyboard, focus the mine, use the arrow keys and hold Space.
2. Spend 8 stone on a hardened tip. Save 30 stone and 10 L for the crank drill under **Drills**. Five drill breaks bring your first free Drift Chest.
3. Fill the tank and finish the depth 10 survey. Tap your depth to open the gate. The spring powers another drill and opens river expeditions.
4. Mine underwater to form shells. Release water below their ledge to harvest them. Water sent to the surface counts toward restoration, even when spent later on irrigation.

## Beyond the quarry

- Open **Surface → Activities** or the little chest beside the shop tabs. Chart river branches, connect flower beds and uncover fossil exhibits while the mine works.
- After gate 25, smelt ore in **Forge**. Open the book beside the depth to pin minerals or revisit an earlier shaft. Use the depth button to return.
- Gate 50 unlocks research and relics. Gate 100 unlocks the Great Flood. Review what carries over before flooding or continue into deeper biomes.

## Saves

Progress is stored in this browser on this device. Use **Settings → Export save** before clearing browser data or moving devices. Importing replaces the current save. Avoid playing in multiple tabs at once.

Offline production starts at 12 hours, rises to 24 at River Town and reaches 48 with the Harbour. Drills park after 20 minutes at a funded gate. Other unlocked jobs keep running up to the offline limit. A maximum of six unopened chests can accumulate. Timed boosts pause while away unless enabled in Settings.

## Development

Serve the repository root over HTTP, for example with `python -m http.server 8000`, and open `http://localhost:8000/`. No build or package installation is required. Run `node --test` with Node 22 or later for simulation tests.

- `data.js` defines the economy, unlocks and catalogues.
- `game.js` runs the simulation for live play and offline returns.
- `art.js` draws the mine, particles, water, garden and fossil boards. The artwork in `art/` supplies scenery and sprites.
- `app.js` handles input, menus, sound and saves.

GitHub Pages serves the root of `main`. Pixelify Sans is bundled under the [SIL Open Font License](art/FONT-LICENSE.txt).
