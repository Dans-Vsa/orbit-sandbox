import {
  STAR_MASS, createBody, launchBody, mergeCollisions, orbitingBody, radius, step, withinRange,
} from './physics.js';

const canvas = document.getElementById('space');
const ctx = canvas.getContext('2d');
const count = document.getElementById('count');

const DT = 1 / 240;
const RANGE = 5000;
// shortcut: gravity is O(n^2) per step, so cap the bodies; use Barnes-Hut if more are needed.
const MAX_BODIES = 150;
const TRAIL_LENGTH = 90;
const trails = new WeakMap();

let bodies = [];
let drag = null;

function reset() {
  const star = createBody({ mass: STAR_MASS });
  bodies = [star, orbitingBody(star, 110, 0.4), orbitingBody(star, 190, 2.5), orbitingBody(star, 280, 4.4)];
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

const toWorld = (e) => ({ x: e.clientX - canvas.clientWidth / 2, y: e.clientY - canvas.clientHeight / 2 });

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, from: toWorld(e), to: toWorld(e) };
});
canvas.addEventListener('pointermove', (e) => {
  if (drag?.id === e.pointerId) drag.to = toWorld(e);
});
canvas.addEventListener('pointerup', (e) => {
  if (drag?.id !== e.pointerId) return;
  add(launchBody(drag.from, toWorld(e)));
  drag = null;
});
canvas.addEventListener('pointercancel', (e) => {
  if (drag?.id === e.pointerId) drag = null;
});

document.getElementById('add').addEventListener('click', () => {
  if (!bodies.length) return reset();
  const heaviest = bodies.reduce((a, b) => (b.mass > a.mass ? b : a));
  add(orbitingBody(heaviest, 80 + Math.random() * 240, Math.random() * 2 * Math.PI));
});
document.getElementById('reset').addEventListener('click', reset);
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
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(240, 240, 250, 0.3)';
  for (const b of bodies) {
    ctx.beginPath();
    for (const p of trails.get(b) ?? []) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    dot(b.x, b.y, radius(b.mass));
  }
  if (drag) {
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(drag.from.x, drag.from.y);
    ctx.lineTo(drag.to.x, drag.to.y);
    ctx.stroke();
    dot(drag.from.x, drag.from.y, 4);
  }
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
  pending += Math.min((now - last) / 1000, 0.05);
  last = now;
  while (pending >= DT) {
    step(bodies, DT);
    bodies = mergeCollisions(bodies);
    pending -= DT;
  }
  bodies = withinRange(bodies, RANGE);
  record();
  draw();
  const planets = bodies.filter((b) => b.mass < STAR_MASS).length;
  const text = `${planets} ${planets === 1 ? 'planet' : 'planets'} in flight`;
  if (count.textContent !== text) count.textContent = text;
  requestAnimationFrame(frame);
}

reset();
resize();
requestAnimationFrame(frame);
