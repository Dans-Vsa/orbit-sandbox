import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENE_NAMES, buildScene } from '../src/scenes.js';
import { step } from '../src/physics.js';

const momentum = (bodies) => ({
  x: bodies.reduce((s, b) => s + b.mass * b.vx, 0),
  y: bodies.reduce((s, b) => s + b.mass * b.vy, 0),
});

test('every scene builds a non-empty list of finite bodies', () => {
  for (const name of SCENE_NAMES) {
    const bodies = buildScene(name);
    assert.ok(bodies.length >= 3, name);
    for (const b of bodies) assert.ok([b.x, b.y, b.vx, b.vy, b.mass].every(Number.isFinite), name);
  }
});

test('unknown scene names fall back to the solar system', () => {
  assert.equal(buildScene('nope').length, buildScene('solar').length);
});

test('figure-eight and binary scenes have zero total momentum', () => {
  for (const name of ['figureEight', 'binary']) {
    const bodies = buildScene(name).slice(0, name === 'binary' ? 2 : 3);
    const p = momentum(bodies);
    assert.ok(Math.abs(p.x) < 1e-6 && Math.abs(p.y) < 1e-6, name);
  }
});

test('figure-eight stays bound for ten simulated seconds', () => {
  const bodies = buildScene('figureEight');
  for (let i = 0; i < 2400; i++) step(bodies, 1 / 240);
  for (const b of bodies) assert.ok(Math.hypot(b.x, b.y) < 400);
});
