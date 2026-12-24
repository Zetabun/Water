# Tidekeep

[Play on GitHub Pages](https://zetabun.github.io/Water/idle/)

Build a salvage fleet across eight coasts. Tap or hold **Haul salvage** and hire a Deckhand for 12 gold. Fleet output doubles for that unit every ten levels. Spend freely to reach new waters, which open on total gold earned in the current tide.

## Progression

- Rush unlocks at 180 gold. Haul 60 times to triple fleet and manual income temporarily.
- Works opens at 260. Equipment lasts for one tide.
- Voyages open at 2,600. One expedition can run at a time, including offline. Collect one permanent relic per coast and route. Repeats give bonus gold.
- At Frostglass, use compass clues in the sonar grid to find a hidden wreck.
- At 16 million, prestige for stars and a permanent 25% additive bonus per reset. Sail farther to earn more stars. Choose Fair winds, Silent sea or Storm season for the next run.
- After prestige, enable the optional harbourmaster in Tides to buy an efficient fleet level every 30 seconds. Each hire costs at most 15% of the current balance. This works offline and stays active across tides until disabled.
- Save 200 trillion at Dawn’s End to light the beacon and complete the story. Keep playing for more beacons, all 24 relics and 12 medals.

## Development

Serve the repo root with `python3 -m http.server 8000` and open `http://localhost:8000/idle/`. Run `node idle/test.mjs` with Node 20 or newer. No build step or external assets.

- `model.js` owns the economy, unlocks, offline calculations, voyages, sonar, prestige and save validation.
- `main.js` binds controls, the tutorial, menus, save import/export and elapsed time.
- `art.js` draws the harbour, tug and icons at integer pixel coordinates. Backgrounds are cached per coast and fleet composition.
- `style.css` handles compact and desktop layouts. Jetty is a custom pixel display font. Both short sound effects use original generated audio.
- Saves use only `tidekeep.save.1` in local storage. Earnings are capped at 8 hours away, upgradable to 24. Keep the save schema compatible or migrate it before validation. Changes to this game belong under `idle/`.
