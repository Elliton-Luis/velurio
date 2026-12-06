import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRadioTower, stepTowerClimb, TOWER_COST, TOWER_HEIGHT, TOWER_POS, TOWER_SIGNAL_TIME } from '../src/tower.js';

test('torre custa 90 madeiras em 3 partes (50/25/15) exigindo estar no nível e resgata no abrigo', () => {
  assert.equal(TOWER_COST, 90);
  const scene = new THREE.Scene();
  let noises = 0;
  const tower = createRadioTower(scene, null, () => noises++);
  const radioGroup = new THREE.Group();
  scene.add(radioGroup);

  const inventory = { wood: 70, darkWood: 20 };
  const player = { x: TOWER_POS.x, y: 0, z: TOWER_POS.z + 1.72, vy: 0, grounded: true };

  // Parte 1 (50 madeiras) construída do chão; não pode construir Parte 2 do chão.
  for (let i = 0; i < 50; i++) assert.equal(tower.addWood(inventory, player), true);
  assert.equal(tower.colliders.length, 1);
  assert.equal(tower.addWood(inventory, player), false);

  // Sobe para o nível 1 (>= 3.8m) e constrói Parte 2 (25 madeiras -> 75).
  for (let i = 0; i < 90; i++) stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  assert.ok(player.y >= 4.0);
  for (let i = 0; i < 25; i++) assert.equal(tower.addWood(inventory, player), true);
  assert.equal(tower.colliders.length, 2);
  assert.equal(tower.addWood(inventory, player), false);

  // Sobe para o nível 2 (>= 8.0m) e constrói Parte 3 (15 madeiras -> 90).
  player.z = TOWER_POS.z + 1.24;
  for (let i = 0; i < 90; i++) stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  assert.ok(player.y >= 8.0);
  for (let i = 0; i < 15; i++) assert.equal(tower.addWood(inventory, player), true);

  assert.equal(tower.complete, true);
  assert.equal(tower.foundation.visible, false);
  assert.equal(tower.colliders.length, 3);
  assert.ok(tower.segments.every((seg) => seg.visible));
  assert.equal(noises, TOWER_COST);

  // Sobe até o topo (12,2m) e instala o rádio.
  player.z = TOWER_POS.z + 1.05;
  for (let i = 0; i < 90; i++) stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  assert.ok(player.y >= TOWER_HEIGHT - .1);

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
