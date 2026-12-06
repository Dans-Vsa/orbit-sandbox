import { G, STAR_MASS, createBody, orbitingBody } from './physics.js';

function solar() {
  const star = createBody({ mass: STAR_MASS });
  return [star, orbitingBody(star, 110, 0.4), orbitingBody(star, 190, 2.5), orbitingBody(star, 280, 4.4)];
}

// Two equal stars circling their shared centre, with a planet orbiting both from far away.
function binary() {
  const mass = 3e5;
  const half = 120;
  const speed = Math.sqrt((G * mass) / (4 * half));
  const a = createBody({ x: -half, vy: speed, mass });
  const b = createBody({ x: half, vy: -speed, mass });
  const centre = createBody({ mass: 2 * mass });
  return [a, b, orbitingBody(centre, 420, 0.3)];
}

// Chenciner-Montgomery figure-eight: three equal bodies chasing each other on one path.
function figureEight() {
  const mass = 1e5;
  const L = 150;
  const v = Math.sqrt((G * mass) / L);
  const [px, py] = [0.97000436 * L, -0.24308753 * L];
  const [vx, vy] = [0.93240737 * v, 0.86473146 * v];
  return [
    createBody({ x: px, y: py, vx: vx / 2, vy: vy / 2, mass }),
    createBody({ x: -px, y: -py, vx: vx / 2, vy: vy / 2, mass }),
    createBody({ vx: -vx, vy: -vy, mass }),
  ];
}

// A star with a ring of twelve light planets, all on the same circular orbit.
function ring() {
  const star = createBody({ mass: STAR_MASS });
  const planets = Array.from({ length: 12 }, (_, i) => orbitingBody(star, 220, (i * Math.PI) / 6, 20));
  return [star, ...planets];
}

export const SCENES = { solar, binary, figureEight, ring };
export const SCENE_NAMES = Object.keys(SCENES);

export function buildScene(name) {
  return (SCENES[name] ?? solar)();
}
