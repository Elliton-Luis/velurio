import * as THREE from 'three';

export const SHELF_POS = { x: -3.15, y: 1.35, z: -3.84 };
export const FORGE_POS = { x: 5.85, z: -1.45 };
export const ANVIL_POS = { x: 5.85, z: -.55 };

export const FORGE_RECIPES = [
  { id: 'nails', label: 'Pregos (x4)', iron: 1, hits: 3 },
  { id: 'knife', label: 'Faca', iron: 2, hits: 4 },
  { id: 'bearTrap', label: 'Armadilha de Ferro', iron: 2, hits: 5 },
];

export class Hammer {
  constructor() {
    this.owned = false;
    this.swinging = false;
    this.swingProgress = 0;
    this.hitPending = false;
    this.cooldown = 0;
  }

  canInteract(player) {
    return Math.hypot(player.x - ANVIL_POS.x, player.z - ANVIL_POS.z) <= 1.75;
  }

  pickUp(player) {
    if (this.owned || !this.canInteract(player)) return false;
    this.owned = true;
    return true;
  }

  putDown(player) {
    if (!this.owned || this.swinging || !this.canInteract(player)) return false;
    this.owned = false;
    this.swinging = false;
    this.swingProgress = 0;
    this.hitPending = false;
    return true;
  }

  swing() {
    if (!this.owned || this.swinging || this.cooldown > 0) return false;
    this.swinging = true;
    this.swingProgress = 0;
    this.hitPending = true;
    this.cooldown = .46;
    return true;
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.swinging) return { hitFrame: false };
    this.swingProgress = Math.min(1, this.swingProgress + dt * 3.4);
    let hitFrame = false;
    if (this.hitPending && this.swingProgress >= .42) {
      this.hitPending = false;
      hitFrame = true;
    }
    if (this.swingProgress >= 1) {
      this.swinging = false;
      this.swingProgress = 0;
    }
    return { hitFrame };
  }
}

export function createSteelShelf(scene, woodMap = null, metalMap = null) {
  const group = new THREE.Group();
  group.position.set(SHELF_POS.x, SHELF_POS.y, SHELF_POS.z);

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x6b533e, map: woodMap, flatShading: true });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x9aa09e, map: metalMap, flatShading: true });

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, .04, .28), woodMat);
  group.add(board);
  for (const bx of [-.52, .52]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(.04, .16, .22), woodMat);
    bracket.position.set(bx, -.1, -.02);
    group.add(bracket);
  }

  const items = [];
  const cupGeo = new THREE.CylinderGeometry(.036, .03, .085, 6);
  const plateGeo = new THREE.CylinderGeometry(.11, .085, .016, 8);
  const cutleryGeo = new THREE.BoxGeometry(.02, .008, .15);

  // 4 copos de aço.
  for (let i = 0; i < 4; i++) {
    const mesh = new THREE.Mesh(cupGeo, steelMat);
    mesh.position.set(-.52 + i * .13, .062, .03);
    group.add(mesh);
    items.push({ kind: 'copo de aço', mesh, collected: false });
  }
  // 2 pratos de aço.
  for (let i = 0; i < 2; i++) {
    const mesh = new THREE.Mesh(plateGeo, steelMat);
    mesh.position.set(.12 + i * .22, .028, 0);
    group.add(mesh);
    items.push({ kind: 'prato de aço', mesh, collected: false });
  }
  // 2 talheres de aço.
  for (let i = 0; i < 2; i++) {
    const mesh = new THREE.Mesh(cutleryGeo, steelMat);
    mesh.position.set(.48 + i * .07, .026, .02);
    mesh.rotation.y = i === 0 ? .12 : -.1;
    group.add(mesh);
    items.push({ kind: 'talher de aço', mesh, collected: false });
  }

  scene.add(group);
  return { group, items };
}

export function nearestShelfItem(shelf, player) {
  if (!shelf || !player) return null;
  const dist = Math.hypot(player.x - SHELF_POS.x, player.z - SHELF_POS.z);
  if (dist > 1.85) return null;
  if (player.yaw !== undefined) {
    const cosP = Math.cos(player.pitch ?? 0);
    const vx = -Math.sin(player.yaw) * cosP;
    const vz = -Math.cos(player.yaw) * cosP;
    const dx = SHELF_POS.x - player.x;
    const dz = SHELF_POS.z - player.z;
    const len = Math.hypot(dx, dz) || 1;
    if ((vx * dx + vz * dz) / len < .6) return null;
  }
  return shelf.items.find((item) => !item.collected) ?? null;
}

export function collectShelfItem(item, inventory) {
  if (!item || item.collected) return false;
  item.collected = true;
  item.mesh.visible = false;
  item.mesh.userData.shotgunIgnore = true;
  inventory.steel = (inventory.steel ?? 0) + 1;
  return true;
}

export function createForgeStation(scene, metalMap = null, onNoise = () => {}, woodMap = null) {
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x4c453f, flatShading: true });
  const ironMat = new THREE.MeshLambertMaterial({ color: 0x383b3a, map: metalMap, flatShading: true });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x5c4735, map: woodMap, flatShading: true });
  const coalMat = new THREE.MeshBasicMaterial({ color: 0x24140d });

  // Área externa coberta (alpendre da ferraria) ao lado leste da casa.
  const shed = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, .08, 3.1), woodMat);
  deck.position.set(6.1, -.04, -.9);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.35, .08, 3.25), woodMat);
  roof.position.set(6.15, 2.55, -.9);
  roof.rotation.z = -.18;
  shed.add(deck, roof);
  const postColliders = [];
  for (const pz of [-2.3, .5]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.14, 2.45, .14), woodMat);
    post.position.set(7.1, 1.225, pz);
    shed.add(post);
    postColliders.push({ minX: 7.03, maxX: 7.17, minY: 0, maxY: 2.5, minZ: pz - .07, maxZ: pz + .07 });
  }
  scene.add(shed);

  // Forja de tijolos/pedra.
  const forgeGroup = new THREE.Group();
  forgeGroup.position.set(FORGE_POS.x, 0, FORGE_POS.z);
  const base = new THREE.Mesh(new THREE.BoxGeometry(.78, .85, .74), stoneMat);
  base.position.y = .425;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(.64, .52, .6), stoneMat);
  hood.position.set(0, 1.11, 0);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, 1.9, 6), ironMat);
  chimney.position.set(.12, 2.32, .12);
  const coals = new THREE.Mesh(new THREE.BoxGeometry(.36, .08, .34), coalMat);
  coals.position.set(-.12, .87, 0);
  const fireLight = new THREE.PointLight(0xff7626, 0, 3.4, 2);
  fireLight.position.set(-.2, 1.05, 0);
  forgeGroup.add(base, hood, chimney, coals, fireLight);
  scene.add(forgeGroup);

  // Bigorna ao lado da forja.
  const anvilGroup = new THREE.Group();
  anvilGroup.position.set(ANVIL_POS.x, 0, ANVIL_POS.z);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(.42, .56, .42), stoneMat);
  stand.position.y = .28;
  const anvilFoot = new THREE.Mesh(new THREE.BoxGeometry(.38, .08, .28), ironMat);
  anvilFoot.position.y = .6;
  const anvilWaist = new THREE.Mesh(new THREE.BoxGeometry(.24, .12, .18), ironMat);
  anvilWaist.position.y = .7;
  const anvilTop = new THREE.Mesh(new THREE.BoxGeometry(.46, .1, .22), ironMat);
  anvilTop.position.y = .81;
  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 5), ironMat);
  anvilHorn.rotation.z = Math.PI / 2;
  anvilHorn.position.set(-.31, .81, 0);
  anvilGroup.add(stand, anvilFoot, anvilWaist, anvilTop, anvilHorn);

  // Indicativos visuais: lingote aquecendo na forja, peça na bigorna e faíscas reutilizáveis.
  const hotMat = new THREE.MeshBasicMaterial({ color: 0xff7b29 });
  const ingotMesh = new THREE.Mesh(new THREE.BoxGeometry(.16, .045, .08), hotMat);
  ingotMesh.position.set(-.14, .92, 0);
  ingotMesh.visible = false;
  forgeGroup.add(ingotMesh);

  const workpieceMat = new THREE.MeshLambertMaterial({ color: 0xa66a3c, flatShading: true });
  const workpiece = new THREE.Mesh(new THREE.BoxGeometry(.18, .035, .07), workpieceMat);
  workpiece.position.set(0, .878, 0);
  workpiece.visible = false;
  anvilGroup.add(workpiece);

  const sparkGeo = new THREE.BoxGeometry(.02, .02, .02);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const sparks = Array.from({ length: 6 }, () => {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat);
    mesh.visible = false;
    mesh.userData.shotgunIgnore = true;
    anvilGroup.add(mesh);
    return { mesh, vx: 0, vy: 0, vz: 0, life: 0 };
  });

  scene.add(anvilGroup);

  const colliders = [
    { minX: FORGE_POS.x - .4, maxX: FORGE_POS.x + .4, minY: 0, maxY: 1.5, minZ: FORGE_POS.z - .38, maxZ: FORGE_POS.z + .38 },
    { minX: ANVIL_POS.x - .26, maxX: ANVIL_POS.x + .26, minY: 0, maxY: .9, minZ: ANVIL_POS.z - .24, maxZ: ANVIL_POS.z + .24 },
    ...postColliders,
  ];

  const state = {
    forgeGroup,
    anvilGroup,
    anvilTop,
    coals,
    fireLight,
    ingotMesh,
    workpiece,
    sparks,
    colliders,
    smelting: false,
    smeltProgress: 0,
    recipeIndex: 0,
    anvilHits: 0,
    nearForge(player) {
      return Math.hypot(player.x - FORGE_POS.x, player.z - FORGE_POS.z) <= 1.75;
    },
    nearAnvil(player) {
      return Math.hypot(player.x - ANVIL_POS.x, player.z - ANVIL_POS.z) <= 1.75;
    },
    currentRecipe() {
      return FORGE_RECIPES[this.recipeIndex];
    },
    nextRecipe() {
      this.recipeIndex = (this.recipeIndex + 1) % FORGE_RECIPES.length;
      this.anvilHits = 0;
      return this.currentRecipe();
    },
    smeltSteel(inventory) {
      if (this.smelting || (inventory.steel ?? 0) < 1 || (inventory.wood ?? 0) < 1) return false;
      inventory.steel--;
      inventory.wood--;
      this.smelting = true;
      this.smeltProgress = 0;
      onNoise(FORGE_POS, 'forge');
      return true;
    },
    hitAnvil(inventory, sound = () => {}) {
      const recipe = this.currentRecipe();
      if ((inventory.iron ?? 0) < recipe.iron) return false;
      this.anvilHits++;
      sound('metal');
      onNoise(ANVIL_POS, 'forge');
      for (const s of this.sparks) {
        s.mesh.visible = true;
        s.mesh.position.set((Math.random() - .5) * .08, .9, (Math.random() - .5) * .06);
        s.vx = (Math.random() - .5) * 1.8;
        s.vy = .9 + Math.random() * 1.3;
        s.vz = (Math.random() - .5) * 1.8;
        s.life = .32;
      }
      if (this.anvilHits >= recipe.hits) {
        inventory.iron -= recipe.iron;
        this.anvilHits = 0;
        if (recipe.id === 'nails') inventory.nails = (inventory.nails ?? 0) + 4;
        else if (recipe.id === 'knife') inventory.knife = true;
        else if (recipe.id === 'bearTrap') inventory.bearTraps = (inventory.bearTraps ?? 0) + 1;
        return 'forged';
      }
      return 'hit';
    },
    step(dt, inventory) {
      for (const s of this.sparks) {
        if (s.life <= 0) continue;
        s.life -= dt;
        s.vy -= 6.5 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        if (s.life <= 0 || s.mesh.position.y < .6) {
          s.life = 0;
          s.mesh.visible = false;
        }
      }

      const recipe = this.currentRecipe();
      const canForge = (inventory.iron ?? 0) >= recipe.iron;
      this.workpiece.visible = canForge || this.anvilHits > 0;
      if (this.workpiece.visible) {
        const progress = this.anvilHits / recipe.hits;
        this.workpiece.scale.set(1 + progress * .35, 1 - progress * .45, 1 - progress * .25);
        this.workpiece.material.color.setHex(this.anvilHits > 0 ? 0xff7e33 : 0x7a807d);
      }

      this.ingotMesh.visible = this.smelting;
      if (!this.smelting) {
        this.fireLight.intensity = 0;
        this.coals.material.color.setHex(0x24140d);
        return false;
      }
      this.smeltProgress = Math.min(1, this.smeltProgress + dt / 2.5);
      this.fireLight.intensity = 2.4 + Math.sin(this.smeltProgress * 28) * .4;
      this.coals.material.color.setHex(0xff6b22);
      if (this.smeltProgress >= 1) {
        this.smelting = false;
        this.smeltProgress = 0;
        this.ingotMesh.visible = false;
        this.fireLight.intensity = 0;
        this.coals.material.color.setHex(0x24140d);
        inventory.iron = (inventory.iron ?? 0) + 1;
        return true;
      }
      return false;
    },
  };

  return state;
}
