# Project Apex v0.9 · Breaker’s Yard

**Working on the code?** Read [AGENTS.md](AGENTS.md) before making changes.

[Drive the yard](https://zetabun.github.io/Water/car/) · [Play the original touring game](https://zetabun.github.io/Water/car/touring.html)

Race the 1974 Braddock V8 against four computer-controlled drivers for three laps. Two rivals will try to shove you off line when they get close. The other two look for a way past. All five cars use the same steering, tyre, braking and collision physics. The race ends when you cross the line. Cars still racing are listed in order of progress.

- Tap the **track name** on the title screen or choose **Settings → Track & weather**. The new **Figure of Eight** is 419 m. Drive straight through the centre twice a lap and watch for cross traffic. If you turn onto the wrong arm, return to the junction or use **Pause → Recover car**. The original 437 m **Breaker’s Yard** keeps its own best lap.
- Tap **Weather** to cycle between Random, Clear, Rain and Mist. Random picks conditions at the start of each session. Rain reduces grip, so brake earlier. Mist limits visibility. Watch the turn prompts and minimap.
- Tap the car diagram to pause and inspect the eight body zones. It highlights the latest impact, then prioritises a lost wheel or the worst remaining damage. A white cross marks each missing wheel. The report lists percentages and five severity levels from intact to critical. Tap a row to view the actual bodywork from that side. You can also open the report after finishing.
- Damage affects all five cars. A hard front impact can reduce power. Wheel strikes can bend the hub, upset steering or tear the wheel away. A missing front wheel costs steering grip and braking, while rear damage reduces traction. You can limp on three wheels. Losing two disables the car. The detached wheels bounce and roll but cannot damage other cars.
- Choose **Pause → Retire from race** and confirm to end with a DNF. Your best valid lap is kept. Inspect the damage, race again or return to the menu. Free drive has Restart session instead. Retirement keeps damage earnings and sends unclaimed wrecks to Salvage. Exiting or restarting without a result forfeits unbanked rewards. Damage persists in races. Free drive always uses a fresh stock car.
- Switching away from the page pauses play. Brief focus changes while the game remains visible no longer open the pause menu.
- The follow camera looks into bends and pulls back with speed. Look for the turn direction and distance above the car. Choose Free drive under Event in the main settings for solo practice.
- In landscape, steer with your left thumb and use Gas, Brake and Handbrake with your right. Press either side of the wheel or drag across it to adjust the steering angle. Lift to recentre.
- Hold Brake past a standstill for reverse. Tap Handbrake as you turn to break rear grip.
- Choose automatic acceleration or a fixed camera in Settings. Steering always remains manual.
- Recover from the pause menu to straighten the car. Recovery preserves damage and race progress. That lap still counts for position but is ineligible for a personal best.
- Keyboard controls are WASD or arrows, Space for the handbrake, R to recover and P or Escape to pause.

## Your scrapyard

Open **Scrapyard HQ** from the title screen. You start with £200, 20 scrap and a stock Braddock. Select a building on the map to see the cost and effect of its next upgrade. Each building has three upgrades. Every three upgrades across the site promote your yard and pay £100 and 10 scrap.

| Facility | What it improves |
| --- | --- |
| Workshop | Cuts cash and scrap costs for repairs by 15% per level |
| Crusher | Adds 4 scrap per wreck and 2 per finish per level |
| Office | Adds 12% of the base finishing prize per level |
| Tuning shop | Unlocks parts levels 2 and 3, then discounts parts by 20% |

- **Tap the delivery truck** on the yard map or choose **Run crane**. Wait for the magnet to turn green over the wreck, then tap to lift it. Tap again when it turns green over the crusher. You can retry missed lifts and drops for free.
- Your first delivery is waiting. Each race finish adds another. A successful drop earns 5 scrap plus 1 per Crusher level. The crane processes unclaimed race wrecks first, adding their normal scrap value to your reward. With an empty yard, you can practise for free.
- **Customise** lets you rename the site, choose a colour and tap two buildings to swap their locations.
- **Garage** lets you fix individual areas, repair everything, or improve the engine, tyres, armour and brakes. You can race a damaged car. Losing two wheels or exhausting body condition requires repairs. A free emergency patch is available if you cannot afford a full rebuild of a written-off car.
- **Race** pays £85–£240 for position plus cash for damage you cause to rival cars. Completing a race gives at least 9 scrap. A DNF earns no finishing prize or finish scrap.
- **Salvage** holds unclaimed wrecks after a finish or retirement. Tap a gold scrap tag above a wreck on track to strip it immediately, or tap its scrap button here later. Each wreck pays once.

Career progress is local to this browser under `projectApex.breakers.career.v1`. Clearing site data erases it. There is no cloud sync.

WebGL 2 is required for the 3D yard. The internal render resolution and shadows adapt to sustained slow frames. The yard uses its own local storage key, `projectApex.yard.v5`, leaving the original career intact.

Run locally with `python3 -m http.server 8000` from the repository root and open `http://localhost:8000/car/`. Run the tests with `node --test car/*.test.js`. The new simulation is in `yard-physics.js`, the scene in `yard-view.js` and `yard-models.js`, and the controls and session in `yard.js`.

Three.js r163 and Barlow Condensed are distributed locally with their respective licence files. The cover illustration and material textures were generated for the prototype. The car, circuit and obstacles are original 3D meshes constructed at runtime.

---

# Project Apex v0.4 · Rookie Park

[Play Rookie Park](https://zetabun.github.io/Water/car/touring.html)

A mobile-first, two-lap touring car prototype. Choose Race, select one or two pedals, then start. Steering is automatic. Hold Gas, coast by letting go and hold Brake when the red signal appears. The brake overrides the accelerator. In one-pedal mode the car accelerates automatically when the brake is released. Holding the brake keeps the car rolling at about 16 mph. Lift your thumb or slide it off the pedal to accelerate again.

Desktop controls use W, the up arrow or Space for gas, S or the down arrow for braking, and P or Escape to pause. Use the menu to resume. Sound and haptics can be switched off in settings. Use Test sound for a two-tone check independent of the saved Sound switch. Haptics require browser support.

Your garage, personal best and options live in this browser's local storage under `projectApex.park.v1`. Clearing site storage clears progress. Interrupted races give no rewards. Race winnings fund upgrades, and dropped parts can be fitted or sold. There are no hired drivers or offline races in this first build.

## Graphics

Choose **Settings → Graphics → Realistic** in the garage to use the chase camera, photographic car and scenery sprites, perspective track, brake light glow, dust, smoke, tyre marks and sparks. Pixel art remains the default. Both modes share the same car physics, controls, corner ratings and career. The selection is saved on this device.

Realistic mode downloads about 1.5 MB of extra artwork the first time you select it. The renderer lowers its internal resolution if the frame rate drops for a sustained period. On slower phones you can switch back to Pixel art in the garage.

## Corner mastery

Brake on the red cue and ease off as you reach the target speed. Carry too much speed into a bend and the front tyres lose grip. Braking can still save a small slide. A big miss can take you across the verge into the barrier. The car rebounds, loses speed and steers back towards the circuit. In two-pedal mode, apply gas to get going again. The car takes no permanent damage.

The six markers show this lap’s grades. Brake timing, entry speed, grip and exit speed determine whether you earn Perfect, Great, Good, Poor or Lost grip. Consecutive Perfect corners build a streak across both laps.

Each corner time includes a fixed stretch of the approach and ends just beyond the exit. A minus sign means you beat your previous time. Good or better can set a personal best. Check Corner review after the finish for both laps, speeds and advice. Open Corner records on the grid to see saved best times and your longest streak.

## Development

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000/car/touring.html`. No build or remote assets are required. Run the simulation tests with `node --test car/core.test.js`.

- `core.js` defines the circuit, fixed 120 Hz driving rules, driver targets, prize table and saved progression.
- `world.js` and `saloon.js` draw the course and cars. The garage artwork, rotating car sprites and paddock sprite sheet are original generated game assets.
- `real.js` draws the realistic view using the same interpolated car and camera poses. The WebP artwork is original generated game art.
- `game.js` and `pedals.js` handle menus, touch and keyboard events, feedback, timing and saves.
- `sound.js` synthesises audio with Web Audio.
