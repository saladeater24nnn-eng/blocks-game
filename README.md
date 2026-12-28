# Insect Olympics
## The World of Micro-Athletics

A free, browser-based insect athletics sports simulation. The game is a standalone static site built with HTML, CSS and JavaScript modules. Core gameplay requires no backend, API key or paid service.

## Play the game

The live GitHub Pages site is published from the `main` branch:

https://saladeater24nnn-eng.github.io/blocks-game/

Source code: https://github.com/saladeater24nnn-eng/blocks-game

The `insect-olympics` branch remains available for ongoing development. It is not the live Pages source.

## Current build

- A new 16-athlete roster, with exactly 15 primary attributes per athlete.
- Four habitat-based clubs with four athletes apiece.
- Event-specific, seeded simulation for the 100cm Dash, 200cm Dash, 400cm Endurance Run, Hurdle Sprint, Long Jump and High Jump.
- Running race animations are driven by official split times. Long Jump and High Jump use separate attempt-based formats.
- Quick meet creation for 2–16 competitors, competition points and medals.
- Athlete profiles, searchable/filterable roster, club standings, career points, personal bests and event records.
- Career training, gradual attribute development, potential, fatigue, morale, recovery, calendar progression and season points.
- Procedural post-meet interviews and locally generated sports news.
- Browser autosaving, JSON export/import and reset with validation/recovery.
- Automated Node.js tests for roster integrity, event simulations, determinism, animation progress, startup/navigation and save recovery.

## Project structure

- `index.html` — app shell and navigation
- `styles.css` — responsive visual system
- `scripts/data.js` — athlete data, attributes, clubs and event labels
- `scripts/engine.js` — deterministic event simulation and result formatting
- `scripts/app.js` — screens, career state, training, rankings, records and saves
- `tests/engine.test.mjs` — simulation and data tests
- `tests/app-smoke.test.mjs` — app startup, navigation and save-recovery tests

## Play locally

Serve the repository root with a static file server (for example, VS Code Live Server or `python -m http.server 8000`), then open its local address in a modern browser. Serve over HTTP rather than opening `index.html` using a `file://` URL because the app uses JavaScript modules.

## Tests

Node.js 20 or later is recommended. Run:

```bash
npm test
node --check scripts/data.js
node --check scripts/engine.js
node --check scripts/app.js
```

GitHub Actions runs these checks for pushes to the `insect-olympics` branch.

## Save data and compatibility

The new game writes a versioned `insectOlympics.v2` save to browser local storage. The previous `insectOlympics.v1` key is not overwritten or automatically converted because its roster and statistic definitions differ from the new game. Export a V2 career to back it up.

## Current scope

This is an active first playable foundation, not the complete long-term feature list. Structured championship qualification/heats/finals, the full Olympic programme and ceremonies, youth development, athlete transfers/contracts, scouting, coaches and deeper Hall of Fame presentation remain future work.
