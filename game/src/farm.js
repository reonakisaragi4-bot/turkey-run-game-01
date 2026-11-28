// The farm itself: a dirt track through autumn fields, with fences, trees,
// pumpkins, haystacks, a barn at the start and a forest at the end. The
// scenery is built in 20 m segments that recycle as the turkey runs, each
// segment's decorations placed from a hash of its index and the seed.
const SEGMENT = 20;
const AHEAD = 140;
const BEHIND = 25;

function buildFarm(seed) {
  const group = new THREE.Group();
  const C = CFG.colours;

  // Ground: one wide green plane that follows the turkey, plus a dirt track.
  const groundMat = new THREE.MeshLambertMaterial({ color: C.ground });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, AHEAD + BEHIND + 40), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = -60;
  group.add(ground);
  const dirtMat = new THREE.MeshLambertMaterial({ color: C.dirt });
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(11.4, AHEAD + BEHIND + 40), dirtMat);
  dirt.rotation.x = -Math.PI / 2;
  dirt.position.set(0, 0.02, -60);
  group.add(dirt);
  // Dirt edge strips.
  const edgeMat = new THREE.MeshLambertMaterial({ color: C.dirtEdge });
  for (const x of [-5.8, 5.8]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.5, AHEAD + BEHIND + 40), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(x, 0.03, -60);
    group.add(edge);
  }

  // Distant hills: a ring of big low cones on the horizon.
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x8a6b3d });
  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(55 + hash2(i, 3, seed) * 40, 26 + hash2(i, 5, seed) * 22, 7), hillMat);
    const a = (i / 9) * Math.PI * 2;
    hill.position.set(Math.cos(a) * 260, 0, Math.sin(a) * 260 - 60);
    group.add(hill);
  }
  // Sun: a warm disc low in the sky ahead.
  const sun = new THREE.Mesh(new THREE.CircleGeometry(14, 24), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
  sun.position.set(-40, 55, -180);
  group.add(sun);

  // Clouds: soft white blobs drifting slowly.
  const clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({ color: C.cloud });
  for (let i = 0; i < 10; i++) {
    const cl = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + hash2(i, j, seed) * 2.2, 8, 6), cloudMat);
      puff.position.set(j * 3.2 - 4.8, hash2(j, i, seed) * 1.2, 0);
      puff.scale.y = 0.6;
      cl.add(puff);
    }
    cl.position.set(-90 + hash2(i, 11, seed) * 180, 34 + hash2(i, 13, seed) * 22, -40 - hash2(i, 17, seed) * 160);
    group.add(cl);
    clouds.push(cl);
  }

  // The barn at the start line, and the forest gate at the escape line.
  const barn = buildBarn();
  barn.position.set(-14, 0, 6);
  group.add(barn);
  const forest = buildForestGate();
  group.add(forest);

  // Recyclable segment decorations: fences, trees, pumpkins, haystacks.
  const segments = [];
  for (let i = 0; i < Math.ceil((AHEAD + BEHIND) / SEGMENT) + 1; i++) {
    const seg = new THREE.Group();
    group.add(seg);
    segments.push(seg);
  }

  function decorateSegment(seg, index) {
    // Clear the previous contents. Contents sit at local z in [-SEGMENT, 0]:
    // 0 is the near edge of the segment (closest to the start line).
    while (seg.children.length) {
      const child = seg.children.pop();
      child.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    // Fence posts along both edges, every 4 m.
    const postMat = new THREE.MeshLambertMaterial({ color: C.fence });
    for (let k = 0; k < 5; k++) {
      for (const x of [-6.6, 6.6]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), postMat);
        post.position.set(x, 0.55, -k * 4);
        seg.add(post);
      }
    }
    // One tree on a random side.
    const treeSide = hash2(index, 1, seed) < 0.5 ? -1 : 1;
    const tree = buildTree(hash2(index, 2, seed));
    tree.position.set(treeSide * (10 + hash2(index, 4, seed) * 14), 0, -6 - hash2(index, 6, seed) * 10);
    seg.add(tree);
    // Pumpkins near the track.
    const pumpkins = 1 + Math.floor(hash2(index, 7, seed) * 3);
    for (let p = 0; p < pumpkins; p++) {
      const pk = new THREE.Mesh(new THREE.SphereGeometry(0.5 + hash2(index, 8 + p, seed) * 0.3, 10, 8), new THREE.MeshLambertMaterial({ color: C.pumpkin }));
      pk.scale.y = 0.8;
      pk.position.set((hash2(index, 9 + p, seed) < 0.5 ? -1 : 1) * (7.5 + hash2(index, 10 + p, seed) * 3), 0.4, -3 - p * 6);
      seg.add(pk);
    }
    // A haystack off to one side, sometimes.
    if (hash2(index, 12, seed) < 0.45) {
      const stack = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.4, 8), new THREE.MeshLambertMaterial({ color: C.hay }));
      cone.position.y = 1.7;
      stack.add(cone);
      stack.position.set((hash2(index, 13, seed) < 0.5 ? -1 : 1) * (11 + hash2(index, 14, seed) * 6), 0, -10);
      seg.add(stack);
    }
    seg.userData.index = index;
  }

  function buildTree(variant) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 2.2, 7), new THREE.MeshLambertMaterial({ color: C.treeTrunk }));
    trunk.position.y = 1.1;
    t.add(trunk);
    const leafColor = C.treeLeaf[Math.floor(variant * C.treeLeaf.length)];
    const leafMat = new THREE.MeshLambertMaterial({ color: leafColor });
    const crown = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.2, 8), leafMat);
    crown.position.y = 4.0;
    t.add(crown);
    const crown2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.0, 8), leafMat);
    crown2.position.y = 5.8;
    t.add(crown2);
    return t;
  }

  function buildBarn() {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 9), new THREE.MeshLambertMaterial({ color: C.barn }));
    body.position.y = 3.5;
    b.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.6, 4), new THREE.MeshLambertMaterial({ color: C.barnRoof }));
    roof.position.y = 8.6;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1, 1, 0.75);
    b.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.2), new THREE.MeshLambertMaterial({ color: 0x5a2d12 }));
    door.position.set(0, 2.2, 4.55);
    b.add(door);
    return b;
  }

  function buildForestGate() {
    // A dense line of dark pines marking the escape: the turkey runs to it.
    const f = new THREE.Group();
    const pineMat = new THREE.MeshLambertMaterial({ color: 0x2e5d33 });
    const trunkMat = new THREE.MeshLambertMaterial({ color: C.treeTrunk });
    for (let i = 0; i < 14; i++) {
      const x = -42 + i * 6.5;
      const h = 9 + hash2(i, 21, seed) * 6;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.5, 6), trunkMat);
      trunk.position.set(x, 1.25, 0);
      f.add(trunk);
      const pine = new THREE.Mesh(new THREE.ConeGeometry(3.2, h, 7), pineMat);
      pine.position.set(x, 2.5 + h / 2, 0);
      f.add(pine);
    }
    f.position.z = -CFG.escapeDistance;
    return f;
  }

  /** Scroll the farm under the turkey: the turkey stays near z = 0 while
   *  the ground and the segments move +z with the distance run. A segment
   *  with index i covers absolute distances [i*SEGMENT, (i+1)*SEGMENT), so
   *  its group sits at z = distance - i*SEGMENT. */
  function update(distance, dt) {
    const offset = distance % SEGMENT;
    ground.position.z = -60 + offset;
    dirt.position.z = -60 + offset;
    const base = Math.floor(distance / SEGMENT);
    for (let j = 0; j < segments.length; j++) {
      const seg = segments[j];
      const idx = base + j - 1; // one segment behind, the rest ahead
      if (seg.userData.index !== idx) decorateSegment(seg, idx);
      seg.position.z = distance - idx * SEGMENT;
    }
    // The barn and the forest gate are placed by absolute distance.
    barn.position.z = 6 + distance;
    forest.position.z = -CFG.escapeDistance + distance;
    for (const cl of clouds) {
      cl.position.x += dt * 0.6;
      if (cl.position.x > 110) cl.position.x = -110;
    }
  }

  return { group, update };
}
