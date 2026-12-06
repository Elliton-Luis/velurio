import * as THREE from 'three';
import { SHOTGUN } from './shotgun.js';

export function createShellPickups(scene, metalTexture) {
  const boxGroup = new THREE.Group();
  boxGroup.position.set(2.54, .81, -.62);
  const boxMat = new THREE.MeshLambertMaterial({ color: 0x3b4436, map: metalTexture, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x56594f, map: metalTexture, flatShading: true });
  const addBoxPart = (x, y, z, w, h, d, mat = boxMat, rx = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.userData.shotgunIgnore = true;
    boxGroup.add(mesh);
  };
  // Caixa metálica de munição aberta no topo, apoiada sobre a mesa.
  addBoxPart(0, .012, 0, .48, .024, .40);
  addBoxPart(0, .052, .19, .48, .08, .024);
  addBoxPart(0, .052, -.19, .48, .08, .024);
  addBoxPart(-.23, .052, 0, .024, .08, .36);
  addBoxPart(.23, .052, 0, .024, .08, .36);
  addBoxPart(0, .06, .205, .1, .04, .015, trimMat);
  addBoxPart(0, .20, -.25, .48, .02, .26, boxMat, -1.15);
  scene.add(boxGroup);

  const shellGeo = new THREE.CylinderGeometry(.025, .025, .12, 8);
  const capGeo = new THREE.CylinderGeometry(.027, .027, .022, 8);
  const shellMat = new THREE.MeshLambertMaterial({ color: 0xa43d32, map: metalTexture, flatShading: true });
  const capMat = new THREE.MeshLambertMaterial({ color: 0xd1aa55, map: metalTexture, flatShading: true });
  const pickups = [];
  for (let i = 0; i < SHOTGUN.totalAmmo; i++) {
    const shell = new THREE.Group();
    shell.position.set(2.38 + (i % 5) * .08, .885, -.755 + Math.floor(i / 5) * .09);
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
