# Project Apex · Rookie Park

[Play on GitHub Pages](https://zetabun.github.io/Water/car/)

A mobile-first, two-lap touring car prototype. Choose Race, select one or two pedals, then start. Steering is automatic. Hold Gas, coast by letting go and hold Brake when the red signal appears. The brake overrides the accelerator. In one-pedal mode the car accelerates automatically when the brake is released. Holding the brake keeps the car rolling at about 16 mph. Lift your thumb or slide it off the pedal to accelerate again.

Desktop controls use W, the up arrow or Space for gas, S or the down arrow for braking, and P or Escape to pause. Use the menu to resume. Sound and haptics can be switched off in settings. Use Test sound for a two-tone check independent of the saved Sound switch. Haptics require browser support.

Your garage, personal best and options live in this browser's local storage under `projectApex.park.v1`. Clearing site storage clears progress. Interrupted races give no rewards. Race winnings fund upgrades, and dropped parts can be fitted or sold. There are no hired drivers or offline races in this first build.

## Development

Serve the repository root with `python3 -m http.server 8000` and open `http://localhost:8000/car/`. No build or remote assets are required. Run the simulation tests with `node --test car/core.test.js`.

- `core.js` defines the circuit, fixed 120 Hz driving rules, driver targets, prize table and saved progression.
- `world.js` and `saloon.js` draw the course and cars. The garage artwork, rotating car sprites and paddock sprite sheet are original generated game assets.
- `game.js` and `pedals.js` handle menus, touch and keyboard events, feedback, timing and saves.
- `sound.js` synthesises audio with Web Audio.
