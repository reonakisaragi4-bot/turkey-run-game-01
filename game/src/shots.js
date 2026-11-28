// Screenshot staging: ?shot=start|play|chase|end (with &seed=N) poses the
// game in that scene instead of running the loop, paints it twice and sets
// window.__shotReady so a headless browser can capture it. Each branch
// resets the run first, then fast-forwards the real simulation so the
// screenshot shows real gameplay, not a mock-up.
const SILENT_SOUND = {
  jump() {}, slide() {}, pickup() {}, hit() {}, gobble() {},
  escape() {}, caught() {}, click() {}, unlock() {}, toggleMute() { return false; },
};
const IDLE_INPUT = { laneLeft: false, laneRight: false, jump: false, slide: false, pressed: {} };

function simulate(world, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) world.step(1 / 60, IDLE_INPUT, SILENT_SOUND);
}

function stageShot(name, world) {
  if (name === 'start') {
    // Title screen over the farm: the turkey at the start line, the barn
    // behind, the first obstacles ahead, the farmer lurking behind.
    world.reset();
    simulate(world, 2.2);
    world.state.screen = 'title';
    return { screen: 'title', camera: 'chase' };
  }
  if (name === 'play') {
    // Mid-run: score on the board, an oven and a swinging knife ahead,
    // corn in the turkey's lane, the farmer a safe distance back.
    // The idle fast-forward stumbles into things, so restore full lives.
    world.reset();
    simulate(world, 6);
    world.state.lives = CFG.player.lives;
    world.state.gap = 9;
    world.debugPlace('oven', 0, 24);
    world.debugPlace('knife', 2, 38);
    world.state.screen = 'play';
    return { screen: 'play', camera: 'chase' };
  }
  if (name === 'chase') {
    // The dramatic shot: one life left, the farmer right behind the turkey,
    // an oven dead ahead. The "SPOTTED!" banner shows.
    world.reset();
    simulate(world, 9);
    world.state.lives = 1;
    world.state.gap = 3.2;
    world.debugPlace('oven', 1, 16);
    world.debugPlace('hay', 0, 30);
    world.state.screen = 'play';
    return { screen: 'play', camera: 'chase' };
  }
  if (name === 'end') {
    // Escaped: the turkey reaches the forest gate and the end screen
    // celebrates. Clear the field, then run the last metres for real until
    // the escape triggers, so the screen is genuine.
    world.reset();
    simulate(world, 4);
    world.debugClearField();
    world.debugSetNextRow(CFG.escapeDistance + 200);
    world.state.lives = CFG.player.lives;
    world.state.gap = CFG.player.startGap;
    world.state.distance = CFG.escapeDistance - 5;
    for (let i = 0; i < 200 && world.state.endReason !== 'escaped'; i++) {
      world.step(1 / 60, IDLE_INPUT, SILENT_SOUND);
    }
    world.state.screen = 'end';
    return { screen: 'end', camera: 'chase' };
  }
  return null;
}
