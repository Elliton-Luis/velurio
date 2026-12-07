import * as THREE from 'three';
import { nearestWrappedPosition } from './forest.js';
import { totalWood } from './survival.js';

export const TOWER_POS = { x: -8.5, z: 3.5 };
export const TOWER_COST = 90;
export const TOWER_STAGE_COST = 5;
export const TOWER_HEIGHT = 12.2;
export const TOWER_SIGNAL_TIME = 45;

export function createRadioTower(scene, woodMap = null, onNoise = () => {}, { placed = true } = {}) {
  const pos = { x: TOWER_POS.x, z: TOWER_POS.z };
  const group = new THREE.Group();
  group.position.set(pos.x, 0, pos.z);
  group.visible = placed;

  const guideMat = new THREE.MeshBasicMaterial({ color: 0x89a896, transparent: true, opacity: .4 });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7b5f43, map: woodMap, flatShading: true });
  const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x5c4631, map: woodMap, flatShading: true });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x3b423e });

  // Fundação ampla (3,8m x 3,8m) coerente com uma torre de 12,2m de altura.
  const foundation = new THREE.Group();
  for (const sx of [-1.85, 1.85]) for (const sz of [-1.85, 1.85]) {
    const stake = new THREE.Mesh(new THREE.BoxGeometry(.18, .55, .18), guideMat);
    stake.position.set(sx, .275, sz);
    foundation.add(stake);
  }
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(3.9, .05, 3.9), guideMat);
  basePlate.position.y = .025;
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
  const beam = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, mat = woodMat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    return m;
  };
  const angledLeg = (x0, y0, z0, x1, y1, z1, thickness) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const m = new THREE.Mesh(new THREE.BoxGeometry(thickness, len, thickness), darkWoodMat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    return m;
  };
  const ladderSection = (yStart, yEnd, zPos) => {
    const rails = [
      beam(.07, yEnd - yStart, .07, -.26, (yStart + yEnd) / 2, zPos, 0, 0, 0, darkWoodMat),
      beam(.07, yEnd - yStart, .07, .26, (yStart + yEnd) / 2, zPos, 0, 0, 0, darkWoodMat),
    ];
    for (let y = yStart + .35; y < yEnd; y += .45) {
      rails.push(beam(.52, .05, .06, 0, y, zPos, 0, 0, 0, woodMat));
    }
    return rails;
  };

  // 18 estágios visuais (5 madeiras cada = 90 madeiras no total).
  // Nível 1 (0m -> 4,2m): base larga 3,8m afinando para 2,6m.
  addSeg([angledLeg(-1.85, 0, -1.85, -1.3, 4.2, -1.3, .26), angledLeg(1.85, 0, -1.85, 1.3, 4.2, -1.3, .26)]);
  addSeg([angledLeg(-1.85, 0, 1.85, -1.3, 4.2, 1.3, .26), angledLeg(1.85, 0, 1.85, 1.3, 4.2, 1.3, .26)]);
  addSeg([
    beam(3.2, .16, .16, 0, 2.1, -1.58), beam(3.2, .16, .16, 0, 2.1, 1.58),
    beam(.16, .16, 3.2, -1.58, 2.1, 0), beam(.16, .16, 3.2, 1.58, 2.1, 0),
  ]);
  addSeg([
    angledLeg(-1.85, .2, -1.85, 1.3, 4.1, -1.3, .12), angledLeg(1.85, .2, -1.85, -1.3, 4.1, -1.3, .12),
    angledLeg(-1.85, .2, 1.85, 1.3, 4.1, 1.3, .12), angledLeg(1.85, .2, 1.85, -1.3, 4.1, 1.3, .12),
  ]);
  addSeg([
    beam(2.85, .16, 2.85, 0, 4.12, 0),
    // Base externa do andar 1 (+Z) ampla (até +3.35) com mãos francesas e guarda-corpo.
    beam(2.9, .16, 1.9, 0, 4.12, 2.40),
    angledLeg(-1.3, 2.4, 1.45, -1.3, 4.08, 3.22, .12),
    angledLeg(1.3, 2.4, 1.45, 1.3, 4.08, 3.22, .12),
    beam(.08, .85, .08, -1.4, 4.6, 3.30), beam(.08, .85, .08, 1.4, 4.6, 3.30),
    beam(.08, .08, 1.9, -1.4, 5.02, 2.35), beam(.08, .08, 1.9, 1.4, 5.02, 2.35),
    beam(1.02, .08, .08, -.92, 5.02, 3.30), beam(1.02, .08, .08, .92, 5.02, 3.30),
    ...ladderSection(0, 4.2, 3.35),
  ]);

  // Nível 2 (4,2m -> 8,4m): afina de 2,6m para 1,9m.
  addSeg([angledLeg(-1.3, 4.2, -1.3, -.95, 8.4, -.95, .22), angledLeg(1.3, 4.2, -1.3, .95, 8.4, -.95, .22)]);
  addSeg([angledLeg(-1.3, 4.2, 1.3, -.95, 8.4, .95, .22), angledLeg(1.3, 4.2, 1.3, .95, 8.4, .95, .22)]);
  addSeg([
    beam(2.3, .14, .14, 0, 6.3, -1.12), beam(2.3, .14, .14, 0, 6.3, 1.12),
    beam(.14, .14, 2.3, -1.12, 6.3, 0), beam(.14, .14, 2.3, 1.12, 6.3, 0),
  ]);
  addSeg([
    angledLeg(-1.3, 4.3, -1.3, .95, 8.3, -.95, .1), angledLeg(1.3, 4.3, -1.3, -.95, 8.3, -.95, .1),
    angledLeg(-1.3, 4.3, 1.3, .95, 8.3, 1.3, .1), angledLeg(1.3, 4.3, 1.3, -.95, 8.3, 1.3, .1),
  ]);
  addSeg([
    beam(2.2, .16, 2.2, 0, 8.32, 0),
    // Base externa do andar 2 (+Z) com mãos francesas e guarda-corpo.
    beam(2.5, .16, 1.45, 0, 8.32, 1.825),
    angledLeg(-1.1, 6.6, 1.15, -1.1, 8.28, 2.45, .1),
    angledLeg(1.1, 6.6, 1.15, 1.1, 8.28, 2.45, .1),
    beam(.08, .85, .08, -1.2, 8.8, 2.50), beam(.08, .85, .08, 1.2, 8.8, 2.50),
    beam(.08, .08, 1.45, -1.2, 9.22, 1.80), beam(.08, .08, 1.45, 1.2, 9.22, 1.80),
    beam(.82, .08, .08, -.82, 9.22, 2.50), beam(.82, .08, .08, .82, 9.22, 2.50),
    ...ladderSection(4.2, 8.4, 2.55),
  ]);

  // Nível 3 (8,4m -> 12,2m): topo de observação e mastro do rádio.
  addSeg([angledLeg(-.95, 8.4, -.95, -.82, 12.2, -.82, .18), angledLeg(.95, 8.4, -.95, .82, 12.2, -.82, .18)]);
  addSeg([angledLeg(-.95, 8.4, .95, -.82, 12.2, .82, .18), angledLeg(.95, 8.4, .95, .82, 12.2, .82, .18)]);
  addSeg([
    beam(1.85, .12, .12, 0, 10.3, -.88), beam(1.85, .12, .12, 0, 10.3, .88),
    beam(.12, .12, 1.85, -.88, 10.3, 0), beam(.12, .12, 1.85, .88, 10.3, 0),
  ]);
  addSeg([
    angledLeg(-.95, 8.5, -.95, .82, 12.1, -.82, .09), angledLeg(.95, 8.5, -.95, -.82, 12.1, -.82, .09),
  ]);
  addSeg([
    beam(2.4, .18, 2.4, 0, 12.11, 0),
    // Base externa do andar 3 / topo (+Z) para saída da escada.
    beam(2.44, .18, .82, 0, 12.11, 1.59),
    angledLeg(-1.05, 10.6, .95, -1.05, 12.06, 1.92, .09),
    angledLeg(1.05, 10.6, .95, 1.05, 12.06, 1.92, .09),
    ...ladderSection(8.4, 12.2, 1.98),
  ]);
  // Guarda-corpo do topo.
  addSeg([
    beam(2.35, .1, .1, 0, 13.05, -1.12), beam(.1, .1, 2.35, -1.12, 13.05, 0), beam(.1, .1, 2.35, 1.12, 13.05, 0),
    beam(.1, .95, .1, -1.12, 12.6, -1.12), beam(.1, .95, .1, 1.12, 12.6, -1.12),
    beam(.1, .95, .1, -1.12, 12.6, 1.12), beam(.1, .95, .1, 1.12, 12.6, 1.12),
  ]);
  // Mastro e mesa do rádio no topo.
  addSeg([
    beam(.55, .85, .45, 0, 12.62, -.65, 0, 0, 0, darkWoodMat),
    beam(.1, 2.1, .1, -.6, 13.25, -.65, 0, 0, 0, darkWoodMat),
  ]);
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(.22, .22, .22), beaconMat);
  beacon.position.set(-.6, 14.35, -.65);
  addSeg([beacon]);

  const radioMount = new THREE.Group();
  radioMount.position.set(0, 13.08, -.65);
  group.add(radioMount);

  scene.add(group);

  // Colisores das plataformas + bases externas (ativados dinamicamente conforme cada nível é construído).
  const platformColliders = [
    { minX: TOWER_POS.x - 1.45, maxX: TOWER_POS.x + 1.45, minY: 4.02, maxY: 4.2, minZ: TOWER_POS.z - 1.45, maxZ: TOWER_POS.z + 3.35 },
    { minX: TOWER_POS.x - 1.25, maxX: TOWER_POS.x + 1.25, minY: 8.22, maxY: 8.4, minZ: TOWER_POS.z - 1.12, maxZ: TOWER_POS.z + 2.55 },
    { minX: TOWER_POS.x - 1.22, maxX: TOWER_POS.x + 1.22, minY: 12.0, maxY: 12.2, minZ: TOWER_POS.z - 1.22, maxZ: TOWER_POS.z + 2.00 },
  ];
  const structureColliders = [
    // 4 pilares da base.
    ...[[-1.65, -1.65], [1.65, -1.65], [-1.65, 1.65], [1.65, 1.65]].map(([lx, lz]) => ({
      minX: TOWER_POS.x + lx - .22, maxX: TOWER_POS.x + lx + .22, minY: 0, maxY: 4.2, minZ: TOWER_POS.z + lz - .22, maxZ: TOWER_POS.z + lz + .22,
    })),
  ];
  const upperLadderColliders = [
    { minX: TOWER_POS.x - .35, maxX: TOWER_POS.x + .35, minY: 0, maxY: 4.15, minZ: TOWER_POS.z + 3.18, maxZ: TOWER_POS.z + 3.38 },
    { minX: TOWER_POS.x - .35, maxX: TOWER_POS.x + .35, minY: 4.2, maxY: 8.35, minZ: TOWER_POS.z + 2.38, maxZ: TOWER_POS.z + 2.58 },
    { minX: TOWER_POS.x - .35, maxX: TOWER_POS.x + .35, minY: 8.4, maxY: 12.15, minZ: TOWER_POS.z + 1.83, maxZ: TOWER_POS.z + 2.03 },
  ];
  const colliders = [];

  return {
    pos,
    placed,
    group,
    foundation,
    segments,
    radioMount,
    beacon,
    colliders,
    platformColliders,
    placeAt(x, z) {
      if (this.placed) return false;
      if (Math.abs(x) < 6.4 && Math.abs(z) < 5.4) return false;
      const dx = x - this.pos.x;
      const dz = z - this.pos.z;
      this.pos.x = x;
      this.pos.z = z;
      this.baseWorldPos = { x, z };
      this.placed = true;
      this.group.position.set(x, 0, z);
      this.group.visible = true;
      this.foundation.visible = true;
      for (const list of [platformColliders, structureColliders, upperLadderColliders]) {
        for (const box of list) {
          box.minX += dx; box.maxX += dx;
          box.minZ += dz; box.maxZ += dz;
        }
      }
      return true;
    },
    syncWrap(cameraPosition) {
      if (!this.placed || !this.baseWorldPos) return;
      const wrapped = nearestWrappedPosition(this.baseWorldPos, cameraPosition);
      const dx = wrapped.x - this.pos.x;
      const dz = wrapped.z - this.pos.z;
      if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) return;
      this.pos.x = wrapped.x;
      this.pos.z = wrapped.z;
      this.group.position.set(wrapped.x, 0, wrapped.z);
      for (const list of [platformColliders, structureColliders, upperLadderColliders]) {
        for (const box of list) {
          box.minX += dx; box.maxX += dx;
          box.minZ += dz; box.maxZ += dz;
        }
      }
    },
    wood: 0,
    complete: false,
    radioInstalled: false,
    signalRemaining: 0,
    rescued: false,
    builtHeight() {
      if (this.wood >= 90) return TOWER_HEIGHT;
      if (this.wood >= 75) return 8.4;
      if (this.wood >= 50) return 4.2;
      return 0;
    },
    requiredLevel() {
      if (this.wood < 50) return { part: 1, minY: 0, maxY: 3.5, targetWood: 50, label: 'Base (chão)' };
      if (this.wood < 75) return { part: 2, minY: 3.8, maxY: 8.0, targetWood: 75, label: 'Nível 1 (escada)' };
      return { part: 3, minY: 8.0, maxY: 13.0, targetWood: 90, label: 'Nível 2 (topo)' };
    },
    canBuildAtHeight(player) {
      if (!player || player.y === undefined) return true;
      const req = this.requiredLevel();
      return player.y >= req.minY && player.y <= req.maxY;
    },
    addWood(inventory, player = null) {
      if (!this.placed || this.complete || totalWood(inventory) < 1 || !this.canBuildAtHeight(player)) return false;
      if ((inventory.darkWood ?? 0) > 0) inventory.darkWood--;
      else inventory.wood--;
      this.wood++;

      // Parte 1 (1..50): estágios 0..4 | Parte 2 (51..75): estágios 5..9 | Parte 3 (76..90): estágios 10..17.
      let stage = 0;
      if (this.wood <= 50) stage = Math.min(4, Math.floor((this.wood - 1) / 10));
      else if (this.wood <= 75) stage = 5 + Math.min(4, Math.floor((this.wood - 51) / 5));
      else stage = 10 + Math.min(7, Math.floor(((this.wood - 76) * 8) / 15));
      for (let i = 0; i <= stage; i++) {
        if (segments[i]) segments[i].visible = true;
      }

      const pushClearOfLadder = (box) => {
        if (!player || player.z === undefined) return;
        if (Math.abs(player.x - this.pos.x) < .65 && player.y >= box.minY - .15 && player.y < box.maxY) {
          if (player.z > box.minZ - .28 && player.z < box.maxZ + .30) {
            player.z = box.maxZ + .32;
          }
        }
      };

      if (this.wood === 1) colliders.push(...structureColliders);
      if (this.wood >= 50 && !colliders.includes(platformColliders[0])) {
        colliders.push(platformColliders[0], upperLadderColliders[0]);
        pushClearOfLadder(upperLadderColliders[0]);
      }
      if (this.wood >= 75 && !colliders.includes(platformColliders[1])) {
        colliders.push(platformColliders[1], upperLadderColliders[1]);
        pushClearOfLadder(upperLadderColliders[1]);
      }
      if (this.wood >= 90 && !colliders.includes(platformColliders[2])) {
        colliders.push(platformColliders[2], upperLadderColliders[2]);
        pushClearOfLadder(upperLadderColliders[2]);
      }

      if (this.wood >= TOWER_COST) {
        this.complete = true;
        foundation.visible = false;
      }
      onNoise(this.pos, 'tower');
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
      onNoise(this.pos, 'tower');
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

export function stepTowerClimb(tower, player, input, dt) {
  if (!tower.placed) return false;
  const tx = tower.pos?.x ?? TOWER_POS.x;
  const tz = tower.pos?.z ?? TOWER_POS.z;
  const maxClimb = tower.builtHeight();
  if (maxClimb <= 0 || Math.abs(player.x - tx) > .75) return false;

  const ladders = [
    { minY: 0, topY: 4.2, z: tz + 3.38, stepOffZ: tz + 2.90 },
    { minY: 4.2, topY: 8.4, z: tz + 2.58, stepOffZ: tz + 2.35 },
    { minY: 8.4, topY: TOWER_HEIGHT, z: tz + 2.03, stepOffZ: tz + 1.45 },
  ].filter((l) => maxClimb >= l.topY - .01);

  if (input.forward > 0) {
    const lad = ladders.find((l) =>
      player.y >= l.minY - .15 &&
      player.y < l.topY - .02 &&
      Math.abs(player.z - (l.z - .10)) <= .68,
    );
    if (!lad) return false;
    const nextY = Math.min(lad.topY, player.y + 3.8 * dt);
    player.y = nextY;
    player.vy = 0;
    if (player.vz !== undefined) player.vz = 0;
    player.grounded = true;
    // Mantém o jogador encostado do lado externo da escada sem atravessar o colisor.
    if (player.z >= lad.z - .22) player.z = Math.max(player.z, lad.z + .30);
    if (nextY >= lad.topY - .04) {
      player.y = lad.topY;
      player.z = lad.stepOffZ;
    }
    return true;
  }

  const activeLad = ladders.find((l) =>
    player.y > l.minY + .02 &&
    player.y <= l.topY + .15 &&
    Math.abs(player.z - (l.z - .10)) <= .62,
  );
  if (!activeLad) return false;

  if (input.forward < 0) {
    player.y = Math.max(activeLad.minY, player.y - 3.8 * dt);
    player.vy = 0;
    player.grounded = true;
    return true;
  }

  if (player.y > activeLad.minY + .05 && player.y < activeLad.topY - .05) {
    player.vy = 0;
    player.grounded = true;
    return true;
  }
  return false;
}
