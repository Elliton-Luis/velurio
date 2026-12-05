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
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0x4b4e4a });

  const wall = .06;
  const addPart = (w, h, d, px, py, pz, mat = bodyMat, parent = group) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(px, py, pz);
    parent.add(mesh);
    return mesh;
  };

  // Gabinete oco com prateleira e lâmpada interna no topo.
  addPart(width, wall, depth, 0, .06, 0);
  addPart(width, wall, depth, 0, height - wall / 2, 0);
  addPart(width, height - .06, wall, 0, height / 2 + .03, -depth / 2 + wall / 2, innerMat);
  addPart(wall, height - .06, depth, -width / 2 + wall / 2, height / 2 + .03, 0);
  addPart(wall, height - .06, depth, width / 2 - wall / 2, height / 2 + .03, 0);
  addPart(width - wall * 2, .035, depth - wall * 2, 0, 1.32, 0, trimMat);
  for (const fx of [-.32, .32]) for (const fz of [-.28, .28]) addPart(.09, .04, .09, fx, .02, fz, trimMat);

  const bulb = addPart(.12, .04, .08, 0, height - .09, -.12, bulbMat);
  const light = new THREE.PointLight(0xffe6b8, 0, 2.4, 2);
  light.position.set(0, height - .16, -.08);
  group.add(light);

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
    light,
    bulb,
    collider,
    open: false,
    occupied: false,
    phase: 'idle',
    doorAngle: 0,
    doorTarget: 0,
  };
}

export function canUseFridge(fridge, player) {
  if (!fridge || !player) return false;
  if (fridge.phase !== 'idle' && fridge.phase !== 'hidden') return false;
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

export function openFridge(fridge, player) {
  if (fridge.occupied || fridge.open || !canUseFridge(fridge, player)) return false;
  fridge.open = true;
  fridge.doorTarget = 1.25;
  return true;
}

export function closeFridge(fridge, player) {
  if (fridge.occupied || !fridge.open || !canUseFridge(fridge, player)) return false;
  fridge.open = false;
  fridge.doorTarget = 0;
  return true;
}

export function enterFridge(fridge, player) {
  if (fridge.occupied || !fridge.open || !canUseFridge(fridge, player)) return false;
  fridge.occupied = true;
  fridge.phase = 'entering_step';
  fridge.doorTarget = 1.25;
  player.hidden = true;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  return true;
}

export function exitFridge(fridge, player) {
  if (!fridge.occupied || fridge.phase !== 'hidden') return false;
  fridge.phase = 'exiting_open';
  fridge.doorTarget = 1.25;
  return true;
}

export function stepFridge(fridge, dt, player = null) {
  const insideX = FRIDGE.x;
  const insideZ = FRIDGE.z + .08;
  const outsideZ = FRIDGE.z + FRIDGE.depth / 2 + .48;

  const diff = fridge.doorTarget - fridge.doorAngle;
  if (Math.abs(diff) < .004) fridge.doorAngle = fridge.doorTarget;
  else fridge.doorAngle += diff * Math.min(1, dt * 8);
  fridge.doorPivot.rotation.y = -fridge.doorAngle;

  // Luz interna da geladeira acende apenas quando a porta está aberta.
  const lit = fridge.doorAngle > .24 ? Math.min(1, (fridge.doorAngle - .24) / .5) : 0;
  fridge.light.intensity = lit * 1.9;
  fridge.bulb.material.color.setHex(lit > .05 ? 0xffe8b0 : 0x4b4e4a);

  if (!player) return;

  if (fridge.phase === 'entering_step' && fridge.doorAngle >= .95) {
    const blend = Math.min(1, dt * 8);
    player.x += (insideX - player.x) * blend;
    player.z += (insideZ - player.z) * blend;
    if (Math.hypot(insideX - player.x, insideZ - player.z) < .03) {
      player.x = insideX;
      player.z = insideZ;
      fridge.phase = 'hidden';
      fridge.open = false;
      fridge.doorTarget = .12;
    }
  } else if (fridge.phase === 'exiting_open' && fridge.doorAngle >= 1.0) {
    fridge.phase = 'exiting_step';
  } else if (fridge.phase === 'exiting_step') {
    const blend = Math.min(1, dt * 8);
    player.x += (insideX - player.x) * blend;
    player.z += (outsideZ - player.z) * blend;
    if (Math.hypot(insideX - player.x, outsideZ - player.z) < .04) {
      player.x = insideX;
      player.z = outsideZ;
      player.y = 0;
      player.hidden = false;
      fridge.occupied = false;
      fridge.open = false;
      fridge.phase = 'idle';
      fridge.doorTarget = 0;
    }
  }
}
