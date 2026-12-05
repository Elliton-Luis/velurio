import * as THREE from 'three';
import { nearestWrappedPosition } from './forest.js';

export const WOOD_CAPACITY = 4;

export function nearestWood(forest, player) {
  let nearest = null;
  let best = 2.5;
  for (const tree of forest.fallenTrees) {
    if (!tree.woodAvailable || tree.fallProgress < 1) continue;
    const position = nearestWrappedPosition(tree, player);
    const distance = Math.hypot(position.x - player.x, position.z - player.z);
    if (distance < best) { nearest = tree; best = distance; }
  }
  return nearest;
}

export function nearestUncutLog(forest, player) {
  return forest.fallenTrees.find((tree) => {
    if (tree.fallProgress < 1 || tree.woodHits >= 2) return false;
    const position = nearestWrappedPosition(tree, player);
    return Math.hypot(position.x - player.x, position.z - player.z) < 2.5;
  }) ?? null;
}

export function collectWood(inventory, tree) {
  if (!tree?.woodAvailable || inventory.wood >= WOOD_CAPACITY) return false;
  tree.woodAvailable--;
  inventory.wood++;
  return true;
}

export function createBarricades(scene, texture, onNoise = () => {}) {
  const material = new THREE.MeshLambertMaterial({ color: 0xa49478, map: texture, flatShading: true });
  const openings = [
    { id: 'door', label: 'porta', x: 2.9, z: 3.82, width: 1.5, angle: 0 },
    { id: 'rear', label: 'janela do fundo', x: 3, z: -3.8, width: 2.65, angle: 0 },
    { id: 'side', label: 'janela lateral', x: -4.8, z: -.6, width: 2.45, angle: Math.PI / 2 },
  ];
  for (const opening of openings) opening.boards = [];
  const nearest = (player, camera) => {
    camera.updateMatrixWorld(true);
    const direction = camera.getWorldDirection(new THREE.Vector3());
    return openings.map((opening) => {
      const dx = opening.x - player.x, dz = opening.z - player.z;
      const distance = Math.hypot(dx, dz);
      return { opening, distance, facing: distance > .01 ? (direction.x * dx + direction.z * dz) / distance : 1 };
    }).filter(({ distance, facing }) => distance < 2.3 && facing > .35)
      .sort((a, b) => a.distance - b.distance)[0]?.opening ?? null;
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
    if (!opening || inventory.wood < 1 || opening.boards.length >= 3 ||
        (opening.id === 'door' && (door.angle > .05 || door.target > .05))) return false;
    const board = new THREE.Mesh(new THREE.BoxGeometry(opening.width, .22, .1), material);
    const slot = [0, 1, 2].find((level) => !opening.boards.some((item) => item.userData.slot === level));
    board.position.set(opening.x, .9 + slot * .48, opening.z);
    board.rotation.y = opening.angle;
    board.userData.durability = 2;
    board.userData.slot = slot;
    board.userData.skipDefaultImpact = true;
    board.userData.skipAxeMark = true;
    board.userData.onShot = board.userData.onAxeHit = () => damage(opening, board);
    opening.boards.push(board);
    scene.add(board);
    inventory.wood--;
    onNoise(opening);
    return true;
  };
  const remove = (opening, inventory) => {
    if (!opening?.boards.length || inventory.wood >= WOOD_CAPACITY) return false;
    const board = opening.boards.pop();
    scene.remove(board);
    board.geometry.dispose();
    inventory.wood++;
    return true;
  };
  return { openings, nearest, build, remove, damage, door: openings[0], rear: openings[1], side: openings[2] };
}
