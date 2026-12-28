# Insect Olympics
## The World of Micro-Athletics

A free, browser-based insect athletics sports simulation. The game is a standalone static site built with HTML, CSS and JavaScript modules. Core gameplay requires no backend, API key or paid service.

## Current build

The insect-olympics branch contains the Insect Olympics game. The repository's main branch is left unchanged.

### Play locally

1. Download the insect-olympics branch, or open the branch in GitHub.
2. Serve the repository root with any static file server (for example, VS Code Live Server or python -m http.server 8000).
3. Open the local address in a modern browser.

The game uses JavaScript modules, so it should be served over HTTP rather than opened as a file:// URL.

### Publish with GitHub Pages

1. Open the repository's Settings → Pages.
2. Under Build and deployment, choose Deploy from a branch.
3. Select branch insect-olympics and folder / (root), then save.
4. GitHub Pages will provide the published URL when its deployment completes.

The GitHub connection used for this build cannot change repository Pages settings directly, so that final publishing step must be enabled in GitHub.

## Implemented systems

- A new 16-athlete roster based on the requested insect species, with exactly 15 primary attributes per athlete.
- Four habitat-based clubs with four initial athletes apiece.
- Event-specific, seeded simulation for the 100cm Dash, 200cm Dash, 400cm Endurance Run, Hurdle Sprint, Long Jump and High Jump.
- Running results are animated from the official split times. Long Jump and High Jump use separate attempt-based formats.
- Quick meet creation for 2–16 competitors, competition points and medals.
- Athlete profiles, searchable/filterable roster, club standings, career points, event personal bests and event records.
- Career training, gradual attribute development, potential, fatigue, morale, recovery, calendar progression and season points.
- Procedural post-meet interviews and locally generated sports news.
- Browser autosaving, JSON export/import and a reset flow that leaves the old V1 save key untouched.
- Automated Node.js tests for roster integrity, event simulations, determinism and animation progress.

## Project structure

- index.html — app shell and navigation
- styles.css — responsive visual system
- scripts/data.js — athlete data, attributes, clubs and event labels
- scripts/engine.js — deterministic event simulation and result formatting
- scripts/app.js — screens, career state, training, rankings, records and saves
- tests/engine.test.mjs — simulation and data tests
- tests/app-smoke.test.mjs — app startup, screen navigation and save-recovery tests

## Tests

Node.js 20 or later is recommended. Run:

~~~bash
npm test
node --check scripts/data.js
node --check scripts/engine.js
node --check scripts/app.js
~~~

GitHub Actions runs the checks for pushes to the insect-olympics branch.

## Save data and compatibility

The new game writes a versioned insectOlympics.v2 save to browser local storage. The previous insectOlympics.v1 key is not overwritten or automatically converted because its roster and statistic definitions differ from the new game. Use the export function to back up a V2 career.

## Current scope

This is an active first playable foundation, not the complete long-term feature list. Structured championship qualification/heats/finals, the Olympic multi-event programme and ceremonies, youth development, athlete transfers/contracts, scouting, coaches and detailed historical hall-of-fame presentation remain future work.
