// The screenshot scenes behind ?shot=start|survey|surface|complete. Each one
// plays the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (thrust toward the target, brake as it closes
// in, scan when in range, refuel at Beacon-9 when low), so the frame is what
// a real game looks like and the same seed always gives the same frame.
import { FIELD, MISSION, PLANETS, SHIP, STATION, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const MAX_STEPS = 60 * 600;

// Thrust toward a point, braking as the ship closes in.
function steerTo(state, tx, ty) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.min(200, dist * 1.4);
  const wantVx = dist > 1 ? (dx / dist) * want : 0;
  const wantVy = dist > 1 ? (dy / dist) * want : 0;
  return {
    x: wantVx - ship.vx > 24 ? 1 : wantVx - ship.vx < -24 ? -1 : 0,
    y: wantVy - ship.vy > 24 ? 1 : wantVy - ship.vy < -24 ? -1 : 0,
  };
}

function flyTo(world, tx, ty) {
  const state = world.state;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const events = world.step(STEP, steerTo(state, tx, ty), { scan: false, land: false }, false);
    if (events & (EVENT_OVER | EVENT_WIN)) return events;
    if (Math.hypot(state.ship.x - tx, state.ship.y - ty) < 60 && Math.hypot(state.ship.vx, state.ship.vy) < 80) return 0;
  }
  return 0;
}

function refuel(world) {
  const state = world.state;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const events = world.step(STEP, steerTo(state, STATION.x, STATION.y), { scan: false, land: false }, false);
    if (events & (EVENT_OVER | EVENT_WIN)) return events;
    if (state.docked && state.fuel > 90) return 0;
  }
  return 0;
}

function scanPlanet(world, index) {
  const state = world.state;
  const planet = PLANETS[index];
  flyTo(world, planet.x, planet.y - planet.radius - 70);
  let scanned = false;
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const near = world.nearestUnscanned() === index;
    const events = world.step(STEP, steerTo(state, planet.x, planet.y - planet.radius - 70), { scan: near && !scanned, land: false }, false);
    if (events & (EVENT_OVER | EVENT_WIN)) return events;
    if (state.scanTarget === index) scanned = true;
    if (scanned && state.scanTarget < 0 && state.surveyed[index]) return 0;
  }
  return 0;
}

// Set `world` to the named scene and return the screen to draw and the best
// score to show. Unknown names stage the title scene.
export function stageShot(name, world) {
  world.reset();
  if (name === 'survey') {
    scanPlanet(world, 3);
    return { screen: SCREEN_PLAY, best: world.state.credits };
  }
  if (name === 'surface') {
    const planet = PLANETS[2];
    flyTo(world, planet.x, planet.y - planet.radius - 60);
    for (let i = 0; i < MAX_STEPS; i += 1) {
      const events = world.step(STEP, { x: 0, y: 0 }, { scan: false, land: true }, false);
      if (stateIsSurface(world)) break;
      if (events & EVENT_OVER) break;
    }
    const surface = world.state.surface;
    if (surface) {
      // Drive left along the ground, no jumps: the rover lands mid-map and
      // two of the three samples lie to the left, so this catches the rover
      // mid-collection. Jumping over a sample would miss it.
      for (let i = 0; i < 60 * 6; i += 1) {
        world.step(STEP, { x: -1, y: 0 }, { scan: false, land: false, jump: false }, false);
        if (world.state.samples >= 2) break;
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.credits };
  }
  if (name === 'complete') {
    for (let index = 0; index < PLANETS.length; index += 1) {
      if (world.state.fuel < 45) refuel(world);
      const events = scanPlanet(world, index);
      if (events & (EVENT_OVER | EVENT_WIN)) break;
      if (world.state.surveyed[index] === false && world.state.timeLeft < 40) break;
    }
    if (world.state.scannedCount >= PLANETS.length) {
      return { screen: SCREEN_WIN, best: world.state.credits };
    }
    return { screen: SCREEN_PLAY, best: world.state.credits };
  }
  if (name === 'over') {
    for (let i = 0; i < 60 * 30; i += 1) {
      if (world.step(STEP, { x: 1, y: 0 }, { scan: false, land: false }, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.credits };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, { scan: false, land: false }, true);
  // Park the ship where the title panel does not cover it, so the cover
  // shows the ship as well as the map.
  world.state.ship.x = 170;
  world.state.ship.y = 430;
  world.state.ship.angle = 0.3;
  return { screen: SCREEN_TITLE, best: 0 };
}

function stateIsSurface(world) {
  return world.state.mode === 'surface';
}
