import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createRadioTower, stepTowerClimb, TOWER_COST, TOWER_HEIGHT, TOWER_POS, TOWER_SIGNAL_TIME } from '../src/tower.js';
import { stepMovement } from '../src/movement.js';

test('torre custa 90 madeiras em 3 partes (50/25/15) exigindo estar no nível e resgata no abrigo', () => {
  assert.equal(TOWER_COST, 90);
  const scene = new THREE.Scene();
  let noises = 0;
  const tower = createRadioTower(scene, null, () => noises++);
  const radioGroup = new THREE.Group();
  scene.add(radioGroup);

  const inventory = { wood: 70, darkWood: 20 };
  const player = { x: TOWER_POS.x, y: 0, z: TOWER_POS.z + 3.38, vy: 0, grounded: true };

  // Parte 1 (50 madeiras) construída do chão; não pode construir Parte 2 do chão.
  for (let i = 0; i < 50; i++) assert.equal(tower.addWood(inventory, player), true);
  assert.ok(tower.colliders.length >= 6);
  assert.equal(tower.addWood(inventory, player), false);

  // Sobe para o nível 1 (>= 3.8m) e sai na base externa; constrói Parte 2 (25 madeiras -> 75).
  for (let i = 0; i < 90; i++) stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  assert.ok(player.y >= 4.0);
  assert.ok(player.z > TOWER_POS.z + 1.45 && tower.platformColliders[0].maxZ >= TOWER_POS.z + 3.10);
  for (let i = 0; i < 25; i++) assert.equal(tower.addWood(inventory, player), true);
  assert.ok(tower.colliders.length >= 8);
  assert.equal(tower.addWood(inventory, player), false);

  // Sobe para o nível 2 (>= 8.0m) a partir da base externa 1 e constrói Parte 3 (15 madeiras -> 90).
  for (let i = 0; i < 90; i++) stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  assert.ok(player.y >= 8.0);
  assert.ok(player.z > TOWER_POS.z + 1.12 && tower.platformColliders[1].maxZ >= TOWER_POS.z + 2.55);
  for (let i = 0; i < 15; i++) assert.equal(tower.addWood(inventory, player), true);

  assert.equal(tower.complete, true);
  assert.equal(tower.foundation.visible, false);
  assert.ok(tower.colliders.length >= 10);
  assert.ok(tower.segments.every((seg) => seg.visible));
  assert.equal(noises, TOWER_COST);

  // Sobe até o topo (12,2m) a partir da base externa 2 e instala o rádio.
  for (let i = 0; i < 90; i++) stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  assert.ok(player.y >= TOWER_HEIGHT - .1);
  assert.ok(tower.platformColliders[2].maxZ >= TOWER_POS.z + 2.00);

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

test('torre começa sem posição fixa e coloca só a área base ao posicionar pelo diário', () => {
  const scene = new THREE.Scene();
  const tower = createRadioTower(scene, null, () => {}, { placed: false });
  assert.equal(tower.placed, false);
  assert.equal(tower.group.visible, false);
  assert.equal(tower.placeAt(0, 0), false); // dentro da cabana não pode
  assert.equal(tower.placeAt(12, -10), true);
  assert.equal(tower.placed, true);
  assert.equal(tower.group.visible, true);
  assert.equal(tower.foundation.visible, true);
  assert.equal(tower.wood, 0);
  assert.ok(tower.segments.every((seg) => !seg.visible));
  assert.ok(Math.abs(tower.platformColliders[0].minX - (12 - 1.45)) < 1e-6);
});

test('subida real com stepMovement + colisores não trava na escada do segundo andar', () => {
  const scene = new THREE.Scene();
  const tower = createRadioTower(scene);
  const inv = { wood: 90, darkWood: 0 };
  const player = { x: TOWER_POS.x, y: 0, z: TOWER_POS.z + 4.0, vx: 0, vy: 0, vz: 0, yaw: 0, grounded: true };

  // Constrói parte 1 (50) e caminha + sobe até o andar 1 (4.2m).
  for (let i = 0; i < 50; i++) tower.addWood(inv, player);
  for (let i = 0; i < 120 && player.y < 4.19; i++) {
    stepMovement(player, { forward: 1, strafe: 0, jump: false, crouch: false, sprint: false }, tower.colliders, 1 / 60);
    stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  }
  assert.ok(Math.abs(player.y - 4.2) < .05);

  // Constrói parte 2 (25 -> 75) mesmo estando perto da escada e sobe a escada do 2º andar (8.4m).
  player.z = TOWER_POS.z + 2.65; // dentro da margem antiga de raio!
  for (let i = 0; i < 25; i++) assert.equal(tower.addWood(inv, player), true);
  for (let i = 0; i < 120 && player.y < 8.39; i++) {
    stepMovement(player, { forward: 1, strafe: 0, jump: false, crouch: false, sprint: false }, tower.colliders, 1 / 60);
    stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  }
  assert.ok(Math.abs(player.y - 8.4) < .05);

  // Constrói parte 3 (15 -> 90) e sobe a escada do 3º andar até o topo (12.2m).
  for (let i = 0; i < 15; i++) assert.equal(tower.addWood(inv, player), true);
  for (let i = 0; i < 120 && player.y < TOWER_HEIGHT - .01; i++) {
    stepMovement(player, { forward: 1, strafe: 0, jump: false, crouch: false, sprint: false }, tower.colliders, 1 / 60);
    stepTowerClimb(tower, player, { forward: 1 }, 1 / 60);
  }
  assert.ok(Math.abs(player.y - TOWER_HEIGHT) < .05);
});
