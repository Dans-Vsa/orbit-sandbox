import {
  launchBody, mergeCollisions, orbitingBody, predictPath, radius, step, withinRange,
} from './physics.js';
import { createCamera, pan, pinch, toWorld as cameraToWorld, zoomAt } from './camera.js';
import { SCENE_NAMES, buildScene } from './scenes.js';
import { decodeBodies, encodeBodies } from './share.js';

const canvas = document.getElementById('space');
const ctx = canvas.getContext('2d');
const count = document.getElementById('count');
const massInput = document.getElementById('mass');
const speedInput = document.getElementById('speed');
const pauseButton = document.getElementById('pause');
const sceneSelect = document.getElementById('scene');
const status = document.getElementById('status');

const DT = 1 / 240;
const RANGE = 5000;
// shortcut: gravity is O(n^2) per step, so cap the bodies; use Barnes-Hut if more are needed.
const MAX_BODIES = 150;
const TRAIL_LENGTH = 90;
const PREVIEW_SECONDS = 3;
const trails = new WeakMap();

let bodies = [];
let drag = null;
let paused = false;
let panning = null;
// Active touch points (pointerId -> screen offset); two of them make a pinch gesture.
const touches = new Map();
const camera = createCamera();

function reset() {
  bodies = buildScene(sceneSelect.value);
  Object.assign(camera, createCamera());
}

function add(body) {
  if (bodies.length < MAX_BODIES) bodies.push(body);
}

function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
  // World origin sits at the centre of the screen.
  ctx.setTransform(ratio, 0, 0, ratio, canvas.width / 2, canvas.height / 2);
}

const offset = (e) => ({ x: e.clientX - canvas.clientWidth / 2, y: e.clientY - canvas.clientHeight / 2 });
const toWorld = (e) => cameraToWorld(camera, offset(e));

const pair = () => { const [a, b] = touches.values(); return { a: { ...a }, b: { ...b } }; };

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    touches.set(e.pointerId, offset(e));
    canvas.setPointerCapture(e.pointerId);
    if (touches.size === 2) drag = null; // second finger turns the launch into a pinch
    if (touches.size > 1) return;
  }
  if (drag || panning) return;
  canvas.setPointerCapture(e.pointerId);
  // Right or middle button, or shift + left button, pans; plain left button launches.
  if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey)) {
    panning = { id: e.pointerId, x: e.clientX, y: e.clientY };
  } else if (e.button === 0) {
    drag = { id: e.pointerId, from: toWorld(e), to: toWorld(e) };
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) {
    const before = touches.size === 2 ? pair() : null;
    touches.set(e.pointerId, offset(e));
    if (before) pinch(camera, before, pair());
    if (touches.size > 1) return;
  }
  if (drag?.id === e.pointerId) drag.to = toWorld(e);
  if (panning?.id === e.pointerId) {
    pan(camera, e.clientX - panning.x, e.clientY - panning.y);
    panning.x = e.clientX;
    panning.y = e.clientY;
  }
});
canvas.addEventListener('pointerup', (e) => {
  // The last finger of a pinch must not launch a planet.
  if (touches.delete(e.pointerId) && (touches.size > 0 || !drag)) return;
  if (panning?.id === e.pointerId) panning = null;
  if (drag?.id !== e.pointerId) return;
  add(launchBody(drag.from, toWorld(e), Number(massInput.value)));
  drag = null;
});
canvas.addEventListener('pointercancel', (e) => {
  touches.delete(e.pointerId);
  if (drag?.id === e.pointerId) drag = null;
  if (panning?.id === e.pointerId) panning = null;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  zoomAt(camera, Math.exp(-e.deltaY * 0.001), offset(e));
}, { passive: false });

// Keyboard: arrows pan, +/- zoom, Space pauses (while the canvas has focus).
const KEY_PAN = 40;
const KEY_PANS = { ArrowLeft: [KEY_PAN, 0], ArrowRight: [-KEY_PAN, 0], ArrowUp: [0, KEY_PAN], ArrowDown: [0, -KEY_PAN] };
canvas.addEventListener('keydown', (e) => {
  if (e.key in KEY_PANS) pan(camera, ...KEY_PANS[e.key]);
  else if (e.key === '+' || e.key === '=') zoomAt(camera, 1.2, { x: 0, y: 0 });
  else if (e.key === '-') zoomAt(camera, 1 / 1.2, { x: 0, y: 0 });
  else if (e.key === ' ') pauseButton.click();
  else return;
  e.preventDefault();
});

document.getElementById('add').addEventListener('click', () => {
  if (!bodies.length) return reset();
  const heaviest = bodies.reduce((a, b) => (b.mass > a.mass ? b : a));
  const distance = 80 + Math.random() * 240;
  add(orbitingBody(heaviest, distance, Math.random() * 2 * Math.PI, Number(massInput.value)));
});
pauseButton.addEventListener('click', () => {
  paused = !paused;
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
});
document.getElementById('reset').addEventListener('click', reset);
sceneSelect.addEventListener('change', reset);

function say(text) {
  status.textContent = text;
  setTimeout(() => { if (status.textContent === text) status.textContent = ''; }, 3000);
}

document.getElementById('share').addEventListener('click', async () => {
  history.replaceState(null, '', encodeBodies(bodies));
  try {
    await navigator.clipboard.writeText(location.href);
    say('Link copied');
  } catch {
    say('Link is in the address bar');
  }
});
window.addEventListener('resize', resize);

function dot(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.clearRect(-w / 2, -h / 2, w, h);
  ctx.save();
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.lineWidth = 1 / camera.zoom;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(240, 240, 250, 0.3)';
  for (const b of bodies) {
    ctx.beginPath();
    for (const p of trails.get(b) ?? []) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    dot(b.x, b.y, radius(b.mass));
  }
  if (drag) {
    ctx.strokeStyle = 'rgba(240, 240, 250, 0.4)';
    ctx.setLineDash([4 / camera.zoom, 6 / camera.zoom]);
    ctx.beginPath();
    ctx.moveTo(drag.from.x, drag.from.y);
    ctx.lineTo(drag.to.x, drag.to.y);
    ctx.stroke();
    const mass = Number(massInput.value);
    const ghost = launchBody(drag.from, drag.to, mass);
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([2 / camera.zoom, 4 / camera.zoom]);
    ctx.beginPath();
    for (const p of predictPath(bodies, ghost, PREVIEW_SECONDS, DT)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    dot(drag.from.x, drag.from.y, radius(mass));
  }
  ctx.restore();
}

function record() {
  for (const b of bodies) {
    const trail = trails.get(b) ?? [];
    trail.push({ x: b.x, y: b.y });
    if (trail.length > TRAIL_LENGTH) trail.shift();
    trails.set(b, trail);
  }
}

let last = performance.now();
let pending = 0;
function frame(now) {
  // Clamp so a backgrounded tab does not try to catch up minutes of physics at once.
  if (!paused) pending += Math.min((now - last) / 1000, 0.05) * Number(speedInput.value);
  last = now;
  while (pending >= DT) {
    step(bodies, DT);
    bodies = mergeCollisions(bodies);
    pending -= DT;
  }
  bodies = withinRange(bodies, RANGE);
  if (!paused) record();
  draw();
  const text = `${bodies.length} ${bodies.length === 1 ? 'body' : 'bodies'} in flight`;
  if (count.textContent !== text) count.textContent = text;
  requestAnimationFrame(frame);
}

for (const name of SCENE_NAMES) sceneSelect.add(new Option(name.replace(/([A-Z])/g, ' $1').toLowerCase(), name));
// A shared link in the URL hash wins over the default scene.
const shared = decodeBodies(location.hash);
if (shared) bodies = shared;
else reset();
resize();
requestAnimationFrame(frame);
