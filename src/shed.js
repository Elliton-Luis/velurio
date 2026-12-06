import * as THREE from 'three';
import { nearestWrappedPosition } from './forest.js';

export const SHED_POS = { x: -24, z: -20 };
export const SHED_WALL_HITS = 4;

export function createAbandonedShed(exterior, forest, woodMap = null, metalMap = null, onNoise = () => {}) {
  const group = new THREE.Group();
  group.name = 'abandoned_shed';
  group.position.set(SHED_POS.x, 0, SHED_POS.z);

  // Remove árvores muito próximas da clareira do galpão para não atravessarem o telhado/paredes.
  if (forest?.trees) {
    for (let i = forest.trees.length - 1; i >= 0; i--) {
      const t = forest.trees[i];
      if (Math.hypot(t.x - SHED_POS.x, t.z - SHED_POS.z) < 4.8) {
        forest.trees.splice(i, 1);
      }
    }
  }

  const wallMat = new THREE.MeshLambertMaterial({ color: 0x4d3f31, map: woodMap, flatShading: true });
  const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x362b21, map: woodMap, flatShading: true });
  const weakWoodMat = new THREE.MeshLambertMaterial({ color: 0x6e5438, map: woodMap, flatShading: true });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x2f3436, map: metalMap, flatShading: true });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x8d9599, map: metalMap, flatShading: true });
  const shellRedMat = new THREE.MeshLambertMaterial({ color: 0xa43d32, map: metalMap, flatShading: true });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xc9a34e, map: metalMap, flatShading: true });

  const addBox = (w, h, d, x, y, z, mat = wallMat, parent = group) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // Galpão 4,6m x 4,2m (x: -2.3..2.3, z: -2.1..2.1).
  addBox(4.8, .14, 4.4, 0, -.05, 0, darkWoodMat); // piso rústico
  const roofL = addBox(2.7, .1, 4.7, -1.15, 2.78, 0, roofMat);
  roofL.rotation.z = .28;
  const roofR = addBox(2.7, .1, 4.7, 1.15, 2.78, 0, roofMat);
  roofR.rotation.z = -.28;

  // Paredes norte, oeste e sul (com porta trancada por corrente/tábuas na parede sul).
  addBox(4.6, 2.5, .16, 0, 1.25, -2.02, wallMat); // norte
  addBox(.16, 2.5, 4.2, -2.22, 1.25, 0, wallMat); // oeste
  addBox(1.65, 2.5, .16, -1.475, 1.25, 2.02, wallMat); // sul esq
  addBox(1.65, 2.5, .16, 1.475, 1.25, 2.02, wallMat); // sul dir
  addBox(1.3, .45, .16, 0, 2.275, 2.02, wallMat); // verga porta
  // Porta condenada/trancada na frente (+Z).
  addBox(1.26, 2.05, .12, 0, 1.025, 2.02, darkWoodMat);
  const lockBar = addBox(1.5, .14, .08, 0, 1.18, 2.11, steelMat);
  lockBar.rotation.z = -.08;

  // Parede leste (+X): laterais fixas + vão central quebrável na marreta (z: -0.75..0.75).
  addBox(.16, 2.5, 1.35, 2.22, 1.25, -1.425, wallMat);
  addBox(.16, 2.5, 1.35, 2.22, 1.25, 1.425, wallMat);
  addBox(.16, .42, 1.5, 2.22, 2.29, 0, wallMat);

  const weakWallGroup = new THREE.Group();
  const weakPlanks = [];
  for (let i = 0; i < 6; i++) {
    const plank = addBox(.12, .31, 1.48, 2.22, .2 + i * .33, 0, weakWoodMat, weakWallGroup);
    plank.rotation.x = (i % 2 ? 1 : -1) * .025;
    weakPlanks.push(plank);
  }
  group.add(weakWallGroup);

  // Bancada velha dentro do galpão com suprimentos valiosos.
  addBox(1.4, .08, .65, -1.35, .74, -1.35, darkWoodMat);
  addBox(.1, .74, .1, -1.95, .37, -1.6, darkWoodMat);
  addBox(.1, .74, .1, -.75, .37, -1.6, darkWoodMat);
  addBox(.1, .74, .1, -1.95, .37, -1.1, darkWoodMat);
  addBox(.1, .74, .1, -.75, .37, -1.1, darkWoodMat);

  const lootItems = [];
  const registerLoot = (kind, label, mesh, lx, ly, lz) => {
    mesh.position.set(lx, ly, lz);
    group.add(mesh);
    lootItems.push({ kind, label, mesh, collected: false });
  };

  // Barra de ferro pronta.
  registerLoot('iron', 'barra de ferro (+2 ferro)', new THREE.Mesh(new THREE.BoxGeometry(.22, .055, .09), steelMat), -1.65, .81, -1.32);
  // Pacote de pregos enferrujados (+6 pregos).
  registerLoot('nails', 'punhado de pregos (+6 pregos)', new THREE.Mesh(new THREE.BoxGeometry(.16, .06, .14), roofMat), -1.25, .81, -1.42);
  // 4 cartuchos extras espalhados na bancada do galpão.
  for (let i = 0; i < 4; i++) {
    const shell = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .11, 7), shellRedMat);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .02, 7), brassMat);
    c.position.y = -.046;
    shell.add(b, c);
    shell.rotation.set(Math.PI / 2, 0, .3 + i * .7);
    registerLoot('shell', 'cartucho (+1 munição)', shell, -.98 + (i % 2) * .12, .805, -1.25 - Math.floor(i / 2) * .12);
  }
  // Peça de sucata pesada no chão (+3 aço).
  registerLoot('steel', 'sucata pesada (+3 aço)', new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .24, 7), steelMat), -1.5, .12, .9);

  exterior.add(group);

  // Colisores locais (atualizados em update conforme o mundo em loop).
  const baseColliders = [
    { lx0: -2.32, lx1: 2.32, minY: 0, maxY: 2.6, lz0: -2.12, lz1: -1.92 }, // norte
    { lx0: -2.32, lx1: -2.12, minY: 0, maxY: 2.6, lz0: -2.12, lz1: 2.12 }, // oeste
    { lx0: -2.32, lx1: 2.32, minY: 0, maxY: 2.6, lz0: 1.92, lz1: 2.12 }, // sul (porta trancada)
    { lx0: 2.12, lx1: 2.32, minY: 0, maxY: 2.6, lz0: -2.12, lz1: -.75 }, // leste norte
    { lx0: 2.12, lx1: 2.32, minY: 0, maxY: 2.6, lz0: .75, lz1: 2.12 }, // leste sul
    { lx0: -2.05, lx1: -.65, minY: 0, maxY: .82, lz0: -1.72, lz1: -.98 }, // bancada interna
  ];
  const breachColliderDef = { lx0: 2.12, lx1: 2.32, minY: 0, maxY: 2.1, lz0: -.75, lz1: .75 };

  const colliders = baseColliders.map((d) => ({
    minX: SHED_POS.x + d.lx0, maxX: SHED_POS.x + d.lx1,
    minY: d.minY, maxY: d.maxY,
    minZ: SHED_POS.z + d.lz0, maxZ: SHED_POS.z + d.lz1,
    _def: d,
  }));
  const breachCollider = {
    minX: SHED_POS.x + breachColliderDef.lx0, maxX: SHED_POS.x + breachColliderDef.lx1,
    minY: 0, maxY: 2.1,
    minZ: SHED_POS.z + breachColliderDef.lz0, maxZ: SHED_POS.z + breachColliderDef.lz1,
    _def: breachColliderDef,
  };
  colliders.push(breachCollider);

  const shed = {
    group,
    weakWallGroup,
    weakPlanks,
    lootItems,
    colliders,
    hits: 0,
    breached: false,
    worldPos: { x: SHED_POS.x, z: SHED_POS.z },
    hitWall() {
      if (this.breached) return false;
      this.hits++;
      onNoise(this.worldPos, 'hammer');
      const remainingRatio = Math.max(0, 1 - this.hits / SHED_WALL_HITS);
      const keepCount = Math.ceil(remainingRatio * weakPlanks.length);
      weakPlanks.forEach((p, idx) => {
        p.visible = idx < keepCount;
        if (p.visible) p.rotation.z = (idx % 2 ? 1 : -1) * (.04 * this.hits);
      });
      if (this.hits >= SHED_WALL_HITS) {
        this.breached = true;
        weakWallGroup.visible = false;
        const idx = colliders.indexOf(breachCollider);
        if (idx >= 0) colliders.splice(idx, 1);
      }
      return true;
    },
    collectLoot(item, inventory, shotgun = null) {
      if (!item || item.collected) return false;
      item.collected = true;
      item.mesh.visible = false;
      if (item.kind === 'shell' && shotgun) {
        if (!shotgun.collectShell()) shotgun.reserve++;
      } else if (item.kind === 'iron') inventory.iron = (inventory.iron ?? 0) + 2;
      else if (item.kind === 'nails') inventory.nails = (inventory.nails ?? 0) + 6;
      else if (item.kind === 'steel') inventory.steel = (inventory.steel ?? 0) + 3;
      return true;
    },
    update(cameraPosition) {
      const pos = nearestWrappedPosition(SHED_POS, cameraPosition);
      this.worldPos.x = pos.x;
      this.worldPos.z = pos.z;
      group.position.set(pos.x, 0, pos.z);
      for (const box of colliders) {
        const d = box._def;
        box.minX = pos.x + d.lx0;
        box.maxX = pos.x + d.lx1;
        box.minZ = pos.z + d.lz0;
        box.maxZ = pos.z + d.lz1;
      }
    },
  };

  return shed;
}
