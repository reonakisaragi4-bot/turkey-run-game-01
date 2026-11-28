// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and end.
//
// ?seed=N fixes the farm and the obstacle rows. ?shot=start|play|chase|end
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot; ?selftest=1 runs a scripted control
// check and writes its results into #selftest.
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const selfTest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const pageErrors = [];
window.addEventListener('error', (event) => { pageErrors.push(String(event.message || event.error)); });

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(CFG.colours.sky);
scene.fog = new THREE.Fog(CFG.colours.fog, 55, 165);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 600);
camera.position.set(0, 5.2, 11);

const hemi = new THREE.HemisphereLight(0xfff2d8, 0x5d6b4a, 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe8b0, 1.1);
sun.position.set(-30, 60, 40);
scene.add(sun);

const world = createWorld(seed, scene);
const input = createInput(canvas);
const sound = createSound();
const hud = createHud();

let screen = 'title';
let best = readBest();
let cameraMode = 'chase';
let accumulator = 0;
let last = performance.now();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(CFG.bestKey) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(CFG.bestKey, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  statusEl.textContent = message;
}

function startGame() {
  sound.unlock();
  sound.gobble();
  world.reset();
  screen = 'play';
  world.state.screen = 'play';
  hud.show(screen, world.state, best);
  announce(`Playing. ${CFG.player.lives} lives. Run to the forest!`);
}

function endGame() {
  screen = 'end';
  world.state.screen = 'end';
  if (world.state.score > best) {
    best = world.state.score;
    saveBest(best);
  }
  if (world.state.endReason === 'escaped') announce(`Escaped! Score ${world.state.score}. Best ${best}.`);
  else announce(`Caught. Score ${world.state.score}. Best ${best}.`);
  hud.show(screen, world.state, best);
}

function setScreen(next) {
  screen = next;
  world.state.screen = next;
  hud.show(screen, world.state, best);
}

function handleActions() {
  const pressed = input.pressed;
  if (pressed.confirm && (screen === 'title' || screen === 'end')) startGame();
  else if (pressed.pause && screen === 'play') {
    setScreen('paused');
    announce('Paused.');
  } else if (pressed.pause && screen === 'paused') {
    setScreen('play');
    announce('Playing.');
  }
  if (pressed.restart && (screen === 'play' || screen === 'paused' || screen === 'end')) startGame();
  if (pressed.camera) cameraMode = cameraMode === 'chase' ? 'close' : 'chase';
  if (pressed.mute) hud.setMute(sound.toggleMute());
}

function stepWorld(dt) {
  const events = world.step(dt, input, sound);
  if (events & EVENT_OVER) endGame();
  else if (events & EVENT_HIT) {
    announce(world.state.lives === 1 ? 'Hit! 1 life left — the farmer is closing in!' : `Hit! ${world.state.lives} lives left.`);
  }
}

function render(time) {
  const tx = world.turkey.x;
  if (cameraMode === 'close') {
    camera.position.set(tx * 0.6, 4.0, 8);
    camera.lookAt(tx * 0.7, 1.2, -8);
  } else if (screen === 'title') {
    camera.position.set(Math.sin(time * 0.0002) * 2.5, 6.4, 13);
    camera.lookAt(0, 0.6, -10);
  } else {
    // High chase camera: the farmer stays at the bottom edge of the frame
    // and never covers the turkey.
    camera.position.set(tx * 0.45, 6.4, 13);
    camera.lookAt(tx * 0.55, 0.5, -10);
  }
  renderer.render(scene, camera);
}

function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  handleActions();
  if (screen === 'play') {
    while (accumulator >= 1 / 60 && screen === 'play') {
      stepWorld(1 / 60);
      accumulator -= 1 / 60;
    }
    if (screen === 'play') accumulator = Math.min(accumulator, 1 / 60);
  } else {
    accumulator = 0;
  }
  if (screen === 'play' || screen === 'paused') hud.update(world.state);
  // Debug hook for the self-test: the peak jump height this run, so a
  // check never has to catch the turkey mid-air on a slow machine.
  if (world.turkey.y > 0) window.__peakY = Math.max(window.__peakY || 0, world.turkey.y);
  render(now);
  input.consume();
}

function runShot(name) {
  const staged = stageShot(name, world);
  if (!staged) {
    document.title = 'Unknown shot';
    window.__shotReady = true;
    return;
  }
  screen = staged.screen;
  cameraMode = staged.camera;
  // A staged end screen shows the run's own score as the best: the shot
  // stages the run directly, so endGame() never ran to save it.
  if (screen === 'end') best = Math.max(best, world.state.score);
  hud.show(screen, world.state, best);
  if (screen === 'play' || screen === 'end') hud.update(world.state);
  let painted = 0;
  function paint() {
    render(performance.now());
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  setScreen('title');
  announce('Gobble Dash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// Scripted control check for ?selftest=1: drives the real game with real
// key events and reports pass/fail for each step into #selftest.
async function runSelfTest() {
  const results = [];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function key(code, down) {
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  }
  async function tap(code, holdMs) {
    // Hold the key across at least one animation frame: a keyup that lands
    // in the same tick as its keydown never reaches the per-frame input read.
    key(code, true);
    await sleep(holdMs || 120);
    key(code, false);
  }
  function check(name, ok, detail) {
    results.push({ name, ok: !!ok, detail: detail || '' });
  }
  function finish() {
    const el = document.getElementById('selftest');
    el.textContent = JSON.stringify({ passed: results.filter((r) => r.ok).length, total: results.length, results, errors: pageErrors });
    el.style.display = 'block';
    window.__selftestDone = true;
  }
  try {
    check('three loaded', typeof THREE !== 'undefined' && !!THREE.WebGLRenderer);
    check('webgl context', !!renderer.getContext());
    check('title screen shown', screen === 'title' && !document.getElementById('overlay-title').classList.contains('hidden'));
    key('Space', true); key('Space', false);
    await sleep(300);
    check('game starts on Space', screen === 'play');
    const score0 = world.state.score;
    await sleep(1200);
    check('score and distance increase', world.state.score > score0 && world.state.distance > 5, `score ${world.state.score} distance ${world.state.distance.toFixed(1)}`);
    await tap('ArrowLeft');
    await sleep(300);
    check('lane change left', world.turkey.lane === 0, `lane ${world.turkey.lane}`);
    await tap('Space');
    await sleep(600);
    check('jump lifts turkey', (window.__peakY || 0) > 0.3, `peak y ${(window.__peakY || 0).toFixed(2)}`);
    window.__peakY = 0;
    await sleep(700);
    // Clear the field so only the staged oven can hit the turkey, and drop
    // any leftover invulnerability from an earlier random stumble.
    world.debugClearField();
    world.debugSetNextRow(world.state.distance + 200);
    world.turkey.invulnerable = 0;
    const livesBefore = world.state.lives;
    world.debugPlace('oven', world.turkey.lane, 3);
    await sleep(600);
    check('oven collision costs a life', world.state.lives === livesBefore - 1, `lives ${livesBefore} -> ${world.state.lives}`);
    check('farmer closes in on hit', world.state.gap < CFG.player.startGap, `gap ${world.state.gap.toFixed(1)}`);
    world.debugClearField();
    world.debugSetNextRow(CFG.escapeDistance + 200);
    world.state.distance = CFG.escapeDistance - 2;
    await sleep(700);
    check('escape ends the run', screen === 'end' && world.state.endReason === 'escaped', `screen ${screen} reason ${world.state.endReason}`);
    check('end screen shown', !document.getElementById('overlay-end').classList.contains('hidden'));
    key('KeyR', true); key('KeyR', false);
    await sleep(300);
    check('restart works', screen === 'play' && world.state.lives === CFG.player.lives && world.state.score < 20, `screen ${screen} lives ${world.state.lives} score ${world.state.score}`);
    check('no page errors', pageErrors.length === 0, pageErrors.join(' | '));
  } catch (err) {
    results.push({ name: 'selftest crashed', ok: false, detail: String(err && err.message || err) });
  }
  finish();
}

document.getElementById('start-btn').addEventListener('click', () => { if (screen === 'title') startGame(); });
document.getElementById('again-btn').addEventListener('click', () => { if (screen === 'end') startGame(); });
document.getElementById('resume-btn').addEventListener('click', () => { if (screen === 'paused') setScreen('play'); });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') {
    setScreen('paused');
    announce('Paused.');
  }
});

// Test hooks: the self-test and the screenshot staging drive the real game
// through these; they change nothing about how the game plays.
window.__turkey = {
  world, state: world.state, turkey: world.turkey, input,
  startGame, debugPlace: (kind, lane, ahead) => world.debugPlace(kind, lane, ahead),
  get screen() { return screen; },
};

if (shotName) runShot(shotName);
else runGame();
if (selfTest) runSelfTest();
