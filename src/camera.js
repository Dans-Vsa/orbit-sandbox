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
