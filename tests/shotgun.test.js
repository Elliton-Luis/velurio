import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Shotgun, SHOTGUN } from '../src/shotgun.js';
import { createShotgunModel, updateShotgunModel } from '../src/shotgun_visual.js';
import { ShotgunEffects } from '../src/shotgun_effects.js';
import { collectShell, createShellPickups, nearestShell } from '../src/shell_pickups.js';
import { makeBreakableGlass, makeBreakableTv } from '../src/breakables.js';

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

test('os 20 cartuchos são objetos individuais e podem ser coletados antes da arma', () => {
  const scene = new THREE.Scene();
  const pickups = createShellPickups(scene, null);
  const gun = new Shotgun();
  assert.equal(pickups.length, 20);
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
});
