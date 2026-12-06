import * as THREE from 'three';
import { totalWood } from './survival.js';

export const TOWER_POS = { x: -7.5, z: 4.5 };
export const TOWER_COST = 8;
export const TOWER_SIGNAL_TIME = 45;

export function createRadioTower(scene, woodMap = null, onNoise = () => {}) {
  const group = new THREE.Group();
  group.position.set(TOWER_POS.x, 0, TOWER_POS.z);

  const guideMat = new THREE.MeshBasicMaterial({ color: 0x89a896, transparent: true, opacity: .45 });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7b5f43, map: woodMap, flatShading: true });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x3b423e });

  // Fundação / marcação no chão para indicar onde construir a torre.
  const foundation = new THREE.Group();
  for (const sx of [-.65, .65]) for (const sz of [-.65, .65]) {
    const stake = new THREE.Mesh(new THREE.BoxGeometry(.1, .45, .1), guideMat);
    stake.position.set(sx, .225, sz);
    foundation.add(stake);
  }
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(1.5, .04, 1.5), guideMat);
  basePlate.position.y = .02;
  foundation.add(basePlate);
  group.add(foundation);

  const segments = [];
  const addSeg = (meshes) => {
    const seg = new THREE.Group();
    for (const m of meshes) seg.add(m);
    seg.visible = false;
    group.add(seg);
    segments.push(seg);
    return seg;
  };
  const beam = (w, h, d, x, y, z, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    return m;
  };

  // 8 estágios progressivos (1 madeira cada) formando uma torre de 5,4m acima da névoa.
  addSeg([beam(.14, 2.8, .14, -.6, 1.4, -.6), beam(.14, 2.8, .14, .6, 1.4, -.6)]);
  addSeg([beam(.14, 2.8, .14, -.6, 1.4, .6), beam(.14, 2.8, .14, .6, 1.4, .6)]);
  addSeg([beam(1.3, .1, .1, 0, 1.4, .6, 0, .65), beam(1.3, .1, .1, 0, 1.4, -.6, 0, -.65)]);
  addSeg([beam(.12, 2.8, .12, -.55, 4.0, -.55), beam(.12, 2.8, .12, .55, 4.0, -.55)]);
  addSeg([beam(.12, 2.8, .12, -.55, 4.0, .55), beam(.12, 2.8, .12, .55, 4.0, .55)]);
  addSeg([
    beam(.1, 1.2, .1, 0, 4.0, .55, 0, .7),
    beam(.1, 1.2, .1, 0, 4.0, -.55, 0, -.7),
    ...Array.from({ length: 6 }, (_, i) => beam(.45, .07, .08, 0, .7 + i * .8, .66)),
  ]);
  addSeg([beam(1.45, .14, 1.45, 0, 5.4, 0)]);

  const beacon = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, .18), beaconMat);
  beacon.position.set(0, 6.25, 0);
  const antenna = beam(.06, .8, .06, 0, 5.85, 0);
  addSeg([antenna, beacon]);

  const radioMount = new THREE.Group();
  radioMount.position.set(0, 5.55, 0);
  group.add(radioMount);

  scene.add(group);

  const colliders = [
    { minX: TOWER_POS.x - .75, maxX: TOWER_POS.x + .75, minY: 0, maxY: 5.5, minZ: TOWER_POS.z - .75, maxZ: TOWER_POS.z + .75 },
  ];

  return {
    group,
    foundation,
    segments,
    radioMount,
    beacon,
    colliders,
    wood: 0,
    complete: false,
    radioInstalled: false,
    signalRemaining: 0,
    rescued: false,
    addWood(inventory) {
      if (this.complete || totalWood(inventory) < 1) return false;
      if ((inventory.darkWood ?? 0) > 0) inventory.darkWood--;
      else inventory.wood--;
      this.wood++;
      if (segments[this.wood - 1]) segments[this.wood - 1].visible = true;
      if (this.wood >= TOWER_COST) {
        this.complete = true;
        foundation.visible = false;
      }
      onNoise(TOWER_POS, 'tower');
      return true;
    },
    installRadio(radioGroup, radioState) {
      if (!this.complete || this.radioInstalled || radioState?.broken) return false;
      this.radioInstalled = true;
      this.signalRemaining = TOWER_SIGNAL_TIME;
      beacon.material.color.setHex(0x6be072);
      if (radioGroup) {
        this.radioMount.add(radioGroup);
        radioGroup.position.set(0, 0, 0);
        radioGroup.rotation.set(0, 0, 0);
      }
      onNoise(TOWER_POS, 'tower');
      return true;
    },
    step(dt, player, hiddenInFridge = false) {
      if (!this.radioInstalled || this.rescued) return false;
      this.signalRemaining = Math.max(0, this.signalRemaining - dt);
      const inShelter = hiddenInFridge || (Math.abs(player.x) < 4.9 && Math.abs(player.z) < 3.9);
      if (this.signalRemaining <= 0 && inShelter) {
        this.rescued = true;
        return true;
      }
      return false;
    },
  };
}
