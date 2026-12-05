import * as THREE from 'three';
import { SHOTGUN } from './shotgun.js';

export function createShellPickups(scene, metalTexture) {
  const shellGeo = new THREE.CylinderGeometry(.025, .025, .12, 8);
  const capGeo = new THREE.CylinderGeometry(.027, .027, .022, 8);
  const shellMat = new THREE.MeshLambertMaterial({ color: 0xa43d32, map: metalTexture, flatShading: true });
  const capMat = new THREE.MeshLambertMaterial({ color: 0xd1aa55, map: metalTexture, flatShading: true });
  const pickups = [];
  for (let i = 0; i < SHOTGUN.totalAmmo; i++) {
    const shell = new THREE.Group();
    shell.position.set(2.36 + (i % 5) * .085, .875, -.76 + Math.floor(i / 5) * .105);
    const body = new THREE.Mesh(shellGeo, shellMat);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = -.05;
    shell.add(body, cap);
    scene.add(shell);
    pickups.push(shell);
  }
  return pickups;
}

export function nearestShell(pickups, player) {
  let nearest = null, best = SHOTGUN.pickupRange;
  for (const shell of pickups) {
    const distance = Math.hypot(player.x - shell.position.x, player.z - shell.position.z);
    if (distance < best) { best = distance; nearest = shell; }
  }
  return nearest;
}

export function collectShell(scene, pickups, shell, shotgun) {
  const index = pickups.indexOf(shell);
  if (index < 0 || !shotgun.collectShell()) return false;
  pickups.splice(index, 1);
  scene.remove(shell);
  return true;
}
