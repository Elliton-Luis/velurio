import * as THREE from 'three';
import { nearestWrappedPosition, wrapCoordinate } from './forest.js';

export function createTreeMonster(parent, texture = null) {
  const monster = new THREE.Group();
  monster.name = 'tree_monster';
  monster.userData.worldPosition = { x: 12, z: 14 };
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

export function updateTreeMonster(monster, cameraPosition, delta = null) {
  const state = monster.userData;
  const now = performance.now();
  const dt = delta ?? (state.lastUpdate === undefined ? 0 : Math.min(.1, (now - state.lastUpdate) / 1000));
  state.lastUpdate = now;
  const current = state.worldPosition;
  let moving = false;
  if (state.target && dt > 0) {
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
  monster.rotation.y = Math.atan2(cameraPosition.x - position.x, cameraPosition.z - position.z);
  state.walkTime = (state.walkTime ?? 0) + (moving ? dt : 0);
  monster.rotation.z = moving ? Math.sin(state.walkTime * 2.5) * .025 : 0;
  for (let i = 0; i < state.arms.length; i++) {
    state.arms[i].rotation.x = moving ? Math.sin(state.walkTime * 2.5 + i * Math.PI) * .16 : 0;
  }
}
