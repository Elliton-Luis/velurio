import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRadioTower, TOWER_COST, TOWER_SIGNAL_TIME } from '../src/tower.js';

test('craft da torre constrói em estágios com barulho, instala o rádio no topo e resgata no abrigo', () => {
  const scene = new THREE.Scene();
  let noises = 0;
  const tower = createRadioTower(scene, null, () => noises++);
  const radioGroup = new THREE.Group();
  scene.add(radioGroup);

  const inventory = { wood: 5, darkWood: 3 };
  assert.equal(tower.installRadio(radioGroup, { broken: false }), false);

  for (let i = 0; i < TOWER_COST; i++) {
    assert.equal(tower.addWood(inventory), true);
    assert.equal(tower.segments[i].visible, true);
  }
  assert.equal(tower.complete, true);
  assert.equal(tower.foundation.visible, false);
  assert.equal(noises, TOWER_COST);
  assert.equal(tower.addWood({ wood: 1 }), false);

  assert.equal(tower.installRadio(radioGroup, { broken: true }), false);
  assert.equal(tower.installRadio(radioGroup, { broken: false }), true);
  assert.equal(tower.radioInstalled, true);
  assert.equal(radioGroup.parent, tower.radioMount);
  assert.equal(tower.signalRemaining, TOWER_SIGNAL_TIME);
  assert.equal(noises, TOWER_COST + 1);

  // Fora do abrigo não conclui o resgate mesmo com tempo zerado.
  assert.equal(tower.step(TOWER_SIGNAL_TIME, { x: -7.5, z: 4.5 }, false), false);
  assert.equal(tower.rescued, false);

  // Dentro do abrigo conclui o resgate.
  assert.equal(tower.step(1, { x: 0, z: 0 }, false), true);
  assert.equal(tower.rescued, true);
});
