import * as THREE from 'three';
import { nearestWrappedPosition } from './forest.js';

export const WOOD_CAPACITY = 4;
export const WOOD_BREAK_CHANCE = 0.1;

function distanceToFallenTrunk(tree, player) {
  const base = nearestWrappedPosition(tree, player);
  const dx = player.x - base.x, dz = player.z - base.z;
  const axisX = Math.sin(tree.fallAngle ?? 0), axisZ = Math.cos(tree.fallAngle ?? 0);
  const along = Math.max(0, Math.min(4.05 * tree.scale, dx * axisX + dz * axisZ));
  return Math.hypot(dx - axisX * along, dz - axisZ * along);
}

export function nearestWood(forest, player) {
  let nearest = null;
  let best = 2.5;
  for (const tree of forest.fallenTrees) {
    if (!tree.woodAvailable || tree.fallProgress < 1) continue;
    const distance = distanceToFallenTrunk(tree, player);
    if (distance < best) { nearest = tree; best = distance; }
  }
  return nearest;
}

export function nearestUncutLog(forest, player) {
  return forest.fallenTrees.find((tree) => {
    if (tree.fallProgress < 1 || tree.woodHits >= 1) return false;
    return distanceToFallenTrunk(tree, player) < 2.5;
  }) ?? null;
}

export function totalWood(inventory) {
  return (inventory?.wood ?? 0) + (inventory?.darkWood ?? 0);
}

export function collectWood(inventory, tree) {
  if (!tree?.woodAvailable || totalWood(inventory) >= WOOD_CAPACITY) return false;
  tree.woodAvailable--;
  if (tree.woodPieces) {
    const visible = Math.ceil(tree.woodAvailable * tree.woodPieces.length / 4);
    tree.woodPieces.forEach((piece, index) => { piece.visible = index < visible; });
  }
  if (tree.woodType === 'monster') inventory.darkWood = (inventory.darkWood ?? 0) + 1;
  else inventory.wood = (inventory.wood ?? 0) + 1;
  return true;
}

const lookDir = new THREE.Vector3();

export function createBarricades(scene, texture, onNoise = () => {}) {
  const material = new THREE.MeshLambertMaterial({ color: 0xa49478, map: texture, flatShading: true });
  const darkMaterial = new THREE.MeshLambertMaterial({ color: 0x263628, map: texture, flatShading: true });
  const openings = [
    { id: 'door', label: 'porta', x: 2.9, z: 3.82, width: 1.5, angle: 0, maxBoards: 3, baseY: .9, stepY: .48 },
    { id: 'rear', label: 'janela do fundo', x: 3, z: -3.8, width: 2.65, angle: 0, maxBoards: 5, baseY: 1.24, stepY: .35 },
    { id: 'side', label: 'janela lateral', x: -4.8, z: -.6, width: 2.45, angle: Math.PI / 2, maxBoards: 5, baseY: 1.24, stepY: .35 },
  ];
  for (const opening of openings) opening.boards = [];
  const nearest = (player, camera) => {
    camera.updateMatrixWorld(true);
    camera.getWorldDirection(lookDir);
    let bestOpening = null;
    let bestDist = 2.3;
    for (const opening of openings) {
      const dx = opening.x - player.x, dz = opening.z - player.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= bestDist) continue;
      const facing = distance > .01 ? (lookDir.x * dx + lookDir.z * dz) / distance : 1;
      if (facing > .35) {
        bestDist = distance;
        bestOpening = opening;
      }
    }
    return bestOpening;
  };
  const damage = (opening, board = opening.boards.at(-1)) => {
    const index = opening.boards.indexOf(board);
    if (index < 0) return false;
    board.userData.durability--;
    if (board.userData.durability <= 0) {
      opening.boards.splice(index, 1);
      scene.remove(board);
      board.geometry.dispose();
    }
    return true;
  };
  const build = (opening, inventory, door) => {
    if (!opening || totalWood(inventory) < 1 || opening.boards.length >= opening.maxBoards ||
        (opening.id === 'door' && (door.angle > .05 || door.target > .05))) return false;
    const useDark = (inventory.darkWood ?? 0) > 0;
    const board = new THREE.Mesh(new THREE.BoxGeometry(opening.width, .22, .1), useDark ? darkMaterial : material);
    let slot = 0;
    while (slot < opening.maxBoards && opening.boards.some((item) => item.userData.slot === slot)) slot++;
    board.position.set(opening.x, opening.baseY + slot * opening.stepY, opening.z);
    board.rotation.y = opening.angle;
    const reinforced = (inventory.nails ?? 0) > 0;
    if (reinforced) inventory.nails--;
    const baseDurability = useDark ? 6 : 2;
    board.userData.durability = reinforced ? baseDurability * 2 : baseDurability;
    board.userData.isDarkWood = useDark;
    board.userData.reinforced = reinforced;
    board.userData.slot = slot;
    board.userData.skipDefaultImpact = true;
    board.userData.skipAxeMark = true;
    board.userData.onShot = () => {
      board.userData.durability = 1;
      damage(opening, board);
    };
    board.userData.onAxeHit = () => damage(opening, board);
    opening.boards.push(board);
    scene.add(board);
    if (useDark) inventory.darkWood--;
    else inventory.wood--;
    onNoise(opening);
    return true;
  };
  const remove = (opening, inventory) => {
    if (!opening?.boards.length || totalWood(inventory) >= WOOD_CAPACITY) return false;
    const board = opening.boards.pop();
    scene.remove(board);
    board.geometry.dispose();
    if (board.userData.isDarkWood) inventory.darkWood = (inventory.darkWood ?? 0) + 1;
    else inventory.wood = (inventory.wood ?? 0) + 1;
    return true;
  };
  const reinforce = (opening, inventory, board = null) => {
    if (!opening || (inventory?.nails ?? 0) < 1) return false;
    const target = board && opening.boards.includes(board) && !board.userData.reinforced
      ? board
      : opening.boards.find((b) => !b.userData.reinforced);
    if (!target) return false;
    inventory.nails--;
    target.userData.reinforced = true;
    target.userData.durability *= 2;
    return true;
  };
  return { openings, nearest, build, remove, reinforce, damage, door: openings[0], rear: openings[1], side: openings[2] };
}

export function dropWood(scene, droppedPlanks, player, inventory, { texture = null, random = Math.random, onDrop = () => {}, onBreak = () => {} } = {}) {
  const count = inventory?.wood ?? 0;
  if (count <= 0) return { dropped: 0, broken: 0 };
  inventory.wood = 0;

  const yaw = player.yaw ?? 0;
  const forwardX = -Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const mat = new THREE.MeshLambertMaterial({ color: 0xa49478, map: texture, flatShading: true });
  let dropped = 0;
  let broken = 0;

  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) / 2) * .22;
    let x = player.x + forwardX * 1.05 + rightX * spread;
    let z = player.z + forwardZ * 1.05 + rightZ * spread;
    if (Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9) {
      x = Math.max(-4.5, Math.min(4.5, x));
      z = Math.max(-3.5, Math.min(3.5, z));
    }

    if (random() < WOOD_BREAK_CHANCE) {
      broken++;
      for (const side of [-1, 1]) {
        const splinter = new THREE.Mesh(new THREE.BoxGeometry(.26, .04, .09), mat);
        splinter.position.set(x + side * .12, .02, z + side * .06);
        splinter.rotation.y = yaw + side * .45;
        splinter.userData.shotgunIgnore = true;
        scene.add(splinter);
      }
      onBreak();
    } else {
      dropped++;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(.7, .08, .15), mat);
      plank.position.set(x, .04, z);
      plank.rotation.y = yaw + (i % 2 === 0 ? .18 : -.18);
      plank.userData.shotgunIgnore = true;
      scene.add(plank);
      droppedPlanks.push(plank);
      onDrop(plank);
    }
  }
  return { dropped, broken };
}

export function nearestDroppedWood(droppedPlanks, player, maxDist = 2.0) {
  let best = null;
  let bestDist = maxDist;
  for (const plank of droppedPlanks) {
    const dist = Math.hypot(plank.position.x - player.x, plank.position.z - player.z);
    if (dist < bestDist) {
      best = plank;
      bestDist = dist;
    }
  }
  return best;
}

export function collectDroppedWood(scene, droppedPlanks, plank, inventory) {
  if (!plank || !inventory || inventory.wood >= WOOD_CAPACITY) return false;
  const index = droppedPlanks.indexOf(plank);
  if (index < 0) return false;
  droppedPlanks.splice(index, 1);
  scene.remove(plank);
  plank.geometry.dispose();
  inventory.wood++;
  return true;
}
