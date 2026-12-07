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
- [x] Scene presets: solar system, binary stars, figure-eight three-body, planet ring
- [x] Pan and zoom camera (zoom keeps the point under the cursor fixed)
- [x] Shareable links: the current system is stored in the URL hash and validated on load
- [x] Touch pinch-zoom and two-finger pan
- [x] Keyboard controls and focus ring
- [x] CI on Node 22 and 24
- [ ] Touch polish, CI, v1.0.0 release

## Tech stack

HTML, CSS, vanilla JavaScript (ES modules), Canvas 2D, `node:test`.

## Controls

- Drag on the canvas to aim; the dotted line shows where the planet will go in the next 3 seconds (estimated from the 10 heaviest bodies). Release to launch.
- **Mass** sets the size of the next planet, **Speed** and **Pause** control time.
- Right-drag, middle-drag or shift-drag to pan; scroll to zoom.
- Touch: pinch to zoom, drag with two fingers to pan.
- Keyboard (canvas focused): arrow keys pan, `+` / `-` zoom, Space pauses.
- **Scene** loads a preset (and **Reset** restarts it). **Share** writes the current system into the URL and copies the link.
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
src/scenes.js         scene presets
src/camera.js         pan and zoom maths
src/share.js          encode/decode and validate shareable URL hashes
src/main.js           canvas rendering and input (mouse, touch, keyboard)
.github/workflows/    CI
CHANGELOG.md          release notes
test/*.test.js        physics, scene, camera and share tests
```

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

MIT
