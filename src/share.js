import { createBody } from './physics.js';

// Hash format: "#b=x,y,vx,vy,mass;x,y,vx,vy,mass;..." (numbers rounded to 3 decimals).
const PREFIX = '#b=';
export const MAX_SHARED_BODIES = 150;
const MAX_LENGTH = 20000;
const MAX_MASS = 1e8;
const MAX_COORD = 5000;
const MAX_SPEED = 2000;

const round = (n) => Math.round(n * 1000) / 1000;

export function encodeBodies(bodies) {
  const parts = bodies.map((b) => [b.x, b.y, b.vx, b.vy, b.mass].map(round).join(','));
  return PREFIX + parts.join(';');
}

// Returns an array of bodies, or null if the hash is missing or not a valid scene.
// The hash comes from a URL anyone can craft, so every number is range-checked.
export function decodeBodies(hash) {
  if (typeof hash !== 'string' || !hash.startsWith(PREFIX) || hash.length > MAX_LENGTH) return null;
  const parts = hash.slice(PREFIX.length).split(';');
  if (parts.length < 1 || parts.length > MAX_SHARED_BODIES) return null;
  const bodies = [];
  for (const part of parts) {
    const fields = part.split(',');
    if (fields.length !== 5 || fields.some((f) => !/^-?\d+(\.\d+)?$/.test(f))) return null;
    const [x, y, vx, vy, mass] = fields.map(Number);
    if (Math.abs(x) > MAX_COORD || Math.abs(y) > MAX_COORD) return null;
    if (Math.abs(vx) > MAX_SPEED || Math.abs(vy) > MAX_SPEED) return null;
    if (!(mass > 0 && mass <= MAX_MASS)) return null;
    bodies.push(createBody({ x, y, vx, vy, mass }));
  }
  return bodies;
}
