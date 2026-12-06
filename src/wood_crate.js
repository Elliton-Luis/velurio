import * as THREE from 'three';
import { WOOD_CAPACITY } from './survival.js';

export const CRATE_COST = 2;
export const CRATE_CAPACITY = 12;

function buildCrateMesh(x, z, yaw, texture) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const plankMat = new THREE.MeshLambertMaterial({ color: 0xa49478, map: texture, flatShading: true });
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x7c6e57, map: texture, flatShading: true });
  const woodParts = [];

  const addPart = (px, py, pz, w, h, d, mat, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    group.add(mesh);
    woodParts.push(mesh);
    return mesh;
  };

  // Fundo e paredes em tábuas de madeira formando a caixa aberta no topo.
  addPart(0, .05, 0, .68, .08, .68, plankMat);
  for (const side of [-1, 1]) {
    addPart(0, .31, side * .31, .66, .46, .06, plankMat);
    addPart(side * .31, .31, 0, .06, .46, .66, plankMat);
    // Travessas diagonais externas.
    addPart(0, .31, side * .345, .56, .07, .02, frameMat, 0, 0, side * .58);
    addPart(side * .345, .31, 0, .02, .07, .56, frameMat, side * .58, 0, 0);
  }

  // Quatro pilares de canto e borda superior reforçada.
  for (const cx of [-.32, .32]) {
    for (const cz of [-.32, .32]) {
      addPart(cx, .31, cz, .09, .58, .09, frameMat);
    }
  }
  for (const side of [-1, 1]) {
    addPart(0, .57, side * .32, .72, .07, .09, frameMat);
    addPart(side * .32, .57, 0, .09, .07, .72, frameMat);
  }

  // Pilha interna de tábuas visíveis conforme a quantidade guardada.
  const storedPlanks = [];
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(.24, .09, .54), plankMat);
    plank.position.set((col === 0 ? -.14 : .14), .14 + row * .11, 0);
    plank.rotation.y = (col === 0 ? .04 : -.04);
    plank.visible = false;
    plank.userData.shotgunIgnore = true;
    group.add(plank);
    storedPlanks.push(plank);
  }

  return { group, storedPlanks, woodParts };
}

function syncStoredPlanks(crate) {
  const visibleCount = crate.wood <= 0
    ? 0
    : Math.min(crate.storedPlanks.length, Math.ceil((crate.wood / CRATE_CAPACITY) * crate.storedPlanks.length));
  crate.storedPlanks.forEach((plank, index) => {
    plank.visible = index < visibleCount;
  });
}

export function createWoodCrateSystem(scene, texture = null, colliders = [], onChange = () => {}) {
  const crates = [];

  const craft = (player, inventory) => {
    if (!player || !inventory || inventory.wood < CRATE_COST) return null;
    const yaw = player.yaw ?? 0;
    let x = player.x - Math.sin(yaw) * 1.25;
    let z = player.z - Math.cos(yaw) * 1.25;
    if (Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9) {
      x = Math.max(-4.45, Math.min(4.45, x));
      z = Math.max(-3.45, Math.min(3.45, z));
    }

    const { group, storedPlanks, woodParts } = buildCrateMesh(x, z, yaw, texture);
    scene.add(group);
    const collider = { minX: x - .36, maxX: x + .36, minY: 0, maxY: .62, minZ: z - .36, maxZ: z + .36 };
    colliders.push(collider);

    inventory.wood -= CRATE_COST;
    const crate = { x, z, wood: 0, mesh: group, collider, storedPlanks, woodParts };
    crates.push(crate);
    onChange('craft', crate);
    return crate;
  };

  const nearest = (player, maxDist = 2.0) => {
    let best = null;
    let bestDist = maxDist;
    for (const crate of crates) {
      const dist = Math.hypot(crate.x - player.x, crate.z - player.z);
      if (dist < bestDist) {
        best = crate;
        bestDist = dist;
      }
    }
    return best;
  };

  const store = (crate, inventory) => {
    if (!crate || !inventory || inventory.wood < 1 || crate.wood >= CRATE_CAPACITY) return false;
    inventory.wood--;
    crate.wood++;
    syncStoredPlanks(crate);
    onChange('store', crate);
    return true;
  };

  const take = (crate, inventory, capacity = WOOD_CAPACITY) => {
    if (!crate || !inventory || crate.wood < 1 || inventory.wood >= capacity) return false;
    crate.wood--;
    inventory.wood++;
    syncStoredPlanks(crate);
    onChange('take', crate);
    return true;
  };

  return { crates, craft, nearest, store, take };
}
