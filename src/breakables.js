import * as THREE from 'three';

export function makeBreakableGlass(mesh, scene, colliders, onBreak = () => {}) {
  const state = { broken: false };
  mesh.userData.onShot = () => {
    if (state.broken) return;
    state.broken = true;
    mesh.userData.shotgunIgnore = true;
    scene.remove(mesh);
    const index = colliders.indexOf(mesh.userData.collider);
    if (index >= 0) colliders.splice(index, 1);
    // Pequenos cacos permanecem nos cantos da moldura.
    const { width, height, depth } = mesh.geometry.parameters;
    const mat = new THREE.MeshLambertMaterial({ color: 0x839ea1, transparent: true, opacity: .55, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const shard = new THREE.Mesh(new THREE.BoxGeometry(width > depth ? .12 : .025, .08 + i * .015, width > depth ? .025 : .12), mat);
      shard.position.copy(mesh.position);
      if (width > depth) shard.position.x += (i < 3 ? -1 : 1) * (width / 2 - .09);
      else shard.position.z += (i < 3 ? -1 : 1) * (depth / 2 - .09);
      shard.position.y -= height / 2 - .05 - (i % 3) * .06;
      shard.rotation.z = (i % 2 ? -1 : 1) * .25;
      shard.userData.shotgunIgnore = true;
      scene.add(shard);
    }
    onBreak('glass');
  };
  return state;
}

export function makeBreakableTv(parts, screen, onBreak = () => {}) {
  const state = { broken: false };
  const crack = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xc6d2c8 }));
  crack.geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, .021, -.36, .25, .021, 0, 0, .021, .37, .22, .021,
    0, 0, .021, -.31, -.22, .021, 0, 0, .021, .31, -.27, .021,
    -.19, .13, .021, -.34, .05, .021, .2, -.17, .021, .4, -.1, .021,
  ], 3));
  crack.visible = false;
  crack.userData.shotgunIgnore = true;
  screen.add(crack);
  for (const part of parts) part.userData.onShot = () => {
    if (state.broken) return;
    state.broken = true;
    screen.material = screen.material.clone();
    screen.material.color.set(0x626865);
    crack.visible = true;
    onBreak('glass');
  };
  return state;
}
