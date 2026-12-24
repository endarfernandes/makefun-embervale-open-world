// input.js — keyboard and mouse state. Held keys are polled each frame;
// single presses are queued as "taps" so menus never miss a keystroke.

function createInput(canvas) {
  const held = new Set();
  const taps = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code))
      e.preventDefault();
    if (!e.repeat) taps.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('pointerdown', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true; mouse.clicked = true;
  });
  window.addEventListener('pointerup', () => { mouse.down = false; });

  return {
    held, mouse,
    down(...codes) { return codes.some(c => held.has(c)); },
    tapped(...codes) { return codes.some(c => taps.has(c)); },
    axis() {
      let x = 0, y = 0;
      if (this.down('KeyA', 'ArrowLeft')) x -= 1;
      if (this.down('KeyD', 'ArrowRight')) x += 1;
      if (this.down('KeyW', 'ArrowUp')) y -= 1;
      if (this.down('KeyS', 'ArrowDown')) y += 1;
      const len = Math.hypot(x, y);
      return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    endFrame() { taps.clear(); mouse.clicked = false; },
  };
}
