// The game's rules and state, with no drawing and no browser in it: the survey
// ship on a star map, fuel and a mission clock that make every route a decision,
// scanning planets, landing a rover, asteroids, hull, credits and the discovery
// log. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react (sounds, screens) without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.
import { ASTEROIDS, FIELD, MISSION, PLANETS, ROVER, SHIP, STATION } from './config.js';
import { stepRover, createSurface } from './rover.js';

export const EVENT_SCAN = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_LAND = 16;
export const EVENT_LAUNCH = 32;
export const EVENT_SAMPLE = 64;
export const EVENT_UPGRADE = 128;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const stars = [];
  for (let i = 0; i < 170; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, r: 0.6 + random() * 1.5, tw: random() * Math.PI * 2 });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    asteroids.push({
      x: 80 + random() * (FIELD.width - 160),
      y: 80 + random() * (FIELD.height - 160),
      vx: (random() - 0.5) * 2 * ASTEROIDS.maxSpeed,
      vy: (random() - 0.5) * 2 * ASTEROIDS.maxSpeed,
      r: ASTEROIDS.minRadius + random() * (ASTEROIDS.maxRadius - ASTEROIDS.minRadius),
      spin: random() * Math.PI * 2,
    });
  }

  const ship = { x: STATION.x, y: STATION.y + 60, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, invulnerable: 0 };
  const state = {
    stars, asteroids, ship,
    mode: 'space',
    fuel: MISSION.fuelMax,
    hull: MISSION.hullMax,
    timeLeft: MISSION.timeSeconds,
    credits: 0,
    surveyed: PLANETS.map(() => false),
    scannedCount: 0,
    scanTarget: -1,
    scanProgress: 0,
    upgraded: false,
    docked: false,
    log: [],
    surface: null,
    samples: 0,
    elapsed: 0,
  };

  function addLog(text) {
    state.log.unshift(text);
    if (state.log.length > 6) state.log.length = 6;
  }

  function reset() {
    ship.x = STATION.x;
    ship.y = STATION.y + 60;
    ship.vx = 0; ship.vy = 0; ship.angle = -Math.PI / 2; ship.thrusting = false; ship.invulnerable = 0;
    state.mode = 'space';
    state.fuel = MISSION.fuelMax;
    state.hull = MISSION.hullMax;
    state.timeLeft = MISSION.timeSeconds;
    state.credits = 0;
    state.surveyed = PLANETS.map(() => false);
    state.scannedCount = 0;
    state.scanTarget = -1;
    state.scanProgress = 0;
    state.upgraded = false;
    state.docked = false;
    state.log = ['Survey ship Kestrel launched from Beacon-9.', 'Scan 6 worlds. Land the rover for samples.'];
    state.surface = null;
    state.samples = 0;
    state.elapsed = 0;
  }

  function scanRange() {
    return state.upgraded ? SHIP.scanRangeUpgraded : SHIP.scanRange;
  }

  function nearestUnscanned() {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < PLANETS.length; i += 1) {
      if (state.surveyed[i]) continue;
      const d = distance(ship.x, ship.y, PLANETS[i].x, PLANETS[i].y) - PLANETS[i].radius;
      if (d < scanRange() && d < bestDist) { best = i; bestDist = d; }
    }
    return best;
  }

  function nearestPlanet() {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < PLANETS.length; i += 1) {
      const d = distance(ship.x, ship.y, PLANETS[i].x, PLANETS[i].y) - PLANETS[i].radius;
      if (d < bestDist) { best = i; bestDist = d; }
    }
    return { index: best, distance: bestDist };
  }

  function finishScan() {
    const i = state.scanTarget;
    const planet = PLANETS[i];
    state.surveyed[i] = true;
    state.scannedCount += 1;
    state.credits += planet.value + MISSION.surveyBonus;
    addLog(`${planet.name} surveyed: ${planet.value} ${planet.unit} ${planet.resource} (+${planet.value + MISSION.surveyBonus} cr)`);
    state.scanTarget = -1;
    state.scanProgress = 0;
    let events = EVENT_SCAN;
    if (!state.upgraded && state.scannedCount >= MISSION.upgradeAfter) {
      state.upgraded = true;
      addLog('Scanner upgraded: long-range scan online.');
      events |= EVENT_UPGRADE;
    }
    if (state.scannedCount >= PLANETS.length) events |= EVENT_WIN;
    return events;
  }

  function stepSpace(dt, move, actions) {
    let events = 0;
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return EVENT_OVER;
    }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    const thrusting = (move.x !== 0 || move.y !== 0) && state.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      ship.vx += move.x * SHIP.thrust * dt;
      ship.vy += move.y * SHIP.thrust * dt;
      state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);
    }
    ship.vx -= ship.vx * SHIP.drag * dt;
    ship.vy -= ship.vy * SHIP.drag * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - 20) { ship.x = FIELD.width - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - 20) { ship.y = FIELD.height - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

    state.docked = distance(ship.x, ship.y, STATION.x, STATION.y) < MISSION.dockDistance;
    if (state.docked && state.fuel < MISSION.fuelMax) {
      state.fuel = Math.min(MISSION.fuelMax, state.fuel + MISSION.refuelRate * dt);
    }

    for (const rock of asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.spin += dt * 0.4;
      if (rock.x < -30) rock.x = FIELD.width + 30;
      if (rock.x > FIELD.width + 30) rock.x = -30;
      if (rock.y < -30) rock.y = FIELD.height + 30;
      if (rock.y > FIELD.height + 30) rock.y = -30;
      if (ship.invulnerable === 0 && distance(ship.x, ship.y, rock.x, rock.y) < rock.r + SHIP.radius - 2) {
        state.hull -= 1;
        ship.invulnerable = 1.5;
        ship.vx = (ship.x - rock.x) * 4;
        ship.vy = (ship.y - rock.y) * 4;
        addLog('Hull hit by an asteroid!');
        events |= EVENT_HIT;
        if (state.hull <= 0) return events | EVENT_OVER;
      }
    }

    if (state.fuel <= 0 && !state.docked && Math.hypot(ship.vx, ship.vy) < 5) {
      addLog('Out of fuel, adrift.');
      return events | EVENT_OVER;
    }

    if (actions.scan) {
      if (state.scanTarget < 0) {
        const target = nearestUnscanned();
        if (target >= 0) {
          state.scanTarget = target;
          state.scanProgress = 0;
        }
      }
    }
    if (state.scanTarget >= 0) {
      state.scanProgress += dt / SHIP.scanSeconds;
      if (state.scanProgress >= 1) events |= finishScan();
    }

    if (actions.land) {
      const near = nearestPlanet();
      if (near.distance < SHIP.landDistance) {
        state.mode = 'surface';
        state.surface = createSurface(near.index, random);
        state.scanTarget = -1;
        state.scanProgress = 0;
        addLog(`Rover down on ${PLANETS[near.index].name}.`);
        events |= EVENT_LAND;
      }
    }
    return events;
  }

  function stepSurface(dt, move, actions) {
    let events = 0;
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return EVENT_OVER;
    }
    const result = stepRover(state.surface, dt, move, actions);
    if (result.sampled > 0) {
      state.samples += result.sampled;
      state.credits += result.sampled * MISSION.sampleValue;
      addLog(`Sample secured on ${PLANETS[state.surface.planet].name} (+${result.sampled * MISSION.sampleValue} cr)`);
      events |= EVENT_SAMPLE;
    }
    if (actions.land || result.launch) {
      const planet = PLANETS[state.surface.planet];
      ship.x = planet.x;
      ship.y = planet.y - planet.radius - 30;
      ship.vx = 0; ship.vy = 0;
      state.mode = 'space';
      state.surface = null;
      addLog('Rover recovered. Back in orbit.');
      events |= EVENT_LAUNCH;
    }
    return events;
  }

  // move: {x, y} thrust direction (-1..1). actions: {scan, land} one-shot flags.
  function step(dt, move, actions, harmless) {
    if (harmless) {
      // Title-screen backdrop: the ship drifts, nothing scores or ends.
      ship.x += Math.sin(state.elapsed * 0.3) * 6 * dt;
      ship.y += Math.cos(state.elapsed * 0.22) * 4 * dt;
      state.elapsed += dt;
      return 0;
    }
    if (state.mode === 'surface') return stepSurface(dt, move, actions);
    return stepSpace(dt, move, actions);
  }

  reset();
  return { state, reset, step, scanRange, nearestUnscanned, nearestPlanet };
}
