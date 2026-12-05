import * as THREE from 'three';

// Cenário visível pelas janelas; é apenas visual, sem alterar a colisão da sala.
export function createExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'exterior';
  const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const grass = mat(0x657459);
  const road = mat(0x555853);
  const stripe = mat(0xb8ac82);
  const trunk = mat(0x554639);
  const foliage = [mat(0x405b46), mat(0x526b4d), mat(0x6b7954)];
  const walls = [mat(0x958b77), mat(0x8b8d7c), mat(0xa4937b)];
  const roofs = [mat(0x675950), mat(0x545d59)];
  const windowMat = new THREE.MeshBasicMaterial({ color: 0x667c80 });
  const box = (x, y, z, w, h, d, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    exterior.add(mesh);
  };

  // A rua passa em frente à casa; o terreno também se estende à esquerda.
  box(0, -0.32, 0, 160, 0.4, 160, grass);
  box(0, -0.09, -11, 150, 0.08, 5, road);
  for (let x = -68; x <= 68; x += 8) box(x, -0.035, -11, 3.5, 0.02, 0.09, stripe);
  box(-13, -0.09, 10, 4, 0.08, 36, road);

  function house(x, z, scale, index) {
    const w = 5.5 * scale, d = 4.8 * scale, h = 3.2 * scale;
    box(x, h / 2, z, w, h, d, walls[index % walls.length]);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 1.9 * scale, 4), roofs[index % roofs.length]);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, h + .95 * scale, z);
    exterior.add(roof);
    for (const dx of [-1.45, 1.45]) box(x + dx * scale, 1.9 * scale, z + d / 2 + .015, 1.1 * scale, 1.1 * scale, .035, windowMat);
    box(x, .9 * scale, z + d / 2 + .03, .85 * scale, 1.8 * scale, .05, trunk);
  }
  house(4, -21, 1.2, 0);
  house(-9, -23, 1, 1);
  house(19, -25, 1.35, 2);
  house(-25, -18, 1.15, 2);
  house(-27, 1.2, 1, 0);
  house(-34, 16, 1.1, 1);

  function tree(x, z, scale, index) {
    box(x, 1.25 * scale, z, .5 * scale, 2.5 * scale, .5 * scale, trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(2 * scale, 4.3 * scale, 5), foliage[index % foliage.length]);
    crown.position.set(x, 3.8 * scale, z);
    crown.rotation.y = index * .4;
    exterior.add(crown);
  }
  [[-8, -16, 1], [12, -17, .9], [28, -19, 1.15], [-20, -14, 1.1],
    [-18, 4, .9], [-20, 17, 1.3], [-36, -6, 1.2], [-38, 25, 1.1],
    [35, -30, 1.6], [-35, -35, 1.5], [5, -36, 1.3]].forEach(([x, z, scale], i) => tree(x, z, scale, i));

  // Montanhas discretas criam profundidade no horizonte.
  for (const [x, z, radius, height] of [[-30, -62, 25, 18], [7, -70, 32, 23], [43, -65, 25, 19], [-70, 0, 28, 20]]) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 5), mat(0x65736b));
    hill.position.set(x, height / 2 - .2, z);
    hill.rotation.y = .4;
    exterior.add(hill);
  }
  scene.add(exterior);
  return exterior;
}
