import * as THREE from 'three';

// Terreno plano visível pelas janelas; o chão físico é compartilhado com a sala.
export function createExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'exterior';
  exterior.userData.colliders = [];
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshLambertMaterial({ color: 0x414b44, flatShading: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.11;
  exterior.add(ground);

  const bark = new THREE.MeshLambertMaterial({ color: 0x373b35, flatShading: true });
  const leaves = new THREE.MeshLambertMaterial({ color: 0x344a40, flatShading: true });
  const trunkGeo = new THREE.CylinderGeometry(.16, .29, 3.4, 5);
  const branchesGeo = new THREE.CylinderGeometry(.06, .14, 1.5, 4);
  const crownGeo = new THREE.IcosahedronGeometry(1, 0);
  const makeTree = (detailed) => {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(trunkGeo, bark);
    trunk.position.y = 1.7;
    group.add(trunk);
    const crowns = detailed ? [[0, 3.8, 0, 1.35], [-.9, 3.25, .15, .95], [.85, 3.45, -.15, 1.05]] : [[0, 3.6, 0, 1.5]];
    for (const [x, y, z, size] of crowns) {
      const crown = new THREE.Mesh(crownGeo, leaves);
      crown.position.set(x, y, z);
      crown.scale.set(size, size * .85, size * .9);
      group.add(crown);
    }
    if (detailed) for (const side of [-1, 1]) {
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
    lod.addLevel(makeTree(true), 0);
    lod.addLevel(makeTree(false), 16, .1);
    lod.addLevel(new THREE.Group(), 38, .1);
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
