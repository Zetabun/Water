# Project Apex · Agent guide

**Read this before starting work in `car/`.** This is the technical handover for both Project Apex games in [Zetabun/Water](https://github.com/Zetabun/Water). The playable baseline is v0.7, checked on 24 December 2026. Later commits may have changed the implementation. Check the current branch, user request, [player guide](README.md) and relevant source before relying on a number below.

## Start here

1. Check `git status --short --branch` and `git log -5 --oneline -- car` in a checkout. If working through GitHub, read the target branch tip and files at that revision. Preserve other people's edits.
2. Identify the game. **Breaker’s Yard is the active prototype.** The separate application at the repository root has its own `index.html`, `game.js` and `world.js`. Keep racing changes under `car/` unless the task explicitly crosses that boundary.
3. Reproduce the issue or play the affected flow. Run the relevant tests before editing. Work on one major feature at a time. Keep the game playable between steps.
4. Do a second pass before handing back work. Review the diff, rerun tests, exercise the changed flow and check neighbouring features. See [Verification](#verification) and [Publication](#publication).

| Game | Entry point | What players get |
| --- | --- | --- |
| [Breaker’s Yard](https://zetabun.github.io/Water/car/) | [index.html](index.html) | 3D contact racing, manual steering, four rivals, damage inspection and solo practice |
| [Rookie Park](https://zetabun.github.io/Water/car/touring.html) | [touring.html](touring.html) | Preserved v0.4 touring game with automatic steering, corner grading, garage, rewards and two rendering modes |

Use **Touring cars** on the Yard title screen to reach Rookie Park. Its garage links back. Preserve both directions and the original cars, artwork, settings and career.

## Run locally

From the repository root, use a recent Node.js with its built-in test runner and Python 3. The root `package.json` selects ES modules. The games are static files with local dependencies. No install or build step is needed.

```sh
node --test car/*.test.js
python3 -m http.server 8000
```

Open [the Yard](http://localhost:8000/car/) or [the touring garage](http://localhost:8000/car/touring.html). Serve over HTTP so module imports and textures load. WebGL 2 is required for the Yard. A failed graphics load offers a reload and a link to Rookie Park. A title screen alone does not prove WebGL works because the 3D scene loads on first drive.

## Breaker’s Yard file map

Paths in this guide are relative to `car/` unless stated otherwise.

| File | Responsibility and useful entry points |
| --- | --- |
| [index.html](index.html), [yard.css](yard.css) | Title, canvas, HUD, eight SVG damage paths, thumb controls, dialog, safe areas and orientation rules. Keep IDs and `data-act` values in sync with the controller. |
| [yard.js](yard.js) | Session state, input, local saves, dialogs, animation clock, audio calls, minimap, corner prompts and results. Start at `start`, `frame`, `hud`, `report` and `action`. |
| [yard-physics.js](yard-physics.js) | Browser-independent track, cars, AI, tyres, contact impulses, panel damage and standings. `create` and `step` are the simulation API. |
| [yard-view.js](yard-view.js) | `build` loads textures, builds the circuit and returns a reusable render function with `inspect`. Owns camera, player marker, shadows, skids, particles and resolution scaling. |
| [yard-models.js](yard-models.js) | Procedural body panels, paint, numbered decals, wheels and lights. `carModel` returns the per-car update function. `batch`, `tessellate` and `crush` handle geometry. |
| [sound.js](sound.js) | Shared Web Audio lifecycle and effects. Both games import it. Check both whenever its API or activation behaviour changes. |
| [yard.test.js](yard.test.js) | Physics and race regressions. Its `lap` helper drives a simulated car towards a point ahead on the track. |

### Session and timing

- `home()` shows the title. `start()` unlocks sound when enabled, lazy-loads the view on first use, calls `create(!opts.solo)` and resets the frame accumulator. The renderer is reused across sessions. Clear all per-session visual state when adding effects.
- A race starts with the player in P3. The controller counts down three seconds in fixed ticks. Once the countdown ends, opponents launch even if the player gives no input. `create(false)` is solo practice. It has no countdown or opponents and waits for gas or brake before timing starts. Change Event on the title settings screen.
- `frame(now)` caps elapsed time at 0.15 seconds, adds it to `lag` and consumes `dt = 1/120` second steps. One frame can contain many steps. Render and update the HUD afterwards. Keep movement, contact, timers and future scoring independent of display refresh rate.
- `pause()` stops animation and sound and clears held controls. Only page hide and hidden-document events trigger background pausing. A visible window blur clears keyboard state and preserves captured touches. Never open the pause menu on blur alone. `resume()` resets the time reference. The same dialog serves settings, help, pause, inspection and results. Its back action depends on where it opened.
- When `player.finish` becomes nonzero, simulation stops and `results()` shows the order at that instant. Unfinished active cars say “Racing”. Disabled and retired cars show DNF. Opening and closing the report can call `results()` again. **Never award money in dialog rendering.** A future payout needs a single guarded race-completion event.

- The race pause menu offers retirement with confirmation. Cancelling returns to pause. Confirming calls `retire(sim)`, marks the player retired, clears rank and freezes the race without a finish timestamp. Previously saved valid laps stand. Do not infer that every results screen is a finish. Solo sessions have no retirement action.

### Driving and track geometry

The physics layer uses metres, seconds and radians. World `x` points along the starting straight. Positive headings turn right. The ground plane `(x, y)` maps to Three.js `(x, height, z)` with `z = y` and body yaw `-a`. In car space the nose points along positive X and the right flank along positive Z. The HUD converts m/s to mph using 2.23694.

- `knots` defines a closed path of lines and cubic curves. Samples are spaced about 0.6 m apart. `road(s, d)` returns a pose at wrapped distance `s` and lateral offset `d`, positive to the right. `nearest(x, y)` estimates track coordinates from a world position. The lap is about 437.33 m. `width = 8.6` is the half-width. Tyre barriers sit about 12.3 m either side of the centre.
- Each car has a wrapped `s` and continuous `progress`. The latter accumulates the shortest signed change across the start line. Grid positions behind the line start negative. Use `progress` for ranking and lap crossings. Sorting by `s` would put trailing cars ahead at the line.
- `step(sim, input)` advances cars, resolves contact, projects positions back onto the track, interpolates crossing times and updates rank. `standings` sorts finishers by time and the rest by progress. The player ends a race at three lap lengths.
- `sim.lap` tracks the lap number. `sim.laps` contains only valid timed laps. `resetCar` searches for clear space at the same distance using the collision hulls. It stops and straightens the car while preserving damage and progress. A recovery after time starts voids that lap’s best-time eligibility. It still counts for race distance. A blocked recovery can return `false`.
- `drive` resolves longitudinal and lateral velocity, speed-sensitive steering, front and rear tyre slip, yaw, load transfer, braking, drag and reduced grip beyond the tarmac. Handbraking reduces rear grip. Wheel rotation, pitch, roll and slip feed the view. Keep handling changes in physics so AI and player remain comparable.
- `pilot` generates throttle, brake and steering inputs for rivals. Grid data defines start offsets, lane preference and straight and corner pace. Drivers preview curvature, avoid occupied lanes and attempt passes. Stalled cars can reverse or straighten. Test both an idle player on the grid and a first-corner pile-up after tuning this.
- Changing circuit shape also affects `bends` in `yard.js`, the minimap transform, lap length text, signs, kerbs, barriers, camera preview and AI lines. Changing field size requires checking `grid`, `body`, `create`, `numbers`, `drivers`, paint choices, five view slots, finish ordinals and help text.

### Collision and damage

`collide` compares overlapping disc chains along the cars and circular tyre barriers. `contact` selects the deepest overlap. `resolve` separates the bodies and applies linear and angular impulses using closing velocity at the contact. A glancing blow can rotate both cars. The physical hull keeps its original shape after visual deformation.

`dent` projects the contact into each car’s own coordinates. Closing speeds below 2.4 m/s cause no dent. Impact location, direction and speed set the main zone and spread some damage to neighbouring panels. Repeated weak contacts on the same zone are suppressed briefly. Each value is capped at 1.

| View from above, nose up | Left | Centre | Right |
| --- | --- | --- | --- |
| Nose | 0 Front left | 1 Front | 2 Front right |
| Doors | 3 Left side | Cabin, no zone | 4 Right side |
| Tail | 5 Rear left | 6 Rear | 7 Rear right |

The array order is shared by `zones`, `car.damage`, the mesh, the SVG paths in document order, the HUD abbreviations and inspection angles. Keep them aligned. `severity` uses the unrounded value. The report rounds percentages for display.

| Stored value | Label | HUD colour |
| --- | --- | --- |
| 0 | Intact | Green |
| Above 0 and below 0.21 | Light | Yellow |
| 0.21 to below 0.47 | Moderate | Orange |
| 0.47 to below 0.76 | Heavy | Red |
| 0.76 to 1 | Critical | Pink |

1. A dent records `lastHit` and increments the affected car’s `revision`. The player’s separate `sim.hit` drives effects such as camera shake and impact sound. It is rate-limited and lacks attacker attribution. Future damage scoring needs the opposing car’s identity and the newly applied damage delta.
2. On first damage the model subdivides large triangles and saves rest positions. `crush` rebuilds from that rest pose, folds panels, darkens paint and moves affected wheels. Repeated rendering must not compound deformation. New races replace car objects and restore the mesh.
3. `damageHUD` highlights the last hit for 1.65 seconds, then prioritises the latest missing wheel or the worst zone. Tap the diagram to pause. Each report row selects a close-up of the actual player mesh. `view.inspect` temporarily reparents the player group into an inspection scene and restores the group, viewport and main scene in `finally`.
4. A centre-front reading above 47% progressively cuts engine output, up to 28%. Critical front damage emits dark smoke. Severe local damage can extinguish individual lamps. A new session clears damage. Recovery retains it. Scrap drops and persistent repairs are still planned.

### Wheel failure and handling

- Only direct wheel-arch contact loads a mount in `strikeWheel`. Mount wear is separate from the body percentages and uses the same corner indices 0, 2, 5 and 7 in `car.suspension`. Bumper and door damage alone cannot tear off adjacent wheels. Wear above 0.32 bends the hub. Detachment requires cumulative stress of at least 1, a closing speed of at least 10 m/s and at least 85% damage to that corner. Exactly 1 in the saved simulation state means detached. Each mount fails once.
- `drive` applies axle-specific grip loss, weaker braking and extra drag. Uneven wear pulls the car towards the affected side. Losing two wheels disables power, recovery and finishing. AI stops piloting a disabled car. Its hull stays on track and can be pushed. The player can inspect and retire or restart. A wreck never forces a pause.
- `sim.debris` advances in fixed steps through `rollDebris`. Loose wheels inherit velocity, bounce against the ground and barriers, then settle. These are visual obstacles only. `looseWheels` pools meshes outside the inspection scene. The car model hides the detached wheel, exposes the brake and suspension, and drops the affected corner. Scraping produces sparks. Clear the debris list on restart, never on recovery.
- A white cross on the HUD marks each missing wheel. The report uses mechanical labels alongside panel percentages. Selecting a row shows the underlying body severity and any applicable mechanical condition.

### Camera, graphics and assets

- Follow mode smoothly blends the car heading with the road and a preview 8–27 m ahead. Assistance fades during a spin or reverse. Speed increases camera distance and lead. Fixed mode holds a constant viewing direction. Both follow the player. Preserve visibility of the next bend and space between the car and the controls.
- `direction()` is a separate HUD aid. It reads the hand-authored bend list and rounds the distance up in 5 m increments. The minimap draws the route, moving rivals and the player arrow. Finished rivals stop colliding and leave the map. The scene briefly shows them coasting away.
- `resize` caps pixel ratio at 1.65 and the long edge at 1260 pixels. Sustained slow frames can disable shadows and lower the cap to 720 for the lifetime of that renderer. Compare performance after a reload as well as during a long race. Respect reduced-motion preferences for impact shake.
- `braddock.webp` is title art. `earth.webp`, `steel.webp` and `asphalt.webp` supply surface textures. Rival primer is derived from the steel texture. Numbers, glass, signs and several effects use generated canvas textures. Edit `carModel` to change the actual in-race silhouette.
- Local `three.js` and `grid.woff2` ship with [Three.js](THREE-LICENSE.txt) and [Barlow](BARLOW-LICENSE.txt) licences. Preserve the licences, relative paths and original assets. Keep expensive geometry construction out of the normal frame loop.

### Input, sound and saves

| Function | Touch | Keyboard |
| --- | --- | --- |
| Steering | Press either side or drag the wheel, release to centre | A/D or left/right |
| Accelerate | Gas, or enable Auto gas | W or up |
| Brake and reverse | Hold Brake through a stop | S or down |
| Rear-wheel lock | Handbrake | Space |
| Pause | Pause button | P or Escape |
| Recover | Pause menu, Recover car | R |
| Retire | Pause menu, Retire from race, confirm | Use the dialog buttons |
| Inspect | Tap the small car or open Damage report | Use the dialog buttons |

The controller combines keys and captured pointer IDs. `turn` ranges from −1 to 1. Releasing one finger must leave the others active. Preserve pointer cancellation, lost capture, slide-off behaviour, touch-action rules, disabled text selection and iOS callout suppression. Keep dialogs scrollable. Auto gas yields to brake and handbrake. Steering stays manual.

Sound activation happens from a start or resume gesture. Audio failure must leave play usable. Check mute, pause, resume, tab backgrounding and return on mobile. Rookie Park also has a Test sound control. Browser emulation cannot confirm physical speaker output.

| Storage key | Contents |
| --- | --- |
| `projectApex.yard.v5` | `sound` defaults true. `auto`, `fixed` and `solo` default false. `best` is the quickest valid lap in seconds, initially 0. Both Yard modes share it. |
| `projectApex.park.v1` | Touring cash, race and win counts, paint, number, upgrades, parts, records, best streak, personal best, graphics, pedal, audio and vibration preferences. |

The Yard still uses the v5 key in v0.7. Keep storage keys independent of display versions and cache tokens. Yard loads known properties of matching type and catches storage errors. Rookie Park validates through `restore` and has a storage warning. Both use browser-local data on the current origin. Test migrations with an isolated profile, missing fields and corrupted input. Preserve existing saves and never clear all site storage to fix a racing save.

## Preserved Rookie Park implementation

- [game.js](game.js), [game.css](game.css) and [pedals.js](pedals.js) provide the garage, race loop, one- and two-pedal controls, feedback and persistence. In one-pedal mode releasing the brake accelerates. Holding it keeps the car rolling. Space is gas here, unlike the Yard handbrake.
- [core.js](core.js) owns the 120 Hz simulation, two-lap race, braking cues, six corner grades per lap, records, upgrade levels and parts. `award` checks finish and `r.paid` before committing rewards. [core.test.js](core.test.js) covers the separate touring rules.
- [world.js](world.js) and [saloon.js](saloon.js) draw the pixel view. [real.js](real.js) draws the optional perspective view from shared interpolated poses. The graphics switch belongs to Rookie Park. The Yard has its own WebGL renderer.
- Preserve `garage.webp`, `bay.webp`, `falcon.webp`, `paddock.webp`, `touring.webp`, `park.webp` and `sky.webp`. Both games use `asphalt.webp`, `icon.svg` and `sound.js`. Check both routes after changing shared files.

## Product direction

The intended loop is mobile-first contact racing in a battered starter car, building towards a scrapyard HQ. The current player car is the fictional yellow No. 27 1974 Braddock V8. Maintain readable racing lines, weighty steering, visible crash consequences and the worn industrial style.

The following are planned ideas. Use the current request to decide what to build next.

1. Extend the two-wheel disablement rule into a broader write-off and salvage system.
2. Cash for finishing position and damage inflicted on other racers. Avoid double counting repeated contact, recovery, report views or restarts.
3. Tap written-off competitors to harvest scrap once per wreck.
4. Spend cash and scrap on repairs, car upgrades and distinct scrapyard facilities. Define save migration and progression rules before committing persistent changes.

Rookie Park’s economy is a useful example of guarded rewards. Keep its data separate. No payout amounts, salvage values or HQ upgrade costs have been settled for the Yard.

## Verification

Run both suites after changes. The v0.7 baseline has 19 Yard tests and 12 touring tests. The tests exercise simulation and progression. They do not prove the browser loaded the 3D scene, rendered the right panel, captured touch or played sound.

```sh
node --test car/yard.test.js
node --test car/core.test.js
git diff --check
git status --short
```

For a quick independent AI check, run this from the repository root. It simulates 100 seconds with the player idle. All four rivals should cross the line.

```sh
node --input-type=module <<'JS'
import {create, step, dt, standings} from './car/yard-physics.js'
const sim = create()
for (let tick = 0; tick < 100 / dt; tick++) step(sim)
console.table(standings(sim).map(c => ({
  car: c.index, metres: Math.round(c.progress), finish: c.finish
})))
if (sim.cars.slice(1).filter(c => c.finish > 0).length !== 4) process.exitCode = 1
JS
```

### Browser checks for gameplay changes

Use a WebGL 2 browser. Check WebKit and Chromium where available. Test landscape at 844 × 390 and 568 × 320, portrait at 390 × 844 and 320 × 568, and rotation mid-session. Use a real iPhone for device-specific checks when available. Report which checks actually ran.

- **Launch and race.** Check the console and network for failed modules or textures. Start a race, verify countdown, movement of four rivals, ranking and the first bend preview. Drive a full race and check finish order, report, restart and saved best after reload.
- **Handling.** Hold gas and steer simultaneously, add handbrake, release one finger, slide off a pedal, cancel a touch and pause. Check reverse, auto gas, returning from the background and lack of text selection on long presses.
- **Damage.** Overshoot a bend into tyres, then try a side impact and a car-to-car hit. Compare panel location, severity and visible deformation. Open the diagram, check the clock stops and tap all eight rows. Resume, recover and restart. Recovery must preserve dents, while restart should clear them.
- **Failures and retirement.** Drive straight into the outside tyres in Free drive. Check that the front-left wheel separates, the exposed hub shows in inspection and recovery preserves the failure. Try cancelling retirement during a race, then confirm and reopen inspection from the DNF screen. Verify no finish time or place is awarded. Test a visible focus loss separately from actual backgrounding.
- **Modes and persistence.** Play solo, toggle fixed and follow cameras, rotate the screen, reload and check settings. Visit Rookie Park, try both pedal modes, verify the graphics switch if shared assets changed, then return to the Yard.
- **Second pass.** Review changed files and any generated output. Repeat the reproduction steps on the final revision. Separate automated, emulated and physical-device results in the handover.

## Publication

1. The current published location is [GitHub Pages under /Water/car/](https://zetabun.github.io/Water/car/), sourced from `main`. Preserve the repository’s existing root app and `.nojekyll`. Keep asset URLs relative so deployment under the project subpath works.
2. For a runtime release, check the visible version in `index.html` and cache references. The v0.7 Yard uses `?v=7` on its CSS, entry script, view, models and physics imports. Both games use `sound.js?v=4`. Check the complete import chain, including dynamic imports, when bumping changed modules. Keep all imports of one module on the same URL. Documentation-only changes need no game version bump.
3. Review and stage only intended paths. When publishing is requested, confirm the target branch and latest commit first. If the branch moved, integrate concurrent work and rerun relevant checks. When using the GitHub connector, base the tree on the existing one and use the expected branch SHA for a non-forced update.
4. Verify the remote commit and changed files. For runtime releases, wait for Pages to update and check the live entry point, versioned modules and assets against the tested revision. Check both game links. A successful push alone does not verify deployment.
5. Keep this guide and [README.md](README.md) current when architecture, controls, save formats, tests, release paths or implemented features change. Record what shipped, what remains planned and any unverified behaviour.
