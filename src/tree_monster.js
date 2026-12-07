import * as THREE from 'three';
import { nearestWrappedPosition, wrapCoordinate } from './forest.js';

export const MONSTER_GRACE_SECONDS = 600;
export const MONSTER_MAX_HP = 100;
export const MONSTER_DAMAGE = {
  pelletWeak: 7.5,
  pelletBody: 2.5,
  axeWeak: 45,
  axeBody: 15,
  hammerWeak: 50,
  hammerBody: 16,
  knifeWeak: 26,
  knifeBody: 8,
};

export function createTreeMonster(parent, texture = null) {
  const monster = new THREE.Group();
  monster.name = 'tree_monster';
  monster.userData.graceRemaining = MONSTER_GRACE_SECONDS;
  monster.userData.dead = false;
  monster.userData.maxHp = MONSTER_MAX_HP;
  monster.userData.hp = MONSTER_MAX_HP;
  monster.userData.hurtTimer = 0;
  monster.userData.critFlash = 0;
  const cover = parent.userData.forest?.trees.find(({ x, z }) => z < -10 && Math.hypot(x, z) > 17 && Math.hypot(x, z) < 23);
  monster.userData.worldPosition = cover ? { x: cover.x + .9, z: cover.z + .7 } : { x: 13, z: -16 };
  monster.userData.hear = (position, kind = 'noise') => {
    if (monster.userData.dead || monster.userData.graceRemaining > 0) return;
    monster.userData.target = { x: wrapCoordinate(position.x), z: wrapCoordinate(position.z) };
    monster.userData.targetKind = kind;
  };
  monster.userData.arms = [];
  const bark = new THREE.MeshLambertMaterial({ color: 0x49453a, flatShading: true, map: texture });
  const mouth = new THREE.MeshBasicMaterial({ color: 0x190403 });
  const teeth = new THREE.MeshBasicMaterial({ color: 0xaaa08a });
  const piece = (geometry, material, x, y, z, angle = 0, parentGroup = monster) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.z = angle;
    mesh.userData.attachImpact = true;
    parentGroup.add(mesh);
    return mesh;
  };
  // Pernas justapostas formam um tronco estreito, com pés enraizados.
  for (const side of [-1, 1]) {
    piece(new THREE.CylinderGeometry(.14, .19, 2.25, 5), bark, side * .14, 1.13, 0, side * -.025);
    piece(new THREE.ConeGeometry(.23, .67, 5), bark, side * .25, .14, .12, side * 1.15);
  }
  piece(new THREE.CylinderGeometry(.29, .22, 1.9, 6), bark, 0, 3.14, 0);
  piece(new THREE.CylinderGeometry(.12, .29, .48, 6), bark, 0, 4.32, 0);
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * .26, 3.82, 0);
    monster.add(arm);
    monster.userData.arms.push(arm);
    piece(new THREE.CylinderGeometry(.1, .075, 1.55, 5), bark, side * .3, -.73, 0, side * .38, arm);
    piece(new THREE.CylinderGeometry(.075, .045, 1.48, 5), bark, side * .56, -2.14, .03, side * -.04, arm);
    for (let finger = 0; finger < 3; finger++) {
      piece(new THREE.CylinderGeometry(.025, .01, .42, 4), bark, side * (.45 + finger * .1), -3.05, .04, side * (.1 + finger * .15), arm);
    }
  }
  // Fenda vertical na frente do torso com o coração pulsante exposto lá dentro.
  const maw = piece(new THREE.PlaneGeometry(.36, 1.16), mouth, 0, 3.08, .29);
  maw.name = 'tree_monster_mouth';
  const heartMat = new THREE.MeshBasicMaterial({ color: 0x8c1111 });
  const heart = piece(new THREE.IcosahedronGeometry(.115, 0), heartMat, 0, 3.08, .275);
  heart.name = 'tree_monster_heart';
  heart.scale.set(.85, 1.2, .55);
  monster.userData.heart = heart;
  monster.userData.heartMat = heartMat;

  const killMonster = () => {
    if (monster.userData.dead) return;
    monster.userData.hp = 0;
    monster.userData.dead = true;
    monster.userData.fallProgress = 0;
    monster.userData.hurtTimer = 0;
    monster.userData.critFlash = 0;
    monster.userData.woodHits = 0;
    monster.userData.woodAvailable = 0;
    monster.userData.target = null;
    heartMat.color.setHex(0x2b0808);
    monster.userData.onSound?.('treeGrowl', 0);
  };

  const chopDeadMonster = () => {
    if (!monster.userData.dead || (monster.userData.fallProgress ?? 0) < 1) return false;
    if ((monster.userData.woodHits ?? 0) >= 1) return false;
    monster.userData.woodHits = 1;
    monster.userData.woodAvailable = 3;
    return true;
  };

  const applyDamage = (amount, isWeakpoint = false) => {
    if (monster.userData.dead || monster.userData.graceRemaining > 0) return false;
    monster.userData.hp = Math.max(0, (monster.userData.hp ?? MONSTER_MAX_HP) - amount);
    monster.userData.hurtTimer = Math.max(monster.userData.hurtTimer ?? 0, isWeakpoint ? .38 : .16);
    if (isWeakpoint) {
      monster.userData.critFlash = .28;
      heartMat.color.setHex(0xff2b22);
      monster.userData.onSound?.('treeGrowl', 0);
    }
    if (monster.userData.hp <= 0) killMonster();
    return true;
  };
  monster.userData.takeDamage = applyDamage;

  const bindPartCombat = (mesh, isWeakpoint) => {
    mesh.userData.isWeakpoint = isWeakpoint;
    mesh.userData.onShot = () => applyDamage(isWeakpoint ? MONSTER_DAMAGE.pelletWeak : MONSTER_DAMAGE.pelletBody, isWeakpoint);
    mesh.userData.onAxeHit = (_hit, _dir, tool = 'axe') => {
      if (monster.userData.dead) { chopDeadMonster(); return; }
      const dmg = tool === 'hammer'
        ? (isWeakpoint ? MONSTER_DAMAGE.hammerWeak : MONSTER_DAMAGE.hammerBody)
        : tool === 'knife'
          ? (isWeakpoint ? MONSTER_DAMAGE.knifeWeak : MONSTER_DAMAGE.knifeBody)
          : (isWeakpoint ? MONSTER_DAMAGE.axeWeak : MONSTER_DAMAGE.axeBody);
      applyDamage(dmg, isWeakpoint);
    };
    mesh.userData.onKnifeHit = () => {
      if (!monster.userData.dead) applyDamage(isWeakpoint ? MONSTER_DAMAGE.knifeWeak : MONSTER_DAMAGE.knifeBody, isWeakpoint);
    };
    mesh.userData.onHammerHit = () => {
      if (!monster.userData.dead) applyDamage(isWeakpoint ? MONSTER_DAMAGE.hammerWeak : MONSTER_DAMAGE.hammerBody, isWeakpoint);
    };
  };

  monster.traverse((child) => {
    if (child.isMesh && child !== maw && child !== heart) bindPartCombat(child, false);
  });
  bindPartCombat(maw, true);
  bindPartCombat(heart, true);
  maw.userData.skipAxeMark = true;
  heart.userData.skipAxeMark = true;
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
    const tooth = piece(new THREE.ConeGeometry(.052, .15, 4), teeth, side * .115, 2.66 + i * .18, .294, side * Math.PI / 2);
    bindPartCombat(tooth, true);
  }
  monster.visible = false;
  parent.add(monster);
  return monster;
}

function monsterHitsWall(x, z, house) {
  if (Math.abs(x) > 5.35 || Math.abs(z) > 4.35) return false;
  if (Math.abs(x) < 4.65 && Math.abs(z) < 3.65) return false;
  if (house?.entries) {
    for (const entry of house.entries) {
      if (entry.blocked()) continue;
      const mx = (entry.outer.x + entry.inner.x) / 2;
      const mz = (entry.outer.z + entry.inner.z) / 2;
      if (Math.hypot(x - mx, z - mz) < .95) return false;
    }
  }
  return true;
}

export function updateTreeMonster(monster, cameraPosition, delta = 0, observed = false, angry = false, disguised = false) {
  const state = monster.userData;
  if (angry && !state.dead) state.graceRemaining = 0;
  if (state.dead) {
    if ((state.fallProgress ?? 1) < 1) {
      state.fallProgress = Math.min(1, (state.fallProgress ?? 0) + Math.max(0, delta) * 1.4);
      const p = state.fallProgress;
      // Fase 1: recuo brusco com espasmo dos braços; Fase 2: desaba de lado no chão.
      const stagger = p < .3 ? Math.sin((p / .3) * Math.PI) : 0;
      const fallT = Math.max(0, (p - .22) / .78);
      const fallEase = fallT * fallT;
      const shudder = p < .5 ? Math.sin(p * 42) * .04 * (1 - p * 2) : 0;
      monster.rotation.x = -stagger * .2 + shudder;
      monster.rotation.z = fallEase * (Math.PI / 2 - .06);
      if (state.arms[0]) {
        state.arms[0].rotation.x = fallEase * .55;
        state.arms[0].rotation.z = stagger * .5 + fallEase * .18;
      }
      if (state.arms[1]) {
        state.arms[1].rotation.x = fallEase * -.35;
        state.arms[1].rotation.z = -stagger * .5 - fallEase * .22;
      }
    } else {
      monster.rotation.x = 0;
      monster.rotation.z = Math.PI / 2 - .06;
      state.respawnTimer = (state.respawnTimer ?? 0) + Math.max(0, delta);
      if (state.respawnTimer >= (angry ? 30 : 45)) {
        state.dead = false;
        state.hp = state.maxHp ?? MONSTER_MAX_HP;
        state.hurtTimer = 0;
        state.critFlash = 0;
        state.fallProgress = 0;
        state.respawnTimer = 0;
        state.woodHits = 0;
        state.woodAvailable = 0;
        state.target = null;
        if (state.heartMat) state.heartMat.color.setHex(0x8c1111);
        monster.rotation.set(0, 0, 0);
        for (const arm of state.arms) arm.rotation.set(0, 0, 0);
        const angle = (cameraPosition.x + cameraPosition.z) * 1.7 + .8;
        state.worldPosition.x = wrapCoordinate(cameraPosition.x + Math.cos(angle) * 24);
        state.worldPosition.z = wrapCoordinate(cameraPosition.z + Math.sin(angle) * 24);
        monster.visible = false;
        return;
      }
    }
    const position = nearestWrappedPosition(state.worldPosition, cameraPosition);
    const dip = (state.fallProgress ?? 1) < 1 ? Math.sin((state.fallProgress ?? 0) * Math.PI) * -.08 : 0;
    monster.position.set(position.x, dip, position.z);
    monster.visible = Math.hypot(position.x - cameraPosition.x, position.z - cameraPosition.z) < 52;
    return;
  }
  const waiting = Math.min(Math.max(0, delta), state.graceRemaining);
  state.graceRemaining -= waiting;
  const dt = Math.max(0, delta - waiting);
  const current = state.worldPosition;
  let moving = false;
  const playerInside = Math.abs(cameraPosition.x) < 5 && Math.abs(cameraPosition.z) < 4;
  if ((angry || (state.graceRemaining <= 0 && playerInside && !disguised)) && !state.target && dt > 0 && !observed) {
    state.target = { x: wrapCoordinate(cameraPosition.x), z: wrapCoordinate(cameraPosition.z) };
  }
  if (state.target && dt > 0 && !observed) {
    let target = state.target;
    const house = state.house;
    const insideTarget = Math.abs(target.x) < 5 && Math.abs(target.z) < 4;
    const outside = Math.abs(current.x) > 5 || Math.abs(current.z) > 4;
    let entry = null;
    if (house && insideTarget && outside) {
      entry = house.entries.reduce((best, item) =>
        Math.hypot(current.x - item.outer.x, current.z - item.outer.z) <
        Math.hypot(current.x - best.outer.x, current.z - best.outer.z) ? item : best);
      target = entry.outer;
      if (Math.hypot(current.x - entry.outer.x, current.z - entry.outer.z) < .8) {
        if (entry.blocked()) {
          state.attackTimer = (state.attackTimer ?? 0) + dt;
          if (state.attackTimer >= (angry ? 1.4 : 2.5)) { state.attackTimer = 0; entry.attack(); }
          target = current;
        } else {
          state.attackTimer = 0;
          target = entry.inner;
        }
      }
    }
    const dx = wrapCoordinate(target.x - current.x);
    const dz = wrapCoordinate(target.z - current.z);
    const distance = Math.hypot(dx, dz);
    const stop = entry ? 0 : (disguised ? 3.5 : (insideTarget && !outside ? .5 : 4));
    if (!entry && distance <= stop) state.target = null;
    if (distance > stop + .01) {
      const hurtSlow = (state.hurtTimer ?? 0) > 0 ? .28 : 1;
      const step = Math.min(distance - stop, dt * (angry ? 1.25 : .7) * hurtSlow);
      const nextX = wrapCoordinate(current.x + dx / distance * step);
      const nextZ = wrapCoordinate(current.z + dz / distance * step);
      if (!monsterHitsWall(nextX, nextZ, house)) {
        current.x = nextX;
        current.z = nextZ;
        moving = true;
      } else if (!monsterHitsWall(nextX, current.z, house)) {
        current.x = nextX;
        moving = true;
      } else if (!monsterHitsWall(current.x, nextZ, house)) {
        current.z = nextZ;
        moving = true;
      }
    }
  }
  const position = nearestWrappedPosition(current, cameraPosition);
  monster.position.set(position.x, 0, position.z);
  const camDist = Math.hypot(position.x - cameraPosition.x, position.z - cameraPosition.z);
  monster.visible = state.graceRemaining <= 0 && camDist < 52;
  if (state.graceRemaining <= 0 && dt > 0 && camDist < 24) {
    if (moving) {
      state.stepSoundTimer = (state.stepSoundTimer ?? 0) + dt;
      if (state.stepSoundTimer >= .95) {
        state.stepSoundTimer = 0;
        state.onSound?.('treeStep', camDist);
      }
    }
    if (state.target && camDist < 18) {
      state.growlTimer = (state.growlTimer ?? 0) + dt;
      if (state.growlTimer >= 4.5) {
        state.growlTimer = 0;
        state.onSound?.('treeGrowl', camDist);
      }
    }
  }
  if (!observed && dt > 0) monster.rotation.y = Math.atan2(cameraPosition.x - position.x, cameraPosition.z - position.z);
  state.hurtTimer = Math.max(0, (state.hurtTimer ?? 0) - dt);
  state.critFlash = Math.max(0, (state.critFlash ?? 0) - dt);
  state.pulseTime = (state.pulseTime ?? 0) + dt;
  if (state.heart && state.heartMat) {
    const beat = 1 + Math.pow(Math.max(0, Math.sin(state.pulseTime * 5.2)), 4) * .2;
    state.heart.scale.set(.85 * beat, 1.2 * beat, .55 * beat);
    state.heartMat.color.setHex(state.critFlash > 0 ? 0xff2b22 : 0x8c1111);
  }
  state.walkTime = (state.walkTime ?? 0) + (moving ? dt : 0);
  const flinch = state.hurtTimer > 0 ? -Math.sin(Math.min(1, state.hurtTimer / .38) * Math.PI) * .16 : 0;
  monster.rotation.x = flinch;
  monster.rotation.z = moving ? Math.sin(state.walkTime * 2.5) * .025 : 0;
  for (let i = 0; i < state.arms.length; i++) {
    state.arms[i].rotation.x = moving ? Math.sin(state.walkTime * 2.5 + i * Math.PI) * .16 : 0;
  }
}

export function updateMonsterLight(monster, lightOn, dt, repelRadius = 8.5) {
  const state = monster.userData;
  if (state.dead || !lightOn || state.graceRemaining > 0) return;

  const wx = wrapCoordinate(state.worldPosition.x);
  const wz = wrapCoordinate(state.worldPosition.z);
  const dist = Math.hypot(wx, wz);

  if (state.target && Math.hypot(wrapCoordinate(state.target.x), wrapCoordinate(state.target.z)) < repelRadius) {
    state.target = null;
  }

  if (dist < repelRadius && dt > 0) {
    const nx = dist > .01 ? wx / dist : 1;
    const nz = dist > .01 ? wz / dist : 0;
    const push = Math.min(repelRadius - dist, 2.4 * dt);
    state.worldPosition.x = wrapCoordinate(wx + nx * push);
    state.worldPosition.z = wrapCoordinate(wz + nz * push);
  }
}

export function monsterCanReachPlayer(monster, player, disguised = false) {
  const inside = ({ x, z }) => Math.abs(x) < 5 && Math.abs(z) < 4;
  return !monster.userData.dead && monster.userData.graceRemaining <= 0 &&
    (monster.userData.critFlash ?? 0) <= .12 &&
    inside(monster.position) === inside(player) &&
    Math.hypot(monster.position.x - player.x, monster.position.z - player.z) < (disguised ? .55 : 1.25);
}

const ray = new THREE.Raycaster();
const eye = new THREE.Vector3();
const point = new THREE.Vector3();
const projected = new THREE.Vector3();
const direction = new THREE.Vector3();
const blockers = [];

function collectBlockers(object, monster) {
  if (!object.visible || object === monster || object.isSprite || object.userData.shotgunIgnore || object.userData.shotgunImpact) return;
  if (object.isMesh && !object.isInstancedMesh && !(object.material?.transparent && object.material.opacity < .5)) blockers.push(object);
  for (const child of object.children) collectBlockers(child, monster);
}

function treeBlocksSight(forest, origin, target) {
  if (!forest) return false;
  const dx = target.x - origin.x, dz = target.z - origin.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < 1e-8) return false;
  for (const tree of forest.trees) {
    if (tree.fallen) continue;
    const x = origin.x + wrapCoordinate(tree.x - origin.x);
    const z = origin.z + wrapCoordinate(tree.z - origin.z);
    const t = ((x - origin.x) * dx + (z - origin.z) * dz) / lengthSquared;
    if (t <= 0 || t >= 1) continue;
    const radius = .29 * tree.scale;
    if ((origin.x + dx * t - x) ** 2 + (origin.z + dz * t - z) ** 2 > radius * radius) continue;
    const height = origin.y + (target.y - origin.y) * t;
    if (height >= 0 && height <= 4.2 * tree.scale) return true;
  }
  return false;
}

// Testa a área visível e obstáculos reais, não apenas a direção da câmera.
export function canSeeTreeMonster(camera, monster, scene, requireFrame = true) {
  camera.updateMatrixWorld(true);
  scene.updateMatrixWorld(true);
  camera.getWorldPosition(eye);
  if (requireFrame) {
    let inFrame = false;
    for (const y of [1.2, 2.5, 3.8]) {
      projected.set(monster.position.x, y, monster.position.z).project(camera);
      if (Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 && projected.z >= -1 && projected.z <= 1) {
        inFrame = true;
        break;
      }
    }
    if (!inFrame) return false;
  }
  blockers.length = 0;
  for (const child of scene.children) if (child !== camera) collectBlockers(child, monster);
  const forest = monster.parent?.userData.forest;
  for (const y of [1.2, 2.5, 3.8]) {
    point.set(monster.position.x, y, monster.position.z);
    projected.copy(point).project(camera);
    if (requireFrame && (Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1 || projected.z < -1 || projected.z > 1)) continue;
    if (treeBlocksSight(forest, eye, point)) continue;
    direction.subVectors(point, eye);
    const distance = direction.length();
    ray.set(eye, direction.multiplyScalar(1 / distance));
    ray.far = distance;
    if (ray.intersectObjects(blockers, false).length === 0) return true;
  }
  return false;
}
