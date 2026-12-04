// Keyboard and pointer input. Held keys give a thrust direction; one-shot
// presses (start, pause, scan, land, jump) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never
// counted twice. A mouse click scans (or confirms on a panel screen).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_LAND = 8;
export const ACTION_JUMP = 16;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SCAN = new Set(['KeyE']);
const LAND = new Set(['KeyL']);
const JUMP = new Set(['Space']);

export function createInput(target) {
  const held = { up: false, down: false, left: false, right: false };
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) held.up = true;
    else if (DOWN.has(event.code)) held.down = true;
    else if (LEFT.has(event.code)) held.left = true;
    else if (RIGHT.has(event.code)) held.right = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (SCAN.has(event.code)) { if (!event.repeat) actions |= ACTION_SCAN; }
    else if (LAND.has(event.code)) { if (!event.repeat) actions |= ACTION_LAND; }
    else if (JUMP.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_JUMP; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) held.up = false;
    else if (DOWN.has(event.code)) held.down = false;
    else if (LEFT.has(event.code)) held.left = false;
    else if (RIGHT.has(event.code)) held.right = false;
  });
  window.addEventListener('blur', () => {
    held.up = false; held.down = false; held.left = false; held.right = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM | ACTION_SCAN;
  });

  return {
    // Thrust direction, each axis -1, 0 or 1.
    move() {
      return {
        x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
