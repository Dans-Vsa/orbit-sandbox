import test from 'node:test';
import assert from 'node:assert/strict';
import {
  G, SOFTENING, STAR_MASS, accelerations, createBody, launchBody, mergeCollisions, orbitingBody, predictPath,
  radius, step,
  withinRange,
} from '../src/physics.js';

const run = (bodies, seconds, dt = 1 / 240) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) step(bodies, dt);
};

test('a lone body moves in a straight line', () => {
  const b = createBody({ vx: 10, vy: -4 });
  run([b], 2);
  assert.ok(Math.abs(b.x - 20) < 1e-9);
  assert.ok(Math.abs(b.y + 8) < 1e-9);
});

test('two bodies attract each other with equal and opposite force', () => {
  const bodies = [createBody({ mass: 300 }), createBody({ x: 100, mass: 100 })];
  const [a, b] = accelerations(bodies);
  assert.ok(a.x > 0 && b.x < 0);
  assert.ok(Math.abs(a.x * 300 + b.x * 100) < 1e-9);
});

test('overlapping bodies produce finite acceleration', () => {
  const acc = accelerations([createBody(), createBody()]);
  assert.deepEqual(acc[0], { x: 0, y: 0 });
});

test('a circular orbit keeps its radius over several revolutions', () => {
  const star = createBody({ mass: STAR_MASS });
  const planet = orbitingBody(star, 150, 0);
  const period = (2 * Math.PI * 150) / Math.sqrt((G * STAR_MASS) / 150);
  const bodies = [star, planet];
  for (let k = 0; k < 20; k++) {
    run(bodies, period / 4);
    const r = Math.hypot(planet.x - star.x, planet.y - star.y);
    assert.ok(Math.abs(r - 150) < 150 * 0.01, `radius drifted to ${r}`);
  }
});

test('momentum is conserved and energy stays stable', () => {
  const star = createBody({ mass: STAR_MASS });
  const bodies = [star, orbitingBody(star, 120, 1, 5000), orbitingBody(star, 260, 4, 2000)];
  const momentum = () => bodies.reduce((p, b) => [p[0] + b.mass * b.vx, p[1] + b.mass * b.vy], [0, 0]);
  const energy = () => bodies.reduce((e, a, i) => {
    let u = 0;
    for (const b of bodies.slice(i + 1)) {
      u -= (G * a.mass * b.mass) / Math.hypot(b.x - a.x, b.y - a.y, SOFTENING);
    }
    return e + 0.5 * a.mass * (a.vx ** 2 + a.vy ** 2) + u;
  }, 0);
  const p0 = momentum();
  const e0 = energy();
  run(bodies, 20);
  const p1 = momentum();
  assert.ok(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 1e-3);
  assert.ok(Math.abs((energy() - e0) / e0) < 1e-3);
});

test('launchBody turns a drag into a velocity', () => {
  const b = launchBody({ x: 10, y: 20 }, { x: 60, y: -10 });
  assert.deepEqual([b.x, b.y, b.vx, b.vy], [10, 20, 50, -30]);
});

test('withinRange drops bodies that escaped', () => {
  const near = createBody({ x: 10 });
  assert.deepEqual(withinRange([near, createBody({ x: 1e6 })], 1000), [near]);
});

test('colliding bodies merge and conserve mass and momentum', () => {
  const light = createBody({ x: 0, vx: 30, mass: 100 });
  const heavy = createBody({ x: 4, vx: -10, vy: 8, mass: 300 });
  const merged = mergeCollisions([light, heavy]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0], heavy);
  assert.deepEqual([heavy.mass, heavy.x, heavy.vx, heavy.vy], [400, 3, 0, 6]);
});

test('separate bodies are left alone', () => {
  const bodies = [createBody(), createBody({ x: radius(100) * 2 })];
  assert.deepEqual(mergeCollisions(bodies), bodies);
});

test('a chain of overlaps collapses into one body', () => {
  const bodies = [createBody(), createBody({ x: 10 }), createBody({ x: 5 })];
  const merged = mergeCollisions(bodies);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].mass, 300);
});

test('predictPath matches the real simulation without touching the live bodies', () => {
  const star = createBody({ mass: STAR_MASS });
  const ghost = orbitingBody(star, 150, 0);
  const snapshot = structuredClone([star, ghost]);
  const path = predictPath([star], ghost, 1, 1 / 240);
  assert.deepEqual([star, ghost], snapshot);
  run([star, ghost], 1);
  assert.equal(path.length, 241);
  assert.deepEqual(path.at(-1), { x: ghost.x, y: ghost.y });
});

test('predictPath stops at the first collision', () => {
  const star = createBody({ mass: STAR_MASS });
  const path = predictPath([star], createBody({ x: 60 }), 3, 1 / 240);
  assert.ok(path.length > 1 && path.length < 721);
  assert.ok(path.at(-1).x < radius(STAR_MASS) + radius(100));
});
