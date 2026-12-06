import * as THREE from 'three';
import { SHOTGUN } from './shotgun.js';

export function createShellPickups(scene, metalTexture) {
  const boxGroup = new THREE.Group();
  // Caixa de munição jogada num canto dentro da casa com o restante dos cartuchos.
  boxGroup.position.set(4.05, .01, 1.85);
  boxGroup.rotation.y = .42;
  const boxMat = new THREE.MeshLambertMaterial({ color: 0x3b4436, map: metalTexture, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x56594f, map: metalTexture, flatShading: true });
  const addBoxPart = (x, y, z, w, h, d, mat = boxMat, rx = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    mesh.userData.shotgunIgnore = true;
    boxGroup.add(mesh);
  };
  addBoxPart(0, .012, 0, .52, .024, .42);
  addBoxPart(0, .052, .20, .52, .08, .024);
  addBoxPart(0, .052, -.20, .52, .08, .024);
  addBoxPart(-.25, .052, 0, .024, .08, .38);
  addBoxPart(.25, .052, 0, .024, .08, .38);
  addBoxPart(0, .06, .215, .1, .04, .015, trimMat);
  addBoxPart(0, .20, -.26, .52, .02, .26, boxMat, -1.15);
  scene.add(boxGroup);

  const shellGeo = new THREE.CylinderGeometry(.025, .025, .12, 8);
  const capGeo = new THREE.CylinderGeometry(.027, .027, .022, 8);
  const shellMat = new THREE.MeshLambertMaterial({ color: 0xa43d32, map: metalTexture, flatShading: true });
  const capMat = new THREE.MeshLambertMaterial({ color: 0xd1aa55, map: metalTexture, flatShading: true });
  const pickups = [];

  const makeShell = () => {
    const shell = new THREE.Group();
    const body = new THREE.Mesh(shellGeo, shellMat);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = -.05;
    shell.add(body, cap);
    scene.add(shell);
    pickups.push(shell);
    return shell;
  };

  // Apenas 2 munições na mesa, jogadas de lado (não em pé).
  for (let i = 0; i < 2; i++) {
    const shell = makeShell();
    shell.position.set(2.44 + i * .16, .835, -.68 + i * .09);
    shell.rotation.set(Math.PI / 2, 0, .55 + i * 1.15);
  }

  // Restante das munições dentro da caixa jogada na casa.
  for (let i = 0; i < SHOTGUN.totalAmmo - 2; i++) {
    const shell = makeShell();
    const lx = -.18 + (i % 6) * .072;
    const lz = -.11 + Math.floor(i / 6) * .105;
    const cos = Math.cos(.42), sin = Math.sin(.42);
    shell.position.set(4.05 + lx * cos + lz * sin, .055, 1.85 - lx * sin + lz * cos);
    shell.rotation.set(Math.PI / 2, 0, .2 + (i % 5) * .6);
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
