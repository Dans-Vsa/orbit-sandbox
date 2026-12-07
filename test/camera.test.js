import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_ZOOM, MIN_ZOOM, createCamera, pan, toWorld, zoomAt } from '../src/camera.js';

test('default camera maps screen offsets straight to world', () => {
  assert.deepEqual(toWorld(createCamera(), { x: 30, y: -20 }), { x: 30, y: -20 });
});

test('panning moves the view with the pointer, scaled by zoom', () => {
  const cam = createCamera();
  cam.zoom = 2;
  pan(cam, 10, 0);
  // Dragging right by 10 px shows the world 5 units further left.
  assert.equal(toWorld(cam, { x: 0, y: 0 }).x, -5);
});

test('zoomAt keeps the world point under the cursor fixed', () => {
  const cam = createCamera();
  const anchor = { x: 120, y: -80 };
  const before = toWorld(cam, anchor);
  zoomAt(cam, 1.7, anchor);
  const after = toWorld(cam, anchor);
  assert.ok(Math.abs(after.x - before.x) < 1e-9 && Math.abs(after.y - before.y) < 1e-9);
});

test('zoom is clamped', () => {
  const cam = createCamera();
  zoomAt(cam, 1e6, { x: 0, y: 0 });
  assert.equal(cam.zoom, MAX_ZOOM);
  zoomAt(cam, 1e-9, { x: 0, y: 0 });
  assert.equal(cam.zoom, MIN_ZOOM);
});

test('pinch keeps the world point under the fingers and scales by the spread', async () => {
  const { pinch } = await import('../src/camera.js');
  const cam = createCamera();
  const prev = { a: { x: -50, y: 0 }, b: { x: 50, y: 0 } };
  const next = { a: { x: -50, y: 10 }, b: { x: 150, y: 10 } }; // spread 100 -> 200, midpoint (50, 10)
  const anchor = toWorld(cam, { x: 0, y: 0 });
  pinch(cam, prev, next);
  assert.equal(cam.zoom, 2);
  const after = toWorld(cam, { x: 50, y: 10 });
  assert.ok(Math.abs(after.x - anchor.x) < 1e-9 && Math.abs(after.y - anchor.y) < 1e-9);
});

test('pinch ignores fingers that start on the same spot', async () => {
  const { pinch } = await import('../src/camera.js');
  const cam = createCamera();
  const p = { a: { x: 5, y: 5 }, b: { x: 5, y: 5 } };
  pinch(cam, p, { a: { x: 0, y: 0 }, b: { x: 90, y: 0 } });
  assert.deepEqual(cam, createCamera());
});
