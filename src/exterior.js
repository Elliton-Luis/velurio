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

  // Rua e poças de luz estáticas: sem uma luz dinâmica por poste.
  const roadTexture = makeTexture('asphalt', 60, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(480, 5),
    new THREE.MeshLambertMaterial({ color: roadTexture ? 0x9da39e : 0x303633, map: roadTexture, flatShading: true }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -.1, 10);
  exterior.add(road);
  exterior.userData.road = road;
  const poolData = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dx = (x - 15.5) / 16, dy = (y - 15.5) / 16;
    const angle = Math.atan2(dy, dx);
    const serration = Math.sin(angle * 11) * .08 + Math.cos(angle * 7) * .05;
    const distance = Math.hypot(dx, dy) + serration;
    const dither = ((x ^ y) & 1) * .06 + ((x * 3 + y * 5) % 4) * .02;
    const raw = Math.max(0, 1 - distance - dither);
    const stepped = Math.floor(raw * 5) / 5;
    const i = (y * 32 + x) * 4;
    poolData[i] = 242; poolData[i + 1] = 186; poolData[i + 2] = 108;
    poolData[i + 3] = Math.round(stepped * 115);
  }
  const poolTexture = new THREE.DataTexture(poolData, 32, 32, THREE.RGBAFormat);
  poolTexture.magFilter = THREE.NearestFilter;
  poolTexture.minFilter = THREE.NearestFilter;
  poolTexture.needsUpdate = true;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTexture, transparent: true, depthWrite: false });

  // Cone volumétrico de luz com bordas serrilhadas/dispersas e filtro NearestFilter.
  const coneData = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const v = y / 31; // 0 = base no chão, 1 = topo na lâmpada
    const tooth = ((x * 7 + y * 3) % 5) * .055 + Math.sin(x * 1.4) * .08;
    const fade = Math.max(0, v * .88 + .12 - tooth * (1 - v * .6));
    const quantized = Math.floor(fade * 6) / 6;
    const i = (y * 32 + x) * 4;
    coneData[i] = 248; coneData[i + 1] = 198; coneData[i + 2] = 118;
    coneData[i + 3] = Math.round(quantized * 88);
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
  const coneGeo = new THREE.CylinderGeometry(.18, 3.65, 4.18, 12, 1, true);
  const postTexture = makeTexture('metal');
  const postMat = new THREE.MeshLambertMaterial({ color: postTexture ? 0x929993 : 0x383d3a, map: postTexture, flatShading: true });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd58d, map: makeTexture('light') });
  const stumpGeo = new THREE.CylinderGeometry(.1, .11, .45, 6);
  const postGeo = new THREE.CylinderGeometry(.07, .1, 3.85, 6);
  const armGeo = new THREE.BoxGeometry(.9, .1, .1);
  const lampGeo = new THREE.BoxGeometry(.35, .14, .3);
  const poolGeo = new THREE.PlaneGeometry(8.5, 8.5);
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
  exterior.userData.monster = createTreeMonster(exterior, exterior.userData.forest.texture);
  exterior.userData.wolf = createWolf(exterior, exterior.userData.forest.texture);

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
  updateTreeMonster(exterior.userData.monster, cameraPosition);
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
