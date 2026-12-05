import * as THREE from 'three';

const TRANSITIONS = [10, 15, 20, 26, 32];
const TRANSITION_WIDTH = 4;
const FADE_OUT_START = 44;
const FADE_OUT_END = 52;

// Duas malhas usam padrões complementares, sem transparência ordenada por profundidade.
export function treeLodWeights(distance) {
  const weights = Array(6).fill(0);
  if (distance >= FADE_OUT_END) return weights;
  if (distance >= FADE_OUT_START) {
    weights[5] = 1 - (distance - FADE_OUT_START) / (FADE_OUT_END - FADE_OUT_START);
    return weights;
  }
  for (let i = 0; i < TRANSITIONS.length; i++) {
    const start = TRANSITIONS[i] - TRANSITION_WIDTH / 2;
    if (distance < start) { weights[i] = 1; return weights; }
    if (distance < start + TRANSITION_WIDTH) {
      const t = (distance - start) / TRANSITION_WIDTH;
      weights[i] = 1 - t;
      weights[i + 1] = t;
      return weights;
    }
  }
  weights[5] = 1;
  return weights;
}

function makeLodMaterial(color) {
  const material = new THREE.MeshLambertMaterial({ color, flatShading: true });
  const fade = { value: 1 };
  const inverse = { value: 0 };
  material.userData.lodFade = fade;
  material.userData.lodInverse = inverse;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.lodFade = fade;
    shader.uniforms.lodInverse = inverse;
    shader.fragmentShader = `uniform float lodFade;\nuniform float lodInverse;\n${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
      #include <clipping_planes_fragment>
      float pattern = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if ((lodInverse < 0.5 && pattern >= lodFade) || (lodInverse > 0.5 && pattern < 1.0 - lodFade)) discard;
    `);
  };
  material.customProgramCacheKey = () => 'tree_lod_dither_v1';
  return material;
}

export function updateExteriorLOD(exterior, cameraPosition) {
  const last = exterior.userData.lastLodCamera;
  if (last && last.distanceToSquared(cameraPosition) < .0001) return;
  if (last) last.copy(cameraPosition);
  else exterior.userData.lastLodCamera = cameraPosition.clone();
  for (const tree of exterior.userData.trees) {
    const weights = treeLodWeights(cameraPosition.distanceTo(tree.position));
    const firstVisible = weights.findIndex((weight) => weight > 0);
    for (let i = 0; i < tree.levels.length; i++) {
      const level = tree.levels[i].object;
      const weight = weights[i];
      level.visible = weight > 0;
      for (const material of level.userData.materials) {
        material.userData.lodFade.value = weight;
        material.userData.lodInverse.value = i === firstVisible && weight < 1 ? 1 : 0;
      }
    }
  }
}

// Terreno plano visível pelas janelas; o chão físico é compartilhado com a sala.
export function createExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'exterior';
  exterior.userData.colliders = [];
  exterior.userData.trees = [];
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshLambertMaterial({ color: 0x414b44, flatShading: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.11;
  exterior.add(ground);

  // Rua e poças de luz estáticas: sem uma luz dinâmica por poste.
  const road = new THREE.Mesh(new THREE.PlaneGeometry(150, 5),
    new THREE.MeshLambertMaterial({ color: 0x303633, flatShading: true }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -.1, 10);
  exterior.add(road);
  const poolData = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const distance = Math.hypot((x - 31.5) / 32, (y - 31.5) / 32);
    const i = (y * 64 + x) * 4;
    poolData[i] = 238; poolData[i + 1] = 177; poolData[i + 2] = 104;
    poolData[i + 3] = Math.round(Math.pow(Math.max(0, 1 - distance), 1.5) * 100);
  }
  const poolTexture = new THREE.DataTexture(poolData, 64, 64, THREE.RGBAFormat);
  poolTexture.needsUpdate = true;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTexture, transparent: true, depthWrite: false });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x383d3a, flatShading: true });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd58d });
  const postGeo = new THREE.CylinderGeometry(.07, .11, 4.3, 6);
  const armGeo = new THREE.BoxGeometry(.9, .1, .1);
  const lampGeo = new THREE.BoxGeometry(.35, .14, .3);
  const poolGeo = new THREE.PlaneGeometry(9, 9);
  exterior.userData.streetlights = [];
  for (const x of [-18, -7, 5, 16]) {
    const post = new THREE.Group();
    post.position.set(x, 0, 7.2);
    const pole = new THREE.Mesh(postGeo, postMat);
    pole.position.y = 2.15;
    const arm = new THREE.Mesh(armGeo, postMat);
    arm.position.set(.4, 4.25, 0);
    const lamp = new THREE.Mesh(lampGeo, bulbMat);
    lamp.position.set(.82, 4.17, 0);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(.82, -.085, 0);
    post.add(pole, arm, lamp, pool);
    exterior.add(post);
    exterior.userData.streetlights.push(post);
    exterior.userData.colliders.push({ minX: x - .11, maxX: x + .11, minY: 0, maxY: 4.3,
      minZ: 7.09, maxZ: 7.31 });
  }

  const trunkGeo = new THREE.CylinderGeometry(.16, .29, 3.4, 5);
  const branchesGeo = new THREE.CylinderGeometry(.06, .14, 1.5, 4);
  const crownGeo = new THREE.IcosahedronGeometry(1, 0);
  const makeTree = (level) => {
    const group = new THREE.Group();
    const bark = makeLodMaterial(0x373b35);
    const leaves = makeLodMaterial(0x344a40);
    group.userData.materials = [bark, leaves];
    const trunk = new THREE.Mesh(trunkGeo, bark);
    trunk.position.y = 1.7;
    group.add(trunk);
    const crowns = [[0, 3.8, 0, 1.35], [-.9, 3.25, .15, .95], [.85, 3.45, -.15, 1.05],
      [.25, 4.65, -.25, .65], [-1.25, 3.7, -.2, .5]];
    const count = [5, 4, 3, 3, 2, 1][level];
    for (const [x, y, z, size] of crowns.slice(0, count)) {
      const crown = new THREE.Mesh(crownGeo, leaves);
      crown.position.set(x, y, z);
      crown.scale.set(size, size * .85, size * .9);
      group.add(crown);
    }
    if (level < 2) for (const side of level === 0 ? [-1, 1] : [-1]) {
      const branch = new THREE.Mesh(branchesGeo, bark);
      branch.position.set(side * .47, 2.8, 0);
      branch.rotation.z = -side * .75;
      group.add(branch);
    }
    return group;
  };
  for (let i = 0; i < 36; i++) {
    const angle = i * 2.399963;
    const distance = 10 + (i % 7) * 3.3;
    const lod = new THREE.LOD();
    lod.name = `tree_${i}`;
    lod.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
    const scale = .85 + (i % 5) * .13;
    lod.scale.setScalar(scale);
    lod.autoUpdate = false;
    for (let level = 0; level < 6; level++) lod.addLevel(makeTree(level), level === 0 ? 0 : TRANSITIONS[level - 1]);
    exterior.userData.trees.push(lod);
    exterior.add(lod);
    const { x, z } = lod.position;
    exterior.userData.colliders.push({ minX: x - .29 * scale, maxX: x + .29 * scale,
      minY: 0, maxY: 3.4 * scale, minZ: z - .29 * scale, maxZ: z + .29 * scale });
    for (const [dx, y, dz, size] of [[0, 3.8, 0, 1.35], [-.9, 3.25, .15, .95], [.85, 3.45, -.15, 1.05]]) {
      exterior.userData.colliders.push({ minX: x + (dx - size) * scale, maxX: x + (dx + size) * scale,
        minY: (y - size * .85) * scale, maxY: (y + size * .85) * scale,
        minZ: z + (dz - size * .9) * scale, maxZ: z + (dz + size * .9) * scale });
    }
  }

  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xd7e1d5, fog: false }));
  moon.name = 'moon';
  moon.position.set(28, 15, -55);
  exterior.add(moon);
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const distance = Math.hypot((x - 31.5) / 32, (y - 31.5) / 32);
    const i = (y * 64 + x) * 4;
    pixels[i] = 164; pixels[i + 1] = 190; pixels[i + 2] = 208;
    pixels[i + 3] = Math.round(Math.pow(Math.max(0, 1 - distance), 2) * 85);
  }
  const glowTexture = new THREE.DataTexture(pixels, 64, 64, THREE.RGBAFormat);
  glowTexture.needsUpdate = true;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, transparent: true, depthWrite: false, fog: false }));
  glow.name = 'moon_glow';
  glow.position.copy(moon.position);
  glow.scale.set(13, 13, 1);
  exterior.add(glow);
  scene.add(exterior);
  return exterior;
}
