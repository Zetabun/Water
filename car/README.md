# Project Apex v0.4 · Rookie Park

[Play on GitHub Pages](https://zetabun.github.io/Water/car/)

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

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000/car/`. No build or remote assets are required. Run the simulation tests with `node --test car/core.test.js`.

- `core.js` defines the circuit, fixed 120 Hz driving rules, driver targets, prize table and saved progression.
- `world.js` and `saloon.js` draw the course and cars. The garage artwork, rotating car sprites and paddock sprite sheet are original generated game assets.
- `real.js` draws the realistic view using the same interpolated car and camera poses. The WebP artwork is original generated game art.
- `game.js` and `pedals.js` handle menus, touch and keyboard events, feedback, timing and saves.
- `sound.js` synthesises audio with Web Audio.
