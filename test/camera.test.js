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
