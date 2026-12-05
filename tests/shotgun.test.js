import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Shotgun, SHOTGUN } from '../src/shotgun.js';
import { createShotgunModel, updateShotgunModel } from '../src/shotgun_visual.js';
import { ShotgunEffects } from '../src/shotgun_effects.js';

test('espingarda tem dez cartuchos, dispara um por vez e recarrega só dois', () => {
  const gun = new Shotgun();
  assert.equal(gun.pickUp({ x: 0, z: 0 }), false);
  assert.equal(gun.pickUp({ x: SHOTGUN.x, z: SHOTGUN.z }), true);
  assert.equal(gun.loaded, 2);
  assert.equal(gun.reserve, 8);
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
  assert.equal(gun.reserve, 7);
  gun.update(SHOTGUN.reloadTime * .22);
  assert.equal(gun.loaded, 2);
  assert.equal(gun.reserve, 6);
  assert.equal(gun.fire().fired, false);
  gun.update(SHOTGUN.reloadTime);
  assert.equal(gun.reloading, false);
});

test('recarga parcial preserva o cartucho intacto e não cria munição', () => {
  const gun = new Shotgun();
  gun.pickUp({ x: SHOTGUN.x, z: SHOTGUN.z });
  gun.fire();
  gun.reserve = 1;
  assert.equal(gun.startReload(), true);
  assert.deepEqual(gun.reloadTargets, [0]);
  gun.update(SHOTGUN.reloadTime);
  assert.equal(gun.loaded, 2);
  assert.equal(gun.reserve, 0);
  gun.update(1);
  gun.fire();
  assert.equal(gun.startReload(), false);
});

test('a munição total se esgota após dez disparos', () => {
  const gun = new Shotgun();
  gun.pickUp({ x: SHOTGUN.x, z: SHOTGUN.z });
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
  assert.equal(shots, 10);
  assert.equal(gun.fire().empty, true);
  assert.equal(gun.startReload(), false);
});

test('modelo abre os canos na recarga e volta a fechar', () => {
  const model = createShotgunModel(null, null);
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
  scene.updateMatrixWorld(true);
  const effects = new ShotgunEffects(scene, camera);
  effects.sound = () => {};
  effects.shoot();
  assert.equal(effects.impacts.length, 9);
  assert.ok(effects.impacts.every(({ mesh }) => mesh.position.z < -4.7));
  effects.update(9);
  assert.equal(effects.impacts.length, 0);
});
