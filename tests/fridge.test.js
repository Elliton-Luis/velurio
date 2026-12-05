import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { canUseFridge, createFridge, enterFridge, exitFridge, FRIDGE, stepFridge } from '../src/fridge.js';

test('geladeira abre a porta com luz interna, entra suavemente, fecha e sai na sequência', () => {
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
  assert.equal(fridge.light.intensity, 0);

  assert.equal(enterFridge(fridge, player), true);
  assert.equal(fridge.phase, 'entering_open');
  assert.equal(player.hidden, true);

  // Porta abre e acende a luz interna antes do jogador entrar.
  for (let i = 0; i < 20; i++) stepFridge(fridge, 1 / 60, player);
  assert.ok(fridge.light.intensity > .5);

  // Completa a entrada e fecha a porta apagando a luz interna.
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
