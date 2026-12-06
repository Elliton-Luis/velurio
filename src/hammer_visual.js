import * as THREE from 'three';

// Modelo leve e facetado da marreta de ferreiro.
export function createHammerModel(woodMap, metalMap) {
  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x6b4f39, map: woodMap, flatShading: true });
  const iron = new THREE.MeshLambertMaterial({ color: 0x545958, map: metalMap, flatShading: true });

  const handle = new THREE.Mesh(new THREE.BoxGeometry(.032, .44, .036), wood);
  handle.position.set(0, .02, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.14, .085, .085), iron);
  head.position.set(0, .24, 0);
  const faceL = new THREE.Mesh(new THREE.BoxGeometry(.02, .072, .072), iron);
  faceL.position.set(-.078, .24, 0);
  const faceR = new THREE.Mesh(new THREE.BoxGeometry(.02, .072, .072), iron);
  faceR.position.set(.078, .24, 0);

  group.add(handle, head, faceL, faceR);
  return group;
}

export function updateHammerModel(model, swingProgress, swinging) {
  if (!swinging) {
    model.position.set(.26, -.26, -.44);
    model.rotation.set(.15, -.25, .1);
    return;
  }
  if (swingProgress < .25) {
    const t = swingProgress / .25;
    model.position.set(.26, -.26 + t * .12, -.44 + t * .04);
    model.rotation.set(.15 + t * .6, -.25, .1);
  } else if (swingProgress < .52) {
    const t = (swingProgress - .25) / .27;
    const eased = t * t;
    model.position.set(.26 - eased * .16, -.14 - eased * .16, -.4 - eased * .14);
    model.rotation.set(.75 - eased * 1.65, -.25, .1);
  } else {
    const t = (swingProgress - .52) / .48;
    model.position.set(.1 + t * .16, -.3 + t * .04, -.54 + t * .1);
    model.rotation.set(-.9 + t * 1.05, -.25, .1);
  }
}

// Modelo leve da faca forjada.
export function createKnifeModel(woodMap, metalMap) {
  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x5c4330, map: woodMap, flatShading: true });
  const steel = new THREE.MeshLambertMaterial({ color: 0xa6acab, map: metalMap, flatShading: true });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(.024, .11, .03), wood);
  grip.position.set(0, -.05, 0);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(.045, .016, .048), steel);
  guard.position.set(0, .01, 0);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.01, .16, .028), steel);
  blade.position.set(0, .095, -.004);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(.008, .04, .016), steel);
  tip.position.set(0, .19, -.008);

  group.add(grip, guard, blade, tip);
  return group;
}

export function updateKnifeModel(model, swingProgress, swinging) {
  if (!swinging) {
    model.position.set(.22, -.22, -.38);
    model.rotation.set(-.35, -.25, .15);
    return;
  }
  const t = swingProgress < .4 ? swingProgress / .4 : (1 - swingProgress) / .6;
  const thrust = Math.sin(Math.min(1, t) * Math.PI / 2);
  model.position.set(.22 - thrust * .1, -.22 + thrust * .05, -.38 - thrust * .18);
  model.rotation.set(-.35 - thrust * .7, -.25 + thrust * .2, .15);
}

export function updateKnifePickup(model, progress) {
  if (progress <= 0 || progress >= 1) return false;
  model.visible = true;
  const arc = Math.sin(progress * Math.PI);
  model.position.set(-.14 + arc * .16, -.3 + arc * .14, -.38 + arc * .04);
  model.rotation.set(-.2 - arc * .35, .2 - arc * .35, .15);
  return true;
}

// Punhado leve de pregos para a animação única de coleta.
export function createNailsModel(metalMap) {
  const group = new THREE.Group();
  const steel = new THREE.MeshLambertMaterial({ color: 0x9aa09e, map: metalMap, flatShading: true });
  const shaftGeo = new THREE.BoxGeometry(.007, .075, .007);
  const headGeo = new THREE.BoxGeometry(.016, .007, .016);
  const offsets = [
    [-.016, 0, .006, .18],
    [-.005, .006, -.004, .05],
    [.007, .004, .005, -.08],
    [.018, -.002, -.003, -.2],
  ];
  for (const [x, y, z, rz] of offsets) {
    const nail = new THREE.Group();
    const shaft = new THREE.Mesh(shaftGeo, steel);
    const head = new THREE.Mesh(headGeo, steel);
    head.position.y = .038;
    nail.add(shaft, head);
    nail.position.set(x, y, z);
    nail.rotation.z = rz;
    group.add(nail);
  }
  return group;
}

export function updateNailsPickup(model, progress) {
  if (progress <= 0 || progress >= 1) {
    model.visible = false;
    return;
  }
  model.visible = true;
  const arc = Math.sin(progress * Math.PI);
  model.position.set(-.18 + arc * .08, -.32 + arc * .16, -.4 + arc * .04);
  model.rotation.set(.35 - arc * .2, .25, -.2 + arc * .15);
}
