import * as THREE from 'three';
import { nearestWrappedPosition } from './forest.js';

function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function createForestLoot(exterior, forest, woodMap = null, metalMap = null, seed = 4242) {
  const rng = createRng(seed);
  const group = new THREE.Group();
  group.name = 'forest_loot';

  const steelMat = new THREE.MeshLambertMaterial({ color: 0x8f979c, map: metalMap, flatShading: true });
  const rustMat = new THREE.MeshLambertMaterial({ color: 0x5f554b, map: metalMap, flatShading: true });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6c533c, map: woodMap, flatShading: true });
  const fletchMat = new THREE.MeshLambertMaterial({ color: 0x9b362c, flatShading: true });

  const candidates = (forest?.trees ?? []).filter((t) => Math.hypot(t.x, t.z) > 10.5);
  const items = [];

  const spawnItem = (kind, label, mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    group.add(mesh);
    items.push({ kind, label, mesh, x, y, z, collected: false });
  };

  const pickTree = (indexOffset) => {
    if (candidates.length === 0) {
      const a = rng() * Math.PI * 2;
      const d = 14 + rng() * 35;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, scale: 1 };
    }
    const idx = Math.floor((rng() * 0.85 + (indexOffset % 5) * 0.03) * candidates.length) % candidates.length;
    return candidates[idx];
  };

  // 2 facas jogadas no meio das árvores.
  for (let i = 0; i < 2; i++) {
    const t = pickTree(i);
    const angle = rng() * Math.PI * 2;
    const dist = 1.1 + rng() * 2.4;
    const mesh = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.045, .035, .16), woodMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.035, .012, .22), steelMat);
    blade.position.z = .19;
    mesh.add(handle, blade);
    mesh.rotation.y = rng() * Math.PI * 2;
    spawnItem('knife', 'faca caída', mesh, t.x + Math.cos(angle) * dist, .03, t.z + Math.sin(angle) * dist);
  }

  // 2 machados jogados perto de árvores.
  for (let i = 0; i < 2; i++) {
    const t = pickTree(i + 2);
    const angle = rng() * Math.PI * 2;
    const dist = 1.2 + rng() * 2.5;
    const mesh = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .68), woodMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.18, .05, .14), rustMat);
    head.position.set(.05, 0, .28);
    mesh.add(handle, head);
    mesh.rotation.y = rng() * Math.PI * 2;
    spawnItem('axe', 'machado perdido', mesh, t.x + Math.cos(angle) * dist, .04, t.z + Math.sin(angle) * dist);
  }

  // 10 copos e talheres soltos (fontes de aço).
  for (let i = 0; i < 10; i++) {
    const t = pickTree(i + 4);
    const angle = rng() * Math.PI * 2;
    const dist = 1.0 + rng() * 3.0;
    const isCup = i % 2 === 0;
    const mesh = new THREE.Group();
    if (isCup) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(.065, .055, .13, 6), steelMat);
      cup.rotation.x = .4 + rng() * .8;
      mesh.add(cup);
    } else {
      const fork = new THREE.Mesh(new THREE.BoxGeometry(.028, .012, .22), steelMat);
      const tines = new THREE.Mesh(new THREE.BoxGeometry(.048, .01, .06), steelMat);
      tines.position.z = .12;
      mesh.add(fork, tines);
      mesh.rotation.y = rng() * Math.PI * 2;
    }
    spawnItem(
      isCup ? 'cup' : 'cutlery',
      isCup ? 'copo de aço (+1 aço)' : 'talher de aço (+1 aço)',
      mesh,
      t.x + Math.cos(angle) * dist,
      isCup ? .06 : .02,
      t.z + Math.sin(angle) * dist,
    );
  }

  // 10 flechas cravadas diretamente nos troncos das árvores.
  for (let i = 0; i < 10; i++) {
    const t = pickTree(i + 14);
    const angle = rng() * Math.PI * 2;
    const trunkR = .29 * (t.scale ?? 1);
    const y = 1.15 + rng() * .95;
    const mesh = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .58, 5), woodMat);
    shaft.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.028, .09, 4), steelMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -.31;
    const fletch = new THREE.Mesh(new THREE.BoxGeometry(.06, .012, .11), fletchMat);
    fletch.position.z = .24;
    mesh.add(shaft, tip, fletch);
    mesh.rotation.set(.15 + rng() * .2, angle, 0, 'YXZ');
    spawnItem(
      'arrow',
      'flecha cravada (+1 aço, +1 filepa)',
      mesh,
      t.x + Math.sin(angle) * (trunkR + .18),
      y,
      t.z + Math.cos(angle) * (trunkR + .18),
    );
  }

  exterior.add(group);

  return {
    group,
    items,
    meshes: items.map((item) => item.mesh),
    update(cameraPosition) {
      for (const item of items) {
        if (item.collected) continue;
        const pos = nearestWrappedPosition(item, cameraPosition);
        item.mesh.position.set(pos.x, item.y, pos.z);
      }
    },
    collect(item, inventory, axeState = null) {
      if (!item || item.collected) return false;
      item.collected = true;
      item.mesh.visible = false;
      if (item.kind === 'knife') {
        if (!inventory.knife) inventory.knife = true;
        else inventory.steel = (inventory.steel ?? 0) + 1;
      } else if (item.kind === 'axe') {
        if (axeState && !axeState.owned) axeState.owned = true;
        else inventory.steel = (inventory.steel ?? 0) + 2;
      } else if (item.kind === 'arrow') {
        inventory.steel = (inventory.steel ?? 0) + 1;
        inventory.kindling = (inventory.kindling ?? 0) + 1;
      } else {
        inventory.steel = (inventory.steel ?? 0) + 1;
      }
      return true;
    },
  };
}

export function createWallPainting(scene, woodMap = null, metalMap = null) {
  const group = new THREE.Group();
  group.name = 'wall_painting';
  group.position.set(.55, 2.05, -3.86);

  const frameMat = new THREE.MeshLambertMaterial({ color: 0x5c432d, map: woodMap, flatShading: true });
  const canvasMat = new THREE.MeshLambertMaterial({ color: 0x263238, flatShading: true });
  const accentMat = new THREE.MeshLambertMaterial({ color: 0x9aa89b, flatShading: true });
  const nailMat = new THREE.MeshLambertMaterial({ color: 0x7a8085, map: metalMap, flatShading: true });

  // Moldura em 4 filepas de madeira + tela + 2 pregos visíveis.
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, .07, .05), frameMat);
  topBar.position.y = .37;
  const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, .07, .05), frameMat);
  bottomBar.position.y = -.37;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(.07, .68, .05), frameMat);
  leftBar.position.x = -.525;
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(.07, .68, .05), frameMat);
  rightBar.position.x = .525;
  const canvas = new THREE.Mesh(new THREE.BoxGeometry(.98, .67, .025), canvasMat);
  const moonArt = new THREE.Mesh(new THREE.CircleGeometry(.12, 8), accentMat);
  moonArt.position.set(.18, .12, .016);
  const nailL = new THREE.Mesh(new THREE.CylinderGeometry(.014, .01, .06, 5), nailMat);
  nailL.rotation.x = Math.PI / 2;
  nailL.position.set(-.36, .39, .02);
  const nailR = new THREE.Mesh(new THREE.CylinderGeometry(.014, .01, .06, 5), nailMat);
  nailR.rotation.x = Math.PI / 2;
  nailR.position.set(.36, .39, .02);

  group.add(topBar, bottomBar, leftBar, rightBar, canvas, moonArt, nailL, nailR);
  scene.add(group);

  const painting = {
    group,
    fallen: false,
    looted: false,
    knockDown() {
      if (this.fallen) return false;
      this.fallen = true;
      this.group.position.set(.55, .05, -3.4);
      this.group.rotation.set(-Math.PI / 2, 0, .2);
      return true;
    },
    loot(inventory) {
      if (!this.fallen || this.looted) return false;
      this.looted = true;
      this.group.visible = false;
      inventory.nails = (inventory.nails ?? 0) + 2;
      inventory.kindling = (inventory.kindling ?? 0) + 4;
      return true;
    },
  };

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.onShot = () => painting.knockDown();
      child.userData.onAxeHit = () => painting.knockDown();
      child.userData.skipDefaultImpact = true;
      child.userData.skipAxeMark = true;
    }
  });

  return painting;
}
