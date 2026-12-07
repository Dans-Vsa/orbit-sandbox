// Camera: `x`/`y` is the world point at the centre of the screen. Screen offsets are
// measured in CSS pixels from the screen centre.
export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 4;

export const createCamera = () => ({ x: 0, y: 0, zoom: 1 });

export const toWorld = (cam, off) => ({ x: off.x / cam.zoom + cam.x, y: off.y / cam.zoom + cam.y });

export function pan(cam, dx, dy) {
  cam.x -= dx / cam.zoom;
  cam.y -= dy / cam.zoom;
}

// Zoom by `factor` while keeping the world point under `anchor` where it is on screen.
export function zoomAt(cam, factor, anchor) {
  const before = toWorld(cam, anchor);
  cam.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, cam.zoom * factor));
  cam.x = before.x - anchor.x / cam.zoom;
  cam.y = before.y - anchor.y / cam.zoom;
}

// Two-finger gesture: `prev` and `next` are { a, b } screen offsets of the two touches.
// The world point under the old midpoint follows the new midpoint, and the finger spread sets the zoom.
export function pinch(cam, prev, next) {
  const mid = (t) => ({ x: (t.a.x + t.b.x) / 2, y: (t.a.y + t.b.y) / 2 });
  const spread = (t) => Math.hypot(t.a.x - t.b.x, t.a.y - t.b.y);
  if (spread(prev) < 1) return; // fingers on top of each other: no usable scale
  const to = mid(next);
  const from = mid(prev);
  pan(cam, to.x - from.x, to.y - from.y);
  zoomAt(cam, spread(next) / spread(prev), to);
}
