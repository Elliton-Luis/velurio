import * as THREE from 'three';
import { createForest, updateForest, wrapCoordinate } from './forest.js';
import { makeTexture } from './textures.js';

const angryMoonColor = new THREE.Color(0xe51414);
const angryGlowColor = new THREE.Color(0xff1616);

// Terreno plano visível pelas janelas; o chão físico é compartilhado com a sala.
export function createExterior(scene) {
  const exterior = new THREE.Group();
  exterior.name = 'exterior';
  exterior.userData.colliders = [];
  const groundTexture = makeTexture('ground', 60, 60);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(480, 480),
    new THREE.MeshLambertMaterial({ color: groundTexture ? 0x9ba79b : 0x414b44, map: groundTexture, flatShading: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.11;
  exterior.add(ground);

  // Rua e poças de luz estáticas: sem uma luz dinâmica por poste.
  const roadTexture = makeTexture('asphalt', 60, 1);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(480, 5),
    new THREE.MeshLambertMaterial({ color: roadTexture ? 0x9da39e : 0x303633, map: roadTexture, flatShading: true }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -.1, 10);
  exterior.add(road);
  exterior.userData.road = road;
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
  const postTexture = makeTexture('metal');
  const postMat = new THREE.MeshLambertMaterial({ color: postTexture ? 0x929993 : 0x383d3a, map: postTexture, flatShading: true });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd58d, map: makeTexture('light') });
  const stumpGeo = new THREE.CylinderGeometry(.1, .11, .45, 6);
  const postGeo = new THREE.CylinderGeometry(.07, .1, 3.85, 6);
  const armGeo = new THREE.BoxGeometry(.9, .1, .1);
  const lampGeo = new THREE.BoxGeometry(.35, .14, .3);
  const poolGeo = new THREE.PlaneGeometry(9, 9);
  exterior.userData.streetlights = [];
  for (let x = -75; x <= 75; x += 10) {
    const post = new THREE.Group();
    post.position.set(x, 0, 7.2);
    post.userData.baseX = x;
    const stump = new THREE.Mesh(stumpGeo, postMat);
    stump.position.y = .225;
    const upper = new THREE.Group();
    upper.position.y = .45;
    const pole = new THREE.Mesh(postGeo, postMat);
    pole.position.y = 1.925;
    const arm = new THREE.Mesh(armGeo, postMat);
    arm.position.set(.4, 3.8, 0);
    const lamp = new THREE.Mesh(lampGeo, bulbMat);
    lamp.position.set(.82, 3.72, 0);
    upper.add(pole, arm, lamp);
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(.82, -.085, 0);
    pool.userData.shotgunIgnore = true;
    post.add(stump, upper, pool);
    post.userData.stump = stump;
    post.userData.upper = upper;
    post.userData.pole = pole;
    post.userData.arm = arm;
    post.userData.lamp = lamp;
    post.userData.pool = pool;
    exterior.add(post);
    exterior.userData.streetlights.push(post);
    post.userData.collider = { minX: x - .11, maxX: x + .11, minY: 0, maxY: 4.3,
      minZ: 7.09, maxZ: 7.31 };
    exterior.userData.colliders.push(post.userData.collider);
  }

  exterior.userData.forest = createForest(exterior);

  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0xe6ede4, map: makeTexture('moon'), fog: false }));
  moon.name = 'moon';
  moon.rotation.y = Math.PI - .47;
  moon.position.set(28, 15, -55);
  moon.userData.skipDefaultImpact = true;
  moon.userData.anger = 0;
  moon.userData.onShot = () => { if (!moon.userData.anger) moon.userData.anger = 1; };
  const face = new THREE.Group();
  face.name = 'moon_face';
  const faceShape = (points, color, z, parent = face) => {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    const part = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, fog: false }));
    part.position.z = z + .28;
    part.userData.shotgunIgnore = true;
    parent.add(part);
  };
  // Olhos assimétricos e deformados, mas agrupados em torno de nariz e boca.
  for (const [x, y, scale, angle] of [[-.92, 1.04, .48, -.10], [.08, 1.43, .34, .08], [.95, .98, .48, .1], [-.88, .25, .63, -.08], [.39, .30, .63, .08], [1.38, .05, .32, .12]]) {
    const eye = new THREE.Group();
    eye.name = 'moon_eye';
    eye.position.set(x, y, 0);
    eye.rotation.z = angle;
    eye.scale.set(scale, scale, 1);
    face.add(eye);
    const mirror = (points) => points.map(([px, py]) => [px * (x < 0 ? -1 : 1), py]);
    faceShape(mirror([[-1.25, -.1], [-.98, .12], [.35, .72], [1.25, .66], [.96, -.24], [.35, -.58], [-.6, -.52]]), 0x190100, 2.28, eye);
    faceShape(mirror([[-1, -.08], [-.6, .05], [.38, .45], [1.02, .44], [.79, -.15], [.3, -.33], [-.55, -.3]]), 0xf4bd87, 2.30, eye);
    faceShape(mirror([[-1.28, -.04], [-1.1, .3], [.3, 1.02], [1.25, .87], [1.02, .48], [.35, .48], [-.65, .03]]), 0x460704, 2.33, eye);
  }
  // Vincos agressivos e veias rompidas reforçam a expressão no tamanho distante.
  for (const side of [-1, 1]) {
    const mirror = (points) => points.map(([x, y]) => [x * side, y]);
    faceShape(mirror([[.12, .12], [.25, .52], [.41, .78], [.32, .36], [.18, .02]]), 0x3b0504, 2.34);
    faceShape(mirror([[.31, .76], [.47, 1.08], [.38, 1.35], [.58, 1.12], [.46, .77]]), 0x5c0906, 2.34);
    faceShape(mirror([[1.05, -.15], [1.4, -.36], [1.55, -.67], [1.34, -.48], [1.05, -.29]]), 0x410503, 2.29);
    faceShape(mirror([[.82, -.5], [1.07, -.64], [1.27, -1.01], [.99, -.78], [.78, -.68]]), 0x680a06, 2.30);
    faceShape(mirror([[.45, 1.65], [.63, 1.88], [.73, 1.63], [.67, 1.35], [.58, 1.59]]), 0x4e0805, 2.28);
  }
  faceShape([[-.2, -.02], [-.4, -.62], [-.09, -.72], [.08, -.57], [.24, -.68], [.41, -.49], [.1, -.02]], 0x750a08, 2.24);
  faceShape([[-.3, -.56], [-.15, -.51], [-.09, -.62], [-.24, -.64]], 0x290000, 2.26);
  faceShape([[.09, -.55], [.25, -.5], [.29, -.58], [.16, -.65]], 0x290000, 2.26);
  faceShape([[-1.18, -1.09], [-.7, -.9], [-.24, -1.04], [.2, -.99], [.69, -.87], [1.12, -1.12], [.75, -1.58], [.18, -1.77], [-.45, -1.7], [-.9, -1.52]], 0x210100, 2.18);
  faceShape([[-1.1, -1.08], [-.7, -.9], [-.24, -1.04], [.2, -.99], [.69, -.87], [1.1, -1.12], [.64, -1.04], [.2, -1.16], [-.24, -1.17], [-.69, -1.05]], 0x810c08, 2.20);
  faceShape([[-.8, -1.12], [-.59, -1.09], [-.48, -1.32], [-.34, -1.14], [-.13, -1.16], [0, -1.39], [.14, -1.15], [.35, -1.12], [.48, -1.31], [.6, -1.08], [.83, -1.13], [.62, -1.29], [.25, -1.33], [-.25, -1.34], [-.63, -1.3]], 0xbc9c7b, 2.22);
  // Relevo facetado irregular, compartilhado em poucos desenhos para manter o céu leve.
  const relief = (name, geometry, color, pieces) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false }), pieces.length);
    mesh.name = name;
    mesh.userData.shotgunIgnore = true;
    const transform = new THREE.Object3D();
    pieces.forEach(([x, y, z, sx, sy, sz, angle], i) => {
      transform.position.set(x, y, z);
      transform.scale.set(sx, sy, sz);
      transform.rotation.set(0, 0, angle);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
    });
    mesh.computeBoundingSphere();
    face.add(mesh);
  };
  relief('moon_flesh', new THREE.IcosahedronGeometry(1, 0), 0x63100c, [
    [-1.68, .48, 1.74, .46, .92, .48, -.35], [1.66, .38, 1.75, .39, .85, .49, .38],
    [-1.47, -.65, 1.86, .4, .65, .39, -.55], [1.4, -.72, 1.91, .44, .57, .4, .55],
    [-.75, 1.7, 1.65, .72, .31, .38, -.25], [.85, 1.68, 1.64, .7, .34, .4, .22],
    [-.42, -.66, 2.28, .25, .31, .18, -.4], [.48, -.62, 2.29, .21, .29, .17, .5],
  ]);
  relief('moon_brow', new THREE.IcosahedronGeometry(1, 0), 0x350403, [
    [-.89, .63, 2.46, .72, .14, .17, -.30], [.42, .68, 2.46, .69, .14, .17, .30],
    [-.94, 1.34, 2.39, .55, .12, .16, -.34], [.94, 1.32, 2.39, .54, .12, .16, .30],
  ]);
  relief('moon_teeth', new THREE.ConeGeometry(1, 1, 5), 0xb79a7a, [
    [-.76, -1.21, 2.53, .10, .32, .08, Math.PI], [-.46, -1.25, 2.54, .09, .22, .08, 3.3],
    [-.15, -1.24, 2.54, .10, .28, .08, Math.PI], [.2, -1.24, 2.54, .09, .24, .08, 3.0],
    [.52, -1.2, 2.54, .1, .32, .08, Math.PI], [.76, -1.16, 2.53, .08, .21, .08, 3.3],
    [-.5, -1.55, 2.52, .08, .19, .07, .12], [-.12, -1.61, 2.52, .09, .21, .07, -.1],
    [.29, -1.57, 2.52, .08, .19, .07, .12], [.6, -1.48, 2.52, .08, .2, .07, -.15],
  ]);
  moon.add(face);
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

export function updateMoon(exterior, dt) {
  const moon = exterior.getObjectByName('moon');
  if (!moon.userData.anger) return;
  const previous = moon.userData.reactionTime ?? 0;
  const time = moon.userData.reactionTime = previous + dt;
  const turn = Math.min(1, time / 1.8);
  moon.rotation.y = Math.PI - .47 - Math.PI * (turn * turn * (3 - 2 * turn));
  const growth = Math.max(0, time - 2.5);
  moon.scale.setScalar(1 + 2.2 * (1 - Math.exp(-growth * .32)));
  moon.material.color.lerp(angryMoonColor, Math.min(1, dt * 2));
  const glow = exterior.getObjectByName('moon_glow');
  glow.material.color.lerp(angryGlowColor, Math.min(1, dt * 2));
  glow.scale.setScalar(13 * moon.scale.x);
  return previous < 2.5 && time >= 2.5;
}

export function updateExteriorLOD(exterior, cameraPosition, force = false) {
  updateForest(exterior.userData.forest, cameraPosition, force);
  exterior.userData.road.position.z = cameraPosition.z + wrapCoordinate(10 - cameraPosition.z);
  const streetZ = cameraPosition.z + wrapCoordinate(7.2 - cameraPosition.z);
  for (const post of exterior.userData.streetlights) {
    const x = cameraPosition.x + wrapCoordinate(post.userData.baseX - cameraPosition.x);
    post.position.set(x, 0, streetZ);
    post.visible = Math.hypot(x - cameraPosition.x, streetZ - cameraPosition.z) < 52;
    if (!post.userData.broken) {
      Object.assign(post.userData.collider, { minX: x - .11, maxX: x + .11,
        minZ: streetZ - .11, maxZ: streetZ + .11 });
    }
  }
  const moon = exterior.getObjectByName('moon');
  moon.position.set(cameraPosition.x + 28, 15, cameraPosition.z - 55);
  exterior.getObjectByName('moon_glow').position.copy(moon.position);
}
