import * as THREE from 'three';
import { createForest, updateForest, wrapCoordinate } from './forest.js';
import { makeTexture } from './textures.js';
import { createMoonEye } from './moon_eye.js';
import { createTreeMonster, updateTreeMonster } from './tree_monster.js';
import { createWolf } from './wolf.js';

const angryMoonColor = new THREE.Color(0xe51414);
const angryGlowColor = new THREE.Color(0xff1616);
const ignoreCloudRaycast = () => {};

// Terreno plano visível pelas janelas; o chão físico é compartilhado com a sala.
export function createExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'exterior';
  exterior.userData.colliders = [];
  const groundTexture = makeTexture('ground', 60, 60);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(480, 480),
    new THREE.MeshLambertMaterial({ color: groundTexture ? 0x9ba79b : 0x414b44, map: groundTexture, flatShading: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.11;
  exterior.add(ground);

  // Rua, faixas, tartaruguinhas e sinalizadores com InstancedMesh para alto desempenho.
  const roadGroup = new THREE.Group();
  roadGroup.position.set(0, -.1, 10);
  const roadTexture = makeTexture('asphalt', 60, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(480, 5),
    new THREE.MeshLambertMaterial({ color: roadTexture ? 0x9da39e : 0x303633, map: roadTexture, flatShading: true }));
  road.rotation.x = -Math.PI / 2;
  roadGroup.add(road);

  const edgeLineMat = new THREE.MeshLambertMaterial({ color: 0xb5b3a6, flatShading: true });
  const edgeGeo = new THREE.PlaneGeometry(480, .11);
  for (const lz of [-2.22, 2.22]) {
    const line = new THREE.Mesh(edgeGeo, edgeLineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, .006, lz);
    line.userData.shotgunIgnore = true;
    roadGroup.add(line);
  }

  const dummy = new THREE.Object3D();
  const dashMat = new THREE.MeshLambertMaterial({ color: 0xc29c3e, flatShading: true });
  const dashCount = 60;
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, .006, .11), dashMat, dashCount);
  dashes.userData.shotgunIgnore = true;
  for (let i = 0; i < dashCount; i++) {
    dummy.position.set(-120 + i * 4, .004, 0);
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  roadGroup.add(dashes);

  // Tartaruguinhas (olhos-de-gato) no eixo central e nas faixas laterais.
  const studBodyMat = new THREE.MeshLambertMaterial({ color: 0x26292b, flatShading: true });
  const studReflectMat = new THREE.MeshBasicMaterial({ color: 0xe8c468 });
  const studPositions = [];
  for (let x = -120; x < 120; x += 8) {
    studPositions.push([x, 0], [x, -2.22], [x, 2.22]);
  }
  const studBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, .032, .14), studBodyMat, studPositions.length);
  const studReflects = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .022, .15), studReflectMat, studPositions.length);
  studBodies.userData.shotgunIgnore = true;
  studReflects.userData.shotgunIgnore = true;
  studPositions.forEach(([sx, sz], i) => {
    dummy.position.set(sx, .014, sz);
    dummy.updateMatrix();
    studBodies.setMatrixAt(i, dummy.matrix);
    dummy.position.set(sx, .02, sz);
    dummy.updateMatrix();
    studReflects.setMatrixAt(i, dummy.matrix);
  });
  roadGroup.add(studBodies, studReflects);

  // Sinalizadores refletores de acostamento ao longo dos dois lados da rua.
  const delinPostMat = new THREE.MeshLambertMaterial({ color: 0x454a4d, flatShading: true });
  const delinStripMat = new THREE.MeshBasicMaterial({ color: 0xd96b2b });
  const delinPositions = [];
  for (let x = -120; x < 120; x += 12) {
    delinPositions.push([x, -2.68], [x, 2.68]);
  }
  const delinPosts = new THREE.InstancedMesh(new THREE.BoxGeometry(.08, .72, .06), delinPostMat, delinPositions.length);
  const delinStrips = new THREE.InstancedMesh(new THREE.BoxGeometry(.086, .16, .068), delinStripMat, delinPositions.length);
  delinPosts.userData.shotgunIgnore = true;
  delinStrips.userData.shotgunIgnore = true;
  delinPositions.forEach(([dx, dz], i) => {
    dummy.position.set(dx, .35, dz);
    dummy.updateMatrix();
    delinPosts.setMatrixAt(i, dummy.matrix);
    dummy.position.set(dx, .6, dz);
    dummy.updateMatrix();
    delinStrips.setMatrixAt(i, dummy.matrix);
  });
  roadGroup.add(delinPosts, delinStrips);

  exterior.add(roadGroup);
  exterior.userData.road = roadGroup;
  const poolData = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const distance = Math.hypot((x - 31.5) / 32, (y - 31.5) / 32);
    const i = (y * 64 + x) * 4;
    poolData[i] = 238; poolData[i + 1] = 177; poolData[i + 2] = 104;
    poolData[i + 3] = Math.round(Math.pow(Math.max(0, 1 - distance), 1.5) * 100);
  }
  const poolTexture = new THREE.DataTexture(poolData, 64, 64, THREE.RGBAFormat);
  poolTexture.needsUpdate = true;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTexture, transparent: true, depthWrite: false });

  // Cone volumétrico suave com borda inferior levemente serrilhada e filtro NearestFilter.
  const coneData = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const v = y / 31;
    const edgeNoise = ((x * 7 + y * 3) % 4) * .04;
    const alpha = Math.max(0, Math.pow(v, 1.35) - edgeNoise * (1 - v));
    const i = (y * 32 + x) * 4;
    coneData[i] = 248; coneData[i + 1] = 198; coneData[i + 2] = 122;
    coneData[i + 3] = Math.round(alpha * 11);
  }
  const coneTexture = new THREE.DataTexture(coneData, 32, 32, THREE.RGBAFormat);
  coneTexture.magFilter = THREE.NearestFilter;
  coneTexture.minFilter = THREE.NearestFilter;
  coneTexture.wrapS = THREE.RepeatWrapping;
  coneTexture.needsUpdate = true;
  const coneMat = new THREE.MeshBasicMaterial({
    map: coneTexture,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const coneGeo = new THREE.CylinderGeometry(.16, 3.2, 4.18, 16, 1, true);
  const postTexture = makeTexture('metal');
  const postMat = new THREE.MeshLambertMaterial({ color: postTexture ? 0x929993 : 0x383d3a, map: postTexture, flatShading: true });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd58d, map: makeTexture('light') });
  const stumpGeo = new THREE.CylinderGeometry(.1, .11, .45, 6);
  const postGeo = new THREE.CylinderGeometry(.07, .1, 3.85, 6);
  const armGeo = new THREE.BoxGeometry(.9, .1, .1);
  const lampGeo = new THREE.BoxGeometry(.35, .14, .3);
  const poolGeo = new THREE.PlaneGeometry(9, 9);
  exterior.userData.streetlights = [];
  for (let x = -75; x <= 75; x += 10) {
    const post = new THREE.Group();
    post.position.set(x, 0, 7.2);
    post.userData.baseX = x;
    const stump = new THREE.Mesh(stumpGeo, postMat);
    stump.position.y = .225;
    const upper = new THREE.Group();
    upper.position.y = .45;
    const pole = new THREE.Mesh(postGeo, postMat);
    pole.position.y = 1.925;
    const arm = new THREE.Mesh(armGeo, postMat);
    arm.position.set(.4, 3.8, 0);
    const lamp = new THREE.Mesh(lampGeo, bulbMat);
    lamp.position.set(.82, 3.72, 0);
    upper.add(pole, arm, lamp);
    const lightGroup = new THREE.Group();
    const groundPool = new THREE.Mesh(poolGeo, poolMat);
    groundPool.rotation.x = -Math.PI / 2;
    groundPool.position.set(.82, -.085, 0);
    groundPool.userData.shotgunIgnore = true;
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(.82, 2.02, 0);
    cone.userData.shotgunIgnore = true;
    lightGroup.add(groundPool, cone);
    post.add(stump, upper, lightGroup);
    post.userData.stump = stump;
    post.userData.upper = upper;
    post.userData.pole = pole;
    post.userData.arm = arm;
    post.userData.lamp = lamp;
    post.userData.pool = lightGroup;
    exterior.add(post);
    exterior.userData.streetlights.push(post);
    post.userData.collider = { minX: x - .11, maxX: x + .11, minY: 0, maxY: 4.3,
      minZ: 7.09, maxZ: 7.31 };
    exterior.userData.colliders.push(post.userData.collider);
  }

  exterior.userData.forest = createForest(exterior);
  const treeTexture = exterior.userData.forest.texture;
  const monsterA = createTreeMonster(exterior, treeTexture);
  const monsterB = createTreeMonster(exterior, treeTexture);
  monsterB.userData.worldPosition = { x: -16, z: 18 };
  monsterB.userData.graceRemaining = 720;
  exterior.userData.monster = monsterA;
  exterior.userData.monsters = [monsterA, monsterB];

  const wolfA = createWolf(exterior, treeTexture);
  const wolfB = createWolf(exterior, treeTexture);
  wolfB.userData.cooldown = 105;
  exterior.userData.wolf = wolfA;
  exterior.userData.wolves = [wolfA, wolfB];

  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0xe6ede4, map: makeTexture('moon'), fog: false }));
  moon.name = 'moon';
  moon.rotation.y = Math.PI - .47;
  moon.position.set(28, 15, -55);
  moon.userData.skipDefaultImpact = true;
  moon.userData.anger = 0;
  moon.userData.onShot = () => { if (!moon.userData.anger) moon.userData.anger = 1; };
  moon.add(createMoonEye());
  exterior.add(moon);
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const distance = Math.hypot((x - 31.5) / 32, (y - 31.5) / 32);
    const i = (y * 64 + x) * 4;
    pixels[i] = 164; pixels[i + 1] = 190; pixels[i + 2] = 208;
    pixels[i + 3] = Math.round(Math.pow(Math.max(0, 1 - distance), 2) * 85);
  }
  const glowTexture = new THREE.DataTexture(pixels, 64, 64, THREE.RGBAFormat);
  glowTexture.needsUpdate = true;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, depthWrite: false, fog: false }));
  glow.name = 'moon_glow';
  glow.position.copy(moon.position);
  glow.scale.set(13, 13, 1);
  exterior.add(glow);

  // Nuvens 2D densas e granuladas cobrindo o céu noturno para um clima mais sombrio.
  const cloudPixels = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const nx = (x - 31.5) / 31;
    const ny = (y - 31.5) / 22;
    const d1 = Math.hypot(nx, ny);
    const d2 = Math.hypot(nx - .34, ny + .1) * 1.15;
    const d3 = Math.hypot(nx + .36, ny + .08) * 1.2;
    const puff = Math.max(0, 1 - Math.min(d1, d2, d3));
    const grain = ((x * 37 + y * 91) % 11) / 45;
    const alpha = Math.max(0, Math.min(1, puff * 1.35 - grain));
    const i = (y * 64 + x) * 4;
    cloudPixels[i] = 26; cloudPixels[i + 1] = 32; cloudPixels[i + 2] = 40;
    cloudPixels[i + 3] = Math.round(alpha * 210);
  }
  const cloudTexture = new THREE.DataTexture(cloudPixels, 64, 64, THREE.RGBAFormat);
  cloudTexture.magFilter = THREE.NearestFilter;
  cloudTexture.needsUpdate = true;
  const clouds = new THREE.Group();
  clouds.name = 'clouds';
  for (let i = 0; i < 34; i++) {
    const angle = (i / 34) * Math.PI * 2 + (i % 3) * .21;
    const dist = 22 + (i % 5) * 10;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: cloudTexture,
      color: i % 2 ? 0x202833 : 0x161c24,
      transparent: true,
      opacity: .5 + (i % 4) * .08,
      depthWrite: false,
      fog: false,
    }));
    sprite.position.set(Math.cos(angle) * dist, 11.5 + (i % 6) * 1.7, Math.sin(angle) * dist);
    sprite.scale.set(20 + (i % 4) * 5, 7 + (i % 3) * 2.2, 1);
    sprite.userData.baseX = sprite.position.x;
    sprite.userData.speed = .35 + (i % 5) * .12;
    sprite.userData.shotgunIgnore = true;
    sprite.raycast = ignoreCloudRaycast;
    clouds.add(sprite);
  }
  exterior.add(clouds);
  exterior.userData.clouds = clouds;

  scene.add(exterior);
  return exterior;
}

export function updateMoon(exterior, dt) {
  const moon = exterior.getObjectByName('moon');
  if (!moon.userData.anger) return;
  const previous = moon.userData.reactionTime ?? 0;
  const time = moon.userData.reactionTime = previous + dt;
  const turn = Math.min(1, time / 1.8);
  moon.rotation.y = Math.PI - .47 - Math.PI * (turn * turn * (3 - 2 * turn));
  const growth = Math.max(0, time - 2.5);
  moon.scale.setScalar(1 + 2.2 * (1 - Math.exp(-growth * .32)));
  moon.material.color.lerp(angryMoonColor, Math.min(1, dt * 2));
  const glow = exterior.getObjectByName('moon_glow');
  glow.material.color.lerp(angryGlowColor, Math.min(1, dt * 2));
  glow.scale.setScalar(13 * moon.scale.x);
  return previous < 2.5 && time >= 2.5;
}

export function updateExteriorLOD(exterior, cameraPosition, force = false) {
  updateForest(exterior.userData.forest, cameraPosition, force);
  for (const m of exterior.userData.monsters ?? [exterior.userData.monster]) {
    updateTreeMonster(m, cameraPosition);
  }
  exterior.userData.road.position.x = Math.round(cameraPosition.x / 24) * 24;
  exterior.userData.road.position.z = cameraPosition.z + wrapCoordinate(10 - cameraPosition.z);
  const streetZ = cameraPosition.z + wrapCoordinate(7.2 - cameraPosition.z);
  for (const post of exterior.userData.streetlights) {
    const x = cameraPosition.x + wrapCoordinate(post.userData.baseX - cameraPosition.x);
    post.position.set(x, 0, streetZ);
    post.visible = Math.hypot(x - cameraPosition.x, streetZ - cameraPosition.z) < 52;
    if (!post.userData.broken) {
      Object.assign(post.userData.collider, { minX: x - .11, maxX: x + .11,
        minZ: streetZ - .11, maxZ: streetZ + .11 });
    }
  }
  const moon = exterior.getObjectByName('moon');
  moon.position.set(cameraPosition.x + 28, 15, cameraPosition.z - 55);
  exterior.getObjectByName('moon_glow').position.copy(moon.position);
  if (exterior.userData.clouds) {
    exterior.userData.clouds.position.set(cameraPosition.x, 0, cameraPosition.z);
  }
}

export function stepClouds(exterior, dt) {
  const clouds = exterior.userData.clouds;
  if (!clouds) return;
  for (const sprite of clouds.children) {
    sprite.position.x += sprite.userData.speed * dt;
    if (sprite.position.x > 65) sprite.position.x = -65;
  }
}
