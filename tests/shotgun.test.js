import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Shotgun, SHOTGUN } from '../src/shotgun.js';
import { createShotgunModel, updateShotgunModel } from '../src/shotgun_visual.js';
import { ShotgunEffects } from '../src/shotgun_effects.js';
import { collectShell, createShellPickups, nearestShell } from '../src/shell_pickups.js';
import { collectPostFirewood, makeBreakableDoor, makeBreakableGlass, makeBreakableLamp, makeBreakablePost, makeBreakableRadio, makeBreakableSofa, makeBreakableTv, stepBrokenPosts, stepFallingShards } from '../src/breakables.js';
import { createExterior, updateExteriorLOD } from '../src/exterior.js';
import { makeBreakableForest, stepFallenTrees } from '../src/forest.js';

test('arma e cartuchos são coletados separadamente, com no máximo dois carregados', () => {
  const gun = new Shotgun();
  assert.equal(gun.pickUp({ x: 0, z: 0 }), false);
  assert.equal(gun.pickUp({ x: SHOTGUN.x, z: SHOTGUN.z }), true);
  assert.equal(gun.loaded, 0);
  assert.equal(gun.reserve, 0);
  for (let i = 0; i < 20; i++) assert.equal(gun.collectShell(), true);
  assert.equal(gun.collectShell(), false);
  assert.equal(gun.startReload(), true);
  gun.update(SHOTGUN.reloadTime);
  assert.equal(gun.loaded, 2);
  assert.equal(gun.reserve, 18);
  assert.deepEqual(gun.fire(), { fired: true, chamber: 0 });
  assert.equal(gun.fire().fired, false);
  gun.update(SHOTGUN.fireInterval);
  assert.deepEqual(gun.fire(), { fired: true, chamber: 1 });
  gun.update(SHOTGUN.fireInterval);
  assert.equal(gun.fire().empty, true);
  assert.equal(gun.startReload(), true);
  assert.equal(gun.fire().fired, false);
  gun.update(SHOTGUN.reloadTime * .49);
  assert.equal(gun.loaded, 1);
  assert.equal(gun.reserve, 17);
  gun.update(SHOTGUN.reloadTime * .22);
  assert.equal(gun.loaded, 2);
  assert.equal(gun.reserve, 16);
  assert.equal(gun.fire().fired, false);
  gun.update(SHOTGUN.reloadTime);
  assert.equal(gun.reloading, false);
});

test('recarga parcial preserva o cartucho intacto e não cria munição', () => {
  const gun = new Shotgun();
  gun.pickUp({ x: SHOTGUN.x, z: SHOTGUN.z });
  for (let i = 0; i < 3; i++) gun.collectShell();
  gun.startReload();
  gun.update(SHOTGUN.reloadTime);
  gun.fire();
  assert.equal(gun.startReload(), true);
  assert.deepEqual(gun.reloadTargets, [0]);
  gun.update(SHOTGUN.reloadTime);
  assert.equal(gun.loaded, 2);
  assert.equal(gun.reserve, 0);
  gun.update(1);
  gun.fire();
  assert.equal(gun.startReload(), false);
});

test('a munição total se esgota após vinte disparos', () => {
  const gun = new Shotgun();
  gun.pickUp({ x: SHOTGUN.x, z: SHOTGUN.z });
  for (let i = 0; i < 20; i++) gun.collectShell();
  let shots = 0;
  while (gun.loaded || gun.reserve) {
    if (!gun.loaded) {
      assert.equal(gun.startReload(), true);
      gun.update(SHOTGUN.reloadTime);
    }
    gun.update(SHOTGUN.fireInterval);
    assert.equal(gun.fire().fired, true);
    shots++;
  }
  gun.update(SHOTGUN.fireInterval);
  assert.equal(shots, 20);
  assert.equal(gun.fire().empty, true);
  assert.equal(gun.startReload(), false);
});

test('modelo abre os canos na recarga e volta a fechar', () => {
  const model = createShotgunModel(null, null);
  assert.equal(model.userData.flash.isSprite, true);
  updateShotgunModel(model, .5, true, 0, false);
  assert.ok(model.userData.barrels.rotation.x < -.5);
  updateShotgunModel(model, 0, false, 0, false);
  assert.ok(Math.abs(model.userData.barrels.rotation.x) < 1e-8);
  assert.ok(model.userData.shells.every((shell) => !shell.visible));
  updateShotgunModel(model, .35, true, 0, false, [1]);
  assert.equal(model.userData.shells[0].visible, false);
  assert.equal(model.userData.shells[1].visible, true);
});

test('disparo atinge a geometria e remove as marcas após o tempo previsto', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  scene.add(camera);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 10, .2), new THREE.MeshBasicMaterial());
  wall.position.z = -5;
  scene.add(wall);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
  sprite.position.set(0, 0, -10);
  scene.add(sprite);
  scene.updateMatrixWorld(true);
  const effects = new ShotgunEffects(scene, camera);
  effects.sound = () => {};
  effects.shoot();
  assert.equal(effects.ray.camera, camera);
  assert.equal(effects.impacts.length, 9);
  assert.ok(effects.impacts.every(({ mesh }) => mesh.position.z < -4.7));
  effects.update(9);
  assert.equal(effects.impacts.length, 0);
});

test('tiro na lua provoca uma reação por disparo e respeita obstáculos', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  scene.add(camera);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), new THREE.MeshBasicMaterial());
  moon.name = 'moon';
  moon.position.z = -20;
  let reactions = 0;
  moon.userData.onShot = () => reactions++;
  scene.add(moon);
  scene.updateMatrixWorld(true);
  const effects = new ShotgunEffects(scene, camera);
  const sounds = [];
  effects.sound = (kind) => sounds.push(kind);
  effects.shoot();
  assert.equal(reactions, 1);
  assert.deepEqual(sounds, ['moon', 'shot']);
  assert.equal(effects.impacts.length, 0);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial());
  wall.position.z = -5;
  scene.add(wall);
  scene.updateMatrixWorld(true);
  effects.shoot();
  assert.equal(reactions, 1);
});

test('os 20 cartuchos são objetos individuais e podem ser coletados antes da arma', () => {
  const scene = new THREE.Scene();
  const pickups = createShellPickups(scene, null);
  const gun = new Shotgun();
  assert.equal(pickups.length, 20);
  const tableShells = pickups.filter((s) => s.position.y > .5);
  const boxShells = pickups.filter((s) => s.position.y < .5);
  assert.equal(tableShells.length, 2);
  assert.equal(boxShells.length, 18);
  assert.ok(tableShells.every((s) => s.rotation.x > 1.4));
  const shell = nearestShell(pickups, { x: 2.4, z: -.7 });
  assert.ok(shell);
  assert.equal(collectShell(scene, pickups, shell, gun), true);
  assert.equal(collectShell(scene, pickups, shell, gun), false);
  assert.equal(gun.owned, false);
  assert.equal(gun.reserve, 1);
  assert.equal(pickups.length, 19);
  assert.equal(scene.children.includes(shell), false);
});

test('atingir vidro remove o vidro e sua colisão; a TV racha uma única vez', () => {
  const scene = new THREE.Scene();
  const glass = new THREE.Mesh(new THREE.BoxGeometry(2, 1.7, .12), new THREE.MeshBasicMaterial());
  const collider = {};
  glass.userData.collider = collider;
  scene.add(glass);
  const colliders = [collider];
  let breaks = 0;
  const window = makeBreakableGlass(glass, scene, colliders, () => breaks++);
  glass.userData.onShot();
  glass.userData.onShot();
  assert.equal(window.broken, true);
  assert.equal(scene.children.includes(glass), false);
  assert.equal(colliders.length, 0);
  assert.equal(breaks, 1);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1, .6, .04), new THREE.MeshBasicMaterial());
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, .9, .5), new THREE.MeshBasicMaterial());
  const tv = makeBreakableTv([body, screen], screen, () => breaks++);
  body.userData.onShot();
  screen.userData.onShot();
  assert.equal(tv.broken, true);
  assert.equal(screen.children[0].visible, true);
  assert.equal(breaks, 2);
});

test('o tiro quebra a janela e atinge a TV mesmo com sprite 2D na cena', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  scene.add(camera);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(3, 3, .1), new THREE.MeshBasicMaterial());
  glass.position.z = -2;
  const collider = {};
  glass.userData.collider = collider;
  scene.add(glass);
  const colliders = [collider];
  const glassState = makeBreakableGlass(glass, scene, colliders);
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 3, .3), new THREE.MeshBasicMaterial());
  body.position.z = -4;
  const screen = new THREE.Mesh(new THREE.BoxGeometry(2, 2, .04), new THREE.MeshBasicMaterial());
  screen.position.z = -3.8;
  scene.add(body, screen);
  const tvState = makeBreakableTv([body, screen], screen);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial());
  glow.name = 'moon_glow';
  glow.position.z = -6;
  scene.add(glow);
  scene.updateMatrixWorld(true);
  const effects = new ShotgunEffects(scene, camera);
  let sound = 0;
  effects.sound = () => sound++;
  effects.shoot();
  assert.equal(glassState.broken, true);
  assert.equal(tvState.broken, true);
  assert.equal(colliders.length, 0);
  assert.ok(sound > 0);
  assert.ok(glassState.shards.length >= 10);
  assert.ok(tvState.shards.length >= 10);
  const initialGlassZ = glassState.shards[0].position.z;
  const initialTvZ = tvState.shards[0].position.z;
  for (let i = 0; i < 60; i++) stepFallingShards(1 / 60);
  assert.ok(glassState.shards[0].position.z < initialGlassZ, 'cacos da janela devem voar para fora');
  assert.ok(tvState.shards[0].position.z > initialTvZ, 'cacos da TV devem voar para fora da tela');
  assert.equal(glassState.shards[0].position.y, .02);
  assert.equal(tvState.shards[0].position.y, .02);
});

test('marcas de impacto infinitas permanecem para sempre e escopeta tem dois buracos de câmara', () => {
  const model = createShotgunModel(null, null);
  assert.equal(model.userData.shells.every((shell) => shell.parent === model.userData.barrels), true);
  updateShotgunModel(model, .35, true, 0, false, [0, 1]);
  assert.equal(model.userData.shells[0].visible, true);
  assert.equal(model.userData.shells[1].visible, false);
  updateShotgunModel(model, .55, true, 0, false, [0, 1]);
  assert.equal(model.userData.shells[0].visible, false);
  assert.equal(model.userData.shells[1].visible, true);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  scene.add(camera);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 10, .2), new THREE.MeshBasicMaterial());
  wall.position.z = -5;
  scene.add(wall);
  scene.updateMatrixWorld(true);
  const effects = new ShotgunEffects(scene, camera, { impactLifetime: Infinity, maxImpacts: 400 });
  effects.sound = () => {};
  effects.shoot();
  assert.equal(effects.impacts.length, 9);
  assert.ok(effects.impactMaterial.color.getHex() < 0x151515);
  const spread = Math.max(...effects.impacts.map((i) => Math.hypot(i.mesh.position.x, i.mesh.position.y)));
  assert.ok(spread > .15, 'tiro de shotgun deve espalhar os bagos na parede');
  effects.update(9999);
  assert.equal(effects.impacts.length, 9);
});

test('sofá fica furado, rádio e luminária quebram permanentemente e porta recebe marcas locais', () => {
  const scene = new THREE.Scene();
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(2, .5, 1), new THREE.MeshBasicMaterial());
  scene.add(cushion);
  const sofa = makeBreakableSofa([cushion], scene);
  cushion.userData.onShot({ point: new THREE.Vector3(0, .25, 0), object: cushion }, new THREE.Vector3(0, 0, -1));
  cushion.userData.onShot({ point: new THREE.Vector3(.2, .25, 0), object: cushion }, new THREE.Vector3(0, 0, -1));
  assert.equal(sofa.hits, 2);
  assert.equal(sofa.holes.length, 2);
  for (const hole of sofa.holes) {
    assert.ok(hole.children.length >= 4, 'cada buraco deve soltar múltiplos tufos de preenchimento');
    for (const child of hole.children) assert.equal(child.userData.shotgunImpact, true);
  }

  const radioBody = new THREE.Mesh(new THREE.BoxGeometry(.7, .3, .3), new THREE.MeshBasicMaterial());
  const radioScreen = new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .02), new THREE.MeshBasicMaterial());
  let paused = false;
  const fakeAudio = { paused: false, currentTime: 4, pause() { paused = true; this.paused = true; } };
  const radio = makeBreakableRadio([radioBody, radioScreen], radioScreen, fakeAudio);
  radioBody.userData.onShot();
  assert.equal(radio.broken, true);
  assert.equal(paused, true);
  assert.equal(fakeAudio.currentTime, 0);

  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.4, .1, .4), new THREE.MeshBasicMaterial());
  const light = new THREE.PointLight(0xffffff, 13, 12);
  const lampState = makeBreakableLamp(lamp, light);
  lamp.userData.onShot();
  assert.equal(lampState.broken, true);
  assert.ok(light.intensity < 1);

  const doorPivot = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1, 2, .1), new THREE.MeshBasicMaterial());
  doorPivot.add(leaf);
  const door = { pivot: doorPivot, target: 0 };
  makeBreakableDoor(door);
  assert.equal(leaf.userData.attachImpact, true);
  leaf.userData.onShot(null, new THREE.Vector3(0, 0, -1));
  assert.ok(door.target > 0);
});

test('poste quebra e cai permanentemente e árvore atingida fica com buraco e cai', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const posts = exterior.userData.streetlights;
  const colliders = exterior.userData.colliders;
  const post = posts[0];
  makeBreakablePost(post, colliders);
  const initialColliders = colliders.length;
  post.userData.pole.userData.onShot({ point: new THREE.Vector3(post.userData.baseX, .5, 7.2) }, new THREE.Vector3(0, 0, -1));
  assert.equal(post.userData.broken, true);
  assert.equal(post.userData.pool.visible, false);
  assert.equal(colliders.length, initialColliders - 1);
  stepBrokenPosts(posts, 1);
  assert.ok(post.userData.upper.rotation.x > 1.2);
  updateExteriorLOD(exterior, new THREE.Vector3(post.userData.baseX, 1.6, 0), true);
  assert.equal(post.userData.broken, true);
  assert.equal(post.userData.collider.maxY, 0);

  // Cortar o poste caído com o machado gera lenha coletável (para gerador/forja/etc).
  post.userData.pole.userData.onAxeHit({}, new THREE.Vector3(0, 0, -1));
  assert.equal(post.userData.woodHits, 1);
  assert.equal(post.userData.woodAvailable, 3);
  const inv = { wood: 0, darkWood: 0 };
  assert.equal(collectPostFirewood(post, inv, 4), true);
  assert.equal(inv.wood, 1);
  assert.equal(post.userData.woodAvailable, 2);

  // 20%-40% da base cai apenas com 2 tiros.
  const postTwoHits = posts[1];
  makeBreakablePost(postTwoHits, colliders);
  postTwoHits.userData.pole.userData.onShot({ point: new THREE.Vector3(postTwoHits.userData.baseX, 1.2, 7.2) }, new THREE.Vector3(0, 0, -1));
  assert.ok(!postTwoHits.userData.broken);
  postTwoHits.userData.pole.userData.onShot({ point: new THREE.Vector3(postTwoHits.userData.baseX, 1.2, 7.2) }, new THREE.Vector3(0, 0, -1));
  assert.equal(postTwoHits.userData.broken, true);

  // Acima de 40% estoura a cabeça do poste fora sem derrubar o tronco.
  const postHead = posts[2];
  makeBreakablePost(postHead, colliders);
  postHead.userData.pole.userData.onShot({ point: new THREE.Vector3(postHead.userData.baseX, 2.8, 7.2) }, new THREE.Vector3(0, 0, -1));
  assert.ok(!postHead.userData.broken);
  assert.equal(postHead.userData.headBroken, true);
  assert.equal(postHead.userData.pool.visible, false);
  stepBrokenPosts(posts, 2);
  assert.equal(postHead.userData.headLanded, true);

  // Acertar a luz quebra só a luz.
  const postLamp = posts[3];
  makeBreakablePost(postLamp, colliders);
  postLamp.userData.lamp.userData.onShot();
  assert.equal(postLamp.userData.lampBroken, true);
  assert.equal(postLamp.userData.pool.visible, false);
  assert.ok(!postLamp.userData.broken);
  assert.ok(!postLamp.userData.headBroken);

  const forest = exterior.userData.forest;
  makeBreakableForest(forest);
  updateExteriorLOD(exterior, new THREE.Vector3(0, 1.6, 0), true);
  const batch = forest.batches.flat().find((b) => b.count > 0);
  assert.ok(batch);
  const treeIndex = batch.userData.treeIndices[0];
  const tree = forest.trees[treeIndex];
  batch.userData.onShot({ instanceId: 0, point: new THREE.Vector3(tree.x, 1.5, tree.z) }, new THREE.Vector3(1, 0, 0));
  assert.equal(tree.fallen, true);
  assert.ok(tree.fallenMesh);
  stepFallenTrees(forest, 1);
  assert.ok(tree.fallenMesh.userData.fallArm.rotation.x > 1.2);
  updateExteriorLOD(exterior, new THREE.Vector3(10, 1.6, 10), true);
  assert.equal(tree.fallen, true);
});

test('sofá gera 4 tipos de buracos conforme o lugar, com rotação aleatória e mais preenchimento', () => {
  const scene = new THREE.Scene();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, .48, 1.1), new THREE.MeshBasicMaterial());
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.7, .9, .25), new THREE.MeshBasicMaterial());
  const armrest = new THREE.Mesh(new THREE.BoxGeometry(.22, .62, 1.15), new THREE.MeshBasicMaterial());
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.12, .13, .74), new THREE.MeshBasicMaterial());
  scene.add(base, backrest, armrest, cushion);

  const sofa = makeBreakableSofa([base, backrest, armrest, cushion], scene);
  for (let i = 0; i < 12; i++) {
    armrest.userData.onShot({ point: new THREE.Vector3(-2.48, .6, .5), object: armrest }, new THREE.Vector3(-1, 0, 0));
    base.userData.onShot({ point: new THREE.Vector3(-1.2, .25, .05), object: base }, new THREE.Vector3(0, 0, 1));
    backrest.userData.onShot({ point: new THREE.Vector3(-1.2, .85, .95), object: backrest }, new THREE.Vector3(0, 0, 1));
    cushion.userData.onShot({ point: new THREE.Vector3(-.58, .62, .48), object: cushion }, new THREE.Vector3(0, -1, 0));
  }

  const types = new Set(sofa.holes.map((h) => h.userData.holeType));
  assert.deepEqual([...types].sort(), [0, 1, 2, 3]);

  const rotations = new Set(sofa.holes.map((h) => h.children[0].rotation.z.toFixed(4)));
  assert.ok(rotations.size > 10, 'buracos devem rotacionar aleatoriamente');

  for (const hole of sofa.holes) {
    assert.ok(hole.children.length >= 4, 'cada buraco deve soltar mais preenchimento');
  }
});
