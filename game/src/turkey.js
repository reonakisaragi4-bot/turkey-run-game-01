// The cast, built from primitives: the turkey, the farmer, the four hazards
// and the three pickups. Every mesh is a THREE.Group; animated parts are
// kept in userData so world.js can pose them every frame.
const C = CFG.colours;

function mat(color, opts) {
  return new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {}));
}

function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  return m;
}

function ball(r, color, x, y, z, sy) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(color));
  m.position.set(x, y, z);
  if (sy) m.scale.y = sy;
  return m;
}

function cone(r, h, color, x, y, z, rz) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat(color));
  m.position.set(x, y, z);
  if (rz) m.rotation.z = rz;
  return m;
}

function cyl(rt, rb, h, color, x, y, z, rx, rz) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 10), mat(color));
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (rz) m.rotation.z = rz;
  return m;
}

/** The turkey: a plump brown body, a fanned tail, a pale head with a red
 *  wattle and an orange beak, flapping wings and scrambling legs. */
function buildTurkeyMesh() {
  const g = new THREE.Group();
  const body = ball(0.62, C.turkeyBody, 0, 0.85, 0, 0.85);
  body.scale.set(0.9, 1, 1.15);
  g.add(body);
  // Tail fan: five flattened cones fanned behind the body.
  const tail = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const t = i - 2;
    const feather = cone(0.16, 0.95, C.turkeyTail[i % C.turkeyTail.length], t * 0.24, 1.35, 0.62);
    feather.rotation.x = -0.55 - Math.abs(t) * 0.06;
    feather.rotation.z = -t * 0.28;
    feather.scale.set(1, 1, 0.35);
    tail.add(feather);
  }
  g.add(tail);
  // Head, beak and wattle.
  const head = ball(0.3, C.turkeyHead, 0, 1.62, -0.5);
  g.add(head);
  const beak = cone(0.11, 0.34, C.turkeyBeak, 0, 1.58, -0.82);
  beak.rotation.x = -Math.PI / 2;
  g.add(beak);
  g.add(ball(0.09, C.turkeyWattle, 0, 1.42, -0.72, 1.3));
  // Eyes.
  g.add(ball(0.045, 0x1a1a1a, -0.13, 1.7, -0.72));
  g.add(ball(0.045, 0x1a1a1a, 0.13, 1.7, -0.72));
  // Wings.
  const wingL = ball(0.34, C.turkeyWing, -0.58, 0.95, -0.05, 0.6);
  wingL.scale.set(0.35, 1, 1.3);
  const wingR = ball(0.34, C.turkeyWing, 0.58, 0.95, -0.05, 0.6);
  wingR.scale.set(0.35, 1, 1.3);
  g.add(wingL, wingR);
  // Legs.
  const legL = cyl(0.05, 0.05, 0.5, C.turkeyBeak, -0.2, 0.25, 0);
  const legR = cyl(0.05, 0.05, 0.5, C.turkeyBeak, 0.2, 0.25, 0);
  g.add(legL, legR);
  g.userData = { body, tail, wingL, wingR, legL, legR, head };
  return g;
}

/** The farmer: red shirt, blue overalls, straw hat, a cleaver in one hand,
 *  running hard with swinging arms. He stays behind the turkey, closing in
 *  whenever it stumbles. */
function buildFarmerMesh() {
  const g = new THREE.Group();
  const legs = new THREE.Group();
  const legL = box(0.22, 0.85, 0.26, C.farmerOveralls, -0.16, 0.42, 0);
  const legR = box(0.22, 0.85, 0.26, C.farmerOveralls, 0.16, 0.42, 0);
  legs.add(legL, legR);
  g.add(legs);
  const torso = box(0.72, 0.85, 0.4, C.farmerShirt, 0, 1.25, 0);
  g.add(torso);
  g.add(box(0.76, 0.5, 0.44, C.farmerOveralls, 0, 1.05, 0)); // overalls bib
  const armL = box(0.18, 0.7, 0.2, C.farmerShirt, -0.48, 1.35, 0);
  armL.geometry.translate(0, -0.3, 0);
  armL.position.y = 1.65;
  const armR = box(0.18, 0.7, 0.2, C.farmerShirt, 0.48, 1.35, 0);
  armR.geometry.translate(0, -0.3, 0);
  armR.position.y = 1.65;
  g.add(armL, armR);
  // Cleaver in the right hand.
  const cleaver = new THREE.Group();
  cleaver.add(box(0.06, 0.34, 0.02, C.knifeHandle, 0, 0, 0));
  cleaver.add(box(0.3, 0.34, 0.02, C.knifeBlade, 0.14, -0.3, 0));
  cleaver.position.set(0, -0.62, 0);
  armR.add(cleaver);
  const head = ball(0.3, C.farmerSkin, 0, 1.95, 0);
  g.add(head);
  g.add(ball(0.06, 0x1a1a1a, -0.11, 1.98, -0.26));
  g.add(ball(0.06, 0x1a1a1a, 0.11, 1.98, -0.26));
  // Straw hat: brim disc and cone crown.
  const hat = new THREE.Group();
  hat.add(cyl(0.52, 0.52, 0.05, C.farmerHat, 0, 0, 0));
  hat.add(cone(0.3, 0.3, C.farmerHat, 0, 0.16, 0));
  hat.position.set(0, 2.2, 0);
  g.add(hat);
  g.userData = { armL, armR, legL, legR, hat };
  return g;
}

/** One hazard. kind is 'hay' (jump it), 'fence' (jump it), 'oven' (change
 *  lane — too tall to jump) or 'knife' (slide under the swinging blade). */
function buildObstacleMesh(kind, rng) {
  const g = new THREE.Group();
  if (kind === 'hay') {
    const bale = cyl(0.75, 0.75, 1.1, C.hay, 0, 0.75, 0, 0, Math.PI / 2);
    g.add(bale);
    g.add(cyl(0.76, 0.76, 0.18, 0xd8b84a, -0.3, 0.75, 0, 0, Math.PI / 2));
    g.add(cyl(0.76, 0.76, 0.18, 0xd8b84a, 0.3, 0.75, 0, 0, Math.PI / 2));
    g.userData = { kind, height: 1.5, halfWidth: 0.8, jumpable: true };
  } else if (kind === 'fence') {
    g.add(box(2.6, 0.12, 0.1, C.fence, 0, 0.95, 0));
    g.add(box(2.6, 0.12, 0.1, C.fence, 0, 0.55, 0));
    g.add(box(0.12, 1.1, 0.12, C.fence, -1.2, 0.55, 0));
    g.add(box(0.12, 1.1, 0.12, C.fence, 1.2, 0.55, 0));
    g.add(box(0.12, 1.1, 0.12, C.fence, 0, 0.55, 0));
    g.userData = { kind, height: 1.1, halfWidth: 1.3, jumpable: true };
  } else if (kind === 'oven') {
    // A black kitchen oven, door glowing orange, chimney on top: the
    // turkey's fate if it dawdles. Too tall to jump — change lane.
    g.add(box(2.2, 2.4, 1.4, C.oven, 0, 1.2, 0));
    const door = box(1.5, 1.3, 0.08, C.ovenGlow, 0, 1.0, 0.72);
    door.material = new THREE.MeshBasicMaterial({ color: C.ovenGlow });
    g.add(door);
    g.add(box(1.7, 0.14, 0.1, 0x22242a, 0, 1.75, 0.72));
    g.add(cyl(0.22, 0.28, 0.9, 0x22242a, 0.7, 2.8, 0));
    g.add(box(2.4, 0.18, 1.6, 0x22242a, 0, 2.5, 0));
    g.userData = { kind, height: 3.1, halfWidth: 1.15, jumpable: false };
  } else { // knife
    // A wooden frame with a carving knife swinging from its top bar: the
    // blade hangs at head height, so sliding under it is safe.
    g.add(box(0.14, 2.6, 0.14, C.fence, -1.3, 1.3, 0));
    g.add(box(0.14, 2.6, 0.14, C.fence, 1.3, 1.3, 0));
    g.add(box(2.8, 0.16, 0.16, C.fence, 0, 2.6, 0));
    const blade = new THREE.Group();
    blade.add(box(0.1, 0.85, 0.02, C.knifeBlade, 0, -0.75, 0));
    blade.add(box(0.12, 0.35, 0.03, C.knifeHandle, 0, -0.15, 0));
    blade.position.set(0, 2.55, 0);
    g.add(blade);
    g.userData = { kind, height: 2.6, halfWidth: 1.35, jumpable: false, blade, swingPhase: rng() * Math.PI * 2 };
  }
  return g;
}

/** One pickup: 'corn' (+10), 'pie' (+25) or 'golden' (+50). */
function buildCollectibleMesh(kind) {
  const g = new THREE.Group();
  if (kind === 'corn') {
    g.add(cyl(0.22, 0.22, 0.9, C.corn, 0, 1.0, 0, 0, Math.PI / 2));
    g.add(cone(0.16, 0.5, C.cornHusk, -0.55, 1.0, 0, Math.PI / 2));
    g.add(cone(0.16, 0.5, C.cornHusk, 0.55, 1.0, 0, -Math.PI / 2));
  } else if (kind === 'pie') {
    g.add(box(0.8, 0.28, 0.8, C.pie, 0, 1.0, 0));
    g.add(box(0.84, 0.1, 0.84, 0xf2c94c, 0, 1.16, 0));
    g.add(box(0.2, 0.12, 0.2, 0xfff7e8, 0, 1.24, 0));
  } else { // golden corn
    const cob = cyl(0.26, 0.26, 0.95, C.gold, 0, 1.0, 0, 0, Math.PI / 2);
    cob.material = new THREE.MeshBasicMaterial({ color: C.gold });
    g.add(cob);
    g.add(cone(0.18, 0.5, C.cornHusk, -0.58, 1.0, 0, Math.PI / 2));
  }
  g.userData = { kind };
  return g;
}
