# [Play Aquifer](https://zetabun.github.io/Water/)

Mine the rock face, catch water in the shaft and bring a valley back to life. Aquifer is a portrait browser game. Open the play link on a phone or use a mouse on desktop.

## Update 0.5 — Living valley

Open **Surface** to see the dry basin fill, from the first spring to the Delta. Restored districts and completed projects change the scenery. Tap the weather to see the forecast. A full day takes 12 minutes. Weather changes every three minutes and affects production even when another screen is open.

- Rain adds 5% water from rocks. A Monsoon replaces rain with its usual triple yield.
- A breeze adds 5% forge speed. Mist boosts rare mineral odds by 10%.
- Tap an animal marked **!** or record it under **Wildlife**. Each of the 12 species awards two gems and 90 seconds of +10% drill speed once. Extra sightings of new species extend the timer. Check after dark, in rain and in a breeze.

Tap **Buffs** under the resource strip for timers, charges, pressure effects and current production. **Gear** shows your permanent finds, odds and how many more actions can guarantee a drop. Equipment applies automatically and survives the Great Flood.

| Source | Find | Chance | Per rank | Maximum |
|---|---|---|---|---|
| Completed geode | Diamond edge | 1 in 10 | +2% pick damage | +10% |
| Golden rock | Amber bearing | 1 in 20 | +2% drill speed | +10% |
| Collected shell | Pearl mesh | 1 in 40 | +2% rock water | +10% |
| Smelted bar | Ember brick | 1 in 120 | +3% forge speed | +15% |
| River expedition | Tide clock | 1 in 240 | +1 hour offline | +8 hours |

The first bearing is guaranteed within five golden rocks and the first new clock within 120 trips. Otherwise the guarantee is twice the listed denominator, counted separately for each part. A successful drop resets that part's counter.

## Update 0.4 — Living water

Open **Events** beside the Water shop tab to see active effects and your discovery journal. The first find waits after 18 breaks in this update, including on existing saves. After that, discoveries take 80–160 more breaks each. Open a find when ready. Each type appears once before repeats, and exploring all five permanently adds 5% to mining water yield.

- An Ancient Spring delivers 30% of a tank over one minute. An Underground River delivers a tankful over ten seconds. Overflow uses the regular pipes.
- Crystal Caverns add six gem targets. Buried Ruins yield three fragments and a sample.
- In a Treasure Vault, tap six gold seals in 30 seconds. Keep each gem even if the timer runs out. Discovery timers only run on the mining screen with menus closed.

Your first event starts after 75 seconds of active play following your first break. The seven possible events include Crystal Surge, Gold Rush, Monsoon, Overdrive, Ancient Awakening, Gemfall and Lucky Current. Subsequent starts are 5–12 minutes apart. Timers and special payouts pause while away. At 75% tank capacity, rare minerals are 50% more likely to appear in new rocks.

For sound, tap **Settings → Sound → Test**. If needed, enable **Use audio clips** and test again. Browsers without Web Audio use clips automatically. Rebuild these files with `node tools/sounds.js`. On touchscreens hold or slide directly on the mine to pick rocks. **Tap to keep mining** is also available in Settings.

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

New games start with 8 hours of offline production. The base rises to 20 hours at River Town and 40 with the Harbour. Tide clocks add up to 8 hours, for a maximum of 48. Existing saves receive four clock ranks, or eight with the Harbour, preserving their prior limit. Clocks earned during an absence apply to the next one. Drills park after 20 minutes at a funded gate. Other unlocked jobs keep running up to the offline limit. A maximum of six unopened chests can accumulate. Timed chest boosts pause while away unless enabled in Settings. Wildlife bonuses and event timers always pause.

## Development

Serve the repository root over HTTP, for example with `python -m http.server 8000`, and open `http://localhost:8000/`. No build or package installation is required. Run `node --test` with Node 22 or later for simulation tests.

- `data.js` defines the economy, unlocks and catalogues.
- `game.js` runs the simulation for live play and offline returns.
- `art.js` draws the mine, particles, water, garden and fossil boards. The artwork in `art/` supplies scenery and sprites.
- `world.js` tracks climate, sightings and permanent gear. `valley.js` draws the animated surface and handles wildlife hit testing.
- `app.js` handles input, menus, sound and saves.

The custom tabular pixel digits in `art/digits.woff2` cover gate labels and countdowns. To regenerate them run `python tools/digits.py` with FontTools and Brotli installed.

GitHub Pages serves the root of `main`. Pixelify Sans is bundled under the [SIL Open Font License](art/FONT-LICENSE.txt).
