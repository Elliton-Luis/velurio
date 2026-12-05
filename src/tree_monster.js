import * as THREE from 'three';
import { nearestWrappedPosition, wrapCoordinate } from './forest.js';

export function createTreeMonster(parent, texture = null) {
  const monster = new THREE.Group();
  monster.name = 'tree_monster';
  const cover = parent.userData.forest?.trees.find(({ x, z }) => z < -10 && Math.hypot(x, z) > 17 && Math.hypot(x, z) < 23);
  monster.userData.worldPosition = cover ? { x: cover.x + .9, z: cover.z + .7 } : { x: 13, z: -16 };
  monster.userData.hear = (position) => {
    monster.userData.target = { x: wrapCoordinate(position.x), z: wrapCoordinate(position.z) };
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
  // Fenda vertical na frente do torso, cercada por dentes pequenos e irregulares.
  const maw = piece(new THREE.PlaneGeometry(.32, 1.08), mouth, 0, 3.13, .285);
  maw.name = 'tree_monster_mouth';
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
    piece(new THREE.ConeGeometry(.052, .15, 4), teeth, side * .115, 2.69 + i * .18, .294, side * Math.PI / 2);
  }
  parent.add(monster);
  return monster;
}

export function updateTreeMonster(monster, cameraPosition, delta = 0, observed = false) {
  const state = monster.userData;
  const dt = delta;
  const current = state.worldPosition;
  let moving = false;
  if (state.target && dt > 0 && !observed) {
    const dx = wrapCoordinate(state.target.x - current.x);
    const dz = wrapCoordinate(state.target.z - current.z);
    const distance = Math.hypot(dx, dz);
    if (distance > 4) {
      const step = Math.min(distance - 4, dt * .7);
      const nextX = wrapCoordinate(current.x + dx / distance * step);
      const nextZ = wrapCoordinate(current.z + dz / distance * step);
      // O abrigo continua seguro enquanto o monstro observa do lado de fora.
      if (Math.abs(nextX) > 5.5 || Math.abs(nextZ) > 4.5) {
        current.x = nextX;
        current.z = nextZ;
        moving = true;
      }
    }
  }
  const position = nearestWrappedPosition(current, cameraPosition);
  monster.position.set(position.x, 0, position.z);
  monster.visible = Math.hypot(position.x - cameraPosition.x, position.z - cameraPosition.z) < 52;
  if (!observed && dt > 0) monster.rotation.y = Math.atan2(cameraPosition.x - position.x, cameraPosition.z - position.z);
  state.walkTime = (state.walkTime ?? 0) + (moving ? dt : 0);
  monster.rotation.z = moving ? Math.sin(state.walkTime * 2.5) * .025 : 0;
  for (let i = 0; i < state.arms.length; i++) {
    state.arms[i].rotation.x = moving ? Math.sin(state.walkTime * 2.5 + i * Math.PI) * .16 : 0;
  }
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
