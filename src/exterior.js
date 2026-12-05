import * as THREE from 'three';

// Terreno plano visível pelas janelas; o chão físico é compartilhado com a sala.
export function createExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'exterior';
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.MeshLambertMaterial({ color: 0x414b44, flatShading: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.11;
  exterior.add(ground);
  scene.add(exterior);
  return exterior;
}
