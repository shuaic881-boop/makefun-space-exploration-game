// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Canvas shapes and text for the star map, the rover
// surface, the HUD and the panels. The discovery log lives in its own column
// on the right, so the map, the log and the resource figures all read at once.
import { FIELD, FONT, MISSION, PALETTE, PLANETS, ROVER, SHIP, STATION } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const LOG = { x: 976, y: 64, width: 288, height: 300 };
const PANEL = { width: 620, line: 32 };

function wrapText(context, textValue, maxWidth) {
  const words = textValue.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line === '' ? word : `${line} ${word}`;
    if (context.measureText(next).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function circle(x, y, radius, colour) {
    context.fillStyle = colour;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }

  function drawStars(state) {
    for (const star of state.stars) {
      const alpha = 0.45 + 0.45 * Math.sin(state.elapsed * 1.5 + star.tw);
      context.globalAlpha = alpha;
      context.fillStyle = PALETTE.star;
      context.fillRect(star.x, star.y, star.r, star.r);
    }
    context.globalAlpha = 1;
  }

  function drawPlanet(planet, index, surveyed) {
    if (planet.ring) {
      context.strokeStyle = 'rgba(214, 196, 255, 0.75)';
      context.lineWidth = 5;
      context.beginPath();
      context.ellipse(planet.x, planet.y, planet.radius + 26, 13, -0.35, 0, Math.PI * 2);
      context.stroke();
    }
    circle(planet.x, planet.y, planet.radius, planet.colour);
    circle(planet.x - planet.radius * 0.3, planet.y - planet.radius * 0.25, planet.radius * 0.32, planet.dark);
    circle(planet.x + planet.radius * 0.35, planet.y + planet.radius * 0.3, planet.radius * 0.22, planet.dark);
    context.strokeStyle = 'rgba(255,255,255,0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    context.stroke();
    text(planet.name, planet.x, planet.y - planet.radius - 26, 20, PALETTE.text, 'center', true);
    text(planet.kind, planet.x, planet.y - planet.radius - 8, 14, PALETTE.muted, 'center');
    if (surveyed) {
      text('✓ SURVEYED', planet.x, planet.y + planet.radius + 22, 15, PALETTE.gold, 'center', true);
    } else {
      text(`${planet.resource} · ${planet.value} ${planet.unit}`, planet.x, planet.y + planet.radius + 22, 14, PALETTE.scan, 'center');
    }
  }

  function drawStation(state) {
    context.setLineDash([6, 6]);
    context.strokeStyle = 'rgba(79, 195, 247, 0.35)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(STATION.x, STATION.y, MISSION.dockDistance, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    circle(STATION.x, STATION.y, STATION.radius, '#1c2b4d');
    context.strokeStyle = PALETTE.fuel;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = PALETTE.fuel;
    context.beginPath();
    context.moveTo(STATION.x - STATION.radius - 10, STATION.y);
    context.lineTo(STATION.x + STATION.radius + 10, STATION.y);
    context.moveTo(STATION.x, STATION.y - STATION.radius - 10);
    context.lineTo(STATION.x, STATION.y + STATION.radius + 10);
    context.stroke();
    text(STATION.name, STATION.x, STATION.y - STATION.radius - 10, 18, PALETTE.text, 'center', true);
    text(state.docked ? 'DOCKED · REFUELLING' : 'Refuel dock', STATION.x, STATION.y + STATION.radius + 20, 14, state.docked ? PALETTE.good : PALETTE.muted, 'center');
  }

  function drawShip(state) {
    const ship = state.ship;
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) return;
    context.save();
    context.translate(ship.x, ship.y);
    context.rotate(ship.angle);
    if (ship.thrusting) {
      context.fillStyle = '#ff8c42';
      context.beginPath();
      context.moveTo(-12, 7);
      context.lineTo(-26 - Math.random() * 8, 0);
      context.lineTo(-12, -7);
      context.closePath();
      context.fill();
    }
    context.fillStyle = PALETTE.ship;
    context.beginPath();
    context.moveTo(18, 0);
    context.lineTo(-12, 10);
    context.lineTo(-6, 0);
    context.lineTo(-12, -10);
    context.closePath();
    context.fill();
    context.fillStyle = '#1c2b4d';
    context.beginPath();
    context.arc(2, 0, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawScan(state, scanRange) {
    const ship = state.ship;
    context.setLineDash([4, 8]);
    context.strokeStyle = 'rgba(125, 249, 212, 0.3)';
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(ship.x, ship.y, scanRange, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    if (state.scanTarget >= 0) {
      const planet = PLANETS[state.scanTarget];
      context.strokeStyle = PALETTE.scan;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(planet.x, planet.y, planet.radius + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scanProgress);
      context.stroke();
      text('SCANNING…', planet.x, planet.y - planet.radius - 46, 18, PALETTE.scan, 'center', true);
    }
  }

  function drawHud(state, scanRange) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 56);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, 56, FIELD.width, 2);
    const minutes = Math.floor(state.timeLeft / 60);
    const seconds = Math.floor(state.timeLeft % 60);
    const timeText = `${minutes}:${String(seconds).padStart(2, '0')}`;
    text('FUEL', 20, 34, 18, PALETTE.muted, 'left', true);
    context.fillStyle = '#16233f';
    context.fillRect(76, 18, 150, 20);
    context.fillStyle = state.fuel < 25 ? PALETTE.danger : PALETTE.fuel;
    context.fillRect(76, 18, 150 * (state.fuel / MISSION.fuelMax), 20);
    text(`${Math.round(state.fuel)}%`, 236, 34, 18, PALETTE.text, 'left', true);
    text(`TIME ${timeText}`, 320, 34, 20, state.timeLeft < 60 ? PALETTE.danger : PALETTE.text, 'left', true);
    text(`CREDITS ${state.credits}`, 520, 34, 22, PALETTE.gold, 'left', true);
    text(`SURVEYED ${state.scannedCount}/6`, 730, 34, 20, PALETTE.text, 'left', true);
    text(`SCAN ${scanRange}`, 900, 34, 16, PALETTE.scan, 'left');
    for (let i = 0; i < MISSION.hullMax; i += 1) {
      context.fillStyle = i < state.hull ? PALETTE.good : '#333d52';
      context.beginPath();
      context.moveTo(1240 - i * 26, 18);
      context.lineTo(1248 - i * 26, 34);
      context.lineTo(1240 - i * 26, 42);
      context.lineTo(1232 - i * 26, 34);
      context.closePath();
      context.fill();
    }
    text('HULL', 1105, 34, 16, PALETTE.muted, 'left', true);
  }

  function drawLog(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(LOG.x, LOG.y, LOG.width, LOG.height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.strokeRect(LOG.x, LOG.y, LOG.width, LOG.height);
    text('DISCOVERY LOG', LOG.x + 14, LOG.y + 26, 17, PALETTE.gold, 'left', true);
    context.font = `15px ${FONT}`;
    let y = LOG.y + 52;
    const shown = state.log.slice(0, 5);
    for (const entry of shown) {
      const lines = wrapText(context, entry, LOG.width - 28);
      for (const line of lines) {
        if (y > LOG.y + LOG.height - 12) break;
        text(line, LOG.x + 14, y, 15, PALETTE.text, 'left');
        y += 19;
      }
      y += 6;
    }
    if (shown.length === 0) text('Nothing found yet.', LOG.x + 14, y, 15, PALETTE.muted, 'left');
  }

  function drawSurface(state) {
    const surface = state.surface;
    const planet = PLANETS[surface.planet];
    context.fillStyle = '#0a0f22';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawStars(state);
    circle(950, 110, 46, planet.colour);
    if (planet.ring) {
      context.strokeStyle = 'rgba(214,196,255,0.7)';
      context.lineWidth = 4;
      context.beginPath();
      context.ellipse(950, 110, 72, 11, -0.3, 0, Math.PI * 2);
      context.stroke();
    }
    text(`${planet.name} · surface`, 60, 110, 30, PALETTE.text, 'left', true);
    text(`${planet.kind} — collect ${ROVER.samples} samples, launch from the pad`, 60, 140, 17, PALETTE.muted, 'left');
    const taken = surface.samples.filter((s) => s.taken).length;
    text(`SAMPLES ${taken}/${ROVER.samples}`, 60, 172, 20, PALETTE.gold, 'left', true);
    // Terrain.
    context.fillStyle = planet.dark;
    context.fillRect(0, ROVER.groundY, FIELD.width, FIELD.height - ROVER.groundY);
    context.fillStyle = planet.colour;
    for (const bump of surface.bumps) {
      context.beginPath();
      context.ellipse(bump.x, ROVER.groundY, 80, bump.height, 0, Math.PI, Math.PI * 2);
      context.fill();
    }
    // Launch pad.
    const pad = surface.launchPad;
    context.fillStyle = '#2c3d66';
    context.fillRect(pad.x, pad.y, pad.width, pad.height);
    context.fillStyle = PALETTE.scan;
    context.fillRect(pad.x, pad.y, pad.width, 6);
    text('LAUNCH', pad.x + pad.width / 2, pad.y - 10, 16, PALETTE.scan, 'center', true);
    // Samples.
    for (const sample of surface.samples) {
      if (sample.taken) continue;
      const pulse = 0.6 + 0.4 * Math.sin(state.elapsed * 4 + sample.x);
      context.globalAlpha = pulse;
      context.fillStyle = PALETTE.gold;
      context.save();
      context.translate(sample.x, sample.y);
      context.rotate(Math.PI / 4);
      context.fillRect(-8, -8, 16, 16);
      context.restore();
      context.globalAlpha = 1;
    }
    // Rover.
    const rover = surface.rover;
    context.fillStyle = '#ffd166';
    context.fillRect(rover.x - ROVER.width / 2, rover.y, ROVER.width, ROVER.height);
    context.fillStyle = '#1c2b4d';
    context.fillRect(rover.x - ROVER.width / 2 + 6, rover.y - 8, 16, 10);
    context.fillStyle = '#0b1226';
    circle(rover.x - 10, rover.y + ROVER.height, 7, '#0b1226');
    circle(rover.x + 10, rover.y + ROVER.height, 7, '#0b1226');
    context.strokeStyle = PALETTE.ship;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(rover.x + 8, rover.y - 8);
    context.lineTo(rover.x + 14, rover.y - 22);
    context.stroke();
    text('A / D drive · Space jump · L launch at pad', FIELD.width / 2, FIELD.height - 14, 16, PALETTE.muted, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const height = 150 + lines.length * PANEL.line + 60;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(8, 12, 28, 0.88)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 74, 44, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.gold, 'center', true);
  }

  function draw(state, screen, best, scanRange) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.textBaseline = 'alphabetic';
    if (state.mode === 'surface' && state.surface) {
      drawSurface(state);
      drawHud(state, scanRange);
      if (screen === SCREEN_PAUSED) drawPanel('Paused', ['The rover waits for you.'], 'Press P to resume');
      return;
    }
    context.fillStyle = '#0a0f22';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawStars(state);
    for (let i = 0; i < PLANETS.length; i += 1) drawPlanet(PLANETS[i], i, state.surveyed[i]);
    drawStation(state);
    for (const rock of state.asteroids) {
      circle(rock.x, rock.y, rock.r, '#6b7280');
      circle(rock.x - rock.r * 0.3, rock.y - rock.r * 0.2, rock.r * 0.25, '#4b5563');
    }
    drawShip(state);
    drawScan(state, scanRange);
    drawHud(state, scanRange);
    drawLog(state);
    text('WASD / arrows thrust · E scan · L land · click a world to scan · P pause', FIELD.width / 2, FIELD.height - 10, 15, PALETTE.muted, 'center');
    if (screen === SCREEN_TITLE) {
      drawPanel('STARLIGHT SURVEYOR', ['Pilot the Kestrel. Scan 6 worlds before the clock runs out.', 'Thrust burns fuel — dock at Beacon-9 to refuel.', 'Land the rover to collect samples worth 60 credits each.', `Best survey yet: ${best} credits`], 'Press Space or click to launch');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The clock is stopped. The stars will wait.'], 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      drawPanel('MISSION OVER', [`Surveyed ${state.scannedCount} of 6 worlds · ${state.samples} samples`, `Credits ${state.credits} · Best ${best}`], 'Press Space or click to fly again');
    } else if (screen === SCREEN_WIN) {
      drawPanel('SURVEY COMPLETE', [`All 6 worlds charted · ${state.samples} samples`, `Credits ${state.credits} · Best ${best}`, 'The Kestrel heads home with a full star chart.'], 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
