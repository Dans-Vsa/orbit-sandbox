// N-body gravity in screen-friendly units (pixels, seconds).
export const G = 1;
// Softening length: keeps the force finite when two bodies nearly overlap.
export const SOFTENING = 5;
export const STAR_MASS = 1e6;
export const PLANET_MASS = 100;

export function createBody({ x = 0, y = 0, vx = 0, vy = 0, mass = PLANET_MASS } = {}) {
  return { x, y, vx, vy, mass };
}

export function accelerations(bodies) {
  const acc = bodies.map(() => ({ x: 0, y: 0 }));
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      const d2 = dx * dx + dy * dy + SOFTENING ** 2;
      const f = G / (d2 * Math.sqrt(d2));
      acc[i].x += f * bodies[j].mass * dx;
      acc[i].y += f * bodies[j].mass * dy;
      acc[j].x -= f * bodies[i].mass * dx;
      acc[j].y -= f * bodies[i].mass * dy;
    }
  }
  return acc;
}

// Velocity Verlet: unlike plain Euler, orbits do not spiral outwards over time.
export function step(bodies, dt) {
  const before = accelerations(bodies);
  bodies.forEach((b, i) => {
    b.x += b.vx * dt + 0.5 * before[i].x * dt * dt;
    b.y += b.vy * dt + 0.5 * before[i].y * dt * dt;
  });
  const after = accelerations(bodies);
  bodies.forEach((b, i) => {
    b.vx += 0.5 * (before[i].x + after[i].x) * dt;
    b.vy += 0.5 * (before[i].y + after[i].y) * dt;
  });
}

// A body on a circular (counter-clockwise on screen) orbit around `center`.
export function orbitingBody(center, radius, angle, mass = PLANET_MASS) {
  const speed = Math.sqrt((G * (center.mass + mass)) / radius);
  return createBody({
    x: center.x + radius * Math.cos(angle),
    y: center.y + radius * Math.sin(angle),
    vx: center.vx + speed * Math.sin(angle),
    vy: center.vy - speed * Math.cos(angle),
    mass,
  });
}

// A drag from `from` to `to` throws a body from `from` in the drag direction.
export function launchBody(from, to, mass = PLANET_MASS) {
  return createBody({ x: from.x, y: from.y, vx: to.x - from.x, vy: to.y - from.y, mass });
}

export function withinRange(bodies, limit) {
  return bodies.filter((b) => Math.hypot(b.x, b.y) <= limit);
}
