// The rover on a planet's surface: drive, jump, collect glowing samples, and
// launch back to orbit. Pure rules, no drawing: the surface state it builds
// is what the renderer paints, and stepRover returns how many samples were
// picked up this step.
import { FIELD, PLANETS, ROVER } from './config.js';

export function createSurface(planetIndex, random) {
  const planet = PLANETS[planetIndex];
  const samples = [];
  const spots = [260, 520, 780, 1020];
  for (let i = 0; i < ROVER.samples; i += 1) {
    const x = spots[i] + (random() - 0.5) * 90;
    samples.push({ x, y: ROVER.groundY - 14, taken: false });
  }
  // Rolling terrain bumps, fixed per planet so the surface reads as a place.
  const bumps = [];
  for (let i = 0; i < 9; i += 1) {
    bumps.push({ x: i * 160 + 80, height: 14 + random() * 26 });
  }
  return {
    planet: planetIndex,
    colour: planet.colour,
    dark: planet.dark,
    rover: { x: FIELD.width / 2, y: ROVER.groundY - ROVER.height, vx: 0, vy: 0, grounded: true },
    samples,
    bumps,
    launchPad: { x: 1180, y: ROVER.groundY - 46, width: 70, height: 46 },
  };
}

export function stepRover(surface, dt, move, actions) {
  const rover = surface.rover;
  let sampled = 0;
  rover.vx = move.x * ROVER.speed;
  rover.x += rover.vx * dt;
  if (rover.x < 24) rover.x = 24;
  if (rover.x > FIELD.width - 24) rover.x = FIELD.width - 24;

  if (actions.jump && rover.grounded) {
    rover.vy = -ROVER.jump;
    rover.grounded = false;
  }
  rover.vy += ROVER.gravity * dt;
  rover.y += rover.vy * dt;
  const floor = ROVER.groundY - ROVER.height;
  if (rover.y >= floor) {
    rover.y = floor;
    rover.vy = 0;
    rover.grounded = true;
  }

  for (const sample of surface.samples) {
    if (!sample.taken && Math.abs(rover.x - sample.x) < 34 && Math.abs(rover.y + ROVER.height - sample.y) < 44) {
      sample.taken = true;
      sampled += 1;
    }
  }

  const pad = surface.launchPad;
  const launch = rover.x > pad.x - 10 && rover.x < pad.x + pad.width + 10 && rover.grounded;
  return { sampled, launch: launch && actions.land };
}
