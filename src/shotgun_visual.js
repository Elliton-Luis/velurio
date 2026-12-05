import * as THREE from 'three';

// Modelo leve com canos articulados para a recarga basculante.
export function createShotgunModel(woodTexture, metalTexture) {
  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0xb2a18b, map: woodTexture, flatShading: true });
  const metal = new THREE.MeshLambertMaterial({ color: 0x929793, map: metalTexture, flatShading: true });
  const shellMat = new THREE.MeshLambertMaterial({ color: 0x9b3c2e, map: metalTexture, flatShading: true });
  const brass = new THREE.MeshLambertMaterial({ color: 0xc9a65e, map: metalTexture, flatShading: true });
  const addBox = (parent, w, h, d, mat, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  };
  addBox(group, .15, .12, .29, wood, 0, -.04, .25).rotation.x = -.12;
  addBox(group, .18, .13, .14, metal, 0, 0, .04);
  const barrels = new THREE.Group();
  barrels.position.set(0, .02, -.02);
  group.add(barrels);
  for (const x of [-.052, .052]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .62, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(x, 0, -.31);
    barrels.add(barrel);
    const bore = new THREE.Mesh(new THREE.RingGeometry(.027, .041, 8), new THREE.MeshBasicMaterial({ color: 0x1a1c1b, side: THREE.DoubleSide }));
    bore.position.set(x, 0, -.625);
    barrels.add(bore);
  }
  addBox(barrels, .17, .075, .22, wood, 0, -.07, -.24);
  const shells = [];
  for (const x of [-.052, .052]) {
    const shell = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .13, 8), shellMat);
    body.rotation.x = Math.PI / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .025, 8), brass);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = .055;
    shell.add(body, cap);
    shell.position.set(x, .025, .1);
    shell.visible = false;
    group.add(shell);
    shells.push(shell);
  }
  const pixels = new Uint8Array(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const dx = Math.abs(x - 15.5), dy = Math.abs(y - 15.5);
    const inside = (dx < 4 && dy < 15) || (dy < 4 && dx < 15) || dx + dy < 12;
    const i = (y * 32 + x) * 4;
    pixels[i] = 255; pixels[i + 1] = dx + dy < 7 ? 245 : 150; pixels[i + 2] = dx + dy < 7 ? 180 : 38;
    pixels[i + 3] = inside ? 255 : 0;
  }
  const flashTexture = new THREE.DataTexture(pixels, 32, 32, THREE.RGBAFormat);
  flashTexture.magFilter = THREE.NearestFilter;
  flashTexture.needsUpdate = true;
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTexture, transparent: true, depthTest: false, depthWrite: false, fog: false }));
  flash.scale.set(.45, .45, 1);
  flash.renderOrder = 100;
  flash.position.set(0, 0, -.66);
  flash.visible = false;
  barrels.add(flash);
  group.userData.barrels = barrels;
  group.userData.shells = shells;
  group.userData.flash = flash;
  return group;
}

export function updateShotgunModel(model, progress, reloading, recoil, aiming, reloadTargets = [0, 1]) {
  const open = reloading ? Math.min(1, progress / .22, (1 - progress) / .17) : 0;
  model.userData.barrels.rotation.x = -Math.max(0, open) * .6;
  model.userData.shells.forEach((shell, i) => {
    const order = reloadTargets.indexOf(i);
    const phase = order === 0 ? .32 : .54;
    const insert = Math.max(0, Math.min(1, (progress - phase) / .16));
    shell.visible = reloading && order >= 0 && progress >= phase && progress < phase + .16;
    shell.position.z = .19 - insert * .2;
    shell.position.y = .12 - insert * .095;
  });
  model.position.set(aiming ? .03 : .23, (aiming ? -.22 : -.27) - .1 * open, -.54 + recoil * .12);
  model.rotation.set(-.1 * open + recoil * .25, 0, -.26 * open);
}
