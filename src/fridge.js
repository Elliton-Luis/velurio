import * as THREE from 'three';

export const FRIDGE = {
  x: -4.25,
  z: -3.35,
  width: .86,
  height: 1.92,
  depth: .82,
  reach: 1.55,
  minDot: .7,
};

export function createFridge(scene, metalMap = null) {
  const { x, z, width, height, depth } = FRIDGE;
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0xc4c3b6, map: metalMap, flatShading: true });
  const innerMat = new THREE.MeshLambertMaterial({ color: 0x3b403e, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x5c605c, map: metalMap, flatShading: true });

  const wall = .06;
  const addPart = (w, h, d, px, py, pz, mat = bodyMat, parent = group) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(px, py, pz);
    parent.add(mesh);
    return mesh;
  };

  // Gabinete oco para permitir a visão de dentro quando o jogador se esconde.
  addPart(width, wall, depth, 0, .06, 0);
  addPart(width, wall, depth, 0, height - wall / 2, 0);
  addPart(width, height - .06, wall, 0, height / 2 + .03, -depth / 2 + wall / 2, innerMat);
  addPart(wall, height - .06, depth, -width / 2 + wall / 2, height / 2 + .03, 0);
  addPart(wall, height - .06, depth, width / 2 - wall / 2, height / 2 + .03, 0);
  addPart(width - wall * 2, .035, depth - wall * 2, 0, 1.32, 0, trimMat);
  for (const fx of [-.32, .32]) for (const fz of [-.28, .28]) addPart(.09, .04, .09, fx, .02, fz, trimMat);

  // Porta frontal articulada no lado esquerdo.
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-width / 2, 0, depth / 2);
  addPart(width, height - .08, .055, width / 2, height / 2 + .02, .028, bodyMat, doorPivot);
  addPart(width - .04, .025, .062, width / 2, 1.32, .03, trimMat, doorPivot);
  addPart(.03, .28, .045, width - .1, 1.56, .068, trimMat, doorPivot);
  addPart(.03, .42, .045, width - .1, 1.0, .068, trimMat, doorPivot);
  group.add(doorPivot);

  scene.add(group);

  const collider = {
    minX: x - width / 2,
    maxX: x + width / 2,
    minY: 0,
    maxY: height,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
  };

  return {
    group,
    doorPivot,
    collider,
    occupied: false,
    doorAngle: 0,
    doorTarget: 0,
  };
}

export function canUseFridge(fridge, player) {
  if (!fridge || !player) return false;
  if (fridge.occupied) return true;
  const frontZ = FRIDGE.z + FRIDGE.depth / 2;
  if (player.z <= frontZ - .05) return false;
  const dist = Math.hypot(player.x - FRIDGE.x, player.z - frontZ);
  if (dist > FRIDGE.reach) return false;
  if (player.yaw === undefined) return true;
  const pitch = player.pitch ?? 0;
  const cosP = Math.cos(pitch);
  const vx = -Math.sin(player.yaw) * cosP;
  const vy = Math.sin(pitch);
  const vz = -Math.cos(player.yaw) * cosP;
  const dx = FRIDGE.x - player.x;
  const dy = 1.15 - ((player.y ?? 0) + (player.eyeHeight ?? 1.6));
  const dz = frontZ - player.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  return (vx * dx + vy * dy + vz * dz) / len >= FRIDGE.minDot;
}

export function enterFridge(fridge, player) {
  if (fridge.occupied || !canUseFridge(fridge, player)) return false;
  fridge.occupied = true;
  fridge.doorAngle = 1.1;
  fridge.doorTarget = .16;
  player.hidden = true;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.x = FRIDGE.x;
  player.z = FRIDGE.z + .08;
  return true;
}

export function exitFridge(fridge, player) {
  if (!fridge.occupied) return false;
  fridge.occupied = false;
  fridge.doorAngle = 1.1;
  fridge.doorTarget = 0;
  player.hidden = false;
  player.x = FRIDGE.x;
  player.z = FRIDGE.z + FRIDGE.depth / 2 + .48;
  player.y = 0;
  return true;
}

export function stepFridge(fridge, dt) {
  const diff = fridge.doorTarget - fridge.doorAngle;
  if (Math.abs(diff) < .002) fridge.doorAngle = fridge.doorTarget;
  else fridge.doorAngle += diff * Math.min(1, dt * 8);
  fridge.doorPivot.rotation.y = -fridge.doorAngle;
}
