// Keyboard and mouse, read fresh every frame. Keys are held in a Set; the
// world reads named actions off the returned object, never raw key codes.
// Mouse: moving the pointer steers the turkey toward that side of the lane,
// a click jumps, a swipe down slides.
const KEY_ACTIONS = {
  ArrowLeft: 'laneLeft', KeyA: 'laneLeft',
  ArrowRight: 'laneRight', KeyD: 'laneRight',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump',
  ArrowDown: 'slide', KeyS: 'slide',
};

function createInput(canvas) {
  const held = new Set();
  const input = {
    laneLeft: false, laneRight: false, jump: false, slide: false,
    mouseX: 0, mouseY: 0, mouseActive: false,
    pressed: {}, // one-shot actions, consumed by the world each frame
  };

  function refresh() {
    // Several keys map to one action (arrows and WASD): OR them, never let
    // a later key in the table overwrite an earlier held one.
    for (const action of new Set(Object.values(KEY_ACTIONS))) input[action] = false;
    for (const key of Object.keys(KEY_ACTIONS)) {
      if (held.has(key)) input[KEY_ACTIONS[key]] = true;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    refresh();
    // Edge-triggered copies: a quick tap that lands between two frames
    // must not be lost on a slow machine, so the world reads pressed too.
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') input.pressed.laneLeft = true;
    if (event.code === 'ArrowRight' || event.code === 'KeyD') input.pressed.laneRight = true;
    if (event.code === 'ArrowUp' || event.code === 'KeyW' || event.code === 'Space') input.pressed.jump = true;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') input.pressed.slide = true;
    if (event.code === 'Enter' || event.code === 'Space') input.pressed.confirm = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pressed.pause = true;
    if (event.code === 'KeyR') input.pressed.restart = true;
    if (event.code === 'KeyC') input.pressed.camera = true;
    if (event.code === 'KeyM') input.pressed.mute = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    held.clear();
    refresh();
    input.mouseActive = false;
  });

  let mouseDownY = null;
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    input.mouseActive = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouseActive = false;
    input.mouseX = 0;
    input.mouseY = 0;
  });
  canvas.addEventListener('mousedown', (event) => {
    mouseDownY = event.clientY;
  });
  canvas.addEventListener('mouseup', (event) => {
    if (mouseDownY === null) return;
    const dy = event.clientY - mouseDownY;
    mouseDownY = null;
    if (dy > 40) input.pressed.slide = true;
    else if (dy < -40) input.pressed.jump = true;
    else input.pressed.jump = true; // a plain click jumps
  });

  /** Clear the one-shot actions after the world has read them. */
  input.consume = function consume() {
    input.pressed = {};
  };

  return input;
}
