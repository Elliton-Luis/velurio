import * as THREE from 'three';

export function makeBreakableGlass(mesh, scene, colliders, onBreak = () => {}) {
  const state = { broken: false };
  mesh.userData.onShot = () => {
    if (state.broken) return;
    state.broken = true;
    mesh.userData.shotgunIgnore = true;
    scene.remove(mesh);
    const index = colliders.indexOf(mesh.userData.collider);
    if (index >= 0) colliders.splice(index, 1);
    // Pequenos cacos permanecem nos cantos da moldura.
    const { width, height, depth } = mesh.geometry.parameters;
    const mat = new THREE.MeshLambertMaterial({ color: 0x839ea1, transparent: true, opacity: .55, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const shard = new THREE.Mesh(new THREE.BoxGeometry(width > depth ? .12 : .025, .08 + i * .015, width > depth ? .025 : .12), mat);
      shard.position.copy(mesh.position);
      if (width > depth) shard.position.x += (i < 3 ? -1 : 1) * (width / 2 - .09);
      else shard.position.z += (i < 3 ? -1 : 1) * (depth / 2 - .09);
      shard.position.y -= height / 2 - .05 - (i % 3) * .06;
      shard.rotation.z = (i % 2 ? -1 : 1) * .25;
      shard.userData.shotgunIgnore = true;
      scene.add(shard);
    }
    onBreak('glass');
  };
  return state;
}

export function makeBreakableTv(parts, screen, onBreak = () => {}) {
  const state = { broken: false };
  const crack = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xc6d2c8 }));
  crack.geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, .021, -.36, .25, .021, 0, 0, .021, .37, .22, .021,
    0, 0, .021, -.31, -.22, .021, 0, 0, .021, .31, -.27, .021,
    -.19, .13, .021, -.34, .05, .021, .2, -.17, .021, .4, -.1, .021,
  ], 3));
  crack.visible = false;
  crack.userData.shotgunIgnore = true;
  screen.add(crack);
  for (const part of parts) part.userData.onShot = () => {
    if (state.broken) return;
    state.broken = true;
    screen.material = screen.material.clone();
    screen.material.color.set(0x626865);
    crack.visible = true;
    onBreak('glass');
  };
  return state;
}

export function makeBreakableSofa(parts, scene, onHit = () => {}) {
  const state = { hits: 0, holes: [] };
  const holeGeo = new THREE.CircleGeometry(.07, 6);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x161412, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
  const rimGeo = new THREE.RingGeometry(.055, .105, 6);
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x3b332b, side: THREE.DoubleSide, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const tuftGeo = new THREE.DodecahedronGeometry(.042, 0);
  const tuftMat = new THREE.MeshLambertMaterial({ color: 0xc9be9f, flatShading: true });

  for (const part of parts) {
    part.userData.skipDefaultImpact = true;
    part.userData.onShot = (hit, pellet) => {
      state.hits++;
      const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld) || (pellet ? pellet.clone().negate() : new THREE.Vector3(0, 1, 0));
      const hole = new THREE.Group();
      hole.position.copy(hit.point).addScaledVector(normal, .008);
      hole.lookAt(hole.position.clone().add(normal));

      const inner = new THREE.Mesh(holeGeo, holeMat);
      inner.rotation.z = Math.random() * Math.PI;
      inner.userData.shotgunImpact = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.z = -.002;
      rim.rotation.z = inner.rotation.z;
      rim.userData.shotgunImpact = true;
      hole.add(inner, rim);

      if (state.hits % 2 === 1) {
        const tuft = new THREE.Mesh(tuftGeo, tuftMat);
        tuft.scale.set(1.1, .75, .55);
        tuft.position.set((Math.random() - .5) * .04, (Math.random() - .5) * .04, .01);
        tuft.userData.shotgunImpact = true;
        hole.add(tuft);
      }

      scene.add(hole);
      state.holes.push(hole);
      onHit('reload');
    };
  }
  return state;
}

export function makeBreakableRadio(parts, screen, audio, onBreak = () => {}) {
  const state = { broken: false };
  const crack = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x202221 }));
  crack.geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -.14, .08, .016, .12, -.07, .016,
    -.06, -.09, .016, .15, .06, .016,
  ], 3));
  crack.visible = false;
  crack.userData.shotgunIgnore = true;
  screen.add(crack);

  for (const part of parts) {
    part.userData.onShot = () => {
      if (state.broken) return;
      state.broken = true;
      screen.material = screen.material.clone();
      screen.material.color.set(0x2d302e);
      crack.visible = true;
      if (audio && !audio.paused) {
        audio.pause();
        audio.currentTime = 0;
      }
      onBreak('glass');
    };
  }
  return state;
}

export function makeBreakableLamp(mesh, light, onBreak = () => {}) {
  const state = { broken: false };
  mesh.userData.onShot = () => {
    if (state.broken) return;
    state.broken = true;
    mesh.material = mesh.material.clone();
    mesh.material.color.set(0x3a3d3b);
    if (light) light.intensity = .6;
    onBreak('glass');
  };
  return state;
}

export function makeBreakableDoor(door, onHit = () => {}) {
  for (const child of door.pivot.children) {
    child.userData.attachImpact = true;
    child.userData.onShot = (_hit, pellet) => {
      const push = pellet && pellet.z < 0 ? .18 : -.18;
      door.target = THREE.MathUtils.clamp(door.target + push, 0, Math.PI / 2);
      onHit('wood');
    };
  }
}

export function makeBreakablePost(post, colliders, onBreak = () => {}) {
  const parts = [post.userData.stump, post.userData.pole, post.userData.arm, post.userData.lamp].filter(Boolean);
  for (const part of parts) {
    part.userData.attachImpact = true;
    part.userData.onShot = (_hit, pellet) => {
      if (post.userData.broken) {
        onBreak('metal');
        return;
      }
      post.userData.broken = true;
      post.userData.fallProgress = 0;
      if (post.userData.pool) post.userData.pool.visible = false;
      if (post.userData.lamp) {
        post.userData.lamp.material = post.userData.lamp.material.clone();
        post.userData.lamp.material.color.set(0x2a2d2b);
      }
      if (post.userData.upper) {
        post.userData.upper.rotation.y = pellet ? Math.atan2(pellet.x, pellet.z) : 0;
      }
      const index = colliders.indexOf(post.userData.collider);
      if (index >= 0) colliders.splice(index, 1);
      if (post.userData.collider) {
        Object.assign(post.userData.collider, { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 });
      }
      onBreak('metal');
    };
  }
}

export function stepBrokenPosts(posts, dt) {
  for (const post of posts) {
    if (!post.userData.broken || post.userData.fallProgress >= 1) continue;
    post.userData.fallProgress = Math.min(1, post.userData.fallProgress + dt * 1.6);
    const eased = post.userData.fallProgress * post.userData.fallProgress;
    if (post.userData.upper) {
      post.userData.upper.rotation.x = eased * (Math.PI / 2 - .1);
    }
  }
}
