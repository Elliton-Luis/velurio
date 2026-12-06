import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRadioTower, stepTowerClimb, TOWER_COST, TOWER_HEIGHT, TOWER_POS, TOWER_SIGNAL_TIME } from '../src/tower.js';

test('torre custa 90 madeiras, tem estrutura larga em 3 níveis, é escalável e resgata no abrigo', () => {
  assert.equal(TOWER_COST, 90);
  const scene = new THREE.Scene();
  let noises = 0;
  const tower = createRadioTower(scene, null, () => noises++);
  const radioGroup = new THREE.Group();
  scene.add(radioGroup);

  const inventory = { wood: 70, darkWood: 20 };
  assert.equal(tower.installRadio(radioGroup, { broken: false }), false);

  for (let i = 0; i < TOWER_COST; i++) {
    assert.equal(tower.addWood(inventory), true);
  }
  assert.equal(tower.complete, true);
  assert.equal(tower.foundation.visible, false);
  assert.equal(tower.colliders.length, 3);
  assert.ok(tower.segments.every((seg) => seg.visible));
  assert.equal(noises, TOWER_COST);
  assert.equal(tower.addWood({ wood: 1 }), false);

  // Escala pela escada frontal até o topo (12,2m).
  const climber = { x: TOWER_POS.x, y: 0, z: TOWER_POS.z + 1.72, vy: 0, grounded: true };
  for (let i = 0; i < 240; i++) {
    stepTowerClimb(tower, climber, { forward: 1 }, 1 / 60);
    if (climber.y >= 4.2 && climber.z > TOWER_POS.z + 1.4) climber.z = TOWER_POS.z + 1.24;
    if (climber.y >= 8.4 && climber.z > TOWER_POS.z + 1.1) climber.z = TOWER_POS.z + 1.05;
  }
  assert.ok(climber.y >= TOWER_HEIGHT - .1, `esperava subir até o topo, obteve ${climber.y}`);

  assert.equal(tower.installRadio(radioGroup, { broken: true }), false);
  assert.equal(tower.installRadio(radioGroup, { broken: false }), true);
  assert.equal(tower.radioInstalled, true);
  assert.equal(radioGroup.parent, tower.radioMount);
  assert.equal(tower.signalRemaining, TOWER_SIGNAL_TIME);
  assert.equal(noises, TOWER_COST + 1);

  assert.equal(tower.step(TOWER_SIGNAL_TIME, { x: TOWER_POS.x, z: TOWER_POS.z }, false), false);
  assert.equal(tower.rescued, false);

  assert.equal(tower.step(1, { x: 0, z: 0 }, false), true);
  assert.equal(tower.rescued, true);
});
