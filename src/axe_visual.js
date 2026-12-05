import * as THREE from 'three';

// Modelo leve e facetado de machado com cabo ergonômico e lâmina em cunha.
export function createAxeModel(woodMap, metalMap) {
  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x6b4f39, map: woodMap, flatShading: true });
  const metal = new THREE.MeshLambertMaterial({ color: 0x7a807d, map: metalMap, flatShading: true });
  const edgeMat = new THREE.MeshLambertMaterial({ color: 0xb2b8b4, map: metalMap, flatShading: true });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(.032, .34, .042), wood);
  grip.position.set(0, -.04, 0);
  const pommel = new THREE.Mesh(new THREE.BoxGeometry(.038, .06, .054), wood);
  pommel.position.set(0, -.21, .008);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(.03, .22, .038), wood);
  neck.position.set(0, .2, -.01);
  neck.rotation.x = .08;

  // Cabeça metálica com olho, corpo em cunha e gume mais claro.
  const socket = new THREE.Mesh(new THREE.BoxGeometry(.044, .09, .068), metal);
  socket.position.set(0, .27, -.016);
  const poll = new THREE.Mesh(new THREE.BoxGeometry(.04, .08, .035), metal);
  poll.position.set(0, .27, .03);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.026, .13, .11), metal);
  blade.position.set(0, .26, -.085);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(.01, .14, .03), edgeMat);
  edge.position.set(0, .258, -.145);

  group.add(grip, pommel, neck, socket, poll, blade, edge);
  return group;
}

export function createAxeMount(woodMap, metalMap) {
  const mount = new THREE.Group();
  const pegMat = new THREE.MeshLambertMaterial({ color: 0x3b332b, flatShading: true });
  for (const z of [-.14, .12]) {
    const peg = new THREE.Mesh(new THREE.BoxGeometry(.08, .025, .025), pegMat);
    peg.position.set(0, -.01, z);
    mount.add(peg);
  }
  const axe = createAxeModel(woodMap, metalMap);
  // Estilo viking: cabo na horizontal e lâmina apontada para baixo.
  axe.position.set(-.03, .02, .02);
  axe.rotation.set(-Math.PI / 2, 0, 0);
  mount.add(axe);
  mount.userData.axeMesh = axe;
  return mount;
}

export function updateAxeModel(model, swingProgress, swinging, blocking = false) {
  if (blocking && !swinging) {
    // Bloqueia de lado na horizontal com a lâmina apontada para baixo.
    model.position.set(.04, -.16, -.4);
    model.rotation.set(-Math.PI / 2, .12, Math.PI / 2 - .15);
    return;
  }
  if (!swinging) {
    model.position.set(.28, -.26, -.44);
    model.rotation.set(.18, -.32, .14);
    return;
  }
  // Prepara atrás (0..0.22), golpeia na diagonal (0.22..0.5) e retorna (0.5..1).
  if (swingProgress < .22) {
    const t = swingProgress / .22;
    model.position.set(.28 + t * .05, -.26 + t * .1, -.44 + t * .04);
    model.rotation.set(.18 + t * .45, -.32 - t * .2, .14 - t * .35);
  } else if (swingProgress < .5) {
    const t = (swingProgress - .22) / .28;
    const eased = t * t;
    model.position.set(.33 - eased * .24, -.16 - eased * .14, -.4 - eased * .16);
    model.rotation.set(.63 - eased * 1.45, -.52 + eased * .65, -.21 + eased * .75);
  } else {
    const t = (swingProgress - .5) / .5;
    model.position.set(.09 + t * .19, -.3 + t * .04, -.56 + t * .12);
    model.rotation.set(-.82 + t * 1.0, .13 - t * .45, .54 - t * .4);
  }
}
