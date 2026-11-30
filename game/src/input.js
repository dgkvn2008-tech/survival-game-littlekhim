// Keyboard and mouse, turned into the controls one simulation step reads. One-shot presses are consumed once.

export function createInput(canvas) {
  const input = { keys: new Set(), mouseX: 0, mouseY: 0, mouseDown: false, presses: [], clicks: [], wheel: 0 };
  window.addEventListener('keydown', (e) => {
    if (!input.keys.has(e.code)) input.presses.push(e.code);
    input.keys.add(e.code);
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    input.mouseX = e.offsetX * (canvas.width / canvas.clientWidth);
    input.mouseY = e.offsetY * (canvas.height / canvas.clientHeight);
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseX = e.offsetX * (canvas.width / canvas.clientWidth);
    input.mouseY = e.offsetY * (canvas.height / canvas.clientHeight);
    input.clicks.push({ button: e.button, x: input.mouseX, y: input.mouseY });
    if (e.button === 0) input.mouseDown = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    input.wheel += Math.sign(e.deltaY);
    e.preventDefault();
  }, { passive: false });
  return input;
}

/** Takes the presses and clicks gathered since the last call. */
export function drainEvents(input) {
  const presses = input.presses;
  const clicks = input.clicks;
  const wheel = input.wheel;
  input.presses = [];
  input.clicks = [];
  input.wheel = 0;
  return { presses, clicks, wheel };
}

export function moveAxes(input) {
  const k = input.keys;
  return {
    x: (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
    y: (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0),
  };
}
