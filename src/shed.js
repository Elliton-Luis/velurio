import * as THREE from 'three';
import { nearestWrappedPosition } from './forest.js';

// Margem sul da estrada a oeste da cabana principal (entre os balizadores x=-24 e x=-12).
export const SHED_POS = { x: -19.5, z: 16.5 };
export const SHED_WALL_HITS = 4;

function createFrontBackGable(spanX, height, thickness) {
  const hx = spanX / 2;
  const hz = thickness / 2;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([
    -hx, 0, hz, hx, 0, hz, 0, height, hz,
    hx, 0, -hz, -hx, 0, -hz, 0, height, -hz,
  ], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([
    0, 0, 1, 0, .5, 1,
    0, 0, 1, 0, .5, 1,
  ], 2));
  geo.computeVertexNormals();
  return geo;
}

export function createAbandonedShed(exterior, forest, woodMap = null, metalMap = null, onNoise = () => {}) {
  const group = new THREE.Group();
  group.name = 'abandoned_shed';
  group.position.set(SHED_POS.x, 0, SHED_POS.z);

  // Abre clareira para a cabana velha e para a trilha que sai da rua (z = 12.5..15.2).
  if (forest?.trees) {
    for (let i = forest.trees.length - 1; i >= 0; i--) {
      const t = forest.trees[i];
      const inClearing = Math.hypot(t.x - SHED_POS.x, t.z - SHED_POS.z) < 5.6;
      const inTrail = Math.abs(t.x - SHED_POS.x) < 2.6 && t.z >= 11.8 && t.z <= SHED_POS.z;
      if (inClearing || inTrail) {
        forest.trees.splice(i, 1);
      }
    }
  }

  const wallMat = new THREE.MeshLambertMaterial({ color: 0xb59b7c, map: woodMap, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x80674e, map: woodMap, flatShading: true });
  const weakWoodMat = new THREE.MeshLambertMaterial({ color: 0xd8ae76, map: woodMap, flatShading: true });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x6f797f, map: metalMap, flatShading: true });
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x807469, flatShading: true });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xb5bfc4, map: metalMap, flatShading: true });
  const shellRedMat = new THREE.MeshLambertMaterial({ color: 0xa43d32, map: metalMap, flatShading: true });
  const brassMat = new THREE.MeshLambertMaterial({ color: 0xc9a34e, map: metalMap, flatShading: true });

  const addBox = (w, h, d, x, y, z, mat = wallMat, parent = group) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // Cabana velha 5,4m x 4,6m (x: -2.7..2.7, z: -2.3..2.3), fachada frontal voltada para a rua (-Z).
  addBox(5.6, .14, 4.8, 0, -.05, 0, trimMat); // assoalho velho
  for (const cx of [-2.68, 2.68]) {
    for (const cz of [-2.28, 2.28]) {
      addBox(.24, 2.68, .24, cx, 1.32, cz, trimMat); // toras de canto
    }
  }

  // Oitões triangulares (frente -Z e fundos +Z) + telhado inclinado gasto em duas águas.
  const gableGeo = createFrontBackGable(5.5, 1.26, .18);
  for (const gz of [-2.22, 2.22]) {
    const gable = new THREE.Mesh(gableGeo, wallMat);
    gable.position.set(0, 2.6, gz);
    group.add(gable);
  }
  const roofW = addBox(3.18, .11, 5.25, -1.42, 3.18, 0, roofMat);
  roofW.rotation.z = .42;
  const roofE = addBox(3.18, .11, 5.25, 1.42, 3.18, 0, roofMat);
  roofE.rotation.z = -.42;
  addBox(.22, .16, 5.32, 0, 3.84, 0, trimMat); // cumeeira

  // Chaminé torta de pedra nos fundos oeste.
  const chimney = addBox(.58, 1.75, .58, -1.85, 3.55, 1.35, stoneMat);
  chimney.rotation.z = .05;
  addBox(.72, .1, .72, -1.9, 4.44, 1.35, roofMat);

  // Parede dos fundos (+Z) e parede oeste (-X).
  addBox(5.4, 2.62, .16, 0, 1.31, 2.22, wallMat);
  addBox(.16, 2.62, 4.6, -2.62, 1.31, 0, wallMat);

  // Fachada frontal (-Z, de frente para a rua): porta acorrentada à esquerda + janela condenada à direita.
  addBox(.95, 2.62, .16, -2.225, 1.31, -2.22, wallMat); // canto esq da porta
  addBox(1.3, .48, .16, -1.1, 2.38, -2.22, wallMat); // verga da porta
  addBox(.85, 2.62, .16, -.025, 1.31, -2.22, wallMat); // coluna central
  addBox(1.5, .92, .16, 1.15, .46, -2.22, wallMat); // peitoril janela frontal
  addBox(1.5, .58, .16, 1.15, 2.33, -2.22, wallMat); // verga janela frontal
  addBox(.8, 2.62, .16, 2.3, 1.31, -2.22, wallMat); // canto dir frontal

  // Porta frontal velha trancada com barra de aço e cadeado.
  addBox(1.26, 2.12, .12, -1.1, 1.06, -2.22, trimMat);
  const lockBar = addBox(1.52, .14, .08, -1.1, 1.16, -2.31, steelMat);
  lockBar.rotation.z = -.08;
  addBox(.14, .18, .1, -.68, 1.04, -2.34, brassMat); // cadeado

  // Janela frontal pregada com tábuas tortas (permite espiar frestas lá dentro).
  for (let i = 0; i < 3; i++) {
    const slat = addBox(1.62, .16, .06, 1.15, 1.12 + i * .38, -2.31, weakWoodMat);
    slat.rotation.z = (i % 2 ? 1 : -1) * .06;
  }

  // Varanda torta na frente (-Z) e passarela de tábuas velhas até a beira da rua.
  addBox(3.4, .1, 1.25, -.85, -.03, -2.92, trimMat);
  const porchRoof = addBox(3.6, .09, 1.42, -.85, 2.48, -2.96, roofMat);
  porchRoof.rotation.x = -.19;
  porchRoof.rotation.z = .025;
  const postL = addBox(.13, 2.38, .13, -2.42, 1.18, -3.46, trimMat);
  postL.rotation.z = .03;
  addBox(.13, 2.38, .13, .72, 1.18, -3.46, trimMat);

  // Trilha de tábuas gastas e mourão inclinado na margem da rua para guiar o jogador.
  for (let i = 0; i < 4; i++) {
    const stepPlank = addBox(1.15, .05, .34, -.95 + (i % 2) * .16, -.07, -3.85 - i * .72, weakWoodMat);
    stepPlank.rotation.y = (i % 2 ? 1 : -1) * .08;
    stepPlank.userData.shotgunIgnore = true;
  }
  const signPost = addBox(.12, 1.25, .12, -2.1, .58, -5.8, trimMat);
  signPost.rotation.z = -.12;
  const signBoard = addBox(.78, .28, .06, -1.96, 1.02, -5.86, weakWoodMat);
  signBoard.rotation.z = -.18;

  // Parede leste (+X): laterais fixas + vão central apodrecido quebrável na marreta (z: -0.8..0.8).
  addBox(.16, 2.62, 1.5, 2.62, 1.31, -1.55, wallMat);
  addBox(.16, 2.62, 1.5, 2.62, 1.31, 1.55, wallMat);
  addBox(.16, .5, 1.6, 2.62, 2.37, 0, wallMat);

  const weakWallGroup = new THREE.Group();
  const weakPlanks = [];
  for (let i = 0; i < 6; i++) {
    const plank = addBox(.12, .32, 1.58, 2.62, .21 + i * .34, 0, weakWoodMat, weakWallGroup);
    plank.rotation.x = (i % 2 ? 1 : -1) * .03;
    weakPlanks.push(plank);
  }
  const crossBrace = addBox(.14, 1.85, .14, 2.66, 1.08, 0, trimMat, weakWallGroup);
  crossBrace.rotation.x = -.54;
  weakPlanks.push(crossBrace);
  group.add(weakWallGroup);

  // Bancada velha e caixote dentro da cabana velha (encostados no canto oeste/fundo).
  addBox(1.55, .08, .68, -1.55, .74, 1.45, trimMat);
  addBox(.1, .74, .1, -2.22, .37, 1.2, trimMat);
  addBox(.1, .74, .1, -.88, .37, 1.2, trimMat);
  addBox(.1, .74, .1, -2.22, .37, 1.7, trimMat);
  addBox(.1, .74, .1, -.88, .37, 1.7, trimMat);

  const lootItems = [];
  const registerLoot = (kind, label, mesh, lx, ly, lz) => {
    mesh.position.set(lx, ly, lz);
    group.add(mesh);
    lootItems.push({ kind, label, mesh, collected: false });
  };

  // Barra de ferro pronta.
  registerLoot('iron', 'barra de ferro (+2 ferro)', new THREE.Mesh(new THREE.BoxGeometry(.22, .055, .09), steelMat), -1.92, .81, 1.42);
  // Pacote de pregos enferrujados (+6 pregos).
  registerLoot('nails', 'punhado de pregos (+6 pregos)', new THREE.Mesh(new THREE.BoxGeometry(.16, .06, .14), roofMat), -1.48, .81, 1.52);
  // 4 cartuchos extras espalhados na bancada da cabana velha.
  for (let i = 0; i < 4; i++) {
    const shell = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .11, 7), shellRedMat);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .02, 7), brassMat);
    c.position.y = -.046;
    shell.add(b, c);
    shell.rotation.set(Math.PI / 2, 0, .3 + i * .7);
    registerLoot('shell', 'cartucho (+1 munição)', shell, -1.16 + (i % 2) * .12, .805, 1.35 + Math.floor(i / 2) * .12);
  }
  // Peça de sucata pesada no chão (+3 aço).
  registerLoot('steel', 'sucata pesada (+3 aço)', new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .24, 7), steelMat), -1.75, .12, -.85);

  exterior.add(group);

  // Colisores locais (atualizados em update conforme o mundo em loop).
  const baseColliders = [
    { lx0: -2.74, lx1: 2.74, minY: 0, maxY: 2.7, lz0: -2.34, lz1: -2.12 }, // frente (-Z, porta trancada)
    { lx0: -2.74, lx1: 2.74, minY: 0, maxY: 2.7, lz0: 2.12, lz1: 2.34 }, // fundos (+Z)
    { lx0: -2.74, lx1: -2.52, minY: 0, maxY: 2.7, lz0: -2.34, lz1: 2.34 }, // oeste (-X)
    { lx0: 2.52, lx1: 2.74, minY: 0, maxY: 2.7, lz0: -2.34, lz1: -.8 }, // leste frente
    { lx0: 2.52, lx1: 2.74, minY: 0, maxY: 2.7, lz0: .8, lz1: 2.34 }, // leste fundos
    { lx0: -2.32, lx1: -.78, minY: 0, maxY: .82, lz0: 1.08, lz1: 1.82 }, // bancada interna
  ];
  const breachColliderDef = { lx0: 2.52, lx1: 2.74, minY: 0, maxY: 2.12, lz0: -.8, lz1: .8 };

  const colliders = baseColliders.map((d) => ({
    minX: SHED_POS.x + d.lx0, maxX: SHED_POS.x + d.lx1,
    minY: d.minY, maxY: d.maxY,
    minZ: SHED_POS.z + d.lz0, maxZ: SHED_POS.z + d.lz1,
    _def: d,
  }));
  const breachCollider = {
    minX: SHED_POS.x + breachColliderDef.lx0, maxX: SHED_POS.x + breachColliderDef.lx1,
    minY: 0, maxY: 2.12,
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
        if (p.visible && p !== crossBrace) p.rotation.z = (idx % 2 ? 1 : -1) * (.04 * this.hits);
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
