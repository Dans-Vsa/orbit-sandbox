# Orbit Sandbox

An interactive 2D gravity sandbox for the browser: fling planets around a star and watch real N-body physics play out. No build step, no dependencies.

## Features

- [x] N-body gravity with a velocity Verlet integrator (orbits stay stable)
- [x] Drag to launch a planet (mouse, touch or pen)
- [x] "Add orbit" button for a random circular orbit (keyboard accessible)
- [x] Responsive full-screen canvas, sharp on high-DPI screens
- [x] Collisions: touching bodies merge, conserving mass and momentum
- [x] Orbit trails and a dotted trajectory preview while you drag
- [x] Pause, simulation speed (0.5x to 4x) and four planet masses
- [ ] Scene presets, pan and zoom, shareable URLs
- [ ] Touch polish, CI, v1.0.0 release

## Tech stack

HTML, CSS, vanilla JavaScript (ES modules), Canvas 2D, `node:test`.

## Controls

- Drag on the canvas to aim; the dotted line shows where the planet will go in the next 3 seconds (estimated from the 10 heaviest bodies). Release to launch.
- **Mass** sets the size of the next planet, **Speed** and **Pause** control time.
- **Add orbit** drops a planet on a circular orbit, **Reset** restores the starting system.

## Run

ES modules need to be served over HTTP, so opening `index.html` directly will not work.

```bash
git clone https://github.com/Dans-Vsa/orbit-sandbox.git
cd orbit-sandbox
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Test

Requires Node.js 22 or newer. No `npm install` needed.

```bash
npm test
```

## Project structure

```
index.html            page markup
style.css             styles
src/physics.js        gravity, integrator, collisions, prediction (no DOM)
src/main.js           canvas rendering and input
test/physics.test.js  physics tests
```

## License

MIT
