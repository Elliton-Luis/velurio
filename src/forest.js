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
    // Um segundo pinheiro por célula nas bordas reforça a cobertura da transição.
    if (Math.abs(x) > 53 || Math.abs(z) > 53) {
      const extraX = wrapCoordinate(x + 2.3);
      const extraZ = wrapCoordinate(z + 2.4);
      if (Math.abs(extraZ - 10) >= 3.4) trees.push({ x: extraX, z: extraZ, type: 1,
        scale: .9 + randomFor(ix, iz, 6) * .45, yaw: randomFor(ix, iz, 7) * Math.PI * 2 });
    }
  }
  return trees;
}

function buildTreeGeometry(type, level) {
  const parts = [];
  const part = (geometry, color, x, y, z, scaleX = 1, scaleY = 1, scaleZ = 1, atlas = 'leaves') => {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    geometry.dispose();
    geo.scale(scaleX, scaleY, scaleZ);
    geo.translate(x, y, z);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, .01 + uv.getX(i) * .98, (atlas === 'bark' ? .01 : .51) + uv.getY(i) * .48);
    }
    const c = new THREE.Color(color);
    const colors = new Float32Array(geo.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geo);
  };
  part(new THREE.CylinderGeometry(.14, .28, 4.2, level < 3 ? 6 : 4), 0x373b35, 0, 2.1, 0, 1, 1, 1, 'bark');
  if (type < 2) {
    const layers = [4, 4, 3, 3, 2, 1][level];
    for (let i = 0; i < layers; i++) {
      const tier = layers === 1 ? 1.5 : i * 3 / (layers - 1);
      const y = 3 + tier * .72, radius = 1.5 - tier * .22;
      const height = layers === 1 ? 4.56 : 2.4 + (4 - layers) * .35;
      part(new THREE.ConeGeometry(radius, height, level < 3 ? 7 : 5), type === 0 ? 0x354b3f : 0x455749, 0, y, 0);
    }
  } else {
    const crowns = [[0, 4.1, 0, 1.4], [-.85, 3.6, .15, .9], [.8, 3.8, -.1, .95], [.2, 4.8, -.2, .7]];
    for (const [x, y, z, radius] of crowns.slice(0, [4, 4, 3, 3, 2, 1][level])) {
      part(new THREE.IcosahedronGeometry(radius, 0), 0x455447, x, y, z, 1, .85, .9);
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
  return { trees, batches, last: null, colliders: [] };
}

const object = new THREE.Object3D();
export function updateForest(forest, cameraPosition, force = false) {
  if (!force && forest.last && forest.last.distanceToSquared(cameraPosition) < .0025) return;
  if (forest.last) forest.last.copy(cameraPosition); else forest.last = cameraPosition.clone();
  for (const batch of forest.batches.flat()) batch.count = 0;
  const colliders = [];
  for (const tree of forest.trees) {
    const position = nearestWrappedPosition(tree, cameraPosition);
    const dx = position.x - cameraPosition.x, dz = position.z - cameraPosition.z;
    const horizontal = Math.hypot(dx, dz);
    if (horizontal < 5) {
      const r = .29 * tree.scale;
      colliders.push({ minX: position.x - r, maxX: position.x + r, minY: 0, maxY: 6.4 * tree.scale,
        minZ: position.z - r, maxZ: position.z + r });
      const crown = 1.3 * tree.scale;
      colliders.push({ minX: position.x - crown, maxX: position.x + crown, minY: 2.1 * tree.scale,
        maxY: 6.4 * tree.scale, minZ: position.z - crown, maxZ: position.z + crown });
    }
    if (horizontal >= 52) continue;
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
