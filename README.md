# Orbit Sandbox

An interactive 2D gravity sandbox for the browser: fling planets around a star and watch real N-body physics play out. No build step, no dependencies.

## Features

- [x] N-body gravity with a velocity Verlet integrator (orbits stay stable)
- [x] Drag to launch a planet (mouse, touch or pen)
- [x] "Add orbit" button for a random circular orbit (keyboard accessible)
- [x] Responsive full-screen canvas, sharp on high-DPI screens
- [ ] Collisions, trails, trajectory preview, time controls
- [ ] Scene presets, pan and zoom, shareable URLs
- [ ] Touch polish, CI, v1.0.0 release

## Tech stack

HTML, CSS, vanilla JavaScript (ES modules), Canvas 2D, `node:test`.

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
src/physics.js        gravity, integrator, orbit helpers (no DOM)
src/main.js           canvas rendering and input
test/physics.test.js  physics tests
```

## License

MIT
