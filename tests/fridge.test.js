import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { canUseFridge, closeFridge, createFridge, enterFridge, exitFridge, FRIDGE, openFridge, stepFridge } from '../src/fridge.js';

test('geladeira separa abrir/fechar e entrar/sair com luz interna ao abrir', () => {
  const scene = new THREE.Scene();
  const fridge = createFridge(scene, null);
  const frontZ = FRIDGE.z + FRIDGE.depth / 2;

  const behind = { x: FRIDGE.x, y: 0, z: FRIDGE.z - .6, yaw: 0, pitch: 0 };
  const tooFar = { x: FRIDGE.x, y: 0, z: frontZ + 2.2, yaw: 0, pitch: 0 };
  const backTurned = { x: FRIDGE.x, y: 0, z: frontZ + .7, yaw: Math.PI, pitch: 0 };
  const player = { x: FRIDGE.x, y: 0, z: frontZ + .7, yaw: 0, pitch: -.2 };

  assert.equal(canUseFridge(fridge, behind), false);
  assert.equal(canUseFridge(fridge, tooFar), false);
  assert.equal(canUseFridge(fridge, backTurned), false);
  assert.equal(canUseFridge(fridge, player), true);
  assert.equal(enterFridge(fridge, player), false);

  // 1) Abrir e fechar a geladeira sem entrar.
  assert.equal(openFridge(fridge, player), true);
  assert.equal(fridge.open, true);
  for (let i = 0; i < 40; i++) stepFridge(fridge, 1 / 60, player);
  assert.ok(fridge.light.intensity > .5);

  assert.equal(closeFridge(fridge, player), true);
  assert.equal(fridge.open, false);
  for (let i = 0; i < 60; i++) stepFridge(fridge, 1 / 60, player);
  assert.equal(fridge.light.intensity, 0);

  // 2) Abrir e depois entrar na geladeira e sair.
  assert.equal(openFridge(fridge, player), true);
  for (let i = 0; i < 40; i++) stepFridge(fridge, 1 / 60, player);
  assert.equal(enterFridge(fridge, player), true);
  assert.equal(fridge.phase, 'entering_step');
  assert.equal(player.hidden, true);

  for (let i = 0; i < 120; i++) stepFridge(fridge, 1 / 60, player);
  assert.equal(fridge.phase, 'hidden');
  assert.equal(fridge.light.intensity, 0);
  assert.ok(player.z < frontZ);

  assert.equal(exitFridge(fridge, player), true);
  assert.equal(fridge.phase, 'exiting_open');
  for (let i = 0; i < 160; i++) stepFridge(fridge, 1 / 60, player);
  assert.equal(fridge.occupied, false);
  assert.equal(fridge.phase, 'idle');
  assert.equal(player.hidden, false);
  assert.ok(player.z > fridge.collider.maxZ);
  assert.equal(fridge.light.intensity, 0);
});
