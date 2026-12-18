// Input: mouse (click card -> click lane, hover lift) and keyboard
// (1-5 select, Q/W/E lanes, Enter confirm/start, Space end turn, M mute,
// R restart on end screens). Coordinates are mapped into the 1280x720
// logical table whatever size the canvas is displayed at.

export function attachInput(canvas, handlers) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    handlers.onHover(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    handlers.onClick(p.x, p.y);
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      handlers.onKey('space');
    } else if (['1', '2', '3', '4', '5', 'q', 'w', 'e', 'enter', 'm', 'r', 'escape'].includes(key)) {
      handlers.onKey(key);
    }
  });
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
