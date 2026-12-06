import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeForestTexture } from './textures.js';

export const WORLD_SIZE = 160;
const HALF = WORLD_SIZE / 2;
const GRID = 24;
const TRANSITIONS = [10, 15, 20, 26, 32];
const WIDTH = 4;

export function wrapCoordinate(value) {
  return ((value + HALF) % WORLD_SIZE + WORLD_SIZE) % WORLD_SIZE - HALF;
}

export function wrapPlayer(player) {
  const x = player.x < -HALF || player.x >= HALF ? wrapCoordinate(player.x) : player.x;
  const z = player.z < -HALF || player.z >= HALF ? wrapCoordinate(player.z) : player.z;
  const offset = { x: x - player.x, z: z - player.z };
  player.x = x; player.z = z;
  return offset;
}

export function nearestWrappedPosition(tree, player) {
  return { x: player.x + wrapCoordinate(tree.x - player.x), z: player.z + wrapCoordinate(tree.z - player.z) };
}

export function treeLodWeights(distance) {
  const weights = Array(6).fill(0);
  if (distance >= 52) return weights;
  if (distance >= 44) { weights[5] = 1 - (distance - 44) / 8; return weights; }
  for (let i = 0; i < TRANSITIONS.length; i++) {
    const start = TRANSITIONS[i] - WIDTH / 2;
    if (distance < start) { weights[i] = 1; return weights; }
    if (distance < start + WIDTH) {
      const t = (distance - start) / WIDTH;
      weights[i] = 1 - t; weights[i + 1] = t;
      return weights;
    }
  }
  weights[5] = 1;
  return weights;
}

function randomFor(x, z, salt) {
  let n = Math.imul(x + 37, 374761393) + Math.imul(z + 91, 668265263) + salt * 1447;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function createForestLayout() {
  const trees = [];
  const cell = WORLD_SIZE / GRID;
  for (let ix = 0; ix < GRID; ix++) for (let iz = 0; iz < GRID; iz++) {
    const x = -HALF + (ix + .5) * cell + (randomFor(ix, iz, 1) - .5) * 3;
    const z = -HALF + (iz + .5) * cell + (randomFor(ix, iz, 2) - .5) * 3;
    if ((Math.abs(x) < 9 && Math.abs(z) < 9) || Math.abs(z - 10) < 3.4) continue;
    const variant = randomFor(ix, iz, 3);
    trees.push({ x, z, type: variant < .72 ? 0 : variant < .9 ? 1 : 2,
      scale: .9 + randomFor(ix, iz, 4) * .6, yaw: randomFor(ix, iz, 5) * Math.PI * 2 });
    // Um segundo pinheiro reforça a floresta também perto da casa e da estrada.
    const extraX = wrapCoordinate(x + 2.3);
    const extraZ = wrapCoordinate(z + 2.4);
    if (!(Math.abs(extraX) < 9 && Math.abs(extraZ) < 9) && Math.abs(extraZ - 10) >= 3.4) trees.push({ x: extraX, z: extraZ, type: 1,
      scale: .9 + randomFor(ix, iz, 6) * .45, yaw: randomFor(ix, iz, 7) * Math.PI * 2 });
  }
  return trees;
}

function remapAtlasUv(geo, atlas = 'leaves') {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .01 + uv.getX(i) * .98, (atlas === 'bark' ? .01 : .51) + uv.getY(i) * .48);
  }
  return geo;
}

function buildTreeGeometry(type, level) {
  const parts = [];
  const part = (geometry, color, x, y, z, scaleX = 1, scaleY = 1, scaleZ = 1, atlas = 'leaves') => {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    geo.scale(scaleX, scaleY, scaleZ);
    geo.translate(x, y, z);
    remapAtlasUv(geo, atlas);
    const c = new THREE.Color(color);
    const colors = new Float32Array(geo.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geo);
  };
  part(new THREE.CylinderGeometry(.14, .28, 4.2, level < 3 ? 6 : 4), 0x262823, 0, 2.1, 0, 1, 1, 1, 'bark');
  if (type < 2) {
    const layers = [4, 4, 3, 3, 2, 1][level];
    const baseColor = new THREE.Color(type === 0 ? 0x22332a : 0x2c3b30);
    for (let i = 0; i < layers; i++) {
      const tier = layers === 1 ? 1.5 : i * 3 / (layers - 1);
      const y = 3 + tier * .72, radius = 1.5 - tier * .22;
      const height = layers === 1 ? 4.56 : 2.4 + (4 - layers) * .35;
      const shade = baseColor.clone().multiplyScalar(.78 + .22 * (i / Math.max(1, layers - 1)));
      part(new THREE.ConeGeometry(radius, height, level < 3 ? 7 : 5), shade, 0, y, 0);
    }
  } else {
    const crowns = [[0, 4.1, 0, 1.4, .95], [-.85, 3.6, .15, .9, .8], [.8, 3.8, -.1, .95, .84], [.2, 4.8, -.2, .7, 1]];
    const baseColor = new THREE.Color(0x2b382d);
    for (const [x, y, z, radius, depth] of crowns.slice(0, [4, 4, 3, 3, 2, 1][level])) {
      part(new THREE.IcosahedronGeometry(radius, 0), baseColor.clone().multiplyScalar(depth), x, y, z, 1, .85, .9);
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

function createForestMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, map: makeForestTexture() });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `attribute float lodWeight;\nattribute float lodInverse;\nvarying float vLodWeight;\nvarying float vLodInverse;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLodWeight = lodWeight;\nvLodInverse = lodInverse;');
    shader.fragmentShader = `varying float vLodWeight;\nvarying float vLodInverse;\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
      #include <clipping_planes_fragment>
      float pattern = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if ((vLodInverse < 0.5 && pattern >= vLodWeight) || (vLodInverse > 0.5 && pattern < 1.0 - vLodWeight)) discard;
    `);
  };
  material.customProgramCacheKey = () => 'forest_lod_instanced_v1';
  return material;
}

export function createForest(parent) {
  const trees = createForestLayout();
  const material = createForestMaterial();
  const batches = Array.from({ length: 3 }, (_, type) => Array.from({ length: 6 }, (_, level) => {
    const geometry = buildTreeGeometry(type, level);
    geometry.setAttribute('lodWeight', new THREE.InstancedBufferAttribute(new Float32Array(trees.length), 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('lodInverse', new THREE.InstancedBufferAttribute(new Float32Array(trees.length), 1).setUsage(THREE.DynamicDrawUsage));
    const mesh = new THREE.InstancedMesh(geometry, material, trees.length);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    parent.add(mesh);
    return mesh;
  }));
  const fallenGroup = new THREE.Group();
  fallenGroup.name = 'fallen_trees';
  parent.add(fallenGroup);
  return { trees, batches, fallenGroup, fallenTrees: [], last: null, colliders: [], texture: material.map, parent };
}

const CHOP_DEPTHS = [0, .20, .35, .50, .65, .80, .94];
const CHOP_HALF_HEIGHTS = [0, .10, .13, .16, .19, .22, .25];
const carvedTrunkCache = new Map();

function buildCarvedTrunkGeometry(frontStage = 6, backStage = 0) {
  const raw = new THREE.CylinderGeometry(.14, .28, 4.05, 8, 20).toNonIndexed();
  remapAtlasUv(raw, 'bark');
  const rawPos = raw.getAttribute('position');
  const rawUv = raw.getAttribute('uv');
  const cutLocalY = -.95;
  const frontDepth = CHOP_DEPTHS[frontStage] ?? 0;
  const frontHalfH = CHOP_HALF_HEIGHTS[frontStage] ?? 0;
  const backDepth = CHOP_DEPTHS[backStage] ?? 0;
  const backHalfH = CHOP_HALF_HEIGHTS[backStage] ?? 0;

  const barkPos = [];
  const barkUv = [];
  const woodPos = [];
  const woodUv = [];

  for (let i = 0; i < rawPos.count; i += 3) {
    let displaced = false;
    const tri = [];
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const x = rawPos.getX(idx);
      const y = rawPos.getY(idx);
      let z = rawPos.getZ(idx);
      const dy = Math.abs(y - cutLocalY);
      if (z > .02 && frontStage > 0 && dy < frontHalfH) {
        const t = 1 - dy / frontHalfH;
        if (t > .02) {
          z *= 1 - frontDepth * t;
          displaced = true;
        }
      } else if (z < -.02 && backStage > 0 && dy < backHalfH) {
        const t = 1 - dy / backHalfH;
        if (t > .02) {
          z *= 1 - backDepth * t;
          displaced = true;
        }
      }
      tri.push([x, y, z, rawUv.getX(idx), rawUv.getY(idx)]);
    }
    const targetPos = displaced ? woodPos : barkPos;
    const targetUv = displaced ? woodUv : barkUv;
    for (const [x, y, z, u, v] of tri) {
      targetPos.push(x, y, z);
      targetUv.push(u, v);
    }
  }
  raw.dispose();

  const geo = new THREE.BufferGeometry();
  const barkCount = barkPos.length / 3;
  const woodCount = woodPos.length / 3;
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...barkPos, ...woodPos], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([...barkUv, ...woodUv], 2));
  geo.addGroup(0, barkCount, 0);
  geo.addGroup(barkCount, woodCount, 1);
  geo.computeVertexNormals();
  return geo;
}

function getCarvedTrunkGeometry(frontStage = 6, backStage = 0) {
  const f = THREE.MathUtils.clamp(frontStage, 0, 6);
  const b = THREE.MathUtils.clamp(backStage, 0, 6);
  const key = `${f}:${b}`;
  let geo = carvedTrunkCache.get(key);
  if (!geo) {
    geo = buildCarvedTrunkGeometry(f, b);
    carvedTrunkCache.set(key, geo);
  }
  return geo;
}

function buildFallenTreeMesh(tree, forestTexture = null, showHole = true) {
  const group = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.y = .15;
  group.add(pivot);

  const barkMat = new THREE.MeshLambertMaterial({ color: 0x262823, map: forestTexture, flatShading: true });
  const leafColor = tree.type === 0 ? 0x22332a : tree.type === 1 ? 0x2c3b30 : 0x2b382d;
  const leafMat = new THREE.MeshLambertMaterial({ color: leafColor, map: forestTexture, flatShading: true });
  const innerWoodMat = new THREE.MeshLambertMaterial({ color: 0xd6b482, flatShading: true });

  // Tronco principal com entalhe em V progressivo de madeira clara exposta esculpido na geometria.
  const frontStage = tree.chop ? Math.min(6, Math.round(tree.chop.sideA / 11)) : (showHole ? 6 : 1);
  const backStage = tree.chop ? Math.min(6, Math.round(tree.chop.sideB / 11)) : 0;
  const trunkGeo = getCarvedTrunkGeometry(frontStage, backStage);
  const trunk = new THREE.Mesh(trunkGeo, [barkMat, innerWoodMat]);
  trunk.position.y = 1.95;
  trunk.userData.attachImpact = true;
  pivot.add(trunk);

  if (tree.type < 2) {
    for (let i = 0; i < 3; i++) {
      const tier = i * 1.5;
      const cone = new THREE.Mesh(remapAtlasUv(new THREE.ConeGeometry(1.5 - tier * .22, 2.75, 6), 'leaves'), leafMat);
      cone.position.y = 2.85 + tier * .72;
      cone.userData.attachImpact = true;
      pivot.add(cone);
    }
  } else {
    for (const [x, y, z, radius] of [[0, 3.95, 0, 1.4], [-.85, 3.45, .15, .9], [.8, 3.65, -.1, .95]]) {
      const crown = new THREE.Mesh(remapAtlasUv(new THREE.IcosahedronGeometry(radius, 0), 'leaves'), leafMat);
      crown.position.set(x, y, z);
      crown.scale.set(1, .85, .9);
      crown.userData.attachImpact = true;
      pivot.add(crown);
    }
  }

  // Toco curto na base com miolo de madeira exposta no topo.
  const stump = new THREE.Mesh(remapAtlasUv(new THREE.CylinderGeometry(.25, .29, .24, 6), 'bark'), barkMat);
  stump.position.y = .12;
  stump.userData.attachImpact = true;
  const stumpTop = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .015, 6), innerWoodMat);
  stumpTop.position.y = .122;
  stump.add(stumpTop);
  group.add(stump);
  group.userData.stump = stump;

  // Orienta o pivô na direção da queda.
  pivot.rotation.y = tree.fallAngle ?? 0;
  const fallArm = new THREE.Group();
  while (pivot.children.length) fallArm.add(pivot.children[0]);
  pivot.add(fallArm);

  group.scale.setScalar(tree.scale);
  group.userData.fallArm = fallArm;
  group.userData.trunk = trunk;
  group.userData.tree = tree;
  return group;
}

export function fellTree(forest, tree, holeY = 1.4, fallAngle = 0) {
  if (tree.fallen) return false;
  if (tree.choppedMesh) {
    forest.fallenGroup.remove(tree.choppedMesh);
    tree.choppedMesh = null;
    tree.chopped = false;
  }
  tree.fallen = true;
  forest.parent.getObjectByName('tree_monster')?.userData.hear?.(tree);
  tree.holeY = holeY;
  tree.fallAngle = fallAngle;
  tree.fallProgress = 0;
  const mesh = buildFallenTreeMesh(tree, forest.texture);
  tree.fallenMesh = mesh;
  tree.woodHits = 0;
  tree.woodAvailable = 0;
  const fallArm = mesh.userData.fallArm;
  const trunk = fallArm.children[0];
  trunk.name = 'fallen_tree_trunk';
  const cutFallenTree = () => {
    if (tree.fallProgress < 1 || tree.woodHits) return;
    tree.woodHits = 1;
    tree.woodAvailable = 4;
    for (const part of fallArm.children) part.visible = false;
    tree.woodPieces = [];
    const logGeometry = remapAtlasUv(new THREE.CylinderGeometry(.19, .23, 1.05, 6), 'bark');
    const endGeometry = new THREE.CylinderGeometry(.18, .18, .016, 6);
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(logGeometry, trunk.material[0]);
      log.position.set((i - 1) * .11, .61 + i * 1.14, (i % 2) * .08);
      log.rotation.z = (i - 1) * .035;
      log.userData.shotgunIgnore = true;
      const end = new THREE.Mesh(endGeometry, trunk.material[1]);
      end.position.y = .53;
      end.userData.shotgunIgnore = true;
      log.add(end);
      fallArm.add(log);
      tree.woodPieces.push(log);
    }
    forest.onHit?.('wood');
    forest.parent.getObjectByName('tree_monster')?.userData.hear?.(tree);
  };
  for (const part of fallArm.children) {
    part.userData.onAxeHit = cutFallenTree;
    part.userData.skipAxeMark = true;
  }
  const stump = mesh.userData.stump;
  if (stump) {
    const breakStump = () => {
      if (stump.userData.destroyed) return;
      stump.userData.destroyed = true;
      stump.visible = false;
      stump.traverse((c) => { c.userData.shotgunIgnore = true; });
      forest.onHit?.('wood');
      forest.onStump?.(tree);
    };
    stump.userData.onAxeHit = breakStump;
    stump.userData.skipAxeMark = true;
    for (const c of stump.children) {
      c.userData.onAxeHit = breakStump;
      c.userData.skipAxeMark = true;
    }
  }
  forest.fallenGroup.add(mesh);
  forest.fallenTrees.push(tree);
  if (forest.last) updateForest(forest, forest.last, true);
  return true;
}

function buildStandingChoppedTree(forest, tree, holeY, primaryDir, onHit) {
  const mesh = buildFallenTreeMesh(tree, forest.texture, false);
  // Orienta o entalhe em V na direção exata do golpe, sem caixas salientes.
  const angle = Math.atan2(primaryDir.x, primaryDir.z);
  mesh.userData.fallArm.parent.rotation.y = angle;
  mesh.userData.fallArm.children.forEach((child) => {
    if (child.isMesh) {
      child.userData.onAxeHit = (hit, dir) => chopTree(forest, tree, hit, dir, onHit);
      child.userData.onKnifeHit = (hit, dir) => scrapeTreeWax(forest, tree, hit, dir, onHit, forest.onWax);
      child.userData.onShot = (_hit, pellet) => {
        if (tree.fallen) return;
        const fallAngle = pellet ? Math.atan2(pellet.x, pellet.z) : 0;
        fellTree(forest, tree, holeY, fallAngle);
        onHit('wood');
      };
    }
  });
  const pos = nearestWrappedPosition(tree, forest.last || new THREE.Vector3());
  mesh.position.set(pos.x, 0, pos.z);
  forest.fallenGroup.add(mesh);
  return mesh;
}

function snapAngle90(angle) {
  const step = Math.PI / 2;
  return Math.round(angle / step) * step;
}

export function chopTree(forest, tree, hit, direction, onHit = () => {}) {
  if (!tree || tree.fallen) return false;
  const hitDir = direction
    ? new THREE.Vector3(-direction.x, 0, -direction.z)
    : new THREE.Vector3(0, 0, 1);
  if (hitDir.lengthSq() < 1e-6) hitDir.set(0, 0, 1);
  hitDir.normalize();

  const holeY = THREE.MathUtils.clamp((hit?.point?.y ?? 1.2) / tree.scale, .35, 3.2);
  if (!tree.chop) {
    tree.chop = { holeY, primaryDir: hitDir.clone(), sideA: 0, sideB: 0, hits: 0, variant: 1 };
    tree.chopped = true;
    tree.choppedMesh = buildStandingChoppedTree(forest, tree, holeY, tree.chop.primaryDir, onHit);
    if (forest.last) updateForest(forest, forest.last, true);
  }

  const dot = hitDir.dot(tree.chop.primaryDir);
  if (dot >= 0) tree.chop.sideA = Math.min(100, tree.chop.sideA + 11);
  else tree.chop.sideB = Math.min(100, tree.chop.sideB + 11);
  tree.chop.hits = (tree.chop.hits ?? 0) + 1;
  tree.chop.stage = Math.min(6, tree.chop.hits);
  tree.chop.variant = tree.chop.stage;
  if (tree.choppedMesh?.userData.trunk) {
    const frontStage = Math.min(6, Math.round(tree.chop.sideA / 11));
    const backStage = Math.min(6, Math.round(tree.chop.sideB / 11));
    tree.choppedMesh.userData.trunk.geometry = getCarvedTrunkGeometry(frontStage, backStage);
  }

  onHit('wood');

  const { sideA, sideB, primaryDir } = tree.chop;
  // Se cortou dos dois lados (>70 combinado), cai para trás; se um lado > 70, cai para o lado oposto (em passos de 90°).
  if (sideA > 0 && sideB > 0 && sideA + sideB > 70) {
    const fallAngle = snapAngle90(Math.atan2(-primaryDir.x, -primaryDir.z));
    tree.chop.variant = 2 + (((Math.round(fallAngle / (Math.PI / 2)) % 4) + 4) % 4);
    fellTree(forest, tree, tree.chop.holeY, fallAngle);
    return true;
  }
  if (sideA > 70 || sideB > 70) {
    const cutDir = sideA > 70 ? primaryDir : primaryDir.clone().negate();
    const fallAngle = snapAngle90(Math.atan2(-cutDir.x, -cutDir.z));
    tree.chop.variant = 2 + (((Math.round(fallAngle / (Math.PI / 2)) % 4) + 4) % 4);
    fellTree(forest, tree, tree.chop.holeY, fallAngle);
    return true;
  }
  return false;
}

export function scrapeTreeWax(forest, tree, _hit, _direction, onHit = () => {}, onWax = () => {}) {
  if (!tree || tree.fallen) return false;
  if (tree.wax === undefined) tree.wax = 3;
  onHit('wood');
  if (tree.wax <= 0) return false;
  tree.wax--;
  onWax(tree);
  return true;
}

export function makeBreakableForest(forest, onHit = () => {}, onWax = () => {}, onStump = () => {}) {
  forest.onHit = onHit;
  forest.onWax = onWax;
  forest.onStump = onStump;
  for (const batch of forest.batches.flat()) {
    batch.userData.skipDefaultImpact = true;
    batch.userData.onShot = (hit, pellet) => {
      const treeIndex = batch.userData.treeIndices?.[hit.instanceId];
      const tree = forest.trees[treeIndex];
      if (!tree || tree.fallen) return;
      const holeY = THREE.MathUtils.clamp(hit.point.y / tree.scale, .35, 3.6);
      const fallAngle = pellet ? Math.atan2(pellet.x, pellet.z) : 0;
      fellTree(forest, tree, holeY, fallAngle);
      onHit('wood');
    };
    batch.userData.onAxeHit = (hit, direction) => {
      const treeIndex = batch.userData.treeIndices?.[hit.instanceId];
      const tree = forest.trees[treeIndex];
      chopTree(forest, tree, hit, direction, onHit);
    };
    batch.userData.onKnifeHit = (hit, direction) => {
      const treeIndex = batch.userData.treeIndices?.[hit.instanceId];
      const tree = forest.trees[treeIndex];
      scrapeTreeWax(forest, tree, hit, direction, onHit, onWax);
    };
  }
}

export function stepFallenTrees(forest, dt) {
  for (const tree of forest.fallenTrees) {
    if (tree.fallProgress >= 1) continue;
    tree.fallProgress = Math.min(1, tree.fallProgress + dt * 1.35);
    const eased = tree.fallProgress * tree.fallProgress;
    if (tree.fallenMesh?.userData.fallArm) {
      tree.fallenMesh.userData.fallArm.rotation.x = eased * (Math.PI / 2 - .08);
    }
  }
}

const object = new THREE.Object3D();
export function updateForest(forest, cameraPosition, force = false) {
  if (!force && forest.last && forest.last.distanceToSquared(cameraPosition) < .0025) return;
  if (forest.last) forest.last.copy(cameraPosition); else forest.last = cameraPosition.clone();
  for (const batch of forest.batches.flat()) {
    batch.count = 0;
    batch.userData.treeIndices = [];
  }
  const colliders = [];
  for (let t = 0; t < forest.trees.length; t++) {
    const tree = forest.trees[t];
    const position = nearestWrappedPosition(tree, cameraPosition);
    const dx = position.x - cameraPosition.x, dz = position.z - cameraPosition.z;
    const horizontal = Math.hypot(dx, dz);
    if (tree.fallen) {
      if (tree.fallenMesh) {
        tree.fallenMesh.position.set(position.x, 0, position.z);
        tree.fallenMesh.visible = horizontal < 52;
        if (horizontal < 10 && !tree.fallenMesh.userData.stump?.userData.destroyed) {
          const r = .29 * tree.scale;
          colliders.push({ minX: position.x - r, maxX: position.x + r, minY: 0, maxY: .35 * tree.scale,
            minZ: position.z - r, maxZ: position.z + r });
        }
      }
      continue;
    }
    if (tree.chopped && tree.choppedMesh) {
      tree.choppedMesh.position.set(position.x, 0, position.z);
      tree.choppedMesh.visible = horizontal < 52;
    }
    if (horizontal < 10) {
      const r = .29 * tree.scale;
      colliders.push({ minX: position.x - r, maxX: position.x + r, minY: 0, maxY: 6.4 * tree.scale,
        minZ: position.z - r, maxZ: position.z + r });
      const crown = 1.3 * tree.scale;
      colliders.push({ minX: position.x - crown, maxX: position.x + crown, minY: 2.1 * tree.scale,
        maxY: 6.4 * tree.scale, minZ: position.z - crown, maxZ: position.z + crown });
    }
    if (tree.chopped || horizontal >= 52) continue;
    const weights = treeLodWeights(Math.hypot(horizontal, cameraPosition.y - 2.2 * tree.scale));
    const first = weights.findIndex((value) => value > 0);
    object.position.set(position.x, 0, position.z);
    object.rotation.set(0, tree.yaw, 0);
    object.scale.setScalar(tree.scale);
    object.updateMatrix();
    for (let level = 0; level < weights.length; level++) {
      if (!weights[level]) continue;
      const batch = forest.batches[tree.type][level];
      const index = batch.count++;
      batch.setMatrixAt(index, object.matrix);
      batch.userData.treeIndices[index] = t;
      batch.geometry.getAttribute('lodWeight').setX(index, weights[level]);
      batch.geometry.getAttribute('lodInverse').setX(index, level === first && weights[level] < 1 ? 1 : 0);
    }
  }
  forest.colliders.splice(0, forest.colliders.length, ...colliders);
  for (const batch of forest.batches.flat()) {
    batch.instanceMatrix.needsUpdate = true;
    batch.geometry.getAttribute('lodWeight').needsUpdate = true;
    batch.geometry.getAttribute('lodInverse').needsUpdate = true;
  }
}
