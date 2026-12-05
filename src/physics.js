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

// Drawn size and collision size are the same; the exponent keeps the star around 16 px.
export function radius(mass) {
  return 4 * (mass / PLANET_MASS) ** 0.15;
}

export function touching(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y) < radius(a.mass) + radius(b.mass);
}

// Inelastic merge: `into` takes the combined mass, centre of mass and momentum.
function absorb(into, other) {
  const mass = into.mass + other.mass;
  for (const key of ['x', 'y', 'vx', 'vy']) {
    into[key] = (into[key] * into.mass + other[key] * other.mass) / mass;
  }
  into.mass = mass;
}

// shortcut: overlap is only checked between steps, so very fast small bodies can tunnel; sweep if that shows.
export function mergeCollisions(bodies) {
  const alive = [...bodies];
  for (let i = 0; i < alive.length; i++) {
    for (let j = i + 1; j < alive.length; j++) {
      if (!touching(alive[i], alive[j])) continue;
      // The heavier object survives, so the caller can keep tracking it.
      if (alive[j].mass > alive[i].mass) [alive[i], alive[j]] = [alive[j], alive[i]];
      absorb(alive[i], alive[j]);
      alive.splice(j, 1);
      j = i; // the survivor grew and moved: check it against everyone again
    }
  }
  return alive;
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

// Path a new body would take, simulated on copies. Ends early if it would hit something.
export function predictPath(bodies, body, seconds, dt) {
  // shortcut: only the 10 heaviest bodies pull on the preview, to keep it cheap enough for every frame.
  const others = [...bodies].sort((a, b) => b.mass - a.mass).slice(0, 10).map((b) => ({ ...b }));
  const ghost = { ...body };
  const world = [...others, ghost];
  const path = [{ x: ghost.x, y: ghost.y }];
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    if (others.some((b) => touching(b, ghost))) break;
    step(world, dt);
    path.push({ x: ghost.x, y: ghost.y });
  }
  return path;
}

export function withinRange(bodies, limit) {
  return bodies.filter((b) => Math.hypot(b.x, b.y) <= limit);
}
