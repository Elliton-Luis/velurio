import * as THREE from 'three';

function make2dShardGeo(points) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return geo;
}

const SHARD_GEOS = [
  make2dShardGeo([-.08, -.05, 0, .09, -.02, 0, -.01, .11, 0]),
  make2dShardGeo([-.06, -.08, 0, .07, -.04, 0, .02, .09, 0]),
  make2dShardGeo([-.03, -.11, 0, .04, -.05, 0, -.01, .12, 0]),
];
const WINDOW_SHARD_MAT = new THREE.MeshLambertMaterial({ color: 0x9bc0c4, transparent: true, opacity: .68, side: THREE.DoubleSide, flatShading: true });
const TV_SHARD_MAT = new THREE.MeshLambertMaterial({ color: 0x89a8ab, transparent: true, opacity: .74, side: THREE.DoubleSide, flatShading: true });
const WOOD_HOLE_GEO = new THREE.CircleGeometry(.048, 5);
const WOOD_RIM_GEO = new THREE.RingGeometry(.042, .068, 5);
const WOOD_GOUGE_GEO = new THREE.PlaneGeometry(.15, .042);
const WOOD_CHIP_GEO = make2dShardGeo([-.045, -.02, 0, .05, -.01, 0, .01, .035, 0]);
const WOOD_HOLE_MAT = new THREE.MeshBasicMaterial({ color: 0x16120e, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
const WOOD_INNER_MAT = new THREE.MeshLambertMaterial({ color: 0x9b7c54, side: THREE.DoubleSide, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2 });
const activeShards = [];

function spawnFallingShards({ target, origin, width, height, depth, outDir, count, mat, list }) {
  if (!target) return;
  for (let i = 0; i < count; i++) {
    const shard = new THREE.Mesh(SHARD_GEOS[i % SHARD_GEOS.length], mat);
    shard.position.set(
      origin.x + (Math.random() - .5) * width * .85,
      origin.y + (Math.random() - .5) * height * .85,
      origin.z + (Math.random() - .5) * depth * .85,
    );
    shard.rotation.set(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);
    const scale = .7 + Math.random() * .85;
    shard.scale.set(scale, scale, 1);
    shard.userData.shotgunIgnore = true;

    const speed = 1.6 + Math.random() * 2.4;
    const vel = new THREE.Vector3(
      outDir.x * speed + (Math.abs(outDir.x) < .5 ? (Math.random() - .5) * 1.4 : 0),
      .4 + Math.random() * 1.3,
      outDir.z * speed + (Math.abs(outDir.z) < .5 ? (Math.random() - .5) * 1.4 : 0),
    );
    const spin = new THREE.Vector3((Math.random() - .5) * 16, (Math.random() - .5) * 16, (Math.random() - .5) * 16);
    target.add(shard);
    list.push(shard);
    activeShards.push({ mesh: shard, vel, spin });
  }
}

export function stepFallingShards(dt) {
  for (let i = activeShards.length - 1; i >= 0; i--) {
    const item = activeShards[i];
    item.vel.y -= 9.8 * dt;
    item.mesh.position.addScaledVector(item.vel, dt);
    item.mesh.rotation.x += item.spin.x * dt;
    item.mesh.rotation.y += item.spin.y * dt;
    item.mesh.rotation.z += item.spin.z * dt;
    if (item.mesh.position.y <= .02) {
      item.mesh.position.y = .02;
      item.mesh.rotation.x = Math.PI / 2;
      item.mesh.rotation.y = 0;
      activeShards.splice(i, 1);
    }
  }
}

export function makeBreakableGlass(mesh, scene, colliders, onBreak = () => {}) {
  const state = { broken: false, shards: [] };
  mesh.userData.onShot = (_hit, pellet) => {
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
    const outDir = width > depth
      ? new THREE.Vector3(0, 0, pellet ? Math.sign(pellet.z) || -1 : (mesh.position.z < 0 ? -1 : 1))
      : new THREE.Vector3(pellet ? Math.sign(pellet.x) || -1 : (mesh.position.x < 0 ? -1 : 1), 0, 0);
    spawnFallingShards({
      target: scene,
      origin: mesh.position,
      width,
      height,
      depth,
      outDir,
      count: 14,
      mat: WINDOW_SHARD_MAT,
      list: state.shards,
    });
    onBreak('glass');
  };
  return state;
}

export function makeBreakableTv(parts, screen, onBreak = () => {}) {
  const state = { broken: false, shards: [] };
  const crack = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xc6d2c8 }));
  crack.geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, .021, -.36, .25, .021, 0, 0, .021, .37, .22, .021,
    0, 0, .021, -.31, -.22, .021, 0, 0, .021, .31, -.27, .021,
    -.19, .13, .021, -.34, .05, .021, .2, -.17, .021, .4, -.1, .021,
  ], 3));
  crack.visible = false;
  crack.userData.shotgunIgnore = true;
  screen.add(crack);
  for (const part of parts) part.userData.onShot = (_hit, pellet) => {
    if (state.broken) return;
    state.broken = true;
    screen.material = screen.material.clone();
    screen.material.color.set(0x626865);
    crack.visible = true;
    const { width = .99, height = .61, depth = .04 } = screen.geometry?.parameters || {};
    const origin = new THREE.Vector3();
    screen.getWorldPosition(origin);
    const outDir = new THREE.Vector3(0, 0, pellet ? -Math.sign(pellet.z) || 1 : 1);
    spawnFallingShards({
      target: screen.parent,
      origin,
      width,
      height,
      depth,
      outDir,
      count: 12,
      mat: TV_SHARD_MAT,
      list: state.shards,
    });
    onBreak('glass');
  };
  return state;
}

function createSofaHoleVariant(points) {
  const n = points.length;
  const innerPos = [0, 0, 0];
  const innerIdx = [];
  const rimPos = [];
  const rimIdx = [];

  for (let i = 0; i < n; i++) {
    const [x, y] = points[i];
    innerPos.push(x * .94, y * .94, 0);
    const next = (i + 1) % n;
    innerIdx.push(0, i + 1, next + 1);

    // Borda rasgada levemente levantada na parte interna e assentada na externa.
    const rimScale = 1.38 + (i % 2) * .22;
    rimPos.push(x * .86, y * .86, .006, x * rimScale, y * rimScale, -.002);
    const a = i * 2;
    const b = a + 1;
    const c = next * 2;
    const d = c + 1;
    rimIdx.push(a, b, c, b, d, c);
  }

  const innerGeo = new THREE.BufferGeometry();
  innerGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerPos, 3));
  innerGeo.setIndex(innerIdx);
  innerGeo.computeVertexNormals();

  const rimGeo = new THREE.BufferGeometry();
  rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
  rimGeo.setIndex(rimIdx);
  rimGeo.computeVertexNormals();

  return { innerGeo, rimGeo };
}

function selectSofaHoleType(hit, normal, pellet) {
  const params = hit.object?.geometry?.parameters;
  const w = params?.width ?? 1;
  const h = params?.height ?? 1;
  const d = params?.depth ?? 1;
  const minSpan = Math.min(w, d);
  const grazing = pellet ? Math.abs(pellet.dot(normal)) < .45 : false;

  // Braços estreitos, cantos ou tiros de raspão geram rasgos alongados ou furos compactos.
  if (minSpan < .35 || grazing) {
    return Math.random() < .68 ? 0 : 1;
  }
  // Almofadas do assento ou superfície voltada para cima: rasgos grandes estourados.
  if (normal.y > .55 || h < .25) {
    return Math.random() < .7 ? 3 : 2;
  }
  // Base inferior do sofá: furos menores e médios.
  if ((hit.point?.y ?? 1) < .42) {
    return Math.random() < .65 ? 1 : 2;
  }
  // Encosto e superfícies frontais/laterais amplas: cratera média ou rasgo alongado.
  return Math.random() < .7 ? 2 : 0;
}

export function makeBreakableSofa(parts, scene, onHit = () => {}) {
  const state = { hits: 0, holes: [] };
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x161412, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 });
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x3b332b, side: THREE.DoubleSide, flatShading: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const tuftGeos = [
    new THREE.DodecahedronGeometry(.048, 0),
    new THREE.DodecahedronGeometry(.036, 0),
    new THREE.IcosahedronGeometry(.032, 0),
  ];
  const tuftMats = [
    new THREE.MeshLambertMaterial({ color: 0xc9be9f, flatShading: true }),
    new THREE.MeshLambertMaterial({ color: 0xb5a887, flatShading: true }),
  ];

  // 4 tipos de buracos com tamanho e silhueta distintos conforme a região do sofá.
  const variants = [
    // 0: Rasgo alongado (braços, bordas estreitas e tiros de raspão)
    createSofaHoleVariant([
      [-.098, -.008], [-.052, -.032], [.018, -.026], [.095, -.004],
      [.064, .028], [-.012, .034], [-.076, .022],
    ]),
    // 1: Furo compacto e irregular (base e quinas)
    createSofaHoleVariant([
      [-.048, -.016], [-.014, -.052], [.038, -.036],
      [.054, .012], [.016, .048], [-.036, .038],
    ]),
    // 2: Cratera média assimétrica (encosto e frente)
    createSofaHoleVariant([
      [-.084, -.022], [-.038, -.078], [.032, -.072], [.088, -.018],
      [.072, .054], [.008, .086], [-.064, .058],
    ]),
    // 3: Rasgão grande estourado (almofadas e assento)
    createSofaHoleVariant([
      [-.122, -.026], [-.072, -.098], [.014, -.112], [.096, -.076],
      [.128, .008], [.082, .092], [-.008, .118], [-.094, .078],
    ]),
  ];
  const tuftCounts = [3, 2, 4, 5];
  const tuftSpreads = [.055, .032, .062, .085];

  for (const part of parts) {
    part.userData.skipDefaultImpact = true;
    part.userData.onShot = (hit, pellet) => {
      state.hits++;
      const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld) || (pellet ? pellet.clone().negate() : new THREE.Vector3(0, 1, 0));
      const type = selectSofaHoleType(hit, normal, pellet);
      const variant = variants[type];

      const hole = new THREE.Group();
      hole.position.copy(hit.point).addScaledVector(normal, .008);
      hole.lookAt(hole.position.clone().add(normal));
      hole.userData.holeType = type;

      const spin = Math.random() * Math.PI * 2;
      const holeScale = .86 + Math.random() * .32;

      const inner = new THREE.Mesh(variant.innerGeo, holeMat);
      inner.rotation.z = spin;
      inner.scale.set(holeScale, holeScale * (.9 + Math.random() * .2), 1);
      inner.userData.shotgunImpact = true;

      const rim = new THREE.Mesh(variant.rimGeo, rimMat);
      rim.position.z = -.002;
      rim.rotation.z = spin;
      rim.scale.copy(inner.scale);
      rim.userData.shotgunImpact = true;
      hole.add(inner, rim);

      const tuftTotal = tuftCounts[type] + (Math.random() < .45 ? 1 : 0);
      const spread = tuftSpreads[type];
      for (let i = 0; i < tuftTotal; i++) {
        const tuft = new THREE.Mesh(
          tuftGeos[(i + Math.floor(Math.random() * tuftGeos.length)) % tuftGeos.length],
          tuftMats[i % tuftMats.length],
        );
        const s = .75 + Math.random() * .65;
        tuft.scale.set(s * (1 + Math.random() * .35), s * (.65 + Math.random() * .35), s * (.5 + Math.random() * .55));
        const angle = Math.random() * Math.PI * 2;
        const dist = (i === 0 ? .2 : .35 + Math.random() * .65) * spread;
        tuft.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist, .008 + Math.random() * .028);
        tuft.rotation.set(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);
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

export function makeBreakableWood(parts, scene, onHit = () => {}) {
  const state = { hits: 0, holes: [], chips: [] };
  for (const part of parts) {
    part.userData.skipDefaultImpact = true;
    part.userData.onShot = (hit, pellet) => {
      state.hits++;
      const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld) || (pellet ? pellet.clone().negate() : new THREE.Vector3(0, 1, 0));
      const hole = new THREE.Group();
      hole.position.copy(hit.point).addScaledVector(normal, .006);
      hole.lookAt(hole.position.clone().add(normal));

      const spin = Math.random() * Math.PI * 2;
      const inner = new THREE.Mesh(WOOD_HOLE_GEO, WOOD_HOLE_MAT);
      inner.rotation.z = spin;
      inner.userData.shotgunImpact = true;
      const rim = new THREE.Mesh(WOOD_RIM_GEO, WOOD_INNER_MAT);
      rim.position.z = -.002;
      rim.rotation.z = spin;
      rim.userData.shotgunImpact = true;
      hole.add(inner, rim);

      scene.add(hole);
      state.holes.push(hole);
      onHit('wood');
    };
    part.userData.onAxeHit = (hit, direction) => {
      state.hits++;
      const normal = hit.face?.normal.clone().transformDirection(hit.object.matrixWorld) || (direction ? direction.clone().negate() : new THREE.Vector3(0, 1, 0));
      const gouge = new THREE.Mesh(WOOD_GOUGE_GEO, WOOD_INNER_MAT);
      gouge.position.copy(hit.point).addScaledVector(normal, .005);
      gouge.lookAt(gouge.position.clone().add(normal));
      gouge.rotateZ(.55 + (Math.random() - .5) * .4);
      gouge.userData.shotgunImpact = true;
      gouge.userData.axeImpact = true;
      scene.add(gouge);

      // Lança uma lasca leve (1 triângulo) reaproveitando stepFallingShards.
      const chip = new THREE.Mesh(WOOD_CHIP_GEO, WOOD_INNER_MAT);
      chip.position.copy(hit.point).addScaledVector(normal, .02);
      chip.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      chip.userData.shotgunIgnore = true;
      scene.add(chip);
      state.chips.push(chip);
      activeShards.push({
        mesh: chip,
        vel: new THREE.Vector3(normal.x * 1.4 + (Math.random() - .5), 1.1 + Math.random() * .8, normal.z * 1.4 + (Math.random() - .5)),
        spin: new THREE.Vector3((Math.random() - .5) * 14, (Math.random() - .5) * 14, (Math.random() - .5) * 14),
      });
      onHit('wood');
    };
  }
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

function breakPostLamp(post) {
  if (post.userData.lampBroken) return;
  post.userData.lampBroken = true;
  if (post.userData.pool) post.userData.pool.visible = false;
  if (post.userData.lamp) {
    post.userData.lamp.material = post.userData.lamp.material.clone();
    post.userData.lamp.material.color.set(0x2a2d2b);
  }
}

function blowPostHead(post, pellet) {
  if (post.userData.headBroken) return;
  post.userData.headBroken = true;
  breakPostLamp(post);
  const { upper, arm, lamp } = post.userData;
  if (!upper || !arm) return;
  const head = new THREE.Group();
  head.position.set(0, arm.position.y, 0);
  upper.remove(arm);
  arm.position.y = 0;
  head.add(arm);
  if (lamp && lamp.parent === upper) {
    upper.remove(lamp);
    lamp.position.y = -.08;
    head.add(lamp);
  }
  upper.add(head);
  const dirX = pellet ? pellet.x : 0;
  const dirZ = pellet ? pellet.z : 1;
  const len = Math.hypot(dirX, dirZ) || 1;
  post.userData.fallingHead = head;
  post.userData.headVel = new THREE.Vector3((dirX / len) * 1.8, 1.4, (dirZ / len) * 1.8);
  post.userData.headSpin = new THREE.Vector3((Math.random() - .5) * 8, 0, (Math.random() - .5) * 8);
  post.userData.headLanded = false;
}

function fallPost(post, colliders, pellet) {
  post.userData.broken = true;
  post.userData.fallProgress = 0;
  breakPostLamp(post);
  if (post.userData.upper) {
    post.userData.upper.rotation.z = 0;
    post.userData.upper.rotation.y = pellet ? Math.atan2(pellet.x, pellet.z) : 0;
  }
  const index = colliders.indexOf(post.userData.collider);
  if (index >= 0) colliders.splice(index, 1);
  if (post.userData.collider) {
    Object.assign(post.userData.collider, { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 });
  }
}

export function collectPostFirewood(post, inventory, capacity = 4) {
  if (!post?.userData?.woodAvailable || !inventory) return false;
  const total = (inventory.wood ?? 0) + (inventory.darkWood ?? 0);
  if (total >= capacity) return false;
  post.userData.woodAvailable--;
  if (post.userData.woodPieces) {
    post.userData.woodPieces.forEach((piece, index) => {
      piece.visible = index < post.userData.woodAvailable;
    });
  }
  inventory.wood = (inventory.wood ?? 0) + 1;
  return true;
}

function chopPostToFirewood(post, onBreak = () => {}) {
  if (!post?.userData?.broken || post.userData.fallProgress < 1 || post.userData.woodHits) return false;
  post.userData.woodHits = 1;
  post.userData.woodAvailable = 3;
  const { upper, pole } = post.userData;
  if (pole) pole.visible = false;
  if (upper) {
    const pieces = [];
    const logGeo = new THREE.CylinderGeometry(.095, .105, .95, 6);
    const logMat = pole?.material ?? new THREE.MeshLambertMaterial({ color: 0x5c4c3a, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(logGeo, logMat);
      log.position.set((i - 1) * .08, .55 + i * 1.05, (i % 2) * .06);
      log.rotation.z = (i - 1) * .04;
      log.userData.shotgunIgnore = true;
      upper.add(log);
      pieces.push(log);
    }
    post.userData.woodPieces = pieces;
  }
  onBreak('wood');
  return true;
}

export function makeBreakablePost(post, colliders, onBreak = () => {}) {
  const postHeight = 4.3;
  const { stump, pole, arm, lamp } = post.userData;

  if (lamp) {
    lamp.userData.attachImpact = true;
    lamp.userData.onShot = () => {
      breakPostLamp(post);
      onBreak('glass');
    };
  }

  for (const part of [stump, pole, arm].filter(Boolean)) {
    part.userData.attachImpact = true;
    part.userData.onShot = (hit, pellet) => {
      if (post.userData.broken) {
        onBreak('metal');
        return;
      }
      const fallbackY = part === stump ? .22 : part === arm ? 4.25 : .5;
      const ratio = THREE.MathUtils.clamp((hit?.point?.y ?? fallbackY) / postHeight, 0, 1);

      if (ratio <= .2) {
        fallPost(post, colliders, pellet);
      } else if (ratio <= .4) {
        post.userData.baseHits = (post.userData.baseHits || 0) + 1;
        if (post.userData.baseHits >= 2) {
          fallPost(post, colliders, pellet);
        } else if (post.userData.upper) {
          post.userData.upper.rotation.z = .05;
        }
      } else {
        blowPostHead(post, pellet);
      }
      onBreak('metal');
    };
    part.userData.onAxeHit = (_hit, dir) => {
      if (!post.userData.broken) {
        post.userData.axeHits = (post.userData.axeHits || 0) + 1;
        if (post.userData.axeHits >= 3) {
          fallPost(post, colliders, dir);
        } else if (post.userData.upper) {
          post.userData.upper.rotation.z = post.userData.axeHits % 2 ? .035 : -.035;
        }
        onBreak('wood');
        return;
      }
      if (post.userData.fallProgress >= 1 && !post.userData.woodHits) {
        chopPostToFirewood(post, onBreak);
      }
    };
  }
}

export function stepBrokenPosts(posts, dt) {
  for (const post of posts) {
    if (post.userData.broken && post.userData.fallProgress < 1) {
      post.userData.fallProgress = Math.min(1, post.userData.fallProgress + dt * 1.6);
      const eased = post.userData.fallProgress * post.userData.fallProgress;
      if (post.userData.upper) {
        post.userData.upper.rotation.x = eased * (Math.PI / 2 - .1);
      }
    }
    const head = post.userData.fallingHead;
    if (head && !post.userData.headLanded) {
      post.userData.headVel.y -= 9.8 * dt;
      head.position.addScaledVector(post.userData.headVel, dt);
      head.rotation.x += post.userData.headSpin.x * dt;
      head.rotation.z += post.userData.headSpin.z * dt;
      if (head.position.y <= -.37) {
        head.position.y = -.37;
        post.userData.headLanded = true;
      }
    }
  }
}
