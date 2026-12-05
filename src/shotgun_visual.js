import * as THREE from 'three';

// Modelo leve e facetado de escopeta de dois canos com culatra aberta e dois buracos de câmara.
export function createShotgunModel(woodTexture, metalTexture) {
  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0xb2a18b, map: woodTexture, flatShading: true });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x8c7a65, map: woodTexture, flatShading: true });
  const metal = new THREE.MeshLambertMaterial({ color: 0x929793, map: metalTexture, flatShading: true });
  const darkMetal = new THREE.MeshLambertMaterial({ color: 0x525754, map: metalTexture, flatShading: true });
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x141615, side: THREE.DoubleSide });
  const shellMat = new THREE.MeshLambertMaterial({ color: 0x9b3c2e, map: metalTexture, flatShading: true });
  const brass = new THREE.MeshLambertMaterial({ color: 0xc9a65e, map: metalTexture, flatShading: true });

  const addBox = (parent, w, h, d, mat, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // Coronha esculpida em blocos leves: chapa de soleira, corpo, pescoço e punho.
  const butt = addBox(group, .11, .145, .24, wood, 0, -.055, .29);
  butt.rotation.x = -.1;
  addBox(group, .112, .148, .022, darkMetal, 0, -.067, .41).rotation.x = -.1;
  const wrist = addBox(group, .092, .088, .12, darkWood, 0, -.026, .14);
  wrist.rotation.x = -.18;
  const grip = addBox(group, .082, .095, .07, darkWood, 0, -.072, .125);
  grip.rotation.x = .38;

  // Báscula (receptor metálico), guarda-mato, dois gatilhos e alavanca superior.
  addBox(group, .15, .108, .14, metal, 0, .002, .03);
  addBox(group, .135, .03, .13, darkMetal, 0, -.058, .035);
  // Guarda-mato e gatilhos duplos.
  addBox(group, .032, .012, .095, darkMetal, 0, -.105, .055);
  addBox(group, .032, .048, .012, darkMetal, 0, -.081, .012);
  addBox(group, .032, .048, .012, darkMetal, 0, -.081, .102);
  addBox(group, .012, .032, .012, darkMetal, 0, -.076, .044).rotation.x = .2;
  addBox(group, .012, .032, .012, darkMetal, 0, -.076, .07).rotation.x = .2;

  const topLever = new THREE.Group();
  topLever.position.set(0, .062, .045);
  addBox(topLever, .026, .016, .055, darkMetal, 0, 0, .02);
  addBox(topLever, .034, .018, .028, darkMetal, 0, .003, -.005);
  group.add(topLever);

  // Bloco dos canos articulado na dobradiça frontal da báscula (z = -.04).
  const barrels = new THREE.Group();
  barrels.position.set(0, .024, -.04);
  group.add(barrels);

  // Face da culatra e banda central entre os dois canos.
  addBox(barrels, .148, .072, .04, darkMetal, 0, -.004, .015);
  addBox(barrels, .022, .02, .62, darkMetal, 0, .034, -.28);
  // Massa de mira na ponta.
  addBox(barrels, .012, .014, .014, brass, 0, .048, -.575);

  const barrelOffsets = [-.042, .042];
  for (const x of barrelOffsets) {
    // Cano cilíndrico leve (8 lados).
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.038, .042, .62, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(x, 0, -.28);
    barrels.add(barrel);

    // Boca do cano (furo frontal).
    const muzzleBore = new THREE.Mesh(new THREE.CircleGeometry(.028, 8), holeMat);
    muzzleBore.position.set(x, 0, -.592);
    muzzleBore.rotation.y = Math.PI;
    barrels.add(muzzleBore);

    // Buraco da câmara na culatra (visível quando a escopeta abre na recarga).
    const chamberRim = new THREE.Mesh(new THREE.RingGeometry(.029, .041, 8), brass);
    chamberRim.position.set(x, 0, .036);
    barrels.add(chamberRim);

    const chamberHole = new THREE.Mesh(new THREE.CircleGeometry(.029, 8), holeMat);
    chamberHole.position.set(x, 0, .037);
    barrels.add(chamberHole);

    const chamberTube = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .09, 8, 1, true), holeMat);
    chamberTube.rotation.x = Math.PI / 2;
    chamberTube.position.set(x, 0, -.008);
    barrels.add(chamberTube);
  }

  // Telha / guarda-mão de madeira sob os canos.
  addBox(barrels, .135, .058, .22, wood, 0, -.054, -.16);
  addBox(barrels, .11, .032, .06, darkWood, 0, -.062, -.29);

  // Cartuchos animados na mesma referência dos canos para entrar direto nos dois buracos.
  const shells = [];
  for (const x of barrelOffsets) {
    const shell = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .11, 8), shellMat);
    body.rotation.x = Math.PI / 2;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .024, 8), brass);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = .048;
    shell.add(body, cap);
    shell.position.set(x, 0, .14);
    shell.visible = false;
    barrels.add(shell);
    shells.push(shell);
  }

  // Clarão pixelado do disparo.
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
  flash.position.set(0, 0, -.63);
  flash.visible = false;
  barrels.add(flash);

  group.userData.barrels = barrels;
  group.userData.topLever = topLever;
  group.userData.shells = shells;
  group.userData.flash = flash;
  return group;
}

const smooth = (t) => t * t * (3 - 2 * t);

export function updateShotgunModel(model, progress, reloading, recoil, aiming, reloadTargets = [0, 1], blocking = false) {
  const openRaw = reloading
    ? (progress < .22 ? smooth(progress / .22) : progress > .76 ? smooth((1 - progress) / .24) : 1)
    : 0;
  const open = Math.max(0, openRaw);
  model.userData.barrels.rotation.x = -open * .62;
  if (model.userData.topLever) {
    const leverT = reloading ? (progress < .18 ? smooth(progress / .18) : progress < .82 ? 1 : smooth((1 - progress) / .18)) : 0;
    model.userData.topLever.rotation.y = -leverT * .42;
  }
  model.userData.shells.forEach((shell, i) => {
    const order = reloadTargets.indexOf(i);
    const phase = order === 0 ? .28 : .50;
    const duration = .20;
    const active = reloading && order >= 0 && progress >= phase && progress < phase + duration;
    shell.visible = active;
    if (active) {
      const t = smooth(Math.max(0, Math.min(1, (progress - phase) / duration)));
      // Primeiro aproxima do buraco (0..0.45) e depois desliza reto para dentro da câmara (0.45..1).
      const approach = Math.min(1, t / .45);
      const slide = Math.max(0, (t - .45) / .55);
      shell.position.z = .19 - approach * .07 - slide * .14;
      shell.position.y = .055 * (1 - approach);
      shell.rotation.x = -.18 * (1 - approach);
    }
  });
  if (blocking && !reloading) {
    model.position.set(.04, -.17, -.42);
    model.rotation.set(.15, 1.05, -.25);
    return;
  }
  model.position.set(aiming ? .03 : .23, (aiming ? -.22 : -.27) - .09 * open, -.54 + recoil * .12);
  model.rotation.set(-.08 * open + recoil * .25, .14 * open, -.22 * open);
}
