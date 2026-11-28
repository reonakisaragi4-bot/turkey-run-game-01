// The run itself: the turkey's lanes, jumps and slides, the farmer closing
// in behind, the obstacles and pickups scrolling past, and the score. The
// turkey stays near z = 0; everything else is placed by absolute distance
// and drawn at z = distance - itsDistance.
const EVENT_HIT = 1;
const EVENT_OVER = 2;
const EVENT_PICKUP = 4;
const EVENT_ESCAPE = 8;

function createWorld(seed, scene) {
  const rng = makeRng(seed);
  const farm = buildFarm(seed);
  scene.add(farm.group);

  const turkeyMesh = buildTurkeyMesh();
  scene.add(turkeyMesh);
  const farmerMesh = buildFarmerMesh();
  scene.add(farmerMesh);

  const state = {
    screen: 'title',
    distance: 0,
    score: 0,
    corn: 0,
    pies: 0,
    lives: CFG.player.lives,
    gap: CFG.player.startGap,
    speed: CFG.speed.start,
    time: 0,
    endReason: null, // 'escaped' | 'caught'
    best: 0,
  };

  const turkey = {
    lane: 1, x: 0, y: 0, vy: 0,
    sliding: 0, invulnerable: 0, runPhase: 0,
  };

  const obstacles = []; // { mesh, kind, lane, at, hit, passed }
  const pickups = []; // { mesh, kind, lane, at, taken }
  let nextRowAt = CFG.spawn.firstAt;
  let nextPickupAt = CFG.spawn.firstAt + 18;

  function speedNow() {
    return Math.min(CFG.speed.max, CFG.speed.start + state.distance * CFG.speed.perMetre);
  }

  function spawnRow(at) {
    const difficulty = Math.min(1, at / 900);
    const roll = rng();
    const lanes = [0, 1, 2];
    // Shuffle the lanes so the free lane is never predictable.
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }
    const kinds = ['hay', 'fence', 'oven', 'knife'];
    function addObstacle(kind, lane) {
      const mesh = buildObstacleMesh(kind, rng);
      mesh.position.set(CFG.lanes[lane], 0, -CFG.spawn.viewAhead);
      scene.add(mesh);
      obstacles.push({ mesh, kind, lane, at, hit: false, passed: false });
    }
    if (roll < 0.45) {
      addObstacle(kinds[Math.floor(rng() * kinds.length)], lanes[0]);
    } else if (roll < 0.85) {
      // Two obstacles, always leaving one lane open.
      addObstacle(kinds[Math.floor(rng() * kinds.length)], lanes[0]);
      const second = difficulty > 0.25 && rng() < 0.6 ? 'oven' : kinds[Math.floor(rng() * 2)];
      addObstacle(second, lanes[1]);
    } else {
      // A wall of two ovens with one jumpable gap: dodge or die.
      addObstacle('oven', lanes[0]);
      addObstacle('oven', lanes[1]);
    }
    // A pickup line in the free lane, sometimes.
    if (rng() < 0.55) {
      const lane = lanes[2];
      const kind = rng() < 0.12 ? 'golden' : (rng() < 0.3 ? 'pie' : 'corn');
      for (let i = 0; i < 3; i++) {
        const mesh = buildCollectibleMesh(kind);
        mesh.position.set(CFG.lanes[lane], 0, -CFG.spawn.viewAhead);
        scene.add(mesh);
        pickups.push({ mesh, kind, lane, at: at + i * 4, taken: false });
      }
    }
  }

  function spawnPickupLine(at) {
    const lane = Math.floor(rng() * 3);
    const kind = rng() < 0.15 ? 'pie' : 'corn';
    for (let i = 0; i < 4; i++) {
      const mesh = buildCollectibleMesh(kind);
      mesh.position.set(CFG.lanes[lane], 0, -CFG.spawn.viewAhead);
      scene.add(mesh);
      pickups.push({ mesh, kind, lane, at: at + i * 4, taken: false });
    }
  }

  function clearField() {
    for (const o of obstacles) scene.remove(o.mesh);
    for (const p of pickups) scene.remove(p.mesh);
    obstacles.length = 0;
    pickups.length = 0;
  }

  function reset() {
    clearField();
    state.distance = 0;
    state.score = 0;
    state.corn = 0;
    state.pies = 0;
    state.lives = CFG.player.lives;
    state.gap = CFG.player.startGap;
    state.speed = CFG.speed.start;
    state.time = 0;
    state.endReason = null;
    turkey.lane = 1;
    turkey.x = 0;
    turkey.y = 0;
    turkey.vy = 0;
    turkey.sliding = 0;
    turkey.invulnerable = 0;
    nextRowAt = CFG.spawn.firstAt;
    nextPickupAt = CFG.spawn.firstAt + 18;
  }

  /** Advance the run by dt seconds. Returns an event bitmask. */
  function step(dt, input, sound) {
    let events = 0;
    state.time += dt;

    // Lane changes, jump and slide. Each reads the held key or its
    // edge-triggered pressed copy, so a quick tap between frames still lands.
    const pressed = input.pressed || {};
    if ((input.laneLeft || pressed.laneLeft) && turkey.lane > 0) { turkey.lane--; input.laneLeft = false; }
    if ((input.laneRight || pressed.laneRight) && turkey.lane < 2) { turkey.lane++; input.laneRight = false; }
    if ((input.jump || pressed.jump) && turkey.y === 0 && turkey.sliding <= 0) {
      turkey.vy = CFG.player.jumpVelocity;
      sound.jump();
      input.jump = false;
    }
    if ((input.slide || pressed.slide) && turkey.y === 0 && turkey.sliding <= 0) {
      turkey.sliding = CFG.player.slideTime;
      sound.slide();
      input.slide = false;
    }

    // Vertical motion.
    if (turkey.y > 0 || turkey.vy !== 0) {
      turkey.vy += CFG.player.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y <= 0) { turkey.y = 0; turkey.vy = 0; }
    }
    if (turkey.sliding > 0) turkey.sliding -= dt;

    // Glide toward the current lane.
    const targetX = CFG.lanes[turkey.lane];
    const dx = targetX - turkey.x;
    const stepX = (dx / Math.max(0.001, CFG.player.laneTime)) * dt;
    turkey.x += Math.abs(stepX) > Math.abs(dx) ? dx : stepX;
    turkey.runPhase += dt * state.speed * 0.9;

    // Speed, distance, score, farmer gap.
    state.speed = speedNow();
    state.distance += state.speed * dt;
    state.score = Math.floor(state.distance * CFG.points.perMetre) + state.corn * CFG.points.corn + state.pies * CFG.points.pie;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    state.gap = Math.min(CFG.player.maxGap, state.gap + CFG.player.gapRecover * dt);

    // Spawn ahead.
    while (nextRowAt < state.distance + CFG.spawn.viewAhead) {
      spawnRow(nextRowAt);
      nextRowAt += CFG.spawn.gapMin + rng() * (CFG.spawn.gapMax - CFG.spawn.gapMin);
    }
    while (nextPickupAt < state.distance + CFG.spawn.viewAhead) {
      spawnPickupLine(nextPickupAt);
      nextPickupAt += 55 + rng() * 60;
    }

    // Obstacles: move, collide, recycle.
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      const relZ = o.at - state.distance;
      o.mesh.position.z = -relZ;
      const ud = o.mesh.userData;
      if (ud.blade) ud.blade.rotation.z = Math.sin(state.time * 2.4 + ud.swingPhase) * 0.85;
      if (relZ < -CFG.spawn.despawnBehind) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
        continue;
      }
      if (o.hit || o.passed) continue;
      if (Math.abs(relZ) < 0.9 && Math.abs(turkey.x - CFG.lanes[o.lane]) < 1.0) {
        let hit = false;
        if (o.kind === 'hay') hit = turkey.y < 1.2;
        else if (o.kind === 'fence') hit = turkey.y < 0.9;
        else if (o.kind === 'oven') hit = true;
        else if (o.kind === 'knife') hit = turkey.sliding <= 0;
        if (hit) {
          o.hit = true;
          if (turkey.invulnerable <= 0) {
            state.lives -= 1;
            state.gap -= CFG.player.hitGapLoss;
            state.speed = Math.max(CFG.speed.start, state.speed - CFG.speed.hitDip);
            turkey.invulnerable = CFG.player.invulnerable;
            events |= EVENT_HIT;
            sound.hit();
            if (state.lives <= 0 || state.gap <= CFG.player.catchGap) {
              state.endReason = 'caught';
              events |= EVENT_OVER;
            }
          }
        }
      }
      if (relZ < -1 && !o.passed) o.passed = true;
    }

    // Pickups: move, collect, recycle.
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      const relZ = p.at - state.distance;
      p.mesh.position.z = -relZ;
      p.mesh.rotation.y += dt * 2.5;
      p.mesh.position.y = 0.15 + Math.sin(state.time * 3 + p.at) * 0.12;
      if (relZ < -CFG.spawn.despawnBehind) {
        scene.remove(p.mesh);
        pickups.splice(i, 1);
        continue;
      }
      if (!p.taken && Math.abs(relZ) < 1.1 && Math.abs(turkey.x - CFG.lanes[p.lane]) < 1.1 && Math.abs(turkey.y - 1.0) < 1.3) {
        p.taken = true;
        scene.remove(p.mesh);
        pickups.splice(i, 1);
        if (p.kind === 'corn') state.corn += 1;
        else if (p.kind === 'pie') state.pies += 1;
        else state.corn += 5; // golden corn counts fivefold
        events |= EVENT_PICKUP;
        sound.pickup(p.kind);
      }
    }

    // Escape: the forest gate.
    if (state.distance >= CFG.escapeDistance) {
      state.endReason = 'escaped';
      events |= EVENT_OVER | EVENT_ESCAPE;
      sound.escape();
    }

    // Pose the turkey.
    const sliding = turkey.sliding > 0;
    turkeyMesh.position.set(turkey.x, turkey.y + (sliding ? -0.25 : 0), 0);
    turkeyMesh.rotation.x = sliding ? 0.55 : (turkey.vy > 0 ? -0.18 : 0);
    turkeyMesh.scale.y = sliding ? 0.55 : 1;
    const ud = turkeyMesh.userData;
    const flap = turkey.y > 0 ? Math.sin(state.time * 22) * 0.7 : Math.sin(turkey.runPhase) * 0.25;
    ud.wingL.rotation.z = 0.25 + flap;
    ud.wingR.rotation.z = -0.25 - flap;
    ud.legL.rotation.x = Math.sin(turkey.runPhase * 2) * 0.7;
    ud.legR.rotation.x = -Math.sin(turkey.runPhase * 2) * 0.7;
    ud.tail.rotation.x = Math.sin(state.time * 6) * 0.05;
    turkeyMesh.visible = !(turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0);

    // Pose the farmer: compressed visual distance so he stays in frame,
    // and offset to the left so he never covers the turkey. He runs at the
    // turkey's heels when the gap is small, and drops to the bottom-left
    // of the frame as the gap grows.
    const visualGap = 4.5 + Math.max(0, state.gap) * 0.22;
    farmerMesh.position.set(turkey.x * 0.5 - 2.6, 0, visualGap);
    farmerMesh.scale.setScalar(0.9);
    const fud = farmerMesh.userData;
    const runSwing = Math.sin(state.time * 11) * 0.8;
    fud.armL.rotation.x = runSwing;
    fud.armR.rotation.x = -runSwing;
    fud.legL.rotation.x = -runSwing * 0.9;
    fud.legR.rotation.x = runSwing * 0.9;
    fud.hat.rotation.z = Math.sin(state.time * 11) * 0.06;
    farmerMesh.position.y = Math.abs(Math.sin(state.time * 11)) * 0.12;

    farm.update(state.distance, dt);
    return events;
  }

  /** Test/staging hook: place one obstacle `ahead` metres in front of the
   *  turkey, in the given lane, and let the real collision code meet it. */
  function debugPlace(kind, lane, ahead) {
    const at = state.distance + ahead;
    const mesh = buildObstacleMesh(kind, rng);
    mesh.position.set(CFG.lanes[lane], 0, -CFG.spawn.viewAhead);
    scene.add(mesh);
    obstacles.push({ mesh, kind, lane, at, hit: false, passed: false });
  }

  /** Test/staging hook: clear every obstacle and pickup from the field. */
  function debugClearField() {
    clearField();
  }

  /** Test/staging hook: push the next obstacle row far ahead. */
  function debugSetNextRow(at) {
    nextRowAt = at;
  }

  return { state, turkey, obstacles, pickups, reset, step, speedNow, debugPlace, debugClearField, debugSetNextRow };
}
